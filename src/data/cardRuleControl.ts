export type CardRegionName =
  | 'Balamb'
  | 'Dollet'
  | 'Galbadia'
  | 'Centra'
  | 'FH'
  | 'Trabia'
  | 'Esthar'
  | 'Lunar'

export interface CardRngVersionRow {
  id: string
  mechanic: string
  ps1: string
  pc: string
  remastered: string
  takeaway: string
}

export interface RemasteredRuleStep {
  step: number
  title: string
  detail: string
}

export interface RegionalRulePlaybook {
  id: string
  region: CardRegionName
  areas: string[]
  startingRules: string[]
  queenLocation: string
  remasteredRoute: string
  alternateRoute: string
  driftWarning: string
}

export interface TradeRuleMechanic {
  id: string
  title: string
  chanceSummary: string
  detail: string
  playerTip: string
}

export interface QueenMovementDestination {
  destination: CardRegionName
  chancePercent: number
  note?: string
}

export interface QueenMovementRow {
  fromRegion: CardRegionName
  destinations: QueenMovementDestination[]
  hintNote: string
}

export interface QueenCardChainEntry {
  step: number
  loseCard: string
  createdCard: string
  newOwner: string
  ownerLocation: string
  recoveryNote: string
}

export interface Disc4CardRecovery {
  cutoffSummary: string
  recommendedLock: string
  leftDiamond: {
    location: string
    rulesUsed: string
    requirement: string
    detail: string
    repeatable: boolean
  }
  escapePodQueen: {
    location: string
    rulesUsed: string
    tradeRule: string
    detail: string
    repeatable: boolean
  }
  pupuWarning: {
    cardName: string
    cardLevel: number
    recoverable: boolean
    detail: string
  }
}

export const CARD_RNG_VERSION_ROWS: CardRngVersionRow[] = [
  {
    id: 'reset-behavior',
    mechanic: 'Soft Reset vs. Exit Hard Reset',
    ps1: 'Pressing L1 + L2 + R1 + R2 + Start + Select soft-resets the game while keeping the game’s random-number sequence (RNG) at its current spot across save loads.',
    pc: 'Soft reset works and keeps the game’s random-number sequence (RNG) intact just like the 1999 PS1 release.',
    remastered: 'Soft reset is removed. Choosing Exit from the menu performs a hard reset that rewinds the game’s random-number sequence (RNG) back to Step 1 every single time.',
    takeaway: 'In FFVIII Remastered, quitting to the title screen and reloading guarantees the exact same starting point every time, so you do not need a separate setup save.',
  },
  {
    id: 'dollet-magazines',
    mechanic: 'Dollet Pub Magazine Stack',
    ps1: 'Checking the stack of magazines in the Dollet Pub advances the random-number sequence (RNG) by +1.',
    pc: 'Checking the Dollet Pub magazine stack advances the random-number sequence (RNG) by +1.',
    remastered: 'Has NO effect on card rule randomness in FFVIII Remastered.',
    takeaway: 'Ignore older PS1 recipes that ask you to inspect the Dollet Pub magazine stack when playing Remastered.',
  },
  {
    id: 'draw-point-examine',
    mechanic: 'Draw Point Examination',
    ps1: 'Examining any Draw Point advances the random-number sequence (RNG) by +1, even if it is empty or you cancel without drawing.',
    pc: 'Examining any Draw Point advances the random-number sequence (RNG) by +1 without needing to draw.',
    remastered: 'Advances the random-number sequence (RNG) by +1 on every version — even when the Draw Point is completely empty or nobody has Draw equipped.',
    takeaway: 'Your #1 reliable tool in FFVIII Remastered. Examine a nearby Draw Point without drawing to step cleanly through outcomes.',
  },
  {
    id: 'speed-boost',
    mechanic: '3× Speed Boost',
    ps1: 'Not present on the original 1999 PS1 release.',
    pc: 'Included in the 2013 Steam edition; turn it off while manipulating card rules.',
    remastered: 'MUST be turned OFF during rule manipulation. Leaving 3× Speed active alters background frame timing and causes unpredictable drift.',
    takeaway: 'Always toggle 3× Speed OFF before reloading your save to spread or abolish a rule.',
  },
]

