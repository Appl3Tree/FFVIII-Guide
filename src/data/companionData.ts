import { BLUE_MAGIC } from './blueMagic'
import { SIDEQUESTS } from './sidequests'
import type {
  Chapter,
  Checkpoint,
  Enemy,
  MasterData,
  PlaystyleMode,
  RecoveryStatus,
} from '../types'

// ─── Playstyle Mode Definitions ───────────────────────────────────────────────

export interface PlaystyleOption {
  id: PlaystyleMode
  label: string
  shortLabel: string
  description: string
}

export const PLAYSTYLE_OPTIONS: readonly PlaystyleOption[] = [
  {
    id: 'story',
    label: 'Story / Casual · Zero Missables',
    shortLabel: 'Story',
    description: 'Story milestones plus every permanent missable & Point of No Return.',
  },
  {
    id: 'platinum',
    label: 'Platinum / Achievements',
    shortLabel: 'Platinum',
    description: 'All Steam / console achievements plus every permanent missable & cutoff.',
  },
  {
    id: '100%',
    label: 'True 100%',
    shortLabel: 'True 100%',
    description: 'All checkpoints, Guardian Forces, 110 Cards, visited shops, and Draw Points.',
  },
]

// ─── Recovery Classification ──────────────────────────────────────────────────

export interface RecoveryInfo {
  status: RecoveryStatus
  badgeLabel?: string
  detail: string
}

/**
 * Canonical checkpoint aliases bridging checklists.achievements / checklists.missables
 * IDs with chapter checkpoint IDs so existing saves stay 100% backwards-compatible.
 */
const CHECKPOINT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  'ach-magic-miner': ['achievement-d1-preparing-for-the-exam-magic-miner'],
  'ach-magician': ['achievement-d1-preparing-for-the-exam-magician'],
  'ach-100-kills': ['achievement-d1-preparing-for-the-exam-100-kills'],
  'ach-quezacotl': ['achievement-d1-preparing-for-the-exam-quezacotl-shiva', 'quezacotl'],
  'ach-shiva': ['achievement-d1-preparing-for-the-exam-shiva', 'shiva'],
  'ach-ifrit': ['achievement-d1-preparing-for-the-exam-ifrit', 'ifrit'],
  'ach-card-player': ['achievement-d1-preparing-for-the-exam-card-player'],
  'ach-loser': ['achievement-d1-preparing-for-the-exam-loser'],
  'ach-cards-club-master': ['ach-cards-club-master-cc'],
  'ach-timber-maniacs': ['miss-white-seed-ship-timber-maniacs'],
  'miss-siren-elvoret': ['ach-siren', 'siren'],
  'miss-carbuncle-iguion': ['ach-carbuncle', 'carbuncle'],
  'miss-leviathan-norg': ['ach-leviathan', 'leviathan'],
  'miss-pandemona': ['miss-pandemona-d391c4', 'ach-pandemona', 'pandemona'],
  'miss-cerberus': ['miss-cerberus-777c57', 'ach-cerberus', 'cerberus'],
  'miss-alexander': ['miss-alexander-b7a71d', 'ach-alexander', 'alexander'],
  'miss-eden-5ff6f4': ['ach-eden', 'eden'],
  'miss-occult-fan-iv-esthar': ['miss-occult-fan-iv-ff2beb'],
  'miss-white-seed-ship-timber-maniacs': ['miss-timber-maniacs-db93d1'],
}

export function isCheckpointComplete(
  id: string,
  completedItems: Record<string, boolean>,
): boolean {
  if (completedItems[id] === true) return true
  const aliases = CHECKPOINT_ALIASES[id]
  return Boolean(aliases?.some(alias => completedItems[alias] === true))
}

const LEGACY_PICKUP_CHECKS: Readonly<Record<string, readonly string[]>> = {
  'route-dp-missile-blind': ['miss-magic-miner-draw-points'],
  'route-dp-missile-blizzara': ['miss-magic-miner-draw-points'],
  'route-fh-fisherman-part-one': ['miss-master-fisherman-s-quest-occult-fan-iii-001ac5'],
  'route-keep-girl-next-door': ['miss-zone-b3ff99'],
}

export function isRoutePickupComplete(
  id: string,
  checkedRoutePickups: Readonly<Record<string, true>>,
  completedItems: Record<string, boolean>,
): boolean {
  if (checkedRoutePickups[id] === true) return true
  const legacyIds = LEGACY_PICKUP_CHECKS[id]
  return Boolean(legacyIds?.some(legacyId => completedItems[legacyId] === true))
}

const RECOVERY_BY_ID: Readonly<Record<string, RecoveryInfo>> = {
  // Late-game second chances to Draw missed GFs (absent in the original Japanese PS1 release)
  'miss-siren-elvoret': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Siren much later (not in the original Japanese release). Drawing her now unlocks Tool-RF and Move-Find early.',
  },
  'ach-siren': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Siren much later if missed on the Dollet tower (not in the original Japanese release).',
  },
  'miss-carbuncle-iguion': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Carbuncle much later if missed in Deling City (not in the original Japanese release).',
  },
  'ach-carbuncle': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Carbuncle much later if missed here (not in the original Japanese release).',
  },
  'miss-leviathan-norg': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Leviathan late in the game if missed during NORG (not in the original Japanese release).',
  },
  'ach-leviathan': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Leviathan late in the game (not in the original Japanese release).',
  },
  'miss-pandemona': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Pandemona late in the game if missed from Fujin (not in the original Japanese release).',
  },
  'miss-pandemona-d391c4': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Pandemona late in the game if missed from Fujin (not in the original Japanese release).',
  },
  'ach-pandemona': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Pandemona late in the game (not in the original Japanese release).',
  },
  'miss-cerberus': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Cerberus late in the game if skipped in Galbadia Garden (not in the original Japanese release).',
  },
  'miss-cerberus-777c57': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Cerberus late in the game if skipped in Galbadia Garden (not in the original Japanese release).',
  },
  'ach-cerberus': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Cerberus late in the game (not in the original Japanese release).',
  },
  'miss-alexander': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Alexander late in the game if missed from Edea (not in the original Japanese release).',
  },
  'miss-alexander-b7a71d': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Alexander late in the game if missed from Edea (not in the original Japanese release).',
  },
  'ach-alexander': {
    status: 'recoverable-disc4',
    badgeLabel: 'Second Chance Later',
    detail: 'You get one more chance to Draw Alexander late in the game (not in the original Japanese release).',
  },
  'miss-eden-5ff6f4': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Draw Eden from Ultima Weapon (Disc 3 or 4) or from Tiamat in Ultimecia’s Castle (Disc 4).',
  },
  'ach-eden': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Draw Eden from Ultima Weapon or from Tiamat in Ultimecia’s Castle on Disc 4.',
  },
  'miss-missed-gfs-80dda9': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Second chances in Ultimecia’s Castle to Draw seven missed Guardian Forces (not in the original Japanese release).',
  },
  'miss-pupu-card-3d7261': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Still reachable on Disc 4 via Ragnarok unless PuPu is defeated or devoured, which permanently locks out the card.',
  },

  // Rare cards recoverable on Disc 4 Ragnarok via CC Group (if CC Group beaten before Disc 3 PONR)
  'card-quezacotl-fh': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Recoverable on Disc 4 Ragnarok if the CC Group quest is finished before Disc 4.',
  },
  'card-pandemona-balamb': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Recoverable from Balamb Hotel Owner after liberation or Disc 4 CC Group.',
  },
  'card-chubby-chocobo-balamb': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Recoverable on Disc 4 Ragnarok via the CC Group if finished before Disc 4.',
  },
  'card-selphie-trabia': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Recoverable on Disc 4 Ragnarok via the CC Group if finished before Disc 4.',
  },
  'card-edea': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Recoverable on Disc 4 Ragnarok via the CC Group if finished before Disc 4.',
  },
  'card-shiva-white-seed-ship': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Shiva Card is recoverable via Disc 4 CC Group, but Zone’s free trade & Rename Card window closes after Disc 3.',
  },
  'card-angelo-white-seed-ship': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Recoverable on Disc 4 Ragnarok via the CC Group if finished before Disc 4.',
  },
  'card-ward-odine': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Recoverable on Disc 4 Ragnarok via the CC Group if finished before Disc 4.',
  },
  'card-alexander-lunar-base': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Piet returns at the Crash Site on Disc 3; also recoverable via Disc 4 CC Group.',
  },
  'card-laguna-lunar-base': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Ellone’s only match is on Lunar Base; recoverable via Disc 4 CC Group if finished before Disc 4.',
  },
  'card-squall-president': {
    status: 'recoverable-disc4',
    badgeLabel: 'Disc 4 Recoverable',
    detail: 'Laguna remains on Ragnarok through Disc 3; also recoverable via Disc 4 CC Group.',
  },

  // Recoverable later before Disc 4 (Esthar Book Store / Ragnarok)
  'miss-weapons-mon-jun-f4d5ce': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Guaranteed from Missile Base fights; also stocked at Esthar Book Store (1,000 Gil) on Disc 3.',
  },
  'miss-weapons-mon-aug-trabia': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Also purchasable at Esthar Book Store (1,000 Gil) before Disc 4.',
  },
  'miss-weapons-mon-jul-training-center': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Also purchasable at Esthar Book Store (1,000 Gil) before Disc 4.',
  },
  'miss-weapons-mon-1st-resistance': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Also purchasable at Esthar Book Store (50,000 Gil, requires Familiar) before Disc 4.',
  },
  'miss-combat-king-004-siege': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Also purchasable at Esthar Book Store (1,000 Gil, requires Familiar) before Disc 4.',
  },
  'miss-combat-king-005-pandora': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Also purchasable at Esthar Book Store (30,000 Gil, requires Familiar) before Disc 4.',
  },
  'miss-laser-cannon-elastoid': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Later farmable from Mobile Type 8 and Lv. 30+ Belhelmel.',
  },
  'miss-rosetta-stone-cheryl': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Retry Cheryl’s Store on any Disc 3 Esthar visit before Mobile Type 8; other Rosetta Stones exist in Ultimecia’s Castle.',
  },
  'miss-lunatic-pandora-first-contact': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Setup-conditional chests can still be collected during the Disc 3 Ragnarok assault on Lunatic Pandora.',
  },
  'miss-timber-pet-nametag-disc2': {
    status: 'recoverable-later',
    badgeLabel: 'Recoverable Later',
    detail: 'Collectible on Disc 2–3 before Disc 4 lockout once the Timber journalist was encouraged on Disc 1.',
  },

  // Permanent — Gone Forever
  'miss-x-atm092-7d4d3a': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Only encounter in the game; destroying X-ATM092 awards 50 AP and a rare stat-ability drop.',
  },
  'miss-battle-meter-magical-lamp-325705': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Must speak to Cid at Balamb Garden Front Gate before boarding the Timber train.',
  },
  'miss-angelo-recover-angelo-reverse-db52fb': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Teaching Recover or Reverse early can get in the way of a rare-item farming trick much later.',
  },
  'miss-girl-next-door-5a6b50': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Unique Timber Maniacs magazine pickup; locked out permanently once Disc 4 seals towns.',
  },
  'miss-pet-nametag-2-21588b': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Encouraging the Timber journalist (“No way”) is Disc 1 only; collect the nametag Disc 2–3 before Disc 4.',
  },
  'miss-location-displayer-7d6b56': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Buy for 5,000 Gil from Caraway’s Mansion guard BEFORE submitting the Tomb ID number.',
  },
  'miss-eyes-on-me-f573ad': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'One-time Winhill pub dialogue with Kiros; permanently missed if you pick “Let’s talk later” first.',
  },
  'miss-pet-nametag-1-b5cf02': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'D-District Prison Floor 2 left cell; prison cannot be re-entered after escaping.',
  },
  'miss-character-report-prison': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Battle Meter upgrade from Floor 10 right-cell card player; D-District Prison is one-way.',
  },
  'miss-top-rank-missile-base': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'One-time Missile Base SeeD evaluation bonus opportunity.',
  },
  'miss-magic-miner-draw-points': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Missile Base Draw Points cannot be revisited after the escape timer finishes.',
  },
  'miss-zell-love-scene-4': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Time-limited Disc 2 Garden Crisis Library event with Zell in the active party.',
  },
  'miss-master-fisherman-s-quest-occult-fan-iii-001ac5': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Must start before Mayor Dobe’s upstairs scene and finish Part 2 before leaving FH.',
  },
  'miss-garden-festival-ammo': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'One-time solo Irvine rehearsal window in Fisherman’s Horizon.',
  },
  'miss-zell-love-scene-6': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'One-time solo Irvine rehearsal window speaking to the Library Girl.',
  },
  'miss-novice-seed-window-4': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Cafeteria Novice SeeD dialogue window closes permanently at the end of Disc 2.',
  },
  'miss-zell-love-scene-7': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Time-limited post-Balamb-liberation Library Committee event.',
  },
  'miss-spd-up-zell-bed': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'One-time pickup after the Balamb port Big Bad Rascal scene.',
  },
  'miss-timber-maniacs-trabia': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Locks out when Disc 4 seals Trabia Garden (needed for 12/12 Timber Maniacs).',
  },
  'miss-zell-love-scene-8': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Time-limited post-Trabia-orphanage Library visit with Zell.',
  },
  'miss-cottage-battle-gardens': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'One-time Battle of the Gardens preparation gift from the Junior Classman.',
  },
  'miss-zell-love-scene-9': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Immediate Disc 3 aftermath Library visit with Zell.',
  },
  'miss-timber-maniacs-edeas-house': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Must be collected before Disc 4 seals world locations.',
  },
  'miss-tutorial-entries-edea-cid': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Talk to Edea & Cid at Edea’s House before leaving to permanently unlock Esthar/Time Compression tutorials.',
  },
  'miss-white-seed-ship-timber-maniacs': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'White SeeD Ship disappears after leaving; permanently locks Timber Maniacs #12/12.',
  },
  'miss-timber-maniacs-db93d1': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'White SeeD Ship Timber Maniacs issue is permanently lost once the ship departs.',
  },
  'miss-zone-b3ff99': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Zone’s Girl Next Door trade on the White SeeD Ship does not return once the ship departs.',
  },
  'miss-occult-fan-iv-esthar': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Must speak to both the Presidential Aide at the Airstation and the Presidential Secretary in the Palace Waiting Room before Lunar Gate; permanently locked once Esthar closes.',
  },
  'miss-occult-fan-iv-ff2beb': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Must speak to both the Presidential Aide at the Airstation and the Presidential Secretary in the Palace Waiting Room before Lunar Gate; permanently locked once Esthar closes.',
  },
  'miss-esthar-call-shop-visits': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Unregistered Esthar storefronts cannot be opened on Disc 4 via Call Shop.',
  },
  'miss-luvluv-g-pandora': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Requires Laguna’s Old Key flag and closes permanently when Disc 4 begins.',
  },
  'miss-power-generator-pandora': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Requires Laguna’s blue-switch excavation flag; Lunatic Pandora closes at Disc 4.',
  },
  'miss-spd-j-scroll-pandora': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Requires Laguna’s tunnel-wall rock flag; Lunatic Pandora closes at Disc 4.',
  },
  'miss-final-pandora-treasures': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Last chance for conditional Lunatic Pandora treasures & Ultima Draw Point before Disc 4.',
  },
  'miss-aerial-exploration-window': {
    status: 'permanent',
    badgeLabel: 'Permanent — Gone Forever',
    detail: 'Last open-world town, CC Group, Queen of Cards, and Call-Shop window before Disc 4 lockout.',
  },
  'miss-end-of-disc-3-d3f342': {
    status: 'permanent',
    badgeLabel: 'Point of No Return',
    detail: 'Crossing Mobile Type 8’s room permanently seals every town, shop storefront, and Disc 3 sidequest.',
  },
}

