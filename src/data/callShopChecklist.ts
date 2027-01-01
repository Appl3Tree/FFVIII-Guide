export interface CallShopFamiliarItem {
  item: string
  basePrice: number
  hagglePrice: number
  note?: string
}

export interface CallShopEntry {
  routePickupId: string
  inGameName: string
  storefrontLabel: string
  location: string
  disc: 1 | 2 | 3
  chapterId: string
  cutoff: string
  stockType: 'general' | 'unique'
  registrationTip: string
  familiarStock: CallShopFamiliarItem[]
  baseStockNote?: string
}

export interface CallShopExclusion {
  id: string
  title: string
  category: 'never-registers' | 'registration-rule' | 'item-note'
  detail: string
}

/** Tonberry’s Haggle reduces regular shop buy prices by 25%, but NEVER lowers Junk Shop remodel costs. */
export const HAGGLE_DISCOUNT_PERCENT = 25

const GENERAL_SHOP_FAMILIAR_STOCK: CallShopFamiliarItem[] = [
  {
    item: 'G-Hi-Potion',
    basePrice: 600,
    hagglePrice: 450,
    note: 'Restores 1,000 HP to a GF; unlocked at all 7 general Item Shops once Tonberry learns Familiar.',
  },
]

const DISC3_CUTOFF = 'Before crossing Mobile Type 8 (End of Disc 3)'