export const REMASTERED_RULE_STEPS: RemasteredRuleStep[] = [
  {
    step: 1,
    title: 'Turn off 3× Speed and carry a rule the target lacks',
    detail: 'Disable the 3× Speed boost first. Then play one game in a region that has a rule your target region does not have (such as Galbadia’s Same or Balamb’s Open) so target players offer to mix rules.',
  },
  {
    step: 2,
    title: 'Save at a quiet Save Point',
    detail: 'Save on the World Map or at a Save Point on a still screen with no roaming townspeople, running soldiers, or animated fountains, because moving background scenes shift the game’s random-number sequence (RNG).',
  },
  {
    step: 3,
    title: 'Quit to the title screen and reload',
    detail: 'Use Exit from the menu to return to the title screen and reload your save. This hard reset rewinds the random-number sequence (RNG) cleanly back to Step 1.',
  },
  {
    step: 4,
    title: 'Examine a nearby Draw Point 0, 1, 2… times without drawing',
    detail: 'Walk to a nearby Draw Point, inspect it, and cancel out without drawing (even empty Draw Points work). Each check advances the sequence by +1. Try 0 checks first; if you do not get the spread or abolish you want, reload and try 1, 2, 3, and so on.',
  },
  {
    step: 5,
    title: 'Accept the mix and quit at the rules screen',
    detail: 'Challenge your target player, accept when they ask to mix rules, and select Quit on the rules screen — you never have to play out the match. Check the result message: save immediately when the desired rule spreads or a bad rule is abolished.',
  },
]