export function getCheckpointRecoveryInfo(cp: Pick<Checkpoint, 'id' | 'type' | 'recovery'>): RecoveryInfo | null {
  const mapped = RECOVERY_BY_ID[cp.id]
  if (mapped) return mapped
  if (cp.recovery === 'permanent') {
    return {
      status: 'permanent',
      badgeLabel: 'Permanent — Gone Forever',
      detail: 'Permanently missable once its story window closes.',
    }
  }
  if (cp.recovery === 'recoverable-disc4') {
    return {
      status: 'recoverable-disc4',
      badgeLabel: 'Disc 4 Recoverable',
      detail: 'Can be recovered on Disc 4.',
    }
  }
  if (cp.recovery === 'recoverable-later') {
    return {
      status: 'recoverable-later',
      badgeLabel: 'Recoverable Later',
      detail: 'Can be obtained later before the Disc 4 lockout.',
    }
  }
  if (cp.type === 'missable') {
    return {
      status: 'permanent',
      badgeLabel: 'Permanent — Gone Forever',
      detail: 'Time-limited walkthrough missable.',
    }
  }
  return null
}

export function isPermanentMissable(cp: Pick<Checkpoint, 'id' | 'type' | 'recovery'>): boolean {
  if (cp.id === 'miss-end-of-disc-3-d3f342') return true
  const info = getCheckpointRecoveryInfo(cp)
  return info?.status === 'permanent'
}

export function isCheckpointVisibleInPlaystyle(
  cp: Checkpoint,
  playstyle: PlaystyleMode,
): boolean {
  if (playstyle === '100%') return true
  // Hard invariant: NEVER hide permanent missables or Points of No Return in Story / Casual or Platinum!
  if (isPermanentMissable(cp)) return true
  if (playstyle === 'platinum') {
    return cp.type === 'achievement'
  }
  // 'story' mode: story achievements + permanent missables & PONR cutoffs
  return cp.type === 'achievement' && cp.achievementType === 'story'
}

// ─── Inline Route Pickups (Local-Only Checkable Items for True 100%) ──────────

export interface RoutePickupItem {
  id: string
  chapterId: string
  label: string
  category: 'call-shop' | 'shop-buy' | 'draw-point' | 'magazine' | 'event' | 'excavation'
  detail: string
  recovery: RecoveryStatus
  /** Playstyles where this route pickup is required to close its pre-cutoff gate. */
  modes: readonly PlaystyleMode[]
}

export const ROUTE_PICKUPS: readonly RoutePickupItem[] = [
  // Disc 1 — Exam, Balamb, Timber, Excavation, Galbadia & Deling
  {
    id: 'route-magazine-march',
    chapterId: 'd1-the-seed-exam',
    label: 'Confirm Weapons Monthly March (Elvoret reward)',
    category: 'magazine',
    detail: 'Guaranteed post-battle reward from Elvoret atop Dollet Radio Tower.',
    recovery: 'recoverable-later',
    modes: ['100%'],
  },
  {
    id: 'route-novice-seed-1',
    chapterId: 'd1-preparing-for-the-exam',
    label: 'Novice SeeD Candidates Dialogue #1 (Cafeteria)',
    category: 'event',
    detail: 'Speak to the Novice SeeD candidates in Balamb Garden Cafeteria before departing for the SeeD Field Exam.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-magazine-april',
    chapterId: 'd1-after-the-exam',
    label: 'Pick up Weapons Monthly April (Squall’s Dorm Desk)',
    category: 'magazine',
    detail: 'On the desk in Squall’s private Dormitory room the morning after graduation. If missed, it can be bought in a shop later.',
    recovery: 'recoverable-later',
    modes: ['100%'],
  },
  {
    id: 'route-zell-goodbye',
    chapterId: 'd1-the-timber-mission',
    label: 'Zell Love Quest: “Good-bye Pururun” Library Scene',
    category: 'event',
    detail: 'Visit Balamb Garden Library with Zell before boarding the Timber train.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-novice-seed-2',
    chapterId: 'd1-the-timber-mission',
    label: 'Novice SeeD Candidates Dialogue #2 (Before Timber)',
    category: 'event',
    detail: 'Speak to all three Cafeteria candidates again before departing for Timber.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-balamb',
    chapterId: 'd1-after-the-exam',
    label: 'Visit Balamb Town Item Shop',
    category: 'call-shop',
    detail: 'Open Balamb Town’s Item Shop buy menu once in person so you can shop here remotely later.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-shop-timber-pet-pals',
    chapterId: 'd1-the-timber-mission',
    label: 'Buy Pet Pals Vol. 3 (1,000 Gil — Timber Pet Shop)',
    category: 'shop-buy',
    detail: 'Timber Pet Shop beside the station stairs — unlocks Invincible Moon training for Angelo.',
    recovery: 'recoverable-later',
    modes: ['100%'],
  },
  {
    id: 'route-shop-timber-pet-pals-4',
    chapterId: 'd1-the-timber-mission',
    label: 'Buy Pet Pals Vol. 4 (1,000 Gil — Leave Reverse unlearned)',
    category: 'shop-buy',
    detail: 'Buy Vol. 4 at Timber Pet Shop now, but leave Angelo Reverse unlearned so it doesn’t interfere with finding rare items later.',
    recovery: 'recoverable-later',
    modes: ['100%'],
  },
  {
    id: 'route-magazine-timber',
    chapterId: 'd1-the-timber-mission',
    label: 'Pick up Timber Maniacs (Timber Maniacs Newsroom)',
    category: 'magazine',
    detail: 'Inside the Timber Maniacs office newsroom (also check the floor pile for Girl Next Door & hidden Blizzaga point).',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-excavation-lvl',
    chapterId: 'd1-journey-to-galbadia-garden',
    label: 'Laguna Excavation: First Old Key',
    category: 'excavation',
    detail: 'Take the right fork down to the blue area and pick up the first Old Key on the ground to unlock a future item.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-excavation-silence',
    chapterId: 'd1-journey-to-galbadia-garden',
    label: 'Laguna Excavation: Middle Hatch Lever',
    category: 'excavation',
    detail: 'Fiddle with the middle lever at the three hatches to open a future Draw Point.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-excavation-ultima',
    chapterId: 'd1-journey-to-galbadia-garden',
    label: 'Laguna Excavation: Second Old Key',
    category: 'excavation',
    detail: 'Pick up the second Old Key behind the broken barricade on the left to unlock a powerful future Draw Point.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-excavation-phoenix',
    chapterId: 'd1-journey-to-galbadia-garden',
    label: 'Laguna Excavation: Large Hatch',
    category: 'excavation',
    detail: 'Try opening the large hatch past the second Old Key to unlock a future item.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-excavation-generator',
    chapterId: 'd1-journey-to-galbadia-garden',
    label: 'Laguna Excavation: Right Hatch Panel',
    category: 'excavation',
    detail: 'Return to the three hatches and tamper with the right lever to unlock a rare item later.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-excavation-magazine',
    chapterId: 'd1-journey-to-galbadia-garden',
    label: 'Laguna Excavation: Red then Blue Detonator',
    category: 'excavation',
    detail: 'Press the red switch first, then the blue switch to open both walls for later.',
    recovery: 'recoverable-later',
    modes: ['100%'],
  },
  {
    id: 'route-excavation-scroll',
    chapterId: 'd1-journey-to-galbadia-garden',
    label: 'Laguna Excavation: Push Tunnel Boulder',
    category: 'excavation',
    detail: 'Push the large rock on the left wall past the detonator to reveal a hidden pickup later.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-timber-pet',
    chapterId: 'd1-the-timber-mission',
    label: 'Visit Timber Pet Shop',
    category: 'call-shop',
    detail: 'Open Timber Pet Shop’s buy menu once in person so you can shop here remotely later.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-timber',
    chapterId: 'd1-the-timber-mission',
    label: 'Visit Timber Item Shop',
    category: 'call-shop',
    detail: 'Open Timber’s general Item Shop near the Pub screen once in person.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-dollet',
    chapterId: 'd1-dollet-exploration',
    label: 'Visit Dollet Nautilus Item Shop',
    category: 'call-shop',
    detail: 'Open Nautilus’s buy menu on Dollet’s main street once in person so you can shop here remotely later.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-galbadia-haste',
    chapterId: 'd1-galbadia-garden',
    label: 'Draw Point: Galbadia Garden Main Hall (Hidden Haste)',
    category: 'draw-point',
    detail: 'Hidden in the center of Galbadia Garden’s Main Hall (Move-Find). Advances Magic Miner.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-galbadia-life',
    chapterId: 'd1-galbadia-garden',
    label: 'Draw Point: Galbadia Garden Locker Room (Life)',
    category: 'draw-point',
    detail: 'Next to the Trabia exchange student beyond the ice rink.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-deling',
    chapterId: 'd1-deling-city',
    label: 'Visit Deling City Arcade Item Shop',
    category: 'call-shop',
    detail: 'Open the Deling City Shopping Arcade Item Shop buy menu once in person.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-tomb-protect',
    chapterId: 'd1-deling-city',
    label: 'Draw Point: Tomb Exterior (Protect)',
    category: 'draw-point',
    detail: 'Visible Protect Draw Point at the Tomb of the Unknown King entrance.',
    recovery: 'recoverable-disc4',
    modes: ['100%'],
  },
  {
    id: 'route-dp-tomb-float',
    chapterId: 'd1-deling-city',
    label: 'Draw Point: Tomb of the Unknown King (Float)',
    category: 'draw-point',
    detail: 'Float Draw Point inside the Tomb; directly counters Sacred & Minotaur’s ground regeneration.',
    recovery: 'recoverable-disc4',
    modes: ['100%'],
  },
  {
    id: 'route-dp-tomb-cura',
    chapterId: 'd1-deling-city',
    label: 'Draw Point: Tomb of the Unknown King (Hidden Cura)',
    category: 'draw-point',
    detail: 'Hidden Cura Draw Point inside the Tomb (Move-Find).',
    recovery: 'recoverable-disc4',
    modes: ['100%'],
  },
  {
    id: 'route-dp-deling-thundara',
    chapterId: 'd1-deling-city',
    label: 'Draw Point: Deling Parade Path (Thundara)',
    category: 'draw-point',
    detail: 'Thundara Draw Point along the Deling parade / presidential approach.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-magazine-deling',
    chapterId: 'd1-deling-city',
    label: 'Pick up Timber Maniacs (Deling City Hotel)',
    category: 'magazine',
    detail: 'Stay at the Deling Hotel (100 Gil) and collect the Timber Maniacs issue in the room.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-magazine-may',
    chapterId: 'd1-deling-city',
    label: 'Pick up Weapons Monthly May (Rinoa’s Sewer Detour)',
    category: 'magazine',
    detail: 'As Rinoa, drop into the manhole before climbing the crates to collect Weapons Mon May. If missed, it can be bought in a shop later.',
    recovery: 'recoverable-later',
    modes: ['100%'],
  },
  {
    id: 'route-dp-sewer-zombie',
    chapterId: 'd1-deling-city',
    label: 'Draw Point: Deling Sewers (Zombie)',
    category: 'draw-point',
    detail: 'Zombie Draw Point inside Quistis’s Deling City sewer route.',
    recovery: 'permanent',
    modes: ['100%'],
  },

  // Disc 2 — Prison, FH, Mobile Garden, Trabia Garden & Battle of the Gardens
  {
    id: 'route-callshop-man-from-garden',
    chapterId: 'd2-the-escape',
    label: 'Register Man from Garden Shop — Prison Fl. 8 (Call Shop)',
    category: 'call-shop',
    detail: 'Open the Floor 8 cell shop in D-District Prison (also reachable via Joker in Balamb Garden / Disc 4 Ragnarok).',
    recovery: 'recoverable-disc4',
    modes: ['100%'],
  },
  {
    id: 'route-pickup-combat-king-001',
    chapterId: 'd2-the-escape',
    label: 'Pick up Combat King 001 (Prison Floor 1 Right Cell)',
    category: 'magazine',
    detail: 'Teaches Zell Dolphin Blow; recoverable later at Esthar Book Store (1,000 Gil) if skipped.',
    recovery: 'recoverable-later',
    modes: ['100%'],
  },
  {
    id: 'route-prison-str-up',
    chapterId: 'd2-the-escape',
    label: 'Pick up Str Up (Prison Floor 2 Right Cell)',
    category: 'event',
    detail: 'One-time Str Up pickup in D-District Prison Floor 2 right cell before leaving.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-prison-berserk',
    chapterId: 'd2-the-escape',
    label: 'Draw Point: D-District Prison Floor 9 (Berserk)',
    category: 'draw-point',
    detail: 'One-way Berserk Draw Point on Floor 9 right cell.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-prison-thundaga',
    chapterId: 'd2-the-escape',
    label: 'Draw Point: D-District Prison Floor 11 (Hidden Thundaga)',
    category: 'draw-point',
    detail: 'One-way hidden Thundaga Draw Point on Floor 11 right cell (Move-Find).',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-missile-blind',
    chapterId: 'd2-missile-base',
    label: 'Draw Point: Missile Base Landing (Hidden Blind)',
    category: 'draw-point',
    detail: 'Hidden Blind Draw Point on the Missile Base stairs landing (Move-Find; one-way area).',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-missile-blizzara',
    chapterId: 'd2-missile-base',
    label: 'Draw Point: Missile Base Control Room (Blizzara)',
    category: 'draw-point',
    detail: 'Visible Blizzara Draw Point inside the Missile Base control room before setting the timer.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-mug-norg',
    chapterId: 'd2-return-to-balamb-garden',
    label: 'Mug Circlet from NORG (Optional Steal)',
    category: 'event',
    detail: 'Once NORG emerges and Leviathan is drawn, Mug Circlet (Mag+20%) before finishing the fight.',
    recovery: 'recoverable-later',
    modes: ['100%'],
  },
  {
    id: 'route-novice-seed-3',
    chapterId: 'd2-return-to-balamb-garden',
    label: 'Novice SeeD Candidates Dialogue #3 (Before FH)',
    category: 'event',
    detail: 'Speak to all three Cafeteria candidates after the MD Level crisis before reaching Fisherman’s Horizon.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-norg-bio',
    chapterId: 'd2-return-to-balamb-garden',
    label: 'Draw Point: Master Room Basement (Hidden Bio)',
    category: 'draw-point',
    detail: 'Equip Move-Find beside NORG’s remains to reveal the hidden Bio Draw Point.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-fh-fisherman-part-one',
    chapterId: 'd2-fishermans-horizon',
    label: 'Master Fisherman Part 1 & Occult Fan III (Before Mayor Dobe)',
    category: 'event',
    detail: 'Collect Occult Fan III from the Master Fisherman on the crane and finish his pupil’s dialogue before going upstairs in Mayor Dobe’s house.',
    recovery: 'permanent',
    modes: ['story', 'platinum', '100%'],
  },
  {
    id: 'route-dp-fh-ultima',
    chapterId: 'd2-fishermans-horizon',
    label: 'Draw Point: Mayor Dobe’s House Upstairs (One-Time Hidden Ultima)',
    category: 'draw-point',
    detail: 'Equip Move-Find on the right side of Mayor Dobe’s upstairs room for the earliest Ultima Draw Point (does not refill).',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-magazine-fh-inn',
    chapterId: 'd2-fishermans-horizon',
    label: 'Pick up Timber Maniacs #7 (FH Inn Upstairs)',
    category: 'magazine',
    detail: 'Upstairs room inside the FH Item Shop / Inn building.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-magazine-fh-workshop',
    chapterId: 'd2-fishermans-horizon',
    label: 'Pick up Timber Maniacs #8 (Grease Monkey’s Workshop)',
    category: 'magazine',
    detail: 'Inside Grease Monkey’s house up the ramp in Fisherman’s Horizon.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-fh',
    chapterId: 'd2-fishermans-horizon',
    label: 'Register Fisherman’s Horizon Item Shop (Call Shop)',
    category: 'call-shop',
    detail: 'Open the Item Shop / Inn counter on FH’s main drag in person before Disc 4 seals towns.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-winhill',
    chapterId: 'd2-exploring-the-world',
    label: 'Register Winhill Item Shop (Call Shop)',
    category: 'call-shop',
    detail: 'Visit Winhill’s local Item Shop once Balamb Garden is mobile.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-trabia-garden-thundaga',
    chapterId: 'd2-trabia-garden',
    label: 'Draw Point: Trabia Garden Fountain (Thundaga)',
    category: 'draw-point',
    detail: 'Reusable Thundaga Draw Point at the gargoyle fountain (also anchors Weapons Mon Aug 5 steps south).',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-galbadia-aura',
    chapterId: 'd2-battle-of-the-gardens',
    label: 'Draw Point: Battle of the Gardens Trees (Hidden Aura)',
    category: 'draw-point',
    detail: 'Use Move-Find among the trees right after Squall’s ring scene before entering Galbadia Garden.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-galbadia-protect',
    chapterId: 'd2-battle-of-the-gardens',
    label: 'Draw Point: Galbadia Garden Ice Rink Goal (Hidden Protect)',
    category: 'draw-point',
    detail: 'With Move-Find equipped while crossing the hockey rink after Card Key 1, check the goal mouth for the hidden Protect point.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-galbadia-shell',
    chapterId: 'd2-battle-of-the-gardens',
    label: 'Draw Point: Galbadia Garden Lower Level (Hidden Shell)',
    category: 'draw-point',
    detail: 'After jumping down from the upper hallway inside Galbadia Garden, use Move-Find for the hidden Shell point.',
    recovery: 'permanent',
    modes: ['100%'],
  },

  // Disc 3 — Aftermath, White SeeD Ship, Trabia Canyon, Esthar 4 Storefronts, Tears' Point & Audit
  {
    id: 'route-novice-seed-5',
    chapterId: 'd3-the-aftermath',
    label: 'Novice SeeD Candidates Dialogue #5 (Before Trabia Canyon)',
    category: 'event',
    detail: 'Final pre-payoff Cafeteria check with the Novice SeeD candidates before the Trabia Canyon sequence.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-keep-girl-next-door',
    chapterId: 'd3-picking-up-the-trail',
    label: 'Zone Decision: Keep Unique Girl Next Door Magazine',
    category: 'event',
    detail: 'Shiva Card & Rename Card have alternate sources; keep Girl Next Door on a True 100% inventory file.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-white-seed-holy',
    chapterId: 'd3-picking-up-the-trail',
    label: 'Draw Point: White SeeD Ship Cabin (Holy)',
    category: 'draw-point',
    detail: 'Draw Holy inside the White SeeD Ship cabin before finishing the leader’s conversation (ship leaves permanently).',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-trabia-canyon-thundaga',
    chapterId: 'd3-trabia-canyon',
    label: 'Draw Point: Trabia Canyon (Thundaga)',
    category: 'draw-point',
    detail: 'Trabia Canyon Draw Point (area also remains reachable on Disc 4 via Ragnarok).',
    recovery: 'recoverable-disc4',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-rinrin',
    chapterId: 'd3-esthar',
    label: 'Register Rinrin’s Store — Esthar Pet Shop (Call Shop)',
    category: 'call-shop',
    detail: 'Open the actual storefront in Esthar Shopping Mall (Pet Pals Vol. 5/6 & Familiar stat rings).',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-cloud',
    chapterId: 'd3-esthar',
    label: 'Register Cloud’s Shop — Esthar Shop (Call Shop)',
    category: 'call-shop',
    detail: 'Open Cloud’s Shop in Esthar Mall (high-tier ammo including Familiar Fast/Demolition Ammo).',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-johnny',
    chapterId: 'd3-esthar',
    label: 'Register Johnny’s Shop — Esthar Shop!!! (Call Shop)',
    category: 'call-shop',
    detail: 'Retry closed door messages until Johnny’s Shop actually opens (Familiar X-Potion/Mega-Potion/Mega Phoenix/Elixir).',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-callshop-karen',
    chapterId: 'd3-esthar',
    label: 'Register Karen’s Store — Esthar Book Store (Call Shop)',
    category: 'call-shop',
    detail: 'Open Esthar Book Store in person for Weapons Monthly, Combat King 001–005 & Occult Fan I–II.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-shop-esthar-pet-pals-56',
    chapterId: 'd3-esthar',
    label: 'Buy Pet Pals Vol. 5 & Vol. 6 (1,000 Gil each at Rinrin’s)',
    category: 'shop-buy',
    detail: 'Vol. 5 teaches Angelo Search (rare item farming); Vol. 6 teaches Wishing Star.',
    recovery: 'permanent',
    modes: ['100%'],
  },
  {
    id: 'route-dp-tears-point-life',
    chapterId: 'd3-esthar',
    label: 'Draw Point: Tears’ Point (Life)',
    category: 'draw-point',
    detail: 'Life Draw Point before the statue at Tears’ Point (area remains accessible on Disc 4 via Ragnarok).',
    recovery: 'recoverable-disc4',
    modes: ['100%'],
  },
  {
    id: 'route-dp-tears-point-reflect',
    chapterId: 'd3-esthar',
    label: 'Draw Point: Tears’ Point (Reflect)',
    category: 'draw-point',
    detail: 'Reflect Draw Point beside the statue at Tears’ Point (remains accessible on Disc 4; grab Solomon Ring here too).',
    recovery: 'recoverable-disc4',
    modes: ['100%'],
  },
  {
    id: 'route-audit-callshop-disc3',
    chapterId: 'd3-the-final-mission',
    label: 'Check shops and magazines before Mobile Type 8',
    category: 'call-shop',
    detail: 'Confirm Timber Pet Shop & all 4 Esthar shops appear in Call Shop and buy any missing Familiar magazines/scrolls before Disc 4 town lockout.',
    recovery: 'permanent',
    modes: ['100%'],
  },
]

