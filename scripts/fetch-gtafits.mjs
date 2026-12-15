import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const root = process.cwd()
const ids = ['305219949', '1044735012', '836139794', '313728248', '1935154269', '1986484469', '2136700737', '928344008']
const cdn = 'https://cdn.gtafits.com/'
const outFits = path.join(root, 'public', 'gtafits', 'fits')
const outItems = path.join(root, 'public', 'gtafits', 'items')
await mkdir(outFits, { recursive: true })
await mkdir(outItems, { recursive: true })

const savedAssets = new Map()
function safeFile(stem, url) {
  const ext = path.extname(new URL(url).pathname) || '.webp'
  return `${stem}${ext}`
}
async function localAsset(remote, folder, stem) {
  if (!remote) return ''
  const url = remote.startsWith('http') ? remote : new URL(remote.replace(/^\//, ''), cdn).href
  if (savedAssets.has(url)) return savedAssets.get(url)
  const filename = safeFile(stem, url)
  const rel = `/${folder}/${filename}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Image fetch failed ${response.status}: ${url}`)
  await writeFile(path.join(root, 'public', folder, filename), new Uint8Array(await response.arrayBuffer()))
  savedAssets.set(url, rel)
  return rel
}

function getTag(unit, category) {
  return unit.tags?.find((tag) => tag.category === category)?.tag ?? ''
}

const outfits = []
const itemBySlug = new Map()
for (const id of ids) {
  const response = await fetch(`https://gtafits.com/pl/outfit/${id}`, { headers: { 'User-Agent': 'Leonida Field Guide offline catalog' } })
  if (!response.ok) throw new Error(`GTAfits returned ${response.status} for outfit ${id}`)
  const html = await response.text()
  const match = html.match(/<script id="__GTAFITS_DATA__" type="application\/json">([\s\S]*?)<\/script>/)
  if (!match) throw new Error(`No GTAfits data block on outfit ${id}`)
  const rootData = JSON.parse(match[1])
  const comp = rootData?.[0]?.[1]
  if (!comp?.id || !Array.isArray(comp.units)) throw new Error(`Unexpected outfit data for ${id}: ${JSON.stringify(rootData).slice(0, 400)}`)

  const outfitImage = await localAsset(comp.imgs?.[0], 'gtafits/fits', id)
  const items = []
  for (const unit of comp.units.filter((entry) => entry.type === 'items')) {
    const slug = unit.slug || String(unit.id)
    let item = itemBySlug.get(slug)
    if (!item) {
      const itemImage = await localAsset(unit.img, 'gtafits/items', slug)
      item = {
        id: unit.id,
        slug,
        name: unit.name,
        category: getTag(unit, 'Category') || 'Inne',
        character: getTag(unit, 'Character'),
        color: getTag(unit, 'Color'),
        type: getTag(unit, 'Type'),
        price: unit.prices?.[0] ?? null,
        image: itemImage,
        url: `https://gtafits.com/pl/items/${slug}`,
        stores: (unit.sources || []).map((store) => ({
          id: store.id,
          name: store.name,
          category: store.category,
          area: store.area || '',
          lat: store.lat ?? null,
          lng: store.lng ?? null,
        })),
      }
      itemBySlug.set(slug, item)
    }
    items.push(item)
  }
  const stores = [...new Map(items.flatMap((item) => item.stores).map((store) => [store.id, store])).values()]
  const character = items.find((item) => item.character)?.character || 'Lucia'
  outfits.push({
    id: String(comp.id),
    name: comp.name,
    character,
    author: comp.user?.username || 'GTAfits',
    image: outfitImage,
    itemCount: items.length,
    storeCount: stores.length,
    style: (comp.tags || []).filter((tag) => tag.type === 'Comp' || tag.category === 'Style').map((tag) => tag.tag).join(' · '),
    source: `https://gtafits.com/pl/outfit/${comp.id}`,
    items,
  })
}

const itemsToEnrich = [...itemBySlug.values()]
let cursor = 0
async function enrichItemData() {
  while (cursor < itemsToEnrich.length) {
    const item = itemsToEnrich[cursor++]
    const response = await fetch(item.url, { headers: { 'User-Agent': 'Leonida Field Guide offline catalog' } })
    if (!response.ok) throw new Error(`GTAfits returned ${response.status} for item ${item.slug}`)
    const html = await response.text()
    const match = html.match(/<script id="__GTAFITS_DATA__" type="application\/json">([\s\S]*?)<\/script>/)
    if (!match) throw new Error(`No GTAfits data block on item ${item.slug}`)
    const itemData = JSON.parse(match[1])?.[0]?.[1]
    if (!itemData?.id) throw new Error(`Unexpected item data for ${item.slug}`)
    item.name = itemData.name || item.name
    item.price = itemData.prices?.[0] ?? item.price
    item.category = itemData.section || item.category
    item.color = itemData.variant || item.color
    item.stores = (itemData.sources || []).map((store) => ({
      id: store.id,
      name: store.name,
      category: store.category,
      area: store.area || '',
      lat: store.lat ?? null,
      lng: store.lng ?? null,
    }))
    item.url = `https://gtafits.com/pl/items/${item.slug}`
  }
}
await Promise.all(Array.from({ length: 4 }, () => enrichItemData()))
for (const outfit of outfits) {
  outfit.storeCount = new Set(outfit.items.flatMap((item) => item.stores).map((store) => store.id)).size
}

const result = { attribution: 'GTAfits.com · dane i stylizacje społecznościowe', outfits, items: [...itemBySlug.values()] }
const output = path.join(root, 'src', 'data', 'gtafits-offline.json')
await mkdir(path.dirname(output), { recursive: true })
await writeFile(output, `${JSON.stringify(result, null, 2)}\n`, 'utf8')
console.log(`Saved ${outfits.length} outfits, ${itemBySlug.size} unique clothing items and ${savedAssets.size} local images.`)