export const REGIONAL_RULE_PLAYBOOKS: RegionalRulePlaybook[] = [
  {
    id: 'region-balamb',
    region: 'Balamb',
    areas: ['Balamb Garden', 'Balamb Town', 'Balamb Harbor'],
    startingRules: ['Open'],
    queenLocation: 'Balamb Town — outside the Train Station',
    remasteredRoute: 'Harbor Rule Reset: Challenge and accept a game with the Student Skipping Class sitting by the Balamb Harbor pier (if he is absent, exit to the World Map and re-enter town). Accepting his match clears ALL Balamb special rules cleanly while leaving the Trade Rule untouched. Afterward, carry Open from another region (such as the FH man at the harbor from Disc 2 onward) to spread Open back to Balamb.',
    alternateRoute: 'If you arrive in Balamb carrying unwanted rules from another region, keep refusing when NPCs ask to mix rules until they stop asking before you play.',
    driftWarning: 'Balamb Town has several roaming townspeople that drift the random-number sequence (RNG), so use the Harbor Student reset instead of Draw Point timing inside town.',
  },
  {
    id: 'region-dollet',
    region: 'Dollet',
    areas: ['Dollet Town', 'Dollet Pub', 'Dollet Hotel', 'Artist’s House'],
    startingRules: ['Random', 'Elemental'],
    queenLocation: 'Dollet Pub — upstairs (2F)',
    remasteredRoute: 'Queen in Dollet Route: Carry Galbadia’s rules (Open + Same), save inside Dollet Hotel, quit to the title screen, and reload. Exit the hotel and step back inside right away, refuse the Girl in Green twice, then accept and quit on the 3rd challenge to spread Open (Pass 1). Re-carry Galbadia’s rules and repeat the same loop to abolish Random (Pass 2).',
    alternateRoute: 'Queen Elsewhere Route: While the Queen is not in Dollet, save on the World Map just outside Dollet, quit to the title screen, and reload. Walk straight to the Rental Shop Girl (avoiding the fountain screen completely): accept and quit twice to spread Open, then re-carry Galbadia’s rules, reload, refuse 4 times, and accept and quit on the 5th challenge to abolish Random.',
    driftWarning: 'The Dollet Town Square fountain and roaming townspeople drift the random sequence rapidly, and the Dollet Pub magazine stack has NO effect in FFVIII Remastered.',
  },
  {
    id: 'region-galbadia',
    region: 'Galbadia',
    areas: ['Timber', 'Galbadia Garden', 'Deling City', 'D-District Prison', 'East Academy Station'],
    startingRules: ['Same'],
    queenLocation: 'Deling City — inside Galbadia Hotel',
    remasteredRoute: 'Keep Same active in Galbadia through Discs 1 and 2 as a safe carrier rule for abolishing Random and Sudden Death elsewhere. Spread Open early in Disc 1 via Watts on the Forest Owls train or in Timber, then abolish Same last on Disc 3: save at the Tomb of the Unknown King Save Point, quit and reload, examine the entrance Draw Point, and fly to the Timber Guard.',
    alternateRoute: 'To clear Same earlier, save at Timber Hotel and test with the woman beside the model train while carrying a clean outside rule, reloading if Same remains.',
    driftWarning: 'Avoid abolishing Same before you finish cleaning up Dollet, Centra, FH, and Trabia unless you have another harmless carrier rule ready to trigger mixing.',
  },
  {
    id: 'region-centra',
    region: 'Centra',
    areas: ['Winhill', 'Edea’s House (Disc 3 Cid & Edea)'],
    startingRules: ['Same', 'Plus', 'Random'],
    queenLocation: 'Winhill — Hotel / Flower Restaurant',
    remasteredRoute: 'Edea’s House Route: Carry a clean outside ruleset containing a rule Centra lacks, save on the World Map outside Edea’s House, quit to the title screen, and reload. Examine the bedroom Curaga Draw Point without drawing, then challenge Edea to abolish Random, Plus, and Same.',
    alternateRoute: 'Winhill Route: Reveal the hidden Save Point inside Winhill’s Vacant House (Move-Find), quit to the title screen and reload, examine the Town Square stairs Draw Point without drawing, and challenge the man sitting on the bench.',
    driftWarning: 'Spread Open first or carry a single outside rule Centra does not already use so players keep offering to mix rules until Random and Plus are gone.',
  },
  {
    id: 'region-fh',
    region: 'FH',
    areas: ['Fisherman’s Horizon', 'FH man at Balamb Harbor (from Disc 2 onward)'],
    startingRules: ['Elemental', 'Sudden Death'],
    queenLocation: 'Fisherman’s Horizon — Railroad Tracks near the Save Point',
    remasteredRoute: 'Mayor Dobe Route: Save at the Rail Bridge Save Point, quit to the title screen, and reload. Walk to Mayor Dobe’s House, examine the upstairs Ultima Draw Point without drawing (it still counts even when empty), and challenge Mayor Dobe.',
    alternateRoute: 'Railroad Tracks Route: Save beside the train on the tracks, quit and reload, examine the adjacent Draw Point without drawing, and challenge Familiar Face No. 3. Carry Balamb’s Open first to spread Open, then Galbadia’s Open + Same to abolish Sudden Death and Elemental.',
    driftWarning: 'Always abolish Sudden Death before chasing Flo’s Irvine card so a tied round never drags your rare cards into a sudden-death gamble.',
  },
  {
    id: 'region-trabia',
    region: 'Trabia',
    areas: ['Trabia Garden', 'Shumi Village', 'Trabia Exchange Student in Galbadia Garden (Disc 1 only)'],
    startingRules: ['Random', 'Plus'],
    queenLocation: 'Shumi Village — Hotel',
    remasteredRoute: 'Disc 1 Galbadia Garden Route: Save at the Galbadia Garden Main Hall Save Point, quit to the title screen, and reload. Walk past the ice rink to the Locker Room, examine the Life Draw Point without drawing, and challenge the Trabia Exchange Student (Disc 1 only!) to abolish Random and Plus early.',
    alternateRoute: 'Disc 2 Trabia Garden Route: If you missed the Disc 1 student, save inside the Trabia Garden Classroom, quit and reload, examine the Courtyard Fountain Thundaga Draw Point without drawing, and challenge Selphie’s Friend.',
    driftWarning: 'The Trabia Exchange Student disappears after Disc 1. Clearing Random and Plus before Disc 4 is especially valuable because Left Diamond aboard the Ragnarok uses Trabia rules.',
  },
  {
    id: 'region-esthar',
    region: 'Esthar',
    areas: ['Esthar City', 'Seaside Station', 'Presidential Palace', 'Odine’s Lab'],
    startingRules: ['Elemental', 'Same Wall'],
    queenLocation: 'Esthar Presidential Palace — by the elevator',
    remasteredRoute: 'Seaside Station Route: Save on the World Map outside the Sorceress Memorial, quit to the title screen, and reload. Examine the exterior Stop Draw Point without drawing, then travel to Seaside Station and challenge the Old Man.',
    alternateRoute: 'Rear-Entrance Route: Enter Esthar City from the rear to stay off the busy main streets, and challenge the Rental Shop Soldier after stepping the sequence at the Sorceress Memorial Stop Draw Point.',
    driftWarning: 'Running Esthar soldiers along the main streets and Palace plaza cause heavy drift — avoid those screens. Note that Same Wall stays hidden in the rule list unless Same is also active.',
  },
  {
    id: 'region-lunar',
    region: 'Lunar',
    areas: ['Lunar Gate', 'Lunar Base (Piet & Ellone)', 'Escape Pod Crash Site (Disc 3 Piet)'],
    startingRules: ['Open', 'Same', 'Plus', 'Random', 'Sudden Death', 'Same Wall', 'Elemental'],
    queenLocation: 'Lunar Gate — Hallway',
    remasteredRoute: 'Lunar Gate Route (works both during Zell’s Esthar trip and after returning from space): Save on the World Map outside the Sorceress Memorial, quit to the title screen, and reload. Examine the exterior Stop Draw Point without drawing, head to Lunar Gate, and challenge the Security Guard (he refuses twice and accepts on the 3rd ask).',
    alternateRoute: 'All-7-Rules Self-Abolish & Space Option: Because Lunar begins with all 7 rules, NPCs will not ask to mix until 1 rule self-abolishes first. Accepting and quitting has a chance to self-abolish a rule — try to drop Same Wall or Elemental first so Esthar’s rules can mix with Lunar. Lunar Base in space has no Draw Point, so you can clean Lunar Gate beforehand or postpone Piet (Alexander) until the Escape Pod Crash Site on Earth.',
    driftWarning: 'Self-abolishing the first rule is a random chance, not guaranteed on the first quit. Ellone’s Laguna card is Lunar Base-only on Disc 3, though Left Diamond can recover it on Disc 4 if you finish the CC Group quest.',
  },
]