export const ROUTE_PICKUP_BY_ID: ReadonlyMap<string, RoutePickupItem> = new Map(
  ROUTE_PICKUPS.map(item => [item.id, item]),
)

// ─── Inline Shop & Call-Shop Registration Disclosures ─────────────────────────

export interface RecommendedShopBuy {
  item: string
  price: string
  note: string
  familiar?: boolean
  recovery?: RecoveryStatus
}

export interface InlineShopStop {
  id: string
  chapterId: string
  afterParagraph: number
  title: string
  location: string
  shopIds: readonly string[]
  callShopNote: string
  recommendedBuys: readonly RecommendedShopBuy[]
  routePickupIds: readonly string[]
  linkedCheckpointIds?: readonly string[]
  warning?: string
}

export const INLINE_SHOP_STOPS: readonly InlineShopStop[] = [
  {
    id: 'shop-stop-balamb-grad',
    chapterId: 'd1-after-the-exam',
    afterParagraph: 3,
    title: 'Balamb Town Item Shop & Junk Shop',
    location: 'Balamb Town — West of Dincht House',
    shopIds: ['shop-item-shops'],
    callShopNote: 'Open the Item Shop’s buy menu once in person so you can shop here from the menu later.',
    recommendedBuys: [
      { item: 'Phoenix Down / Soft / Antidote', price: '100–500 Gil', note: 'Buy only the healing items you need for the Training Center and Timber.' },
      { item: 'Weapon Remodel (Junk Shop)', price: '100–400 Gil', note: 'Upgrade any weapon you have materials for to earn the Handyman achievement.' },
    ],
    routePickupIds: ['route-callshop-balamb'],
    linkedCheckpointIds: ['ach-handyman'],
  },
  {
    id: 'shop-stop-timber-pet',
    chapterId: 'd1-the-timber-mission',
    afterParagraph: 16,
    title: 'Timber Pet Shop & Town Item Shop — Pet Pals Vol. 3 & 4',
    location: 'Timber — Beside Station Stairs & Pub Screen',
    shopIds: ['shop-timber-pet-shop', 'shop-item-shops'],
    callShopNote: 'Open both the Timber Pet Shop and general Item Shop buy menus in person so you can shop from them remotely later.',
    recommendedBuys: [
      { item: 'Pet Pals Vol. 3', price: '1,000 Gil', note: 'Unlocks Invincible Moon training for Angelo.', recovery: 'recoverable-later' },
      { item: 'Pet Pals Vol. 4', price: '1,000 Gil', note: 'Unlocks Angelo Reverse — buy it, but leave the trick unlearned for now.', recovery: 'recoverable-later' },
      { item: 'Magic / GF / Draw / Item Scrolls', price: '5,000 Gil each', note: 'Optional GF command scrolls; save your Gil unless you need to re-teach a command.' },
      { item: 'HP / Str / Vit / Mag / Spr-J Scrolls', price: '10,000 Gil each', note: 'Unlocked once Tonberry learns Familiar; great for filling GF junction gaps.', familiar: true },
    ],
    routePickupIds: ['route-shop-timber-pet-pals', 'route-shop-timber-pet-pals-4', 'route-callshop-timber-pet', 'route-callshop-timber'],
    linkedCheckpointIds: ['miss-angelo-recover-angelo-reverse-db52fb'],
    warning: 'Buy Pet Pals Vol. 4 now, but leave Angelo Recover and Angelo Reverse unlearned. It makes finding rare items much easier later.',
  },
  {
    id: 'shop-stop-dollet-nautilus',
    chapterId: 'd1-dollet-exploration',
    afterParagraph: 15,
    title: 'Dollet Nautilus Item & Junk Shop',
    location: 'Dollet — Main Street (Nautilus)',
    shopIds: ['shop-item-shops'],
    callShopNote: 'Open the Item Shop’s buy menu once in person so you can shop here from the menu later.',
    recommendedBuys: [
      { item: 'Tent / Remedy', price: '1,000 Gil', note: 'Optional restock before East Academy Station and Galbadia.' },
      { item: 'Junk Shop Remodel', price: 'Varies', note: 'Good stop if you collected Adamantoise or Roshfall Forest weapon materials.' },
    ],
    routePickupIds: ['route-callshop-dollet'],
  },
  {
    id: 'shop-stop-deling-arcade',
    chapterId: 'd1-deling-city',
    afterParagraph: 4,
    title: 'Deling City Arcade & Mansion Guard — Location Displayer (5,000 Gil)',
    location: 'Deling City Shopping Arcade & Caraway’s Mansion Gate',
    shopIds: ['shop-item-shops'],
    callShopNote: 'Open the Arcade Item Shop buy menu once for later, and check the Junk Shop for Squall or Selphie upgrades.',
    recommendedBuys: [
      { item: 'Location Displayer (Mansion Guard)', price: '5,000 Gil', note: 'MANDATORY ONE-TIME BUY before handing the Tomb ID number to the guard!', recovery: 'permanent' },
      { item: 'Normal / Shotgun Ammo', price: '20–40 Gil', note: 'Cheap ammo top-off for Irvine before the assassination sequence.' },
    ],
    routePickupIds: ['route-callshop-deling'],
    linkedCheckpointIds: ['miss-location-displayer-7d6b56'],
    warning: 'Handing over the Tomb ID number permanently locks out the 5,000 Gil Location Displayer purchase.',
  },
  {
    id: 'shop-stop-prison-fl8',
    chapterId: 'd2-the-escape',
    afterParagraph: 6,
    title: 'D-District Prison Floor 8 (Man from Garden) & Floor 1 Magazine',
    location: 'D-District Prison — Floor 8 Cell & Floor 1 Right Cell',
    shopIds: ['shop-item-shops'],
    callShopNote: 'Floor 8 is the “Man from Garden” Call-Shop storefront (1 of the 12 Call Shops; also accessible via Joker in Balamb Garden and Disc 4 Ragnarok).',
    recommendedBuys: [
      { item: 'Phoenix Down / Hi-Potion / Soft', price: '100–500 Gil', note: 'Emergency stock before the Floor 13 Torture Room & escape fights.' },
      { item: 'Combat King 001 (Floor 1 Right Cell)', price: 'Free Pickup', note: 'Unlocks Zell’s Dolphin Blow Limit Break (recoverable at Esthar Book Store for 1,000 Gil).', recovery: 'recoverable-later' },
    ],
    routePickupIds: ['route-callshop-man-from-garden', 'route-pickup-combat-king-001'],
  },
  {
    id: 'shop-stop-fh-town',
    chapterId: 'd2-fishermans-horizon',
    afterParagraph: 2,
    title: 'Fisherman’s Horizon Item Shop & Dock Junk Shop (Call-Shop Stop)',
    location: 'Fisherman’s Horizon — Main Drag Inn/Shop & Docks',
    shopIds: ['shop-item-shops'],
    callShopNote: 'Open FH’s Item Shop on the main drag in person to register FH Shop for Call Shop before leaving for Garden.',
    recommendedBuys: [
      { item: 'Tents / Remedies / Ammo', price: '20–1,000 Gil', note: 'Standard restock before the BGH251F2 rematch; Junk Shop sits beside the dock Shell Draw Point.' },
    ],
    routePickupIds: ['route-callshop-fh'],
  },
  {
    id: 'shop-stop-mobile-garden-audit',
    chapterId: 'd2-exploring-the-world',
    afterParagraph: 8,
    title: 'Winhill and Other Town Shops',
    location: 'Winhill · Balamb · Timber · Dollet · Deling · FH',
    shopIds: ['shop-item-shops', 'shop-timber-pet-shop'],
    callShopNote: 'Call Shop tracks all 12 individual VISITED storefronts, not generic stock tables. Open Winhill’s local Item Shop in person during the Vase Quest visit.',
    recommendedBuys: [
      { item: 'Timber Pet Shop Scrolls (with Familiar)', price: '10,000 Gil', note: 'Once Tonberry learns Familiar, HP/Str/Vit/Mag/Spr-J Scrolls unlock at Timber Pet Shop.', familiar: true },
      { item: 'Tents (for Curaga via L Mag-RF)', price: '1,000 Gil', note: '1× Tent refines into 10× Curaga with Siren’s L Mag-RF for massive HP junctions.' },
    ],
    routePickupIds: ['route-callshop-winhill'],
  },
  {
    id: 'shop-stop-esthar-mall',
    chapterId: 'd3-esthar',
    afterParagraph: 5,
    title: 'Esthar Shopping Mall — 4 Call-Shop Storefronts & Familiar Buys',
    location: 'Esthar City — Shopping Mall (Rinrin · Cloud · Johnny · Karen)',
    shopIds: ['shop-esthar-shop', 'shop-esthar-pet-shop', 'shop-esthar-book-store', 'shop-esthar-shop-johnny-s'],
    callShopNote: 'ONLY Rinrin’s (Pet Shop), Cloud’s (Esthar Shop), Johnny’s (Esthar Shop!!!), and Karen’s (Book Store) register for Call Shop — Don Juan’s and Cheryl’s never register! Retry closed stores until the actual buy menu opens.',
    recommendedBuys: [
      { item: 'Pet Pals Vol. 5 & Vol. 6 (Rinrin’s)', price: '1,000 Gil each', note: 'Teaches Angelo Search (Vol. 5) & Wishing Star (Vol. 6).', recovery: 'permanent' },
      { item: 'Giant’s Ring / Power Wrist / Force Armlet / Hypno Crown (Rinrin’s)', price: '20,000 Gil each', note: 'Teach HP/Str/Mag/Spr+40% or refine into +60% items.', familiar: true },
      { item: 'Missed Weapons Monthly / Combat King 001–003 (Karen’s)', price: '1,000 Gil each', note: 'Catch-up issues for missed magazines before Disc 4.' },
      { item: 'Weapons Mon 1st · Combat King 004 & 005 · Occult Fan I & II (Karen’s)', price: '1,000–50,000 Gil', note: 'Weapons Mon 1st (50,000), CK 004 (1,000), CK 005 (30,000), Occult Fan I/II (35,000 each).', familiar: true },
      { item: 'Cottage · X-Potion · Mega-Potion · Mega Phoenix · Elixir (Johnny’s)', price: '1,800–50,000 Gil', note: 'Cottage 1,800, X-Potion 5k, Mega-Potion 10k, Mega Phoenix 10k, Elixir 50k. Open Johnny’s once in person!', familiar: true },
      { item: 'Cheryl’s Store Gift Loop (Not a Call Shop)', price: 'Free Gift', note: 'Retry Cheryl’s Store for the rare Rosetta Stone gift (check inventory silently; never registers in Call Shop).' },
    ],
    routePickupIds: [
      'route-callshop-rinrin',
      'route-callshop-cloud',
      'route-callshop-johnny',
      'route-callshop-karen',
      'route-shop-esthar-pet-pals-56',
    ],
    linkedCheckpointIds: ['miss-esthar-call-shop-visits', 'miss-rosetta-stone-cheryl'],
    warning: 'Closed-door messages and free gifts do NOT register a shop for Call Shop. Keep entering Johnny’s and the other 3 storefronts until each buy menu opens.',
  },
  {
    id: 'shop-stop-disc3-final-audit',
    chapterId: 'd3-the-final-mission',
    afterParagraph: 5,
    title: 'Last Check for Shops and Magazines',
    location: 'Ragnarok / World Map — Last Window Before Disc 4 Lockout',
    shopIds: ['shop-esthar-book-store', 'shop-esthar-pet-shop', 'shop-esthar-shop-johnny-s'],
    callShopNote: 'After crossing Mobile Type 8’s room, ALL towns seal permanently. Verify Timber Pet Shop + all 4 Esthar storefronts appear in Call Shop before advancing.',
    recommendedBuys: [
      { item: 'Esthar Book Store Familiar Issues', price: '1,000–50,000 Gil', note: 'Confirm Weapons Mon 1st, Combat King 004/005, and Occult Fan I/II are owned or Karen’s is registered.', familiar: true },
      { item: 'Cottages / Tents / Fast & Demolition Ammo', price: '100–1,800 Gil', note: 'Stock endgame ammo and Megalixir/Mega Phoenix prep before Disc 4.' },
    ],
    routePickupIds: ['route-audit-callshop-disc3'],
    linkedCheckpointIds: ['miss-end-of-disc-3-d3f342'],
  },
  {
    id: 'shop-stop-disc4-ragnarok-limit',
    chapterId: 'd4-final-preparations',
    afterParagraph: 1,
    title: 'Disc 4 Ragnarok Call-Shop Recovery Limits',
    location: 'Ragnarok (Time Compression Portal) — Joker & Call Shop Only',
    shopIds: ['shop-item-shops'],
    callShopNote: 'Call Shop recovery on Disc 4 is PARTIAL — it only accesses storefronts visited in person on Discs 1–3. Unregistered Esthar shops cannot be recovered here.',
    recommendedBuys: [
      { item: 'Call Shop (Registered Esthar / Timber Stores)', price: 'Standard + Haggle', note: 'Use Tonberry’s Call Shop + Haggle for Familiar scrolls, rings, and Johnny’s recovery items.' },
      { item: 'Joker on Ragnarok', price: 'Standard', note: 'Sells basic shop stock even if you skipped registrations, but cannot replace Esthar Book Store or Johnny’s.' },
    ],
    routePickupIds: [],
    warning: 'If an Esthar storefront was never opened in person before Mobile Type 8 on Disc 3, it is permanently absent from Call Shop on Disc 4.',
  },
]

