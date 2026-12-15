import { mkdir, readFile, writeFile } from 'node:fs/promises'

const base = 'https://gta6.fbritoferreira.com'
const [placesResponse, categoriesResponse, polishResponse] = await Promise.all([
  fetch(`${base}/mobile/geojson/all.geojson`),
  fetch(`${base}/data/categories.json`),
  fetch(`${base}/data/l10n-pl.json`),
])
for (const response of [placesResponse, categoriesResponse, polishResponse]) {
  if (!response.ok) throw new Error(`Map data download failed: ${response.status}`)
}
const [geojson, categories, polish] = await Promise.all([
  placesResponse.json(), categoriesResponse.json(), polishResponse.json(),
])
const kinds = Object.fromEntries(categories.kinds.map((kind) => [kind.key, polish.kinds[kind.key] ?? kind.name]))
const places = geojson.features.map(({ properties }) => ({
  id: properties.id,
  group: properties.group,
  kind: properties.kind,
  name: properties.name,
  type: properties.type,
  district: properties.district,
  x: properties.x,
  y: properties.y,
}))
const output = {
  attribution: 'Map data from Open GTA 6 Map (fbritoferreira), CC BY 4.0',
  source: 'https://github.com/fbritoferreira/gta6',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  groups: polish.groups,
  kinds,
  places,
}
const path = new URL('../src/data/map-locations.json', import.meta.url)
await mkdir(new URL('../src/data/', import.meta.url), { recursive: true })
await writeFile(path, `${JSON.stringify(output)}\n`)
console.log(`Saved ${places.length} offline map locations.`)
