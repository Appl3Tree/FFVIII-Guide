import type { CompactBestiaryData, CompactBand, CompactLoot } from './bestiaryData'
import type { Item } from '../types'

export interface ItemEnemySource {
  readonly id: string
  readonly name: string
  readonly method: 'Drop' | 'Mug'
}

export function normalizeLookupName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

export function buildItemByNormalizedName(items: readonly Item[]): ReadonlyMap<string, Item> {
  const map = new Map<string, Item>()
  for (const item of items) {
    map.set(normalizeLookupName(item.name), item)
  }
  return map
}

function collectBandLoot(
  bands: readonly CompactBand<CompactLoot>[] | undefined,
  method: 'Drop' | 'Mug',
  enemyId: string,
  enemyName: string,
  itemByName: ReadonlyMap<string, Item>,
  seen: Set<string>,
  out: Map<string, ItemEnemySource[]>,
) {
  if (!bands) return
  for (const [, , [, normal, rare]] of bands) {
    for (const list of [normal, rare]) {
      if (!list) continue
      for (const [rawName] of list) {
        const item = itemByName.get(normalizeLookupName(rawName))
        if (!item) continue
        const dedupeKey = `${item.id}\u0000${enemyId}\u0000${method}`
        if (seen.has(dedupeKey)) continue
        seen.add(dedupeKey)
        const bucket = out.get(item.id)
        const entry: ItemEnemySource = { id: enemyId, name: enemyName, method }
        if (bucket) bucket.push(entry)
        else out.set(item.id, [entry])
      }
    }
  }
}

export function buildItemEnemySources(
  dataset: CompactBestiaryData | null,
  items: readonly Item[],
): ReadonlyMap<string, readonly ItemEnemySource[]> {
  if (!dataset) return new Map()
  const itemByName = buildItemByNormalizedName(items)
  const seen = new Set<string>()
  const out = new Map<string, ItemEnemySource[]>()

  for (const record of dataset.enemies) {
    if (record.debug || record.category === 'Chocobo World') continue
    collectBandLoot(record.drops, 'Drop', record.id, record.name, itemByName, seen, out)
    collectBandLoot(record.mug, 'Mug', record.id, record.name, itemByName, seen, out)
  }

  for (const list of out.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name) || a.method.localeCompare(b.method))
  }
  return out
}