// ─── Inline Draw Point & Magazine Callouts ────────────────────────────────────

export interface InlineDrawPointGroup {
  id: string
  chapterId: string
  afterParagraph: number
  title: string
  points: ReadonlyArray<{
    routePickupId: string
    location: string
    spell: string
    hidden: boolean
    recovery: RecoveryStatus
    magicMiner: boolean
    note?: string
  }>
}

export const INLINE_DRAW_POINTS: readonly InlineDrawPointGroup[] = [
  {
    id: 'dp-group-galbadia',
    chapterId: 'd1-galbadia-garden',
    afterParagraph: 3,
    title: 'Galbadia Garden Draw Points (Magic Miner)',
    points: [
      {
        routePickupId: 'route-dp-galbadia-haste',
        location: 'Main Hall Center',
        spell: 'Haste',
        hidden: true,
        recovery: 'permanent',
        magicMiner: true,
        note: 'Equip Siren’s Move-Find to reveal before leaving for Deling City.',
      },
      {
        routePickupId: 'route-dp-galbadia-life',
        location: 'Locker Room (past Ice Rink)',
        spell: 'Life',
        hidden: false,
        recovery: 'permanent',
        magicMiner: true,
        note: 'Right beside the Trabia exchange student.',
      },
    ],
  },
  {
    id: 'dp-group-deling-tomb',
    chapterId: 'd1-deling-city',
    afterParagraph: 7,
    title: 'Tomb of the Unknown King Draw Points',
    points: [
      {
        routePickupId: 'route-dp-tomb-protect',
        location: 'Tomb Exterior',
        spell: 'Protect',
        hidden: false,
        recovery: 'recoverable-disc4',
        magicMiner: true,
      },
      {
        routePickupId: 'route-dp-tomb-float',
        location: 'Tomb Interior',
        spell: 'Float',
        hidden: false,
        recovery: 'recoverable-disc4',
        magicMiner: true,
        note: 'Cast Float on Sacred & Minotaur to stop their ground regeneration.',
      },
      {
        routePickupId: 'route-dp-tomb-cura',
        location: 'Tomb Interior',
        spell: 'Cura',
        hidden: true,
        recovery: 'recoverable-disc4',
        magicMiner: true,
        note: 'Requires Move-Find.',
      },
    ],
  },
  {
    id: 'dp-group-deling-parade',
    chapterId: 'd1-deling-city',
    afterParagraph: 24,
    title: 'Deling Parade Approach Draw Point',
    points: [
      {
        routePickupId: 'route-dp-deling-thundara',
        location: 'Parade Path (Caraway Arch to Palace)',
        spell: 'Thundara',
        hidden: false,
        recovery: 'permanent',
        magicMiner: true,
      },
    ],
  },
  {
    id: 'dp-group-deling-sewer',
    chapterId: 'd1-deling-city',
    afterParagraph: 36,
    title: 'Deling Sewers Draw Point',
    points: [
      {
        routePickupId: 'route-dp-sewer-zombie',
        location: 'Deling Sewers (Water-Wheel Crossback)',
        spell: 'Zombie',
        hidden: false,
        recovery: 'permanent',
        magicMiner: true,
      },
    ],
  },
  {
    id: 'dp-group-trabia-garden',
    chapterId: 'd2-trabia-garden',
    afterParagraph: 1,
    title: 'Trabia Garden Fountain Draw Point',
    points: [
      {
        routePickupId: 'route-dp-trabia-garden-thundaga',
        location: 'Gargoyle Fountain',
        spell: 'Thundaga',
        hidden: false,
        recovery: 'permanent',
        magicMiner: true,
        note: 'Stand here, walk 5 steps south, and examine the ground for Weapons Mon Aug.',
      },
    ],
  },
  {
    id: 'dp-group-battle-gardens',
    chapterId: 'd2-battle-of-the-gardens',
    afterParagraph: 8,
    title: 'Battle of the Gardens Hidden Draw Points (Move-Find)',
    points: [
      {
        routePickupId: 'route-dp-galbadia-aura',
        location: 'Trees Outside Galbadia Garden (after ring scene)',
        spell: 'Aura',
        hidden: true,
        recovery: 'permanent',
        magicMiner: true,
        note: 'Equip Move-Find right after Squall lands and check among the trees.',
      },
      {
        routePickupId: 'route-dp-galbadia-protect',
        location: 'Galbadia Garden Hockey Rink Goal Mouth (between Key 1 & Key 2)',
        spell: 'Protect',
        hidden: true,
        recovery: 'permanent',
        magicMiner: true,
        note: 'Also grab Entrance Hall hidden Haste and Locker Room Life if skipped on Disc 1 (5 total field Draw Points).',
      },
      {
        routePickupId: 'route-dp-galbadia-shell',
        location: 'Galbadia Garden Lower Level (after jump-down)',
        spell: 'Shell',
        hidden: true,
        recovery: 'permanent',
        magicMiner: true,
        note: 'Equip Move-Find on the lower level before entering Cerberus’s Main Hall.',
      },
    ],
  },
  {
    id: 'dp-group-trabia-canyon',
    chapterId: 'd3-trabia-canyon',
    afterParagraph: 2,
    title: 'Trabia Canyon Draw Point (Magic Miner)',
    points: [
      {
        routePickupId: 'route-dp-trabia-canyon-thundaga',
        location: 'Trabia Canyon',
        spell: 'Thundaga',
        hidden: false,
        recovery: 'recoverable-disc4',
        magicMiner: true,
        note: 'Trabia Canyon remains accessible via Ragnarok on Disc 4.',
      },
    ],
  },
  {
    id: 'dp-group-esthar-tears',
    chapterId: 'd3-esthar',
    afterParagraph: 10,
    title: 'Tears’ Point Draw Points & Solomon Ring',
    points: [
      {
        routePickupId: 'route-dp-tears-point-life',
        location: 'Tears’ Point Approach (before statue)',
        spell: 'Life',
        hidden: false,
        recovery: 'recoverable-disc4',
        magicMiner: true,
      },
      {
        routePickupId: 'route-dp-tears-point-reflect',
        location: 'Tears’ Point Statue Plaza',
        spell: 'Reflect',
        hidden: false,
        recovery: 'recoverable-disc4',
        magicMiner: true,
        note: 'Grab Solomon Ring from the statue’s feet on the same trip for Doomtrain (Tears’ Point stays open on Disc 4).',
      },
    ],
  },
]

// ─── Inline Regional Triple Triad Rule Callouts ───────────────────────────────

export interface InlineCardRuleCallout {
  id: string
  chapterId: string
  afterParagraph: number
  region: string
  startingRules: string
  actionBeforeFirstGame: string
  queenNote: string
}

export const INLINE_CARD_RULES: readonly InlineCardRuleCallout[] = [
  {
    id: 'card-rule-dollet',
    chapterId: 'd1-dollet-exploration',
    afterParagraph: 4,
    region: 'Dollet',
    startingRules: 'Random · Elemental',
    actionBeforeFirstGame: 'Arrive carrying Galbadia rules with Open spread from Watts. Save at Dollet Hotel, mix rules, and reset until Random is abolished before playing for Siren or Queen losses.',
    queenNote: 'Queen of Cards waits upstairs in Dollet Pub if sent from Balamb; after winning Sacred in Deling’s Tomb, lose Sacred to her here and reload unless she heads to Balamb.',
  },
  {
    id: 'card-rule-deling',
    chapterId: 'd1-deling-city',
    afterParagraph: 20,
    region: 'Galbadia / Timber / Deling',
    startingRules: 'Same',
    actionBeforeFirstGame: 'Keep Open active and avoid mixing Random from Dollet. Cleanest regional ruleset for early card farming.',
    queenNote: 'After beating Sacred & Minotaur, you can detour to Dollet for the Sacred Card Queen step before entering Caraway’s Mansion.',
  },
  {
    id: 'card-rule-fh',
    chapterId: 'd2-fishermans-horizon',
    afterParagraph: 3,
    region: 'Fisherman’s Horizon',
    startingRules: 'Elemental · Sudden Death',
    actionBeforeFirstGame: 'Save before challenging Mayor Dobe for the Quezacotl Card — Sudden Death can drag ties into risky hand swaps. Decline rule mixing if carrying unwanted rules.',
    queenNote: 'Keep Trade Rule on One or Diff; avoid Direct.',
  },
  {
    id: 'card-rule-trabia',
    chapterId: 'd2-trabia-garden',
    afterParagraph: 7,
    region: 'Trabia',
    startingRules: 'Random · Plus',
    actionBeforeFirstGame: 'Carry clean Galbadia or FH rules here (or use the Galbadia Garden exchange student earlier) to abolish Random & Plus before challenging Selphie’s friend for the Selphie Card.',
    queenNote: 'Do not send the Queen to Trabia unless Random is already abolished.',
  },
  {
    id: 'card-rule-esthar',
    chapterId: 'd3-esthar',
    afterParagraph: 0,
    region: 'Esthar',
    startingRules: 'Elemental · Same Wall',
    actionBeforeFirstGame: 'Save at Esthar’s Save/Heal point before challenging Dr. Odine for the Ward Card; refuse rule mixing if carrying Random or Plus.',
    queenNote: 'Lunar Gate & Lunar Base use ALL SEVEN rules (Open, Same, Plus, Random, Sudden Death, Same Wall, Elemental) — prep before boarding.',
  },
  {
    id: 'card-rule-disc3-queen',
    chapterId: 'd3-back-on-earth',
    afterParagraph: 5,
    region: 'Disc 3 World & Lunar Cleanup',
    startingRules: 'Lunar: All 7 Rules · Centra: Same · Plus · Random',
    actionBeforeFirstGame: 'Finish the CC Group quest in Balamb Garden BEFORE Mobile Type 8: normal CC members recover rare cards not made by the Queen on Disc 4 Ragnarok, Left Diamond recovers cards made by the Queen too, and neither recovers PuPu.',
    queenNote: 'Settle the Queen’s creation chain plus her final associated region and personal trade rule before Mobile Type 8 (both lock on Disc 4; Lunar + All is the broadest common-card setup via King, while Shumi/Trabia Diff is optional).',
  },
]