export const CALL_SHOP_ENTRIES: CallShopEntry[] = [
  {
    routePickupId: 'route-callshop-balamb',
    inGameName: 'Balamb Shop',
    storefrontLabel: 'Balamb Town Item Shop',
    location: 'Balamb Town — west of Dincht House',
    disc: 1,
    chapterId: 'd1-after-the-exam',
    cutoff: DISC3_CUTOFF,
    stockType: 'general',
    registrationTip: 'Open the Balamb Town Item Shop purchase menu once in person (buying is optional; exiting after the item list appears still registers it).',
    familiarStock: GENERAL_SHOP_FAMILIAR_STOCK,
  },
  {
    routePickupId: 'route-callshop-timber-pet',
    inGameName: 'Timber Pet Shop',
    storefrontLabel: 'Timber Pet Shop',
    location: 'Timber — beside the train station stairs',
    disc: 1,
    chapterId: 'd1-the-timber-mission',
    cutoff: DISC3_CUTOFF,
    stockType: 'unique',
    registrationTip: 'Open the Timber Pet Shop purchase menu once in person. Pick up Pet Pals Vol. 3 & 4 (1,000 Gil each) while you are here.',
    familiarStock: [
      { item: 'HP-J Scroll', basePrice: 10000, hagglePrice: 7500 },
      { item: 'Str-J Scroll', basePrice: 10000, hagglePrice: 7500 },
      { item: 'Vit-J Scroll', basePrice: 10000, hagglePrice: 7500 },
      { item: 'Mag-J Scroll', basePrice: 10000, hagglePrice: 7500 },
      { item: 'Spr-J Scroll', basePrice: 10000, hagglePrice: 7500 },
    ],
    baseStockNote: 'Base stock also includes Pet Pals Vol. 3 & 4 (1,000 Gil each), Amnesia Greens (1,000 Gil), and Magic / GF / Draw / Item Scrolls (5,000 Gil each).',
  },
  {
    routePickupId: 'route-callshop-timber',
    inGameName: 'Timber Shop',
    storefrontLabel: 'Timber Town Item Shop',
    location: 'Timber — near the Pub screen',
    disc: 1,
    chapterId: 'd1-the-timber-mission',
    cutoff: DISC3_CUTOFF,
    stockType: 'general',
    registrationTip: 'Open Timber’s general Item Shop purchase menu once in person — it registers separately from Timber Pet Shop.',
    familiarStock: GENERAL_SHOP_FAMILIAR_STOCK,
  },
  {
    routePickupId: 'route-callshop-dollet',
    inGameName: 'Dollet Shop',
    storefrontLabel: 'Nautilus Item Shop',
    location: 'Dollet Town — Main Street (Nautilus)',
    disc: 1,
    chapterId: 'd1-dollet-exploration',
    cutoff: DISC3_CUTOFF,
    stockType: 'general',
    registrationTip: 'Skip shopping during the timed SeeD exam, then return to Dollet afterward and open Nautilus’s purchase menu once in person.',
    familiarStock: GENERAL_SHOP_FAMILIAR_STOCK,
  },
  {
    routePickupId: 'route-callshop-deling',
    inGameName: 'Deling City Shop',
    storefrontLabel: 'Deling City Arcade Item Shop',
    location: 'Deling City — Shopping Arcade',
    disc: 1,
    chapterId: 'd1-deling-city',
    cutoff: DISC3_CUTOFF,
    stockType: 'general',
    registrationTip: 'Open the Shopping Arcade Item Shop purchase menu once in person (buying is optional).',
    familiarStock: GENERAL_SHOP_FAMILIAR_STOCK,
  },
  {
    routePickupId: 'route-callshop-man-from-garden',
    inGameName: 'Man from Garden',
    storefrontLabel: 'Prison Fl. 8 / Joker',
    location: 'D-District Prison Floor 8 cell OR Joker (Balamb Garden Training Center / Disc 4 Ragnarok)',
    disc: 2,
    chapterId: 'd2-the-escape',
    cutoff: 'Still reachable on Disc 4 via Joker aboard the Ragnarok',
    stockType: 'general',
    registrationTip: 'Open the Floor 8 cell shop during the Prison escape, or buy from Joker in the Training Center (and even on Disc 4 aboard the Ragnarok — the only Call Shop with a Disc 4 opening).',
    familiarStock: GENERAL_SHOP_FAMILIAR_STOCK,
  },
  {
    routePickupId: 'route-callshop-fh',
    inGameName: 'FH Shop',
    storefrontLabel: 'Fisherman’s Horizon Item Shop',
    location: 'Fisherman’s Horizon — main walkway Item Shop / Inn counter',
    disc: 2,
    chapterId: 'd2-fishermans-horizon',
    cutoff: DISC3_CUTOFF,
    stockType: 'general',
    registrationTip: 'Open the Fisherman’s Horizon Item Shop purchase menu once in person before leaving town.',
    familiarStock: GENERAL_SHOP_FAMILIAR_STOCK,
  },
  {
    routePickupId: 'route-callshop-winhill',
    inGameName: 'Winhill Shop',
    storefrontLabel: 'Winhill Town Item Shop',
    location: 'Winhill — downtown Item Shop (Squall’s party)',
    disc: 2,
    chapterId: 'd2-exploring-the-world',
    cutoff: DISC3_CUTOFF,
    stockType: 'general',
    registrationTip: 'Visit Winhill in person once Balamb Garden is mobile and open the downtown Item Shop purchase menu once (Laguna’s dream shop does not register this storefront).',
    familiarStock: GENERAL_SHOP_FAMILIAR_STOCK,
  },
  {
    routePickupId: 'route-callshop-rinrin',
    inGameName: 'Esthar Pet Shop',
    storefrontLabel: 'Rinrin’s Store',
    location: 'Esthar City — Shopping Mall',
    disc: 3,
    chapterId: 'd3-esthar',
    cutoff: DISC3_CUTOFF,
    stockType: 'unique',
    registrationTip: 'Open Rinrin’s Store purchase menu once in person (retry if closed; closed-door messages do not register).',
    familiarStock: [
      { item: 'Giant’s Ring', basePrice: 20000, hagglePrice: 15000, note: 'Teaches HP+40% or refines into HP+60% items.' },
      { item: 'Power Wrist', basePrice: 20000, hagglePrice: 15000, note: 'Teaches Str+40% or refines into 10 Aura Stones via Tool-RF.' },
      { item: 'Force Armlet', basePrice: 20000, hagglePrice: 15000, note: 'Teaches Mag+40% or refines into Mag+60% items.' },
      { item: 'Hypno Crown', basePrice: 20000, hagglePrice: 15000, note: 'Teaches Spr+40% or refines into 10 Aura Stones via Tool-RF.' },
    ],
    baseStockNote: 'All 5 Stat-J Scrolls (HP/Str/Vit/Mag/Spr-J) are BASE stock at Rinrin’s Store and do NOT require Familiar! Also sells Pet Pals Vol. 5 & 6 (1,000 Gil each).',
  },
  {
    routePickupId: 'route-callshop-cloud',
    inGameName: 'Esthar Shop',
    storefrontLabel: 'Cloud’s Shop',
    location: 'Esthar City — Shopping Mall',
    disc: 3,
    chapterId: 'd3-esthar',
    cutoff: DISC3_CUTOFF,
    stockType: 'unique',
    registrationTip: 'Retry Cloud’s Shop until its actual purchase menu opens (free Hi-Potion / X-Potion gifts and closed doors do NOT register the shop).',
    familiarStock: [
      { item: 'Demolition Ammo', basePrice: 800, hagglePrice: 600, note: 'Irvine’s strongest single-shot armor-piercing ammo.' },
      { item: 'Fast Ammo', basePrice: 100, hagglePrice: 75, note: 'Rapid-fire Shot ammo for quick Limit Break damage.' },
    ],
    baseStockNote: 'Base stock sells Normal, Shotgun, Dark, and Fire Ammo alongside Hi-Potion, Remedy, Tent, Fuel, and GF recovery items.',
  },
  {
    routePickupId: 'route-callshop-johnny',
    inGameName: 'Esthar Shop!!!',
    storefrontLabel: 'Johnny’s Shop',
    location: 'Esthar City — Shopping Mall',
    disc: 3,
    chapterId: 'd3-esthar',
    cutoff: DISC3_CUTOFF,
    stockType: 'unique',
    registrationTip: 'Johnny’s Shop opens at random — keep entering until the actual purchase menu opens! Closed-door prompts and free Mall gifts do NOT register it.',
    familiarStock: [
      { item: 'Cottage', basePrice: 1800, hagglePrice: 1350, note: 'Requires Familiar at Johnny’s Shop.' },
      { item: 'X-Potion', basePrice: 5000, hagglePrice: 3750 },
      { item: 'Mega-Potion', basePrice: 10000, hagglePrice: 7500 },
      { item: 'Mega Phoenix', basePrice: 10000, hagglePrice: 7500 },
      { item: 'Elixir', basePrice: 50000, hagglePrice: 37500 },
    ],
    baseStockNote: 'Base stock carries standard healing items and Tents; Familiar turns Johnny’s into the premier endgame recovery shop.',
  },
  {
    routePickupId: 'route-callshop-karen',
    inGameName: 'Esthar Book Store',
    storefrontLabel: 'Karen’s Store',
    location: 'Esthar City — Shopping Mall',
    disc: 3,
    chapterId: 'd3-esthar',
    cutoff: DISC3_CUTOFF,
    stockType: 'unique',
    registrationTip: 'Keep checking Karen’s Store until the actual purchase menu opens (free Hi-Potion / Mega Phoenix gifts do NOT register it).',
    familiarStock: [
      { item: 'Weapons Mon 1st', basePrice: 50000, hagglePrice: 37500 },
      { item: 'Combat King 004', basePrice: 1000, hagglePrice: 750 },
      { item: 'Combat King 005', basePrice: 30000, hagglePrice: 22500 },
      { item: 'Occult Fan I', basePrice: 35000, hagglePrice: 26250 },
      { item: 'Occult Fan II', basePrice: 35000, hagglePrice: 26250 },
    ],
    baseStockNote: 'Base stock sells Weapons Monthly (Mar–Aug), Combat King 001–003, and Pet Pals Vol. 1 & 2 for 1,000 Gil each.',
  },
]