export const TRADE_RULE_MECHANICS: TradeRuleMechanic[] = [
  {
    id: 'adoption',
    title: 'Queen’s Region Adoption',
    chanceSummary: '~35% chance in the Queen’s region',
    detail: 'Every match played in the Queen of Cards’ current region has roughly a 35% chance to adopt her personal Trade Rule — the last Trade Rule she displayed on her rules screen. You can change her personal Trade Rule by challenging, accepting, checking the rule, and quitting without finishing a match.',
    playerTip: 'Keep challenging and quitting the Queen until All appears, stop talking to her right away, and play regular NPCs in her region so All takes hold.',
  },
  {
    id: 'dominance',
    title: 'Dominance Spread',
    chanceSummary: '~10% × dominance points (max 10 points)',
    detail: 'One region is dominant at any time, up to 10 points (+1 per game played in that region, −1 per game played elsewhere; at 0 points, the region you just played in becomes dominant at 1). Each match has roughly a 10% chance per dominance point (~98% at 10 points) for a random region to adopt the dominant region’s Trade Rule.',
    playerTip: 'Play repeated matches in a region that already uses All to naturally push All across the rest of the world.',
  },
  {
    id: 'degeneration',
    title: 'Degeneration Directly to One',
    chanceSummary: 'Drops straight to One over time',
    detail: 'Playing matches builds up an increasing chance for a random region’s Trade Rule to reset directly back to One. There is no All → Direct → Diff step-down ladder; if Direct appears, it spread from the Queen or another region.',
    playerTip: 'All is the fastest Trade Rule for farming cards. Always check the rules screen before pressing Play and back out immediately if Direct shows up.',
  },
]