// ─── Compact Mid-Combat Boss Quick-Cards ──────────────────────────────────────

export interface BossQuickCardMeta {
  mustDraw?: readonly string[]
  mustMugOrDrop?: readonly string[]
  strategy?: string
  killMoveWarning: readonly string[]
  recovery?: RecoveryStatus
  recoveryNote?: string
}

export interface BossQuickCardData {
  enemyId: string
  bossName: string
  weakness: readonly string[]
  immuneOrAbsorb: readonly string[]
  mustDraw: readonly string[]
  mustMugOrDrop: readonly string[]
  strategy: string
  killMoveWarning: readonly string[]
  recovery: RecoveryStatus | null
  recoveryNote?: string
}

export const BOSS_QUICK_CARD_META: Readonly<Record<string, BossQuickCardMeta>> = {
  'enemy-ifrit': {
    mustDraw: ['Fire', 'Cure', 'Scan'],
    mustMugOrDrop: ['Ifrit Card (guaranteed victory reward)'],
    strategy: 'Fixed Lv. 6. Blast with Shiva / Blizzard; leave the Fire Cavern with the timer as close to 0:00 as safely possible for bonus SeeD points.',
    killMoveWarning: ['Jump Punch & Fire on single target — keep HP topped off if running a low-timer clear.'],
  },
  'enemy-elvoret': {
    mustDraw: ['GF Siren (MUST DRAW)', 'Double', 'Thunder', 'Cure'],
    mustMugOrDrop: ['Guaranteed Weapons Monthly March', 'Drop 3–6× G-Returner'],
    strategy: 'Draw Siren on turn 1 before dealing damage, then stock Double for strong early junctions.',
    killMoveWarning: ['Storm Breath hits the entire party for heavy non-elemental damage — heal right away.'],
    recovery: 'recoverable-disc4',
    recoveryNote: 'You get one more chance to Draw Siren much later if missed here (not in the original Japanese release).',
  },
  'enemy-x-atm092': {
    mustDraw: ['Protect', 'Cure'],
    mustMugOrDrop: ['Destruction drop: Power Wrist / Orihalcon / Hypno Crown / Force Armlet (+50 AP)'],
    strategy: 'First fight is scripted — knock down once and flee. On the bridge/road rematches, hammer with Thunder/Quezacotl and Squall Limit Breaks to destroy it permanently.',
    killMoveWarning: ['Ray-Bomb & Clash deal heavy party damage; watch the 30-minute Dollet evacuation timer.'],
    recovery: 'permanent',
    recoveryNote: 'Destroying X-ATM092 is a one-time Disc 1 encounter (+50 AP & +40% GF stat item).',
  },
  'enemy-diablos': {
    mustDraw: ['Demi (Draw-Cast back at Diablos!)', 'Curaga / Holy (Lv. 30+)'],
    mustMugOrDrop: ['Diablos GF & Diablos Card (victory)'],
    strategy: 'Inflict Blind immediately to shut down physical attacks; Draw-Cast Demi to chunk HP fast, then finish with Limit Breaks.',
    killMoveWarning: ['Gravija drops everyone to critical HP (cannot kill by itself) — keep Blind up so follow-up hits miss!'],
    recovery: 'permanent',
    recoveryNote: 'Lamp itself is permanent if missed from Cid before Timber; once owned, Diablos can be fought anytime.',
  },
  'enemy-gerogero': {
    mustDraw: ['Esuna', 'Double', 'Berserk', 'Zombie'],
    mustMugOrDrop: ['Mug 2× Phoenix Down', 'Drop 8× Zombie Powder'],
    strategy: 'Gerogero is undead. An Elixir or X-Potion defeats it immediately. A Phoenix Down has a 25% chance to do the same.',
    killMoveWarning: ['Acid & Disintegration inflict multiple status ailments (Blind, Silence, Poison, Sleep, Slow, Darkness) if prolonged.'],
  },
  'enemy-sacred': {
    mustDraw: ['Life', 'Shell', 'Protect'],
    mustMugOrDrop: ['Brothers GF, Sacred Card & Minotaur Card (chamber 2 rematch)'],
    strategy: 'Cast Float on Sacred immediately to stop its continuous Earth HP regeneration; exploit Wind/Poison.',
    killMoveWarning: ['Mad Cow Special (rematch with Minotaur) deals heavy party Earth damage — junction Earth defense or Float.'],
  },
  'enemy-minotaur': {
    mustDraw: ['Double', 'Shell', 'Protect'],
    mustMugOrDrop: ['Brothers GF, Sacred Card & Minotaur Card'],
    strategy: 'Cast Float on BOTH Sacred and Minotaur to shut off ground regen; attack with Wind or Poison.',
    killMoveWarning: ['Mad Cow Special hits the whole party with Earth damage while Sacred is alive.'],
  },
  'enemy-iguion': {
    mustDraw: ['GF Carbuncle (MUST DRAW)', 'Break'],
    mustMugOrDrop: ['Mug 6× G-Returner'],
    strategy: 'Both Iguions start under Reflect — draw Carbuncle on turn 1, then hit with physicals, Earth/Holy Elem-Atk, or Brothers.',
    killMoveWarning: ['Magma Breath deals Fire damage + Petrify! Junction Break to ST-Def or keep Soft / Esuna ready.'],
    recovery: 'recoverable-disc4',
    recoveryNote: 'You get one more chance to Draw Carbuncle much later if missed here (not in the original Japanese release).',
  },
  'enemy-seifer-1': {
    mustDraw: ['Fire / Fira', 'Cure / Cura', 'Life'],
    mustMugOrDrop: ['Mug Hero (6.25% rare)'],
    strategy: 'Solo Squall duel — keep junctions loaded on Squall before entering the float.',
    killMoveWarning: ['No Mercy & Fira hit hard if Squall is under-junctioned.'],
  },
  'enemy-edea-1': {
    mustDraw: ['Cura', 'Dispel', 'Life', 'Double'],
    mustMugOrDrop: ['Mug Elixir'],
    strategy: 'Dispel her Protect/Shell, inflict Slow if possible, and push damage with Squall/Irvine Limit Breaks.',
    killMoveWarning: ['Firaga / Blizzaga / Thundaga & Astral Punch hit hard; keep Spirit/HP junctions active.'],
  },
  'enemy-bgh251f2-1': {
    mustDraw: ['Shell', 'Protect', 'Stop'],
    mustMugOrDrop: ['Guaranteed Weapons Monthly June after 2nd round'],
    strategy: 'Fixed-level Missile Base version. Junction Thunder/Water/Earth to Elem-Atk; prepare for a forced second round vs. Elite Soldier + 2× G-Soldiers.',
    killMoveWarning: ['Beam Cannon deals heavy single-target damage during the escape countdown.'],
  },
  'enemy-norg': {
    mustDraw: ['GF Leviathan (MUST DRAW after pod opens)', 'Shell', 'Protect', 'Esuna'],
    mustMugOrDrop: ['Mug Circlet (Mag+20%)'],
    strategy: 'Break NORG Pod shell first so NORG emerges, then immediately Draw Leviathan. Hit Orbs once to reset red back to blue.',
    killMoveWarning: ['Psycho Blast + Red Left Orb (-aga magic) / Red Right Orb (status spam) — never let both orbs stay red!'],
    recovery: 'recoverable-disc4',
    recoveryNote: 'Leviathan is Disc 4 recoverable from Trauma in Ultimecia’s Castle (non-JP releases).',
  },
  'enemy-bgh251f2-2': {
    mustDraw: ['Stop', 'Shell', 'Protect'],
    mustMugOrDrop: ['Mug Adamantine (Vit+60% / Lion Heart material)', 'Drop 8× Running Fire / 8× Missile'],
    strategy: 'Fisherman’s Horizon rematch. Equip Mug for Adamantine and exploit Thunder/Water/Earth weakness.',
    killMoveWarning: ['Beam Cannon & Gatling Gun hit hard if party HP is low from random track encounters.'],
  },
  'enemy-fujin': {
    mustDraw: ['GF Pandemona (MUST DRAW)', 'Aero', 'Cura', 'Life'],
    mustMugOrDrop: ['Mug Megalixir (89.5%) / Hero (10.5%)', 'Guaranteed Combat King 002'],
    strategy: 'Remove Wind Elem-Atk (Fujin ABSORBS Wind!). Inflict Blind/Slow on Raijin, draw Pandemona immediately, and exploit Poison.',
    killMoveWarning: ['Tornado (heavy party Wind damage) and Sai (reduces one ally to 1 HP) — heal immediately after Sai!'],
    recovery: 'recoverable-disc4',
    recoveryNote: 'Pandemona is Disc 4 recoverable from Red Giant in Ultimecia’s Castle (non-JP releases).',
  },
  'enemy-raijin-2': {
    mustDraw: ['Thunder / Thundara', 'Protect', 'Shell'],
    mustMugOrDrop: ['Mug 2× Str Up', 'Drop Str Up'],
    strategy: 'Keep Thunder OFF Elem-Atk (Raijin absorbs Lightning). Blind shuts down his physical combos.',
    killMoveWarning: ['Hi-Potion heals Fujin; Raijin Special deals heavy physical damage if not Blinded.'],
  },
  'enemy-cerberus': {
    mustDraw: ['Triple (Lv. 20+)', 'Double', 'Quake'],
    mustMugOrDrop: ['Mug Spd-J Scroll', 'Cerberus GF & Cerberus Card (victory)'],
    strategy: 'Optional Galbadia Garden Main Hall boss. Immediately Dispel Triple, cast Float against Quake, and keep Thunder OFF Elem-Atk.',
    killMoveWarning: ['Triple-cast Tornado / Quake / Berserk / Blind — Dispel Triple the moment he casts it!'],
    recovery: 'recoverable-disc4',
    recoveryNote: 'Cerberus is Disc 4 recoverable via Draw from Gargantua in Ultimecia’s Castle (non-JP releases).',
  },
  'enemy-seifer-2': {
    mustDraw: ['Fira / Firaga', 'Thundara'],
    mustMugOrDrop: ['Mug 8× Mega Phoenix'],
    strategy: 'Equip Bio to Elem-Atk and Fire protection to Elem-Def; Mug before finishing.',
    killMoveWarning: ['Bloodfest & Fira/Firaga combo if Fire defense is neglected.'],
  },
  'enemy-edea-2': {
    mustDraw: ['GF Alexander (MUST DRAW)', 'Demi', 'Esuna', 'Blizzaga'],
    mustMugOrDrop: ['Mug Royal Crown', 'Drop Force Armlet'],
    strategy: 'Defeat Seifer first to make Edea targetable, then Draw Alexander immediately! Gravity/Demi works on Edea.',
    killMoveWarning: ['Maelstrom (heavy HP cut + Curse) and high-tier -aga magic — keep Shell & healing up.'],
    recovery: 'recoverable-disc4',
    recoveryNote: 'Alexander is Disc 4 recoverable from Catoblepas in Ultimecia’s Castle (non-JP releases).',
  },
  'enemy-abadon': {
    mustDraw: ['Curaga', 'Esuna', 'Dispel'],
    mustMugOrDrop: ['Mug Power Wrist', 'Drop 10× Flare Stone'],
    strategy: 'Undead boss — Revive kills it outright, or use Phoenix Down / Recover / X-Potion / Elixir.',
    killMoveWarning: ['Esuna/status spam and Confuse/Silence if allowed to cycle stances.'],
  },
  'enemy-jumbo-cactuar': {
    mustDraw: ['Meltdown', 'Demi', 'Tornado'],
    mustMugOrDrop: ['Drop Gaea’s Ring', 'Cactuar GF & Jumbo Cactuar Card'],
    strategy: 'Water ×2.9 weakness! Unload Water Elem-Atk + Aura Limit Breaks (Renzokuken / Duel / Shot) to burst it before it flees.',
    killMoveWarning: ['10,000 Needles (guaranteed 10,000 fixed damage = instant KO) and Hesitation → Flee at low HP!'],
  },
  'enemy-bahamut': {
    mustDraw: ['Full-Life (priority stock)', 'Flare', 'Curaga', 'Dispel'],
    mustMugOrDrop: ['Mug/Drop Hyper Wrist', 'Bahamut GF & Bahamut Card'],
    strategy: 'Keep Shell/Auto-Shell active, inflict Blind & Slow, stock Full-Life, then push physical/non-elemental Limit Breaks.',
    killMoveWarning: ['Mega Flare deals massive party non-elemental magic damage (ignores Spr without Shell/Defend).'],
  },
  'enemy-ultima-weapon': {
    mustDraw: ['GF Eden (MUST DRAW)', 'Ultima', 'Regen', 'Dispel'],
    mustMugOrDrop: ['Mug Three Stars (100%!) — OR skip Mug for 100× Ultima Stone drop'],
    strategy: 'Auto-Haste + Auto-Shell + Meltdown + Aura Limit Breaks. Draw Eden first. Decide whether you want Three Stars (Mug) or 100× Ultima Stones (Drop).',
    killMoveWarning: ['Light Pillar deals 9,999 fixed single-target damage (guaranteed KO); Quake & Gravija follow. Leave Ultima Weapon alive until all fixed Deep Sea Deposit Tri-Face farming is finished!'],
    recovery: 'recoverable-disc4',
    recoveryNote: 'Eden is also drawable from Tiamat in Ultimecia’s Castle on Disc 4 (useful if keeping Ultima Weapon alive for fixed-encounter farming).',
  },
  'enemy-fujin-2': {
    mustDraw: ['Aero', 'Curaga', 'Life'],
    mustMugOrDrop: ['Mug 2× Megalixir'],
    strategy: 'Sleep/Slow controls both bosses; keep Wind OFF Elem-Atk (absorbs Wind).',
    killMoveWarning: ['Sai drops an ally to 1 HP before Raijin’s follow-up swing.'],
  },
  'enemy-raijin-3': {
    mustDraw: ['Thundaga', 'Protect', 'Shell'],
    mustMugOrDrop: ['Mug Power Wrist — OR skip Mug for 3–6× Str Up drop'],
    strategy: 'Remove Mug if you want guaranteed Str Up drops instead of Power Wrist.',
    killMoveWarning: ['Raijin Special hits very hard without Blind/Protect.'],
  },
  'enemy-mobile-type-8': {
    mustDraw: ['Flare', 'Firaga / Blizzaga / Thundaga'],
    mustMugOrDrop: ['Mug/Drop Laser Cannon (Homing Laser Blue Magic / Pulse Ammo)'],
    strategy: 'Thunder ×2 weakness! Do NOT attack probes in Support Mode or main body while both probes are up in Mobile Mode without expecting counters.',
    killMoveWarning: ['Corona drops ALL party members to 1 HP, and Twin Homing Laser counters main-body hits while both probes live!'],
  },
  'enemy-seifer-4': {
    mustDraw: ['Aura (Lv. 30+ rare enemy Draw!)'],
    mustMugOrDrop: ['Mug/Drop Hero (89.5%) / Holy War (10.5%)'],
    strategy: 'If Odin was recruited, he appears at start and is replaced by Gilgamesh. Stock Aura at Lv. 30+ before finishing.',
    killMoveWarning: ['Bloodfest & Zantetsuken Reverse transition — make sure final Disc 3 cleanup was done BEFORE crossing Mobile Type 8!'],
  },
  'enemy-adel': {
    mustDraw: ['Regen (draw from Rinoa and cast on Rinoa!)'],
    mustMugOrDrop: ['Mug Samantha Soul (6.25% — attempt only while Rinoa has Regen)'],
    strategy: 'Keep Regen active on Rinoa at all times and use ONLY single-target attacks (physicals, single-target magic, Renzokuken without AoE finishers).',
    killMoveWarning: ['DO NOT USE ALL-TARGET ATTACKS OR GFs! Rinoa is junctioned to Adel — if Rinoa dies, it is an immediate Game Over. Watch out for Ultima!'],
  },
  'enemy-tri-point': {
    mustDraw: ['GF Siren (if missed earlier)', 'Haste', 'Tornado'],
    mustMugOrDrop: ['Drop Rocket Engine'],
    strategy: 'Alternates extreme ×4 Fire and ×4 Ice weakness — scan or watch counter element; absorbs Thunder.',
    killMoveWarning: ['Mega Spark counter deals heavy party Lightning damage if hit with the wrong element.'],
    recovery: 'recoverable-disc4',
  },
  'enemy-trauma': {
    mustDraw: ['GF Leviathan (if missed earlier)', 'Meltdown'],
    mustMugOrDrop: ['Drop Elem Atk'],
    strategy: 'Wind ×2 weakness; destroy Dromas or out-damage with Meltdown + Limit Breaks.',
    killMoveWarning: ['Mega Pulse Cannon hits the whole party for heavy damage if Dromas charge freely.'],
    recovery: 'recoverable-disc4',
  },
  'enemy-red-giant': {
    mustDraw: ['GF Pandemona (if missed earlier)', 'Demi'],
    mustMugOrDrop: ['Drop Diamond Armor'],
    strategy: 'Sky-high physical Defense — cast Meltdown (Vit 0) first or use Demi / non-elemental magic & Limit Breaks.',
    killMoveWarning: ['Sword of Judgement deals heavy single-target physical damage.'],
    recovery: 'recoverable-disc4',
  },
  'enemy-krysta': {
    mustDraw: ['GF Carbuncle (if missed earlier)', 'Holy'],
    mustMugOrDrop: ['Drop Elem Guard'],
    strategy: 'Strong physical counter; use Limit Breaks or keep Protect/high HP up before dealing the killing blow.',
    killMoveWarning: ['Final Counter: Ultima casts automatically when Krysta dies — heal or Shell before the killing hit!'],
    recovery: 'recoverable-disc4',
  },
  'enemy-gargantua': {
    mustDraw: ['GF Cerberus (if missed earlier)', 'Bio', 'Quake', 'Reflect'],
    mustMugOrDrop: ['Drop Magic Armlet'],
    strategy: 'Defeat Vysage + Lefty + Righty first to spawn Gargantua; protect against Berserk/Curse/Silence.',
    killMoveWarning: ['Counter-Edge triggers on every non-fatal hit and Evil Eye inflicts Curse/status ailments.'],
    recovery: 'recoverable-disc4',
  },
  'enemy-catoblepas': {
    mustDraw: ['GF Alexander (if missed earlier)', 'Meteor'],
    mustMugOrDrop: ['Drop Status Atk'],
    strategy: 'Earth & Water ×2 weakness (absorbs Thunder). Keep HP high before delivering the finishing blow.',
    killMoveWarning: ['Final Counter: Meteor fires upon defeat — ensure party HP can survive random Meteor hits!'],
    recovery: 'recoverable-disc4',
  },
  'enemy-tiamat': {
    mustDraw: ['GF Eden (if missed earlier — good option if keeping Ultima Weapon alive)', 'Flare'],
    mustMugOrDrop: ['Drop Status Guard'],
    strategy: 'Absorb Fire with Elem-Def-J (100× Firaga/Flare/Ultima) to make Dark Flare heal your party!',
    killMoveWarning: ['Dark Flare triggers after its countdown letters spell out — lethal party Fire AoE without Fire absorption or Shell.'],
    recovery: 'recoverable-disc4',
  },
  'enemy-omega-weapon': {
    mustDraw: ['Ultima', 'Meteor', 'Flare', 'Holy'],
    mustMugOrDrop: ['Drop Three Stars (Expend×3-1)', 'Proof of Omega & Omega Destroyed Achievement'],
    strategy: 'Absorbs ALL 8 elements — strip elemental attacks! Use Meltdown (Vit 0), Aura, Defend / Holy War (Gilgamesh Card Mod → 10× Holy War) & Renzokuken/Duel/Shot.',
    killMoveWarning: [
      'FIXED ATTACK CYCLE: Lv5 Death (junction 100× Death to ST-Def or avoid multiples of 5!) → Meteor → Megido Flame (9,998 fixed party damage — Defend does NOT block it; keep 9,999 HP or Holy War/Hero!) → Gravija → Terra Break (16-hit physical barrage — Defend or Holy War!) → Ultima → Light Pillar (9,999 KO).',
    ],
  },
  'enemy-ultimecia-1': {
    mustDraw: ['Haste', 'Slow', 'Reflect', 'Demi'],
    mustMugOrDrop: ['Final Battle Phase 1 of 4'],
    strategy: 'Burst down quickly with Meltdown + Aura Limit Breaks; keep Phoenix/Megalixirs ready.',
    killMoveWarning: ['Maelstrom & double-cast -aga spells; dead party members get absorbed out of the active roster!'],
  },
  'enemy-griever': {
    mustDraw: ['Tornado', 'Quake', 'Bio'],
    mustMugOrDrop: ['Final Battle Phase 2 of 4'],
    strategy: 'Wind ×2 / Holy ×2.5 weak; Meltdown + Limit Breaks end this phase fast.',
    killMoveWarning: ['Shockwave Pulsar (heavy party damage) and Great Attractor — heal before delivering the final hit (triggers Shockwave Pulsar).'],
  },
  'enemy-ultimecia-griever': {
    mustDraw: ['Firaga', 'Blizzaga', 'Thundaga'],
    mustMugOrDrop: ['Final Battle Phase 3 of 4'],
    strategy: 'Destroy Helix orbs or burst the core with Aura Limit Breaks; watch out for Great Attractor.',
    killMoveWarning: ['Great Attractor & Shockwave Pulsar deal heavy party magic damage; keep Shell & Curaga/Megalixir ready.'],
  },
  'enemy-ultimecia-final': {
    mustDraw: ['Apocalypse (from Lower Portion!)', 'Flare', 'Holy'],
    mustMugOrDrop: ['End of Game Achievement'],
    strategy: 'Draw-Cast Apocalypse from Ultimecia’s Lower Portion once it appears; heal immediately after Hell’s Judgement.',
    killMoveWarning: ['Hell’s Judgement sets entire party to 1 HP before Apocalypse / Meteor follow-ups — heal immediately!'],
  },
}

