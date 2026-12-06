import { readData } from '../shared.js'

const listing = new URL('editions.json',import.meta.url)
export async function collections() {
  return readData(listing)
}

export async function editionFor(id, index) {
  if (!index.includes(id)) return null
  const data = await readData(new URL(id + '/edition.json',import.meta.url))
  return data.state === 'published' ? data : null
}