/** Exact order in which paying the Queen 30,000 Gil adds the first missing special rule. */
export const QUEEN_SPECIAL_RULE_ORDER = [
  'Open',
  'Same',
  'Plus',
  'Random',
  'Sudden Death',
  'Same Wall',
  'Elemental',
] as const

export const QUEEN_SPECIAL_RULE_FEE_GIL = 30000

/**
 * Queen movement triggers whenever the total number of Level 8–10 Rare Cards she holds changes
 * (winning or losing a Rare Card with her; swapping 1 for 1 under Direct does not move her).
 */
export const QUEEN_MOVEMENT_ROWS: QueenMovementRow[] = [
  {
    fromRegion: 'Balamb',
    destinations: [
      { destination: 'Galbadia', chancePercent: 62.5 },
      { destination: 'Dollet', chancePercent: 37.5 },
    ],
    hintNote: 'Names her exact destination region after the match.',
  },
  {
    fromRegion: 'Dollet',
    destinations: [
      { destination: 'Galbadia', chancePercent: 62.5 },
      { destination: 'Balamb', chancePercent: 37.5 },
    ],
    hintNote: 'Names her exact destination region after the match.',
  },
  {
    fromRegion: 'Galbadia',
    destinations: [
      { destination: 'FH', chancePercent: 62.5 },
      { destination: 'Balamb', chancePercent: 12.5 },
      { destination: 'Dollet', chancePercent: 12.5 },
      { destination: 'Centra', chancePercent: 12.5 },
    ],
    hintNote: 'Names her exact destination region after the match.',
  },
  {
    fromRegion: 'Centra',
    destinations: [
      { destination: 'Dollet', chancePercent: 37.5 },
      { destination: 'Galbadia', chancePercent: 37.5 },
      { destination: 'FH', chancePercent: 25 },
    ],
    hintNote: 'Names her exact destination region after the match.',
  },
  {
    fromRegion: 'FH',
    destinations: [
      { destination: 'Esthar', chancePercent: 62.5 },
      { destination: 'Centra', chancePercent: 25, note: 'Winhill' },
      { destination: 'Dollet', chancePercent: 12.5 },
    ],
    hintNote: 'Names her exact destination region after the match.',
  },
  {
    fromRegion: 'Trabia',
    destinations: [
      { destination: 'Dollet', chancePercent: 50 },
      { destination: 'Balamb', chancePercent: 25 },
      { destination: 'Lunar', chancePercent: 25, note: 'Says “somewhere far away”' },
    ],
    hintNote: 'Says “somewhere far away” when heading to Lunar Gate.',
  },
  {
    fromRegion: 'Esthar',
    destinations: [
      { destination: 'Lunar', chancePercent: 50, note: 'Says “somewhere far away”' },
      { destination: 'Trabia', chancePercent: 25 },
      { destination: 'Dollet', chancePercent: 12.5 },
      { destination: 'FH', chancePercent: 12.5 },
    ],
    hintNote: 'Says “somewhere far away” when heading to Lunar Gate.',
  },
  {
    fromRegion: 'Lunar',
    destinations: [
      { destination: 'Balamb', chancePercent: 12.5 },
      { destination: 'Dollet', chancePercent: 12.5 },
      { destination: 'Galbadia', chancePercent: 12.5 },
      { destination: 'Centra', chancePercent: 12.5 },
      { destination: 'FH', chancePercent: 12.5 },
      { destination: 'Trabia', chancePercent: 12.5 },
      { destination: 'Esthar', chancePercent: 12.5 },
      { destination: 'Lunar', chancePercent: 12.5 },
    ],
    hintNote: 'Gives NO hint at all when leaving Lunar — every one of the 8 regions has an equal 12.5% chance.',
  },
]

