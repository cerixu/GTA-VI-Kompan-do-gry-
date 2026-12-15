import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = process.cwd()
const cdn = 'https://cdn.gtafits.com/'
const cacheDir = path.join(root, 'work', 'gtafits-cache')
const cacheFile = path.join(cacheDir, 'catalog.json')
const outFits = path.join(root, 'public', 'gtafits', 'fits')
const outItems = path.join(root, 'public', 'gtafits', 'items')
await Promise.all([mkdir(cacheDir, { recursive: true }), mkdir(outFits, { recursive: true }), mkdir(outItems, { recursive: true })])

let old
for (const candidate of [path.join(root, 'public', 'gtafits', 'catalog.json'), path.join(root, 'src', 'data', 'gtafits-offline.json')]) {
  try { old = JSON.parse(await readFile(candidate, 'utf8')); break } catch {}
}
if (!old?.items) throw new Error('No existing GTAfits offline catalog to resume from')
const itemBySlug = new Map((old.items || []).map((item) => [item.slug, item]))
let cached = { outfits: [], ids: [] }
try { cached = JSON.parse(await readFile(cacheFile, 'utf8')) } catch {}
const oldOutfitById = new Map((old.outfits || []).map((fit) => [String(fit.id), fit]))
const outfits = (cached.outfits || []).map((fit) => ({ ...fit, image: oldOutfitById.get(String(fit.id))?.image || fit.image || '' }))
const seen = new Set(outfits.map((fit) => String(fit.id)))

const sitemapResponse = await fetch('https://gtafits.com/sitemap.xml', { headers: { 'User-Agent': 'Leonida Field Guide offline catalog' } })
if (!sitemapResponse.ok) throw new Error(`GTAfits sitemap returned ${sitemapResponse.status}`)
const sitemap = await sitemapResponse.text()
const ids = [...new Set([...sitemap.matchAll(/<loc>https:\/\/gtafits\.com\/(?:pl\/)?outfit\/(\d+)<\/loc>/g)].map((match) => match[1]))]
if (ids.length < 1000) throw new Error(`Expected the full GTAfits outfit sitemap; found only ${ids.length} outfits`)

let cursor = 0
let completed = 0
let failed = 0
async function fetchOutfits() {
  while (cursor < ids.length) {
    const id = ids[cursor++]
    if (seen.has(id)) continue
    let response
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        response = await fetch(`https://gtafits.com/pl/outfit/${id}`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LeonidaFieldGuide/1.0; offline catalog)' } })
        if (response.ok) break
        if (![403, 429, 500, 502, 503].includes(response.status)) break
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)))
    }
    if (!response?.ok) { failed++; await new Promise((resolve) => setTimeout(resolve, 5000)); continue }
    try {
      const html = await response.text()
      const start = html.indexOf('<script id="__GTAFITS_DATA__"')
      const bodyStart = html.indexOf('>', start) + 1
      const end = html.indexOf('</script>', bodyStart)
      const comp = JSON.parse(html.slice(bodyStart, end))?.[0]?.[1]
      if (!comp?.id || !Array.isArray(comp.units)) throw new Error('Malformed outfit record')
      const fitItems = []
      for (const unit of comp.units.filter((entry) => entry.type === 'items')) {
        const slug = unit.slug || String(unit.id)
        const tag = (category) => unit.tags?.find((entry) => entry.category === category)?.tag || ''
        const label = (category) => unit.tags?.find((entry) => entry.category === category)?.label || ''
        if (!itemBySlug.has(slug)) itemBySlug.set(slug, {
          id: unit.id, slug, name: unit.name || slug, category: tag('Category') || 'Other', categoryLabel: label('Category'),
          character: tag('Character') || '', color: tag('Color') || '', type: tag('Type') || '', price: unit.prices?.[0] ?? null,
          imageUrl: unit.img || '', sourceNote: unit.tags?.find((entry) => entry.category === 'Source')?.note?.text || '',
          image: '', url: `https://gtafits.com/pl/items/${slug}`, stores: [],
        })
        fitItems.push(slug)
      }
      const character = comp.units.find((unit) => unit.type === 'items' && unit.tags?.some((tag) => tag.category === 'Character'))?.tags.find((tag) => tag.category === 'Character').tag || 'Lucia'
      const stores = [...new Set(comp.units.flatMap((unit) => unit.sources || []).map((store) => store.id))]
      outfits.push({
        id: String(comp.id), name: comp.name || `Stylizacja ${comp.id}`, character, author: comp.user?.username || 'GTAfits',
        imageUrl: comp.imgs?.[0] ? new URL(comp.imgs[0], cdn).href : '', itemCount: fitItems.length, storeCount: stores.length,
        style: (comp.tags || []).filter((tag) => tag.category === 'Style').map((tag) => tag.tag).join(' · '),
        source: `https://gtafits.com/pl/outfit/${comp.id}`, itemSlugs: fitItems,
      })
      seen.add(id)
      completed++
    } catch { failed++ }
    if ((completed + failed) % 100 === 0) {
      await writeFile(cacheFile, JSON.stringify({ ids: [...seen], outfits }), 'utf8')
      console.log(`Read ${seen.size}/${ids.length} GTAfits pages (${outfits.length} looks)`)
      await new Promise((resolve) => setTimeout(resolve, 1800))
    }
    await new Promise((resolve) => setTimeout(resolve, 450))
  }
}
await Promise.all(Array.from({ length: 5 }, () => fetchOutfits()))
await writeFile(cacheFile, JSON.stringify({ ids: [...seen], outfits }), 'utf8')

