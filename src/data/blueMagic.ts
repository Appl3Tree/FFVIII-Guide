export interface BlueMagicAbility {
  id: string
  name: string
  /** References the canonical item record in ff8_master.json. */
  learningItemId: string | null
  /** First Guide chapter that establishes a practical acquisition opportunity. */
  availableFromChapterId?: string
  /** Optional Disc 1 Card Mod shortcut note when the learning item is card-moddable early. */
  cardModNote?: string
  knownByDefault?: boolean
}

/** Quistis's Blue Magic and its validated learning-item relationship. */
export const BLUE_MAGIC: BlueMagicAbility[] = [
  { id: 'laser-eye', name: 'Laser Eye', learningItemId: null, knownByDefault: true },
  { id: 'ultra-waves', name: 'Ultra Waves', learningItemId: 'item-spider-web', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 1× Caterchipillar Card → 1× Spider Web' },
  { id: 'electrocute', name: 'Electrocute', learningItemId: 'item-coral-fragment', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 1× Creeps Card → 1× Coral Fragment (enemy mug/drop from Deling City)' },
  { id: 'lv-death', name: 'LV?Death', learningItemId: 'item-curse-spike', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 1× Tri-Face Card → 1× Curse Spike. On Disc 1, defeat Lv. 20+ Forbidden in the Tomb of the Unknown King (rare at Lv. 20–29; leave Rare Item off). On Disc 2, Mug or defeat Tri-Face in Balamb Garden’s MD Level.' },
  { id: 'degenerator', name: 'Degenerator', learningItemId: 'item-black-hole', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 1× Gesper Card → 1× Black Hole (or 1× Diablos Card → 100× Black Hole)' },
  { id: 'aqua-breath', name: 'Aqua Breath', learningItemId: 'item-water-crystal', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 1× Fastitocalon or 5× Fastitocalon-F Cards → 1× Water Crystal' },
  { id: 'micro-missiles', name: 'Micro Missiles', learningItemId: 'item-missile', availableFromChapterId: 'd2-the-escape' },
  { id: 'acid', name: 'Acid', learningItemId: 'item-mystery-fluid', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 1× Gayla Card → 1× Mystery Fluid. On Disc 2, Mug or defeat Gayla in the Trabia snowfields once Balamb Garden is mobile.' },
  { id: 'gatling-gun', name: 'Gatling Gun', learningItemId: 'item-running-fire', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 1× SAM08G Card → 1× Running Fire (enemy mug/drop from Disc 2 Missile Base)' },
  { id: 'fire-breath', name: 'Fire Breath', learningItemId: 'item-inferno-fang', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 10× Ruby Dragon Cards → 1× Inferno Fang (enemy mug/drop from Disc 3 Trabia Canyon)' },
  { id: 'bad-breath', name: 'Bad Breath', learningItemId: 'item-malboro-tentacle', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 4× Malboro Cards → 1× Malboro Tentacle (enemy mug/drop from Disc 3 Grandidi Forest)' },
  { id: 'white-wind', name: 'White Wind', learningItemId: 'item-whisper', availableFromChapterId: 'd1-dollet-exploration' },
  { id: 'homing-laser', name: 'Homing Laser', learningItemId: 'item-laser-cannon', availableFromChapterId: 'd1-journey-to-galbadia-garden' },
  { id: 'mighty-guard', name: 'Mighty Guard', learningItemId: 'item-barrier', availableFromChapterId: 'd1-preparing-for-the-exam', cardModNote: 'Disc 1 Card Mod: 10× Behemoth Cards → 1× Barrier (enemy mug/drop from Disc 3 Esthar)' },
  { id: 'ray-bomb', name: 'Ray-Bomb', learningItemId: 'item-power-generator', availableFromChapterId: 'd2-battle-of-the-gardens' },
  { id: 'shockwave-pulsar', name: 'Shockwave Pulsar', learningItemId: 'item-dark-matter', availableFromChapterId: 'd2-battle-of-the-gardens' },
]

export const BLUE_MAGIC_BY_ITEM_ID = new Map(
  BLUE_MAGIC.filter(ability => ability.learningItemId).map(ability => [ability.learningItemId as string, ability]),
)

export const BLUE_MAGIC_BY_ID = new Map(BLUE_MAGIC.map(ability => [ability.id, ability]))
