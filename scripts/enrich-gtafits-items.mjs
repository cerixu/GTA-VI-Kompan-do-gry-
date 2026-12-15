import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const root = process.cwd()
const catalogPath = path.join(root, 'public', 'gtafits', 'catalog.json')
const catalog = JSON.parse(await readFile(catalogPath, 'utf8'))
const headers = { 'User-Agent': 'Mozilla/5.0 (compatible; LeonidaFieldGuide/1.0; offline catalog)' }
let cursor = 0
let updated = 0
let failed = 0

async function fetchItem(item) {
  if (item.stores?.length) return
  for (let attempt = 0; attempt < 4; attempt++) {
    let response
    try { response = await fetch(`https://gtafits.com/pl/items/${encodeURIComponent(item.slug)}`, { headers }) } catch {}
    if (response?.ok) {
      try {
        const html = await response.text()
        const start = html.indexOf('<script id="__GTAFITS_DATA__"')
        const bodyStart = html.indexOf('>', start) + 1
        const end = html.indexOf('</script>', bodyStart)
        const data = JSON.parse(html.slice(bodyStart, end))?.[0]?.[1]
        if (!data?.id) throw new Error('Malformed GTAfits item record')
        item.name = data.name || item.name
        item.price = data.prices?.[0] ?? item.price
        item.category = data.section || item.category
        item.color = data.variant || item.color
        item.stores = (data.sources || []).map((store) => ({
          id: store.id,
          name: store.name,
          category: store.category,
          area: store.area || '',
          lat: store.lat ?? null,
          lng: store.lng ?? null,
        }))
        item.sourceNote = data.tags?.find((tag) => tag.category === 'Source')?.note?.text || item.sourceNote || ''
        updated++
        return
      } catch {}
    }
    await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)))
  }
  failed++
  await new Promise((resolve) => setTimeout(resolve, 2500))
}

async function worker() {
  while (cursor < catalog.items.length) {
    const item = catalog.items[cursor++]
    await fetchItem(item)
    if (cursor % 100 === 0) {
      await writeFile(catalogPath, JSON.stringify(catalog), 'utf8')
      console.log(`Checked ${cursor}/${catalog.items.length} clothing items; ${updated} refreshed, ${failed} unavailable`)
    }
    await new Promise((resolve) => setTimeout(resolve, 450))
  }
}

await Promise.all(Array.from({ length: 5 }, () => worker()))
await writeFile(catalogPath, JSON.stringify(catalog), 'utf8')
console.log(`Enriched ${updated} item records; ${catalog.items.filter((item) => item.stores?.length).length} now include confirmed stores; ${failed} pages were unavailable.`)