/**
 * Standalone Boss Quick-Card placements for chapters whose bosses use
 * {{ENCOUNTERS:n}} / callouts rather than **Boss: stat blocks.
 */
export interface StandaloneBossPlacement {
  chapterId: string
  afterParagraph: number
  enemyId: string
}

export const STANDALONE_BOSS_PLACEMENTS: readonly StandaloneBossPlacement[] = [
  { chapterId: 'd2-missile-base', afterParagraph: 13, enemyId: 'enemy-bgh251f2-1' },
  { chapterId: 'd2-return-to-balamb-garden', afterParagraph: 18, enemyId: 'enemy-norg' },
  { chapterId: 'd2-fishermans-horizon', afterParagraph: 6, enemyId: 'enemy-bgh251f2-2' },
  { chapterId: 'd2-return-to-balamb', afterParagraph: 7, enemyId: 'enemy-fujin' },
  { chapterId: 'd2-return-to-balamb', afterParagraph: 7, enemyId: 'enemy-raijin-2' },
  { chapterId: 'd3-journey-to-the-silent-country', afterParagraph: 10, enemyId: 'enemy-abadon' },
  { chapterId: 'd3-back-on-earth', afterParagraph: 7, enemyId: 'enemy-jumbo-cactuar' },
  { chapterId: 'd3-back-on-earth', afterParagraph: 12, enemyId: 'enemy-bahamut' },
  { chapterId: 'd3-back-on-earth', afterParagraph: 17, enemyId: 'enemy-ultima-weapon' },
  { chapterId: 'd4-the-awakening', afterParagraph: 2, enemyId: 'enemy-adel' },
]

const ELEMENT_LABELS: Readonly<Record<string, string>> = {
  fire: 'Fire',
  ice: 'Ice',
  thunder: 'Thunder',
  earth: 'Earth',
  poison: 'Poison',
  wind: 'Wind',
  water: 'Water',
  holy: 'Holy',
  gravity: 'Gravity',
}

function formatNormalizedAffinities(enemy: Enemy): {
  weakness: string[]
  immuneOrAbsorb: string[]
} {
  const weakness: string[] = []
  const immuneOrAbsorb: string[] = []
  const elemMap = enemy.elementals ?? {}

  for (const [rawKey, rawVal] of Object.entries(elemMap)) {
    if (!rawVal) continue
    const label = ELEMENT_LABELS[rawKey] ?? rawKey
    const val = rawVal.trim().toLowerCase()

    if (rawKey === 'gravity') {
      if (val === 'yes') weakness.push('Gravity works')
      else if (val === 'no') immuneOrAbsorb.push('Gravity ineffective')
      continue
    }

    if (val === 'absorb' || val.includes('(-1)') || val.includes('-1')) {
      immuneOrAbsorb.push(`Absorbs ${label}`)
    } else if (val === 'immune' || val === 'null' || val === '0') {
      immuneOrAbsorb.push(`${label} immune`)
    } else if (val === 'mag-miss') {
      immuneOrAbsorb.push(`${label} magic misses`)
    } else if (val.includes('0,5') || val.includes('0.5') || val === 'half') {
      immuneOrAbsorb.push(`Halves ${label}`)
    } else if (val === 'weak' || /^x\s*[1-9]/.test(val)) {
      const mult = val === 'weak' ? '' : ` (${val.replace(/,/g, '.').replace(/^x\s*/, '×')})`
      weakness.push(`${label}${mult}`)
    }
  }

  if (enemy.undead && !weakness.some(w => /undead|holy|revive/i.test(w))) {
    weakness.push('Undead (Phoenix Down / Revive / Elixir)')
  }

  const hasAllEightAbsorb =
    ['fire', 'ice', 'thunder', 'earth', 'poison', 'wind', 'water', 'holy'].every(
      key => {
        const value = elemMap[key as keyof typeof elemMap]?.toLowerCase() ?? ''
        return value === 'absorb' || value.includes('(-1)')
      },
    )

  if (hasAllEightAbsorb) {
    return {
      weakness: weakness.length ? weakness : ['None (non-elemental physicals / Limit Breaks)'],
      immuneOrAbsorb: [
        'Absorbs ALL 8 Elements',
        ...(elemMap.gravity === 'no' ? ['Gravity ineffective'] : []),
        ...(enemy.id === 'enemy-omega-weapon' ? ['Full status immunity'] : []),
      ],
    }
  }

  return { weakness, immuneOrAbsorb }
}

function cleanLootText(raw: string | null | undefined): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed || /^(?:---|none|nothing|has nothing)$/i.test(trimmed)) return null
  // Deduplicate repeated comma-separated identical entries like "6x G-Returner, 6x G-Returner..."
  const parts = trimmed.split(/,\s*/).map(p => p.trim()).filter(Boolean)
  const unique = [...new Set(parts)]
  return unique.join(', ')
}

/**
 * Builds a compact mid-combat Boss Quick-Card directly from normalized
 * `lookup.enemies` data combined with verified boss card metadata.
 */
export function buildBossQuickCard(enemy: Enemy): BossQuickCardData {
  const meta = BOSS_QUICK_CARD_META[enemy.id]
  const { weakness, immuneOrAbsorb } = formatNormalizedAffinities(enemy)

  const mustDraw = meta?.mustDraw
    ? [...meta.mustDraw]
    : enemy.drawMagic.slice(0, 4)

  const derivedLoot: string[] = []
  const cleanMug = cleanLootText(enemy.mug)
  const cleanDrop = cleanLootText(enemy.drop)
  if (cleanMug) derivedLoot.push(`Mug: ${cleanMug}`)
  if (cleanDrop) derivedLoot.push(`Drop: ${cleanDrop}`)

  const mustMugOrDrop = meta?.mustMugOrDrop
    ? [...meta.mustMugOrDrop]
    : derivedLoot

  const strategy =
    meta?.strategy ??
    (weakness.length > 0
      ? `Exploit ${weakness.slice(0, 2).join(' / ')} and keep Draw & healing ready.`
      : 'Use non-elemental physicals, Meltdown, or Limit Breaks while watching boss specials.')

  const killMoveWarning =
    meta?.killMoveWarning ??
    (enemy.abilities && enemy.abilities.length > 0
      ? [`Watch abilities: ${enemy.abilities.slice(0, 3).join(', ')}.`]
      : ['Monitor HP/status junctions and refresh Shell/Protect if damage spikes.'])

  return {
    enemyId: enemy.id,
    bossName: enemy.name,
    weakness: weakness.length ? weakness : ['No elemental weakness'],
    immuneOrAbsorb: immuneOrAbsorb.length ? immuneOrAbsorb : ['None notable'],
    mustDraw: mustDraw.length ? mustDraw : ['None mandatory'],
    mustMugOrDrop: mustMugOrDrop.length ? mustMugOrDrop : ['None mandatory'],
    strategy,
    killMoveWarning,
    recovery: meta?.recovery ?? null,
    recoveryNote: meta?.recoveryNote,
  }
}

// ─── Live Pre-Cutoff Gates & Gate Release Invariant ───────────────────────────

export interface PreCutoffGateDefinition {
  id: string
  chapterId: string
  afterParagraph: number
  title: string
  cutoffSummary: string
  shortLabel: string
  /** Checkpoint IDs from ff8_master.json guarded before crossing this cutoff. */
  checkpointIds: readonly string[]
  /** Local route pickups that should be checked on this route before advancing. */
  routePickupIds?: readonly string[]
  sidequestIds?: readonly string[]
  blueMagicIds?: readonly string[]
  /** Optional reminder about an immediate upcoming fight right after the gate. */
  upcomingBattleNote?: string
}