/**
 * Lose each card to the Queen while she is in Dollet (or while sending her to Dollet).
 * Recover every surrendered card from the Queen’s Son in the Dollet Artist’s House.
 */
export const QUEEN_CARD_CHAIN: QueenCardChainEntry[] = [
  {
    step: 1,
    loseCard: 'MiniMog',
    createdCard: 'Kiros',
    newOwner: 'Man in black',
    ownerLocation: 'Deling City — Shopping Arcade (across from the Junk Shop)',
    recoveryNote: 'Win MiniMog back from the Queen’s Son in the Dollet Artist’s House.',
  },
  {
    step: 2,
    loseCard: 'Sacred',
    createdCard: 'Irvine',
    newOwner: 'Flo (Mayor Dobe’s wife)',
    ownerLocation: 'Fisherman’s Horizon — Mayor Dobe’s House',
    recoveryNote: 'Win Sacred back from the Queen’s Son in the Dollet Artist’s House.',
  },
  {
    step: 3,
    loseCard: 'Chicobo',
    createdCard: 'Chubby Chocobo',
    newOwner: 'Student sitting on bench',
    ownerLocation: 'Balamb Garden — bench outside the Library',
    recoveryNote: 'Win Chicobo back from the Queen’s Son in the Dollet Artist’s House.',
  },
  {
    step: 4,
    loseCard: 'Alexander',
    createdCard: 'Doomtrain',
    newOwner: 'Pub Owner (man in purple)',
    ownerLocation: 'Timber — Pub (~10% play rate per match)',
    recoveryNote: 'Win Alexander back from the Queen’s Son in the Dollet Artist’s House.',
  },
  {
    step: 5,
    loseCard: 'Doomtrain',
    createdCard: 'Phoenix',
    newOwner: 'Presidential Aide (in blue)',
    ownerLocation: 'Esthar City — Presidential Palace',
    recoveryNote: 'Win Doomtrain back from the Queen’s Son in the Dollet Artist’s House.',
  },
]

export const DISC4_CARD_RECOVERY: Disc4CardRecovery = {
  cutoffSummary: 'Crossing beyond Mobile Type 8 at the end of Disc 3 permanently locks the Queen of Cards’ associated region and personal Trade Rule for all of Disc 4.',
  recommendedLock: 'Lock the Queen on Lunar + All before crossing Mobile Type 8 so CC King and Disc 4 farming stay fast.',
  leftDiamond: {
    location: 'Ragnarok Hangar (Disc 4)',
    rulesUsed: 'Trabia rules',
    requirement: 'Complete the CC Group sidequest in Balamb Garden before the end of Disc 3.',
    detail: 'Left Diamond plays infinite repeats of ALL missing Level 8–10 Rare Cards — including all 5 Queen of Cards creations — even if you Card Mod them for endgame items and want to win them back.',
    repeatable: true,
  },
  escapePodQueen: {
    location: 'Escape Pod Crash Site (southeast Esthar peninsula, Disc 4)',
    rulesUsed: 'Fixed ruleset: all special rules EXCEPT Open',
    tradeRule: 'One',
    detail: 'Available even if you skipped the CC Group quest. She plays any of the 5 Queen-created cards you do not currently hold, but ONLY ONCE each — if you Card Mod or lose one afterward, she will not play it again.',
    repeatable: false,
  },
  pupuWarning: {
    cardName: 'PuPu',
    cardLevel: 5,
    recoverable: false,
    detail: 'PuPu is a unique Level 5 card that is NEVER played by any NPC — not Left Diamond, not the CC Group, and not the Queen of Cards. It is permanently lost if you kill or devour PuPu instead of feeding it 5 Elixirs, or if you ever Card Mod the PuPu card.',
  },
}