const savedAssets = new Map()
async function localAsset(remote, folder, stem, width, height) {
  if (!remote) return ''
  const url = remote.startsWith('http') ? remote : new URL(remote.replace(/^\//, ''), cdn).href
  if (savedAssets.has(url)) return savedAssets.get(url)
  const filename = `${stem.replace(/[^a-zA-Z0-9_-]/g, '-')}.webp`
  const rel = `/gtafits/${folder}/${filename}`
  const response = await fetch(url)
  if (!response.ok) return ''
  const bytes = new Uint8Array(await response.arrayBuffer())
  const optimized = await sharp(bytes).resize({ width, height, fit: 'inside', withoutEnlargement: true }).webp({ quality: 64, effort: 4 }).toBuffer()
  await writeFile(path.join(root, 'public', 'gtafits', folder, filename), optimized)
  savedAssets.set(url, rel)
  return rel
}

let assetCursor = 0
const assets = [
  ...outfits.map((fit) => ({ object: fit, remote: fit.imageUrl, folder: 'fits', stem: fit.id, width: 420, height: 620 })),
  ...[...itemBySlug.values()].map((item) => ({ object: item, remote: item.imageUrl, folder: 'items', stem: item.slug, width: 192, height: 192 })),
]
async function localizeAssets() {
  while (assetCursor < assets.length) {
    const asset = assets[assetCursor++]
    if (asset.object.image) continue
    try { asset.object.image = await localAsset(asset.remote, asset.folder, asset.stem, asset.width, asset.height) } catch {}
    if (assetCursor % 250 === 0) console.log(`Downloaded ${assetCursor}/${assets.length} local GTAfits images`)
  }
}
await Promise.all(Array.from({ length: 12 }, () => localizeAssets()))

// Old sample item detail pages include confirmed store locations; retain that verified data.
for (const item of itemBySlug.values()) {
  const oldItem = old.items?.find((entry) => entry.slug === item.slug)
  if (oldItem?.stores?.length) { item.stores = oldItem.stores; item.price = oldItem.price ?? item.price }
  delete item.imageUrl
}
for (const fit of outfits) {
  fit.image = fit.image || ''
  delete fit.imageUrl
  fit.storeCount = new Set(fit.itemSlugs.flatMap((slug) => itemBySlug.get(slug)?.stores || []).map((store) => store.id)).size
}

const result = { attribution: 'GTAfits.com · dane stylizacji społecznościowych zapisane offline', outfits, items: [...itemBySlug.values()] }
const output = path.join(root, 'public', 'gtafits', 'catalog.json')
await mkdir(path.dirname(output), { recursive: true })
await writeFile(output, `${JSON.stringify(result)}\n`, 'utf8')
console.log(`Saved ${outfits.length}/${ids.length} outfits, ${itemBySlug.size} unique clothing items and ${savedAssets.size} local images. Skipped ${failed} unavailable records.`)