export const PRE_CUTOFF_GATES: readonly PreCutoffGateDefinition[] = [
  {
    id: 'gate-d1-exam-departure', chapterId: 'd1-preparing-for-the-exam', afterParagraph: 29,
    shortLabel: 'Disc 1 · Before the Dollet Exam', title: 'Before departing for the Dollet SeeD Field Exam',
    cutoffSummary: 'Speak to the Novice SeeD candidates in the Balamb Garden Cafeteria before boarding for Dollet so you do not miss Window #1 of their 5-dialogue chain.',
    checkpointIds: [], routePickupIds: ['route-novice-seed-1'],
  },
  {
    id: 'gate-d1-siren', chapterId: 'd1-the-seed-exam', afterParagraph: 13,
    shortLabel: 'Disc 1 · Elvoret', title: 'Before defeating Elvoret',
    cutoffSummary: 'Draw Siren now. You won’t get another chance for a long time, and there is no second chance on original Japanese PlayStation copies.',
    checkpointIds: ['miss-siren-elvoret'], routePickupIds: ['route-magazine-march'],
  },
  {
    id: 'gate-d1-dollet-escape', chapterId: 'd1-the-seed-exam', afterParagraph: 20,
    shortLabel: 'Disc 1 · Dollet evacuation', title: 'Before X-ATM092 reaches town',
    cutoffSummary: 'Destroy X-ATM092 during a rematch before entering town. Its first encounter is scripted and must be escaped.',
    checkpointIds: ['miss-x-atm092-7d4d3a'],
  },
  {
    id: 'gate-d1-after-exam-garden', chapterId: 'd1-after-the-exam', afterParagraph: 16,
    shortLabel: 'Disc 1 · Balamb graduation errands', title: 'Before leaving Balamb Garden’s Front Gate briefing',
    cutoffSummary: 'Speak to Cid again at the Front Gate for the Battle Meter and Magical Lamp, and pick up Weapons Monthly April from Squall’s desk.',
    checkpointIds: ['miss-battle-meter-magical-lamp-325705'],
    routePickupIds: ['route-callshop-balamb', 'route-magazine-april'],
  },
  {
    id: 'gate-d1-timber-departure', chapterId: 'd1-the-timber-mission', afterParagraph: 1,
    shortLabel: 'Disc 1 · Before the Timber train', title: 'Before boarding the train to Timber',
    cutoffSummary: 'Speak to Cid at the Garden front gate for the Battle Meter and Magical Lamp. You can fight Diablos later if you have the lamp.',
    checkpointIds: ['miss-battle-meter-magical-lamp-325705'],
    routePickupIds: ['route-callshop-balamb', 'route-magazine-april', 'route-novice-seed-2', 'route-zell-goodbye'],
  },
  {
    id: 'gate-d1-timber-deling', chapterId: 'd1-the-timber-mission', afterParagraph: 26,
    shortLabel: 'Disc 1 · Timber journalist', title: 'Before leaving the Timber detour',
    cutoffSummary: 'Answer “No way” to the journalist before Disc 1 ends. Girl Next Door, Pet Pals, and shop registrations can still be collected on a later visit.',
    checkpointIds: ['miss-angelo-recover-angelo-reverse-db52fb', 'miss-girl-next-door-5a6b50', 'miss-pet-nametag-2-21588b'],
    routePickupIds: ['route-shop-timber-pet-pals', 'route-shop-timber-pet-pals-4', 'route-callshop-timber-pet', 'route-callshop-timber', 'route-magazine-timber'],
  },
  {
    id: 'gate-d1-excavation', chapterId: 'd1-journey-to-galbadia-garden', afterParagraph: 8,
    shortLabel: 'Disc 1 · Laguna’s excavation', title: 'Before the final excavation fights',
    cutoffSummary: 'Laguna’s actions here unlock items and Draw Points you’ll find much later. You cannot replay this sequence after leaving.',
    checkpointIds: [], routePickupIds: ['route-excavation-lvl', 'route-excavation-silence', 'route-excavation-ultima', 'route-excavation-phoenix', 'route-excavation-generator', 'route-excavation-magazine', 'route-excavation-scroll'],
  },
  {
    id: 'gate-d1-deling-mansion', chapterId: 'd1-deling-city', afterParagraph: 22,
    shortLabel: 'Disc 1 · Deling City mansion', title: 'Before submitting the Tomb ID at Caraway’s Mansion',
    cutoffSummary: 'Buy the 5,000 Gil Location Displayer before handing the guard the ID number. The Tomb itself remains accessible later.',
    checkpointIds: ['miss-location-displayer-7d6b56'],
    routePickupIds: ['route-callshop-dollet', 'route-dp-galbadia-haste', 'route-dp-galbadia-life', 'route-callshop-deling', 'route-dp-tomb-protect', 'route-dp-tomb-float', 'route-dp-tomb-cura', 'route-magazine-deling'],
    upcomingBattleNote: 'In the assassination sequence, draw Carbuncle from an Iguion before winning.',
  },
  {
    id: 'gate-d1-finale', chapterId: 'd1-deling-city', afterParagraph: 37,
    shortLabel: 'Disc 1 · Before Seifer and Edea', title: 'Before the Disc 1 finale',
    cutoffSummary: 'Finish the parade and sewer checks before the final rooftop battles. This is also the last chance to have encouraged the Timber journalist.',
    checkpointIds: ['miss-carbuncle-iguion', 'miss-pet-nametag-2-21588b'],
    routePickupIds: ['route-dp-deling-thundara', 'route-dp-sewer-zombie', 'route-magazine-may'],
  },
  {
    id: 'gate-d2-winhill', chapterId: 'd2-winhill', afterParagraph: 1,
    shortLabel: 'Disc 2 · Winhill pub', title: 'Before ending the pub conversation',
    cutoffSummary: 'Ask Kiros about Julia to unlock the “Eyes on Me” entry before choosing to talk later.',
    checkpointIds: ['miss-eyes-on-me-f573ad'],
  },
  {
    id: 'gate-d2-prison', chapterId: 'd2-the-escape', afterParagraph: 11,
    shortLabel: 'Disc 2 · D-District Prison', title: 'Before going to the Floor 13 Torture Room',
    cutoffSummary: 'Sweep the lower cells and win the Character Report before advancing the prison escape. Its cells cannot be revisited afterward.',
    checkpointIds: ['miss-pet-nametag-1-b5cf02', 'miss-character-report-prison'],
    routePickupIds: ['route-pickup-combat-king-001', 'route-callshop-man-from-garden', 'route-prison-str-up', 'route-dp-prison-berserk', 'route-dp-prison-thundaga'],
  },
  {
    id: 'gate-d2-prison-mug', chapterId: 'd2-the-escape', afterParagraph: 15,
    shortLabel: 'Disc 2 · Prison escape fight', title: 'Before clearing the prison’s escape fight',
    cutoffSummary: 'Mug Missile from a GIM52A and use the item on Quistis for Micro Missiles. Missile also drops later at FH.',
    checkpointIds: [], blueMagicIds: ['micro-missiles'],
  },
  {
    id: 'gate-d2-prison-missile-base', chapterId: 'd2-missile-base', afterParagraph: 11,
    shortLabel: 'Disc 2 · Missile Base timer', title: 'Before setting the Missile Base countdown',
    cutoffSummary: 'Draw from the maintenance landing, control room, and missile launchers before the timer and escape. Protect the SeeD score by keeping the disguise and choosing ten minutes.',
    checkpointIds: ['point-full-life-draw-missile-base'],
    routePickupIds: ['route-dp-missile-blind', 'route-dp-missile-blizzara'], blueMagicIds: ['gatling-gun'],
  },
  {
    id: 'gate-d2-missile-escape', chapterId: 'd2-missile-base', afterParagraph: 17,
    shortLabel: 'Disc 2 · Missile Base escape', title: 'Before the last Missile Base escape prompts',
    cutoffSummary: 'Make sure the second forced round is finished and the June issue appeared in the rewards.',
    checkpointIds: ['miss-weapons-mon-jun-f4d5ce'],
  },
  {
    id: 'gate-d2-garden-crisis', chapterId: 'd2-return-to-balamb-garden', afterParagraph: 5,
    shortLabel: 'Disc 2 · Garden crisis', title: 'Before reporting to Cid and descending to the MD Level',
    cutoffSummary: 'Finish the room sweep and speak to the Library Girl with Zell in the party for his scene and Mega Phoenix.',
    checkpointIds: ['miss-zell-love-scene-4'],
  },
  {
    id: 'gate-d2-md-level', chapterId: 'd2-return-to-balamb-garden', afterParagraph: 11,
    shortLabel: 'Disc 2 · Balamb Garden MD Level', title: 'Before operating the MD Level console',
    cutoffSummary: 'The descent is a good early opportunity to draw Full-Life and learn LV?Death from a Tri-Face Curse Spike.',
    checkpointIds: ['point-full-life-md-level'], blueMagicIds: ['lv-death'],
  },
  {
    id: 'gate-d2-norg', chapterId: 'd2-return-to-balamb-garden', afterParagraph: 20,
    shortLabel: 'Disc 2 · NORG', title: 'Before defeating NORG',
    cutoffSummary: 'After breaking the pod, draw Leviathan first. Mug Circlet only if you want the steal instead of the drop.',
    checkpointIds: ['miss-leviathan-norg'], routePickupIds: ['route-mug-norg'],
  },
  {
    id: 'gate-d2-to-fh', chapterId: 'd2-return-to-balamb-garden', afterParagraph: 25,
    shortLabel: 'Disc 2 · Before Fisherman’s Horizon', title: 'Before Garden arrives at Fisherman’s Horizon',
    cutoffSummary: 'Finish the third Novice SeeD dialogue window; this means speaking to all three candidates in the Cafeteria.',
    checkpointIds: [], routePickupIds: ['route-novice-seed-3', 'route-dp-norg-bio'],
  },
  {
    id: 'gate-d2-fh-mayor', chapterId: 'd2-fishermans-horizon', afterParagraph: 2,
    shortLabel: 'Disc 2 · FH / Mayor Dobe', title: 'Before going upstairs at Mayor Dobe’s house',
    cutoffSummary: 'Collect Occult Fan III from the Master Fisherman and finish his pupil’s dialogue now. Save Part 2 for after the station fight.',
    checkpointIds: [], routePickupIds: ['route-fh-fisherman-part-one'],
  },
  {
    id: 'gate-d2-fh-departure', chapterId: 'd2-fishermans-horizon', afterParagraph: 10,
    shortLabel: 'Disc 2 · FH departure', title: 'Before returning to Garden from FH',
    cutoffSummary: 'Complete Part 2 of the fisherman’s quest while Squall is alone. Register FH Shop and collect the local issues and Draw Points during this visit or before town access closes.',
    checkpointIds: ['miss-master-fisherman-s-quest-occult-fan-iii-001ac5'],
    routePickupIds: ['route-callshop-fh', 'route-dp-fh-ultima', 'route-magazine-fh-inn', 'route-magazine-fh-workshop'],
  },
  {
    id: 'gate-d2-festival', chapterId: 'd2-the-garden-festival', afterParagraph: 2,
    shortLabel: 'Disc 2 · Irvine’s rehearsal', title: 'Before confirming Zell’s instrument',
    cutoffSummary: 'While you control Irvine, return for the Officer’s ammo and speak directly to the Library Girl with Pigtails.',
    checkpointIds: ['miss-garden-festival-ammo', 'miss-zell-love-scene-6'],
  },
  {
    id: 'gate-d2-balamb-hotel', chapterId: 'd2-return-to-balamb', afterParagraph: 7,
    shortLabel: 'Disc 2 · Balamb Hotel', title: 'Before defeating Fujin and Raijin',
    cutoffSummary: 'Draw Pandemona from Fujin. She drops Combat King 002, awarded after the fight.',
    checkpointIds: ['miss-pandemona'],
  },
  {
    id: 'gate-d2-after-balamb', chapterId: 'd2-return-to-balamb', afterParagraph: 9,
    shortLabel: 'Disc 2 · After Balamb liberation', title: 'Before leaving liberated Balamb for Trabia',
    cutoffSummary: 'Visit the Library Committee for the next Zell scene and check Zell’s bed after the Big Bad Rascal’s port scene.',
    checkpointIds: ['miss-zell-love-scene-7', 'miss-spd-up-zell-bed'],
  },
  {
    id: 'gate-d2-garden-battle-end', chapterId: 'd2-battle-of-the-gardens', afterParagraph: 21,
    shortLabel: 'Disc 2 · Edea / Disc transition', title: 'Before finishing the Battle of the Gardens',
    cutoffSummary: 'Draw Alexander from Edea before defeating her. Finish one-time Garden gifts, dialogue, and all five Galbadia Garden field Draw Points before this battle ends Disc 2.',
    checkpointIds: ['miss-novice-seed-window-4', 'miss-zell-love-scene-8', 'miss-cottage-battle-gardens', 'miss-cerberus', 'miss-alexander'],
    routePickupIds: ['route-dp-galbadia-aura', 'route-dp-galbadia-haste', 'route-dp-galbadia-protect', 'route-dp-galbadia-life', 'route-dp-galbadia-shell'],
  },
  {
    id: 'gate-d3-edea', chapterId: 'd3-the-aftermath', afterParagraph: 10,
    shortLabel: 'Disc 3 · Edea’s House', title: 'Before leaving Edea’s House',
    cutoffSummary: 'Exhaust Edea and Cid’s dialogue for all four tutorial entries. The final Garden Library setup for Zell is also in this chapter.',
    checkpointIds: ['miss-zell-love-scene-9', 'miss-tutorial-entries-edea-cid', 'miss-timber-maniacs-edeas-house'],
    routePickupIds: ['route-novice-seed-5'],
  },
  {
    id: 'gate-d3-white-seed', chapterId: 'd3-picking-up-the-trail', afterParagraph: 6,
    shortLabel: 'Disc 3 · White SeeD Ship', title: 'Before finishing the conversation with the White SeeD leader',
    cutoffSummary: 'Collect the ship’s Timber Maniacs, draw Holy, and keep Girl Next Door if preserving the unique magazine. Zone’s offered rewards have other sources.',
    checkpointIds: ['miss-white-seed-ship-timber-maniacs', 'card-angelo-white-seed-ship'],
    routePickupIds: ['route-keep-girl-next-door', 'route-dp-white-seed-holy'],
  },
  {
    id: 'gate-d3-resistance', chapterId: 'd3-the-resistance', afterParagraph: 6,
    shortLabel: 'Disc 3 · Laguna’s Esthar lab', title: 'Before ending the Esthar lab flashback',
    cutoffSummary: 'Return to the lab after Odine goes outside for the first Weapons Monthly. Lv. 30+ Elastoid is a chance to Mug the Laser Cannon for Homing Laser.',
    checkpointIds: ['miss-weapons-mon-1st-resistance'], blueMagicIds: ['homing-laser'],
  },
  {
    id: 'gate-d3-lunar-gate', chapterId: 'd3-esthar', afterParagraph: 11,
    shortLabel: 'Disc 3 · Before Lunar Gate', title: 'Before departing for Lunar Base',
    cutoffSummary: 'Pick up Occult Fan IV before leaving for Lunar Gate. Speak to the soldier if you want his free Combat King 004 during the siege.',
    checkpointIds: ['miss-occult-fan-iv-esthar', 'task-combat-king-004-esthar-prereq'],
    routePickupIds: ['route-dp-tears-point-life', 'route-dp-tears-point-reflect'],
  },
  {
    id: 'gate-d3-ellone', chapterId: 'd3-lunar-base', afterParagraph: 3,
    shortLabel: 'Disc 3 · Lunar Base / Ellone', title: 'Before speaking to Ellone on Lunar Base',
    cutoffSummary: 'Challenge Ellone before starting her scene for her only Laguna Card match. If missed, a completed CC Group lets you win it on Disc 4.',
    checkpointIds: ['card-laguna-lunar-base', 'card-alexander-lunar-base'],
  },
  {
    id: 'gate-d3-lunatic-pandora-ponr', chapterId: 'd3-the-final-mission', afterParagraph: 17,
    shortLabel: 'Disc 3 · Lunatic Pandora point of no return', title: 'Before crossing Mobile Type 8’s room',
    cutoffSummary: 'This is the last exit to towns before time compression. Backtrack via Elevator #2 for open errands; a missed one-time window may require an earlier save. Registered shops and certain world-map areas remain accessible on Disc 4.',
    checkpointIds: [
      'miss-girl-next-door-5a6b50', 'miss-timber-pet-nametag-disc2', 'miss-timber-maniacs-trabia', 'miss-timber-maniacs-edeas-house',
      'miss-occult-fan-iv-esthar', 'miss-esthar-call-shop-visits', 'ach-timber-maniacs', 'ach-cards-club-master',
      'miss-luvluv-g-pandora', 'miss-power-generator-pandora', 'miss-spd-j-scroll-pandora', 'miss-final-pandora-treasures',
      'ach-obel-lake-secret', 'miss-pupu-card-3d7261', 'card-squall-president',
    ],
    sidequestIds: ['timber-journalist', 'zell-love-quest', 'novice-seed-candidates', 'dollet-bone-quest', 'queen-of-cards', 'cc-group', 'shumi-village', 'winhill-vase', 'obel-lake'],
    blueMagicIds: ['ray-bomb', 'homing-laser'],
    upcomingBattleNote: 'Seifer waits ahead. Draw Aura if he is Lv. 30+; recruiting Odin beforehand changes the start of the duel.',
  },
  {
    id: 'gate-d4-adel', chapterId: 'd4-the-awakening', afterParagraph: 6,
    shortLabel: 'Disc 4 · Adel / Time Compression', title: 'Before the last hit on Adel',
    cutoffSummary: 'Keep Regen on Rinoa and use single-target attacks. This is the only fight with these specific Mug opportunities; the items themselves have other sources.',
    checkpointIds: ['mug-samantha-soul-adel', 'mug-rinoa-megalixir'],
  },
  {
    id: 'gate-d4-final-door', chapterId: 'd4-the-final-battle', afterParagraph: 0,
    shortLabel: 'Disc 4 · Final chamber door', title: 'Before opening Ultimecia’s final chamber',
    cutoffSummary: 'Keep a separate bridge save. Finish any desired outside cleanup and restore needed seals before entering; they cannot be restored during the battle.',
    checkpointIds: ['miss-eden-5ff6f4', 'ach-omega-destroyed', 'draw-triple-commencement'],
    sidequestIds: ['ragnarok-disc-4-recovery', 'deep-sea-research-center', 'pupu-ufo'],
  },
]