export const CALL_SHOP_EXCLUSIONS: CallShopExclusion[] = [
  {
    id: 'don-juan-and-junk-shops',
    title: 'Don Juan’s Shop & All Junk Shops',
    category: 'never-registers',
    detail: 'No Junk Shop — including Don Juan’s Shop in Esthar Shopping Mall — ever registers in Call Shop. Use Doomtrain’s Junk Shop ability to remodel weapons from the menu instead. Remember that Tonberry’s Haggle cuts regular shop buy prices by 25%, but Haggle NEVER reduces Junk Shop weapon remodel costs.',
  },
  {
    id: 'cheryls-store',
    title: 'Cheryl’s Store (Esthar Mall)',
    category: 'never-registers',
    detail: 'Cheryl’s Store is always closed and never opens a purchase menu, so it never registers in Call Shop. Keep checking its door anyway until it quietly drops a one-time Rosetta Stone gift into your inventory.',
  },
  {
    id: 'mall-gifts-and-closed-doors',
    title: 'Free Mall Gifts & Closed-Door Prompts',
    category: 'registration-rule',
    detail: 'Closed-door messages and free Mall promotional gifts (Hi-Potions, X-Potions, Mega-Potions, Mega Phoenixes, or Cheryl’s Rosetta Stone) do NOT register a storefront. You must open each store’s actual purchase menu at least once in person — buying an item is optional.',
  },
  {
    id: 'dark-matter-note',
    title: 'Dark Matter Is Never Sold in Any Shop',
    category: 'item-note',
    detail: 'No regular or Familiar storefront sells Dark Matter. Refine 100 Curse Spikes into 1 Dark Matter using Siren’s Tool-RF ability (30 AP) — this works at any Siren level on PC (2000/2013) and FFVIII Remastered (2019), and requires Siren Lv. 100 on the 1999 PS1 release.',
  },
]
