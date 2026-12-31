export interface BlueMagicTacticalOpportunity {
  enemy: string
  location: string
  method: string
  farmable: boolean
  chapterId: string
}

export interface BlueMagicAbility {
  id: string
  name: string
  /** References the canonical item record in ff8_master.json. */
  learningItemId: string | null
  /** First Guide chapter that establishes a practical acquisition opportunity. */
  availableFromChapterId?: string
  /** Optional Disc 1 Card Mod shortcut note when the learning item is card-moddable early. */
  cardModNote?: string
  /** Concrete battlefield/map acquisition opportunity beyond Disc 1 Card Mod. */
  tacticalOpportunity?: BlueMagicTacticalOpportunity
  knownByDefault?: boolean
}

/** Quistis's Blue Magic and its validated learning-item relationship. */
export const BLUE_MAGIC: BlueMagicAbility[] = [
  { id: 'laser-eye', name: 'Laser Eye', learningItemId: null, knownByDefault: true },
  {
    id: 'ultra-waves',
    name: 'Ultra Waves',
    learningItemId: 'item-spider-web',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 1× Caterchipillar Card → 1× Spider Web',
    tacticalOpportunity: {
      enemy: 'Caterchipillar',
      location: 'Balamb Forests & Training Center',
      method: 'Drop / Mug Spider Web',
      farmable: true,
      chapterId: 'd1-preparing-for-the-exam',
    },
  },
  {
    id: 'electrocute',
    name: 'Electrocute',
    learningItemId: 'item-coral-fragment',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 1× Creeps Card → 1× Coral Fragment (battlefield Mug/Drop from Deling City Sewers onward)',
    tacticalOpportunity: {
      enemy: 'Creeps',
      location: 'Deling City Sewers & Centra Plains',
      method: 'Mug / Drop Coral Fragment',
      farmable: true,
      chapterId: 'd1-deling-city',
    },
  },
  {
    id: 'lv-death',
    name: 'LV?Death',
    learningItemId: 'item-curse-spike',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 1× Tri-Face Card → 1× Curse Spike. On Disc 1, defeat Lv. 20+ Forbidden in the Tomb of the Unknown King (rare at Lv. 20–29; leave Rare Item off). On Disc 2, Mug or defeat Tri-Face in Balamb Garden’s MD Level.',
    tacticalOpportunity: {
      enemy: 'Tri-Face / Forbidden (Lv. 20+)',
      location: 'Tomb of the Unknown King (Disc 1) · Balamb MD Level / Galbadia Main Hall (Disc 2) · Deep Sea Deposit (Disc 3)',
      method: 'Mug / Drop Curse Spike',
      farmable: true,
      chapterId: 'd2-return-to-balamb-garden',
    },
  },
  {
    id: 'degenerator',
    name: 'Degenerator',
    learningItemId: 'item-black-hole',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 1× Gesper Card → 1× Black Hole (or 1× Diablos Card → 100× Black Hole)',
    tacticalOpportunity: {
      enemy: 'Gesper / Wendigo (Lv. 30+)',
      location: 'Laguna Centra Excavation / Timber & Galbadia Forests',
      method: 'Drop / Mug Black Hole or Card Mod Gesper',
      farmable: true,
      chapterId: 'd1-the-timber-mission',
    },
  },
  {
    id: 'aqua-breath',
    name: 'Aqua Breath',
    learningItemId: 'item-water-crystal',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 1× Fastitocalon Card or 5× Fastitocalon-F Cards → 1× Water Crystal',
    tacticalOpportunity: {
      enemy: 'Fastitocalon / Fastitocalon-F',
      location: 'Balamb & Dollet Beaches',
      method: 'Drop Water Crystal (Lv. 20+ Fastitocalon) or Card Mod',
      farmable: true,
      chapterId: 'd1-preparing-for-the-exam',
    },
  },
  {
    id: 'micro-missiles',
    name: 'Micro Missiles',
    learningItemId: 'item-missile',
    availableFromChapterId: 'd2-the-escape',
    tacticalOpportunity: {
      enemy: 'GIM52A / BGH251F2',
      location: 'D-District Prison & Missile Base / Fisherman’s Horizon',
      method: 'Mug GIM52A (8× Missile) or BGH251F2 drop',
      farmable: true,
      chapterId: 'd2-the-escape',
    },
  },
  {
    id: 'acid',
    name: 'Acid',
    learningItemId: 'item-mystery-fluid',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 1× Gayla Card → 1× Mystery Fluid. On Disc 2, Mug or defeat Gayla in the Trabia snowfields once Balamb Garden is mobile.',
    tacticalOpportunity: {
      enemy: 'Gayla',
      location: 'Trabia Snowfields & Great Plains of Esthar',
      method: 'Mug / Drop Mystery Fluid',
      farmable: true,
      chapterId: 'd2-exploring-the-world',
    },
  },
  {
    id: 'gatling-gun',
    name: 'Gatling Gun',
    learningItemId: 'item-running-fire',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 1× SAM08G Card → 1× Running Fire (enemy mug/drop from Disc 2 Missile Base)',
    tacticalOpportunity: {
      enemy: 'SAM08G / BGH251F2',
      location: 'Missile Base & Galbadia Garden / Esthar',
      method: 'Mug / Drop Running Fire',
      farmable: true,
      chapterId: 'd2-missile-base',
    },
  },
  {
    id: 'fire-breath',
    name: 'Fire Breath',
    learningItemId: 'item-inferno-fang',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 10× Ruby Dragon Cards → 1× Inferno Fang (enemy mug/drop from Disc 3 Trabia Canyon)',
    tacticalOpportunity: {
      enemy: 'Ruby Dragon (Lv. 30+)',
      location: 'Trabia Canyon, Deep Sea Research Center & Island Closest to Hell',
      method: 'Drop Inferno Fang (Lv. 30+) or Card Mod',
      farmable: true,
      chapterId: 'd3-trabia-canyon',
    },
  },
  {
    id: 'bad-breath',
    name: 'Bad Breath',
    learningItemId: 'item-malboro-tentacle',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 4× Malboro Cards → 1× Malboro Tentacle (enemy mug/drop from Disc 3 Grandidi Forest)',
    tacticalOpportunity: {
      enemy: 'Malboro',
      location: 'Grandidi Forest (Esthar) & Islands Closest to Heaven/Hell',
      method: 'Mug / Drop Malboro Tentacle',
      farmable: true,
      chapterId: 'd3-esthar',
    },
  },
  {
    id: 'white-wind',
    name: 'White Wind',
    learningItemId: 'item-whisper',
    availableFromChapterId: 'd1-dollet-exploration',
    cardModNote: 'No Card Mod route — earliest acquisition is Mugging a Lv. 1–29 Adamantoise on Dollet beaches during Disc 1 exploration.',
    tacticalOpportunity: {
      enemy: 'Adamantoise (Lv. 1–29)',
      location: 'Dollet Beaches & Long Horn Island',
      method: 'Mug Whisper from Lv. 1–29 Adamantoise (earliest window: Disc 1 Dollet Exploration)',
      farmable: true,
      chapterId: 'd1-dollet-exploration',
    },
  },
  {
    id: 'homing-laser',
    name: 'Homing Laser',
    learningItemId: 'item-laser-cannon',
    availableFromChapterId: 'd1-journey-to-galbadia-garden',
    tacticalOpportunity: {
      enemy: 'Elastoid (Lv. 30+) / Mobile Type 8',
      location: 'Lunatic Pandora Lab (Laguna) & Lunatic Pandora Assault (Disc 3)',
      method: 'Mug Laser Cannon from Lv. 30+ Elastoid or Mobile Type 8 (also Belhelmel Lv. 30+)',
      farmable: true,
      chapterId: 'd3-the-resistance',
    },
  },
  {
    id: 'mighty-guard',
    name: 'Mighty Guard',
    learningItemId: 'item-barrier',
    availableFromChapterId: 'd1-preparing-for-the-exam',
    cardModNote: 'Disc 1 Card Mod: 10× Behemoth Cards → 1× Barrier (enemy mug/drop from Disc 3 Esthar)',
    tacticalOpportunity: {
      enemy: 'Behemoth (Lv. 30+)',
      location: 'Esthar City & Deep Sea Deposit',
      method: 'Mug / Drop Barrier (Lv. 30+)',
      farmable: true,
      chapterId: 'd3-esthar',
    },
  },
  {
    id: 'ray-bomb',
    name: 'Ray-Bomb',
    learningItemId: 'item-power-generator',
    availableFromChapterId: 'd2-battle-of-the-gardens',
    cardModNote: 'No Card Mod route — guaranteed Disc 3 Lunatic Pandora chest if Laguna tampered with the right hatch panel + blue detonator on Disc 1.',
    tacticalOpportunity: {
      enemy: 'Lunatic Pandora Chest (Disc 1 Right Hatch + Blue Switch) / Blitz (Lv. 30+)',
      location: 'Lunatic Pandora (Disc 3 Siege of Esthar) or Galbadia & Centra Plains (rare Blitz Mug)',
      method: 'Conditional Lunatic Pandora right-panel chest (requires Laguna Disc 1 flag) or rare Lv. 30+ Blitz Mug',
      farmable: true,
      chapterId: 'd3-siege-of-esthar',
    },
  },
  {
    id: 'shockwave-pulsar',
    name: 'Shockwave Pulsar',
    learningItemId: 'item-dark-matter',
    availableFromChapterId: 'd2-battle-of-the-gardens',
    cardModNote: 'Refine 100× Curse Spikes (1:1 from Tri-Face Cards or DSRC fixed Tri-Faces) via Tool-RF: Siren Lv. 100 required on PS1; any Siren level on PC (2000/2013) & Remastered.',
    tacticalOpportunity: {
      enemy: 'Tool-RF (PS1: Siren Lv. 100; PC/Remastered: any Siren level)',
      location: 'Deep Sea Deposit Fixed Tri-Face encounters (or Galbadia Main Hall)',
      method: 'Refine 100× Curse Spikes → 1× Dark Matter via Tool-RF (Siren Lv. 100 on PS1 only)',
      farmable: true,
      chapterId: 'd3-back-on-earth',
    },
  },
]

export const BLUE_MAGIC_BY_ITEM_ID = new Map(
  BLUE_MAGIC.filter(ability => ability.learningItemId).map(ability => [ability.learningItemId as string, ability]),
)

export const BLUE_MAGIC_BY_ID = new Map(BLUE_MAGIC.map(ability => [ability.id, ability]))