export interface GateCheckEntry {
  id: string
  kind: 'checkpoint' | 'route-pickup' | 'blue-magic'
  label: string
  chapterId: string
  chapterTitle: string
  detail: string
  recovery: RecoveryInfo | null
  checked: boolean
}

export interface EvaluatedPreCutoffGate {
  gate: PreCutoffGateDefinition
  applicableItems: GateCheckEntry[]
  remaining: GateCheckEntry[]
  checkedLocalRouteItems: GateCheckEntry[]
  safeToAdvance: boolean
}

export function evaluatePreCutoffGate(
  gate: PreCutoffGateDefinition,
  data: MasterData,
  completedItems: Record<string, boolean>,
  checkedRoutePickups: Readonly<Record<string, true>>,
  playstyle: PlaystyleMode,
  learnedBlueMagic: Record<string, boolean> = {},
): EvaluatedPreCutoffGate {
  return evaluateCutoff(gate, cutoffIndex(data), completedItems, checkedRoutePickups, playstyle, learnedBlueMagic)
}

function cutoffIndex(data: MasterData) {
  const chapters = new Map(data.chapters.map(chapter => [chapter.id, chapter]))
  const checkpoints = new Map<string, { cp: Checkpoint; chapter: Chapter }>()
  for (const chapter of chapters.values()) {
    for (const cp of chapter.checkpoints) checkpoints.set(cp.id, { cp, chapter })
  }
  for (const cp of data.checklists.missables) {
    const chapter = cp.chapterId ? chapters.get(cp.chapterId) : undefined
    if (!chapter || checkpoints.has(cp.id)) continue
    checkpoints.set(cp.id, { chapter, cp: { ...cp, label: cp.title, index: 0, type: 'missable' } })
  }
  for (const achievement of data.checklists.achievements) {
    const chapter = achievement.chapterHint && chapters.get(achievement.chapterHint)
    if (!chapter || checkpoints.has(achievement.id)) continue
    const cp: Checkpoint = { id: achievement.id, type: 'achievement', achievementType: achievement.type, label: achievement.title, description: achievement.description, index: 0 }
    checkpoints.set(cp.id, { cp, chapter })
  }
  return { chapters, checkpoints }
}

interface CutoffIndex {
  chapters: Map<string, Chapter>
  checkpoints: Map<string, { cp: Checkpoint; chapter: Chapter }>
}

function evaluateCutoff(
  gate: PreCutoffGateDefinition,
  index: CutoffIndex,
  completedItems: Record<string, boolean>,
  checkedRoutePickups: Readonly<Record<string, true>>,
  playstyle: PlaystyleMode,
  learnedBlueMagic: Record<string, boolean>,
): EvaluatedPreCutoffGate {
  const { chapters, checkpoints } = index
  const applicableItems: GateCheckEntry[] = []
  const chapterTitle = (chapterId: string) => chapters.get(chapterId)?.title ?? chapterId
  for (const cpId of gate.checkpointIds) {
    const entry = checkpoints.get(cpId)
    if (!entry || !isCheckpointVisibleInPlaystyle(entry.cp, playstyle)) continue
    applicableItems.push({
      id: cpId, kind: 'checkpoint', label: entry.cp.label,
      chapterId: entry.chapter.id, chapterTitle: entry.chapter.title,
      detail: entry.cp.description, recovery: getCheckpointRecoveryInfo(entry.cp),
      checked: isCheckpointComplete(cpId, completedItems),
    })
  }

  const pickupIds = gate.id === 'gate-d3-lunatic-pandora-ponr'
    ? ROUTE_PICKUPS.filter(pickup => chapters.get(pickup.chapterId)?.disc !== 4).map(pickup => pickup.id)
    : gate.routePickupIds ?? []
  for (const pickupId of pickupIds) {
    const pickup = ROUTE_PICKUP_BY_ID.get(pickupId)
    if (!pickup?.modes.includes(playstyle)) continue
    applicableItems.push({
      id: pickup.id, kind: 'route-pickup', label: pickup.label, chapterId: pickup.chapterId,
      chapterTitle: chapterTitle(pickup.chapterId), detail: pickup.detail,
      recovery: { status: pickup.recovery, detail: pickup.detail },
      checked: isRoutePickupComplete(pickup.id, checkedRoutePickups, completedItems),
    })
  }
  if (playstyle === '100%') {
    for (const id of gate.sidequestIds ?? []) {
      const quest = SIDEQUESTS.find(candidate => candidate.id === id)
      if (!quest) continue
      const chapterId = quest.placements[0].chapterId
      applicableItems.push({
        id: `sidequest-${id}`, kind: 'checkpoint', label: quest.title, chapterId,
        chapterTitle: chapterTitle(chapterId), detail: quest.deadline, recovery: null,
        checked: completedItems[`sidequest-${id}`] === true,
      })
    }
    for (const id of gate.blueMagicIds ?? []) {
      const ability = BLUE_MAGIC.find(candidate => candidate.id === id)
      if (!ability?.tacticalOpportunity) continue
      const { chapterId, method } = ability.tacticalOpportunity
      applicableItems.push({
        id, kind: 'blue-magic', label: `Learn ${ability.name}`, chapterId,
        chapterTitle: chapterTitle(chapterId), detail: method, recovery: null,
        checked: learnedBlueMagic[id] === true,
      })
    }
  }

  const remaining = applicableItems.filter(item => !item.checked)
  const checkedLocalRouteItems = applicableItems.filter(item => item.kind === 'route-pickup' && checkedRoutePickups[item.id] === true)
  return { gate, applicableItems, remaining, checkedLocalRouteItems, safeToAdvance: remaining.length === 0 }
}

export function evaluateCutoffs(
  data: MasterData,
  completedItems: Record<string, boolean>,
  checkedRoutePickups: Readonly<Record<string, true>>,
  playstyle: PlaystyleMode,
  learnedBlueMagic: Record<string, boolean>,
): EvaluatedPreCutoffGate[] {
  const index = cutoffIndex(data)
  return PRE_CUTOFF_GATES.map(gate => evaluateCutoff(gate, index, completedItems, checkedRoutePickups, playstyle, learnedBlueMagic))
}

export function findNextUnresolvedCutoff(
  activeChapterId: string,
  chapters: Chapter[],
  evaluated: EvaluatedPreCutoffGate[],
): EvaluatedPreCutoffGate | null {
  const chapterRank = new Map(chapters.map((chapter, index) => [chapter.id, index]))
  const currentRank = chapterRank.get(activeChapterId) ?? 0
  return evaluated.find(entry => !entry.safeToAdvance && (chapterRank.get(entry.gate.chapterId) ?? 0) >= currentRank)
    ?? evaluated.find(entry => !entry.safeToAdvance)
    ?? null
}

// ─── Playstyle Completion Math ────────────────────────────────────────────────

export interface PlaystyleSummaryStats {
  playstyle: PlaystyleMode
  seedRank: string
  doneTracked: number
  totalTracked: number
  overallPct: number
  achDone: number
  achTotal: number
  missDone: number
  missTotal: number
  gfDone: number
  gfTotal: number
  cardDone: number
  cardTotal: number
  sidequestDone: number
  sidequestTotal: number
  blueMagicDone: number
  blueMagicTotal: number
  routePickupDone: number
  routePickupTotal: number
}

export function seedRankFromPercent(pct: number): string {
  if (pct >= 100) return 'A'
  return String(Math.max(1, Math.min(30, Math.floor((pct / 100) * 30) + 1))).padStart(2, '0')
}

export function computePlaystyleSummary(
  data: MasterData,
  completedItems: Record<string, boolean>,
  checkedRoutePickups: Readonly<Record<string, true>>,
  playstyle: PlaystyleMode,
  learnedBlueMagic: Record<string, boolean> = {},
): PlaystyleSummaryStats {
  const allCps = data.chapters.flatMap(ch => ch.checkpoints)
  const visibleCps = allCps.filter(cp => isCheckpointVisibleInPlaystyle(cp, playstyle))

  const visibleAchs = visibleCps.filter(cp => cp.type === 'achievement')
  const visibleMisses = visibleCps.filter(cp => cp.type === 'missable')

  const achDone = visibleAchs.filter(cp => isCheckpointComplete(cp.id, completedItems)).length
  const missDone = visibleMisses.filter(cp => isCheckpointComplete(cp.id, completedItems)).length
  const cpDone = visibleCps.filter(cp => isCheckpointComplete(cp.id, completedItems)).length

  const gfTotal = playstyle === '100%' ? data.lookup.gfs.length : 0
  const gfDone =
    playstyle === '100%'
      ? data.lookup.gfs.filter(gf => completedItems[gf.id] === true).length
      : 0

  const cardTotal = playstyle === '100%' ? data.lookup.cards.length : 0
  const cardDone =
    playstyle === '100%'
      ? data.lookup.cards.filter(card => completedItems[card.id] === true).length
      : 0

  const sidequestTotal = playstyle === '100%' ? SIDEQUESTS.length : 0
  const sidequestDone =
    playstyle === '100%'
      ? SIDEQUESTS.filter(sq => completedItems[`sidequest-${sq.id}`] === true).length
      : 0

  const learnableBlueMagic = BLUE_MAGIC.filter(ability => !ability.knownByDefault)
  const blueMagicTotal = playstyle === '100%' ? learnableBlueMagic.length : 0
  const blueMagicDone =
    playstyle === '100%'
      ? learnableBlueMagic.filter(ability => learnedBlueMagic[ability.id] === true).length
      : 0

  const visibleRoutePickups =
    playstyle === '100%'
      ? ROUTE_PICKUPS
      : ROUTE_PICKUPS.filter(pickup => pickup.modes.includes(playstyle))
  const routePickupTotal = visibleRoutePickups.length
  const routePickupDone = visibleRoutePickups.filter(
    pickup => isRoutePickupComplete(pickup.id, checkedRoutePickups, completedItems),
  ).length

  const totalTracked =
    visibleCps.length +
    gfTotal +
    cardTotal +
    sidequestTotal +
    blueMagicTotal +
    routePickupTotal
  const doneTracked =
    cpDone +
    gfDone +
    cardDone +
    sidequestDone +
    blueMagicDone +
    routePickupDone
  const overallPct = totalTracked > 0 ? Math.round((doneTracked / totalTracked) * 100) : 0

  return {
    playstyle,
    seedRank: seedRankFromPercent(overallPct),
    doneTracked,
    totalTracked,
    overallPct,
    achDone,
    achTotal: visibleAchs.length,
    missDone,
    missTotal: visibleMisses.length,
    gfDone,
    gfTotal,
    cardDone,
    cardTotal,
    sidequestDone,
    sidequestTotal,
    blueMagicDone,
    blueMagicTotal,
    routePickupDone,
    routePickupTotal,
  }
}

export function computeChapterPlaystyleProgress(
  chapter: Chapter,
  completedItems: Record<string, boolean>,
  checkedRoutePickups: Readonly<Record<string, true>>,
  playstyle: PlaystyleMode,
): { done: number; total: number; pct: number } {
  const visibleCps = chapter.checkpoints.filter(cp => isCheckpointVisibleInPlaystyle(cp, playstyle))
  const visiblePickups = ROUTE_PICKUPS.filter(
    pickup => pickup.chapterId === chapter.id && pickup.modes.includes(playstyle),
  )
  const total = visibleCps.length + visiblePickups.length
  if (total === 0) return { done: 0, total: 0, pct: 0 }
  const done =
    visibleCps.filter(cp => isCheckpointComplete(cp.id, completedItems)).length +
    visiblePickups.filter(pickup => isRoutePickupComplete(pickup.id, checkedRoutePickups, completedItems)).length
  return {
    done,
    total,
    pct: Math.round((done / total) * 100),
  }
}
