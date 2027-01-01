export type CoreJunctionStat =
  | 'HP'
  | 'Str'
  | 'Vit'
  | 'Mag'
  | 'Spr'
  | 'Spd'
  | 'Eva'
  | 'Hit'
  | 'Luck'

export interface RecommendedSpellBonus {
  spell: string
  bonus: string
}

export interface JunctionSlotRecommendation {
  stat: CoreJunctionStat
  recommendedSpells: RecommendedSpellBonus[]
  zeroExpRoute: string
  standardRoute: string
  note: string
}

export interface JunctionDiscTier {
  disc: 1 | 2 | 3 | 4
  title: string
  window: string
  summary: string
  slots: JunctionSlotRecommendation[]
}

export interface EndgameDefenseLoadout {
  id: string
  title: string
  target: string
  abilityNeeded: string
  elemAtkRule: string
  elemDefSpells: string[]
  elemDefResult: string
  stDefSpells: string[]
  stDefResult: string
  recommendedAbilities: string[]
  tacticalNote: string
  versionNote?: string
}

export const JUNCTION_DISC_TIERS: JunctionDiscTier[] = [
  {
    disc: 1,
    title: 'Disc 1 — Early Power Spikes',
    window: 'Balamb Garden → Deling City',
    summary: 'Unlock Card (40 AP) and Card Mod (80 AP) on Quezacotl plus the 30 AP magic refinement abilities on Shiva, Ifrit, Siren, and Diablos to build mid-game stats without gaining a single level.',
    slots: [
      {
        stat: 'HP',
        recommendedSpells: [
          { spell: 'Water', bonus: '+300' },
          { spell: 'Curaga', bonus: '+2,200' },
          { spell: 'Quake', bonus: '+2,600' },
          { spell: 'Tornado', bonus: '+3,000' },
        ],
        zeroExpRoute: 'Quezacotl Card (40 AP) + Card Mod (80 AP): 5× Fastitocalon-F Cards → Water Crystal → 50 Water (Shiva I Mag-RF, 30 AP); buy 10 Tents (1,000 Gil each) → 100 Curaga (Siren L Mag-RF, 30 AP); 5× Armadodo Cards → 5 Dino Bones → 100 Quake (Diablos Time Mag-RF, 30 AP); 5× Abyss Worm Cards → 5 Windmills → 100 Tornado (Quezacotl T Mag-RF, 30 AP).',
        standardRoute: 'Card Fastitocalon-F on Balamb Beach for Fish Fins (20 Water each), buy Tents right after Dollet for Curaga, and mug or drop Dino Bones from Training Center T-Rexaurs for Quake.',
        note: 'Buying 10 Tents for 100 Curaga (+2,200 HP) right after the Dollet exam is the fastest survivability boost on Disc 1.',
      },
      {
        stat: 'Str',
        recommendedSpells: [
          { spell: 'Water', bonus: '+20' },
          { spell: 'Firaga / Blizzaga / Thundaga', bonus: '+30' },
          { spell: 'Demi', bonus: '+34' },
          { spell: 'Quake', bonus: '+40' },
          { spell: 'Tornado', bonus: '+48' },
        ],
        zeroExpRoute: '5× Abyss Worm Cards → 100 Tornado (Quezacotl Card Mod 80 AP + T Mag-RF 30 AP); 5× Armadodo Cards → 100 Quake or 4× Gesper Cards → 120 Demi (Diablos Time Mag-RF, 30 AP); 1× Snow Lion Card → 20 Blizzaga (Shiva I Mag-RF, 30 AP); 1× Blitz Card → 20 Thundaga (Quezacotl T Mag-RF, 30 AP); optional 1× Quistis Card → 3 Samantha Souls → 180 Triple (+70 Str, Diablos Time Mag-RF, 30 AP).',
        standardRoute: 'Draw Demi from Diablos at any level during the Magical Lamp fight, or draw -ga spells from Lv. 30+ enemies if leveling normally.',
        note: 'Tornado (+48) paired with Ifrit’s Str+20% and Str+40% lets Squall tear through every Disc 1 boss.',
      },
      {
        stat: 'Vit',
        recommendedSpells: [
          { spell: 'Cure', bonus: '+15' },
          { spell: 'Flare', bonus: '+26' },
          { spell: 'Curaga', bonus: '+65' },
          { spell: 'Meltdown', bonus: '+80' },
        ],
        zeroExpRoute: '10× Gayla Cards → 10 Mystery Fluids → 100 Meltdown (Quezacotl Card Mod 80 AP + Diablos ST Mag-RF 30 AP); buy 10 Tents → 100 Curaga (Siren L Mag-RF, 30 AP); optional 10× Ruby Dragon Cards → Inferno Fang → 20 Flare (Ifrit F Mag-RF, 30 AP).',
        standardRoute: 'Use Cure early, refine Tents into Curaga after Dollet, and mug Mystery Fluids from Gaylas (any level, ST Mag-RF) or draw Meltdown from Lv. 30+ Gaylas and Bombs on Disc 2.',
        note: 'Meltdown (+80) is the strongest dedicated Vit spell in the entire game. Flare only gives +26 Vit at 100 stock and is much better saved for Str (+56) or Elem-Def.',
      },
      {
        stat: 'Mag',
        recommendedSpells: [
          { spell: 'Water', bonus: '+18' },
          { spell: 'Demi', bonus: '+36' },
          { spell: 'Quake', bonus: '+40' },
          { spell: 'Tornado', bonus: '+42' },
          { spell: 'Pain', bonus: '+60' },
        ],
        zeroExpRoute: '10× Tri-Face Cards → 10 Curse Spikes → 100 Pain (Quezacotl Card Mod 80 AP + Diablos ST Mag-RF 30 AP); 5× Abyss Worm Cards → 100 Tornado (Quezacotl T Mag-RF, 30 AP); 4× Gesper Cards → 120 Demi (Diablos Time Mag-RF, 30 AP).',
        standardRoute: 'Draw Demi directly from Diablos at any level, or draw Pain from Lv. 30+ Ochu in Roshfall / Galbadia forests.',
        note: 'High Mag dramatically improves Draw success and lets you pull 9 spells per turn from bosses.',
      },
      {
        stat: 'Spr',
        recommendedSpells: [
          { spell: 'Cure', bonus: '+15' },
          { spell: 'Life', bonus: '+50' },
          { spell: 'Death', bonus: '+58' },
          { spell: 'Curaga', bonus: '+65' },
        ],
        zeroExpRoute: 'Buy 10 Tents → 100 Curaga (Siren L Mag-RF, 30 AP); 4× Tonberry Cards → 4 Chef’s Knives → 120 Death (Siren L Mag-RF, 30 AP); 5× Torama Cards → Life Ring → 20 Life (Siren L Mag-RF, 30 AP).',
        standardRoute: 'Refine Tents into Curaga after Dollet and grab the Life Draw Point in Galbadia Garden’s Locker Room.',
        note: 'Curaga (+65) gives outstanding early magic defense once Tornado or Quake takes over HP.',
      },
      {
        stat: 'Spd',
        recommendedSpells: [
          { spell: 'Slow', bonus: '+40' },
          { spell: 'Haste', bonus: '+50' },
        ],
        zeroExpRoute: 'No GF has Spd-J until Disc 2 Pandemona. Pre-stock 100 Haste early via 20× Grat / Buel / Jelleye Cards → 20 Magic Stones → 100 Haste (Quezacotl Card Mod 80 AP + Diablos Time Mag-RF 30 AP).',
        standardRoute: 'Reveal the hidden Haste Draw Point in the center of Galbadia Garden’s Main Hall with Move-Find.',
        note: 'No Spd-J GF joins on Disc 1 — keep Haste stocked so you can equip it the moment you draw Pandemona in Disc 2 Balamb Town.',
      },
      {
        stat: 'Eva',
        recommendedSpells: [
          { spell: 'Aero', bonus: '+7%' },
          { spell: 'Haste', bonus: '+8%' },
          { spell: 'Tornado', bonus: '+13%' },
        ],
        zeroExpRoute: 'No GF learns Eva-J until Disc 3 Cactuar or Eden (unless you use a rare Aegis Amulet). Pre-stock Tornado (+13% menu display) from 5× Abyss Worm Cards (Quezacotl Card Mod 80 AP + T Mag-RF 30 AP).',
        standardRoute: 'Draw Aero from Thrustaevis around Galbadia or hold Tornado for Disc 3.',
        note: 'Eva-J unlocks in earnest on Disc 3 — keep Tornado working on Str or HP during Disc 1.',
      },
      {
        stat: 'Hit',
        recommendedSpells: [
          { spell: 'Blind', bonus: '+30%' },
          { spell: 'Tornado', bonus: '+38%' },
          { spell: 'Double', bonus: '+40%' },
        ],
        zeroExpRoute: 'Diablos learns Hit-J (120 AP). Refine 5× Grendel Cards → 5 Dragon Fins → 100 Double (Quezacotl Card Mod 80 AP + Diablos Time Mag-RF 30 AP), or refine Blind via Diablos ST Mag-RF (30 AP).',
        standardRoute: 'Draw Double directly from Elvoret (all levels) atop the Dollet Communications Tower.',
        note: 'Squall and Seifer have native 255% Hit (and Selphie’s Strange Vision grants 255% Hit), so Hit-J does nothing for them — assign Hit-J to Zell, Irvine, Rinoa, or Quistis.',
      },
      {
        stat: 'Luck',
        recommendedSpells: [
          { spell: 'Float', bonus: '+20' },
          { spell: 'Death', bonus: '+38' },
          { spell: 'Pain', bonus: '+40' },
        ],
        zeroExpRoute: 'No GF learns Luck-J until Disc 3 Cactuar (or mugging Odin’s Luck-J Scroll on Disc 2). Pre-stock Pain (+40) from Tri-Face Cards (Diablos ST Mag-RF, 30 AP), Death (+38) from Tonberry Cards (Siren L Mag-RF, 30 AP), or Float (+20 flat bonus).',
        standardRoute: 'Draw Float from the visible Draw Point outside the Tomb of the Unknown King.',
        note: 'Luck is a flat integer, not a percentage — 100 Float gives +20 Luck and makes an easy starter stock until Aura or Pain takes over.',
      },
    ],
  },
  {
    disc: 2,
    title: 'Disc 2 — Speed, Spirit & Triple Online',
    window: 'D-District Prison → Battle of the Gardens',
    summary: 'Pandemona and Cerberus bring your first Spd-J slots, Leviathan’s Supt Mag-RF (30 AP) unlocks Reflect and Aura refinement, and Triple arrives from the Quistis Card, Odin, or Lv. 20+ Cerberus.',
    slots: [
      {
        stat: 'HP',
        recommendedSpells: [
          { spell: 'Curaga', bonus: '+2,200' },
          { spell: 'Regen', bonus: '+2,600' },
          { spell: 'Tornado', bonus: '+3,000' },
          { spell: 'Full-Life', bonus: '+4,800' },
        ],
        zeroExpRoute: '5× Mesmerize Cards → 5 Mesmerize Blades → 100 Regen (Siren L Mag-RF, 30 AP); 5× Abyss Worm Cards → 100 Tornado (Quezacotl T Mag-RF, 30 AP); use Mug (Diablos or Bahamut — NOT Cactuar) on Biggs in the Prison rematch for a Regen Ring → 20 Full-Life (Siren L Mag-RF, 30 AP).',
        standardRoute: 'Draw Regen from Biggs (all levels) in the Prison rematch, and collect the hidden Missile Base and visible Balamb MD Level Full-Life Draw Points.',
        note: 'Tornado (+3,000) or Regen (+2,600) keeps your party comfortably above 4,000 HP through the Battle of the Gardens.',
      },
      {
        stat: 'Str',
        recommendedSpells: [
          { spell: 'Quake', bonus: '+40' },
          { spell: 'Tornado', bonus: '+48' },
          { spell: 'Triple', bonus: '+70' },
        ],
        zeroExpRoute: 'Mod the Quistis Card (Trepe Groupie #1 in Balamb Cafeteria) → 3 Samantha Souls → 180 Triple (Diablos Time Mag-RF, 30 AP; recoverable on Disc 4 via the CC Group), or keep Tornado (+48) from Abyss Worm Cards.',
        standardRoute: 'Draw Triple from Odin (all levels) in Centra Ruins or from Lv. 20+ Cerberus inside Galbadia Garden.',
        note: 'Triple (+70) is huge on Str early, though once Pandemona and Cerberus unlock Spd-J you will usually move Triple to Spd (+70).',
      },
      {
        stat: 'Vit',
        recommendedSpells: [
          { spell: 'Curaga', bonus: '+65' },
          { spell: 'Regen', bonus: '+70' },
          { spell: 'Meltdown', bonus: '+80' },
        ],
        zeroExpRoute: '10× Gayla Cards → 10 Mystery Fluids → 100 Meltdown (Diablos ST Mag-RF, 30 AP) or 5× Mesmerize Cards → 100 Regen (Siren L Mag-RF, 30 AP).',
        standardRoute: 'Mug Mystery Fluids from Trabia Gaylas (any level, ST Mag-RF) or draw Meltdown directly from Lv. 30+ Gaylas and Bombs during the Garden Crisis, and draw Regen from Biggs.',
        note: 'Meltdown (+80) is easy to stock for all three active party members by mid-Disc 2.',
      },
      {
        stat: 'Mag',
        recommendedSpells: [
          { spell: 'Tornado', bonus: '+42' },
          { spell: 'Pain', bonus: '+60' },
          { spell: 'Triple', bonus: '+70' },
        ],
        zeroExpRoute: '10× Tri-Face Cards → 10 Curse Spikes → 100 Pain (Diablos ST Mag-RF, 30 AP), or spare Triple (+70) from the Quistis Card (Diablos Time Mag-RF, 30 AP).',
        standardRoute: 'Mug Curse Spikes from Balamb MD Level Tri-Faces (or draw Pain at Lv. 30+), and draw Triple from Odin or Lv. 20+ Cerberus.',
        note: 'Pain (+60) is the best Disc 2 Mag spell that does not pull Triple away from Spd or Str.',
      },
      {
        stat: 'Spr',
        recommendedSpells: [
          { spell: 'Regen', bonus: '+60' },
          { spell: 'Dispel', bonus: '+60' },
          { spell: 'Curaga', bonus: '+65' },
          { spell: 'Reflect', bonus: '+72' },
        ],
        zeroExpRoute: 'Teach Leviathan Supt Mag-RF (30 AP) and mod the Carbuncle Card → 3 Glow Curtains → 300 Reflect (100 for every active hero), or refine Dragon Skins from Anacondaurs (20 Reflect each).',
        standardRoute: 'Draw Reflect directly from Wedge (all levels) in the Prison rematch, and Dispel from NORG’s Right Orb (Balamb Garden B1) or Seifer (Galbadia Garden).',
        note: 'Reflect (+72) via Leviathan’s Supt Mag-RF (30 AP) is the premier Disc 2 Spirit upgrade.',
      },
      {
        stat: 'Spd',
        recommendedSpells: [
          { spell: 'Slow', bonus: '+40' },
          { spell: 'Stop', bonus: '+48' },
          { spell: 'Haste', bonus: '+50' },
          { spell: 'Triple', bonus: '+70' },
        ],
        zeroExpRoute: 'Pandemona (drawn from Fujin in Balamb Town) is your first Spd-J GF, followed by Cerberus. Refine 180 Triple from the Quistis Card or 100 Haste from Magic Stones (Diablos Time Mag-RF, 30 AP).',
        standardRoute: 'Draw Haste from Biggs (all levels) in the Prison rematch and Triple from Odin or Lv. 20+ Cerberus.',
        note: 'Attaching Triple (+70) or Haste (+50) to Pandemona’s Spd-J noticeably speeds up ATB fills right away.',
      },
      {
        stat: 'Eva',
        recommendedSpells: [
          { spell: 'Holy', bonus: '+7%' },
          { spell: 'Haste', bonus: '+8%' },
          { spell: 'Stop', bonus: '+10%' },
          { spell: 'Tornado', bonus: '+13%' },
        ],
        zeroExpRoute: 'Eva-J still requires a rare Aegis Amulet on Disc 2. Pre-stock Tornado (+13% menu display) or Holy (+7% menu display via 10× Krysta Cards → 100 Holy Stones → 100 Holy with Siren L Mag-RF, 30 AP).',
        standardRoute: 'Draw Holy from Lv. 30+ Diablos if fought late, or hold Tornado and Stop until Disc 3.',
        note: 'Holy grants +7% menu-displayed Eva at 100 stock; save your Eva-J setup for Cactuar and Eden on Disc 3.',
      },
      {
        stat: 'Hit',
        recommendedSpells: [
          { spell: 'Tornado', bonus: '+38%' },
          { spell: 'Double', bonus: '+40%' },
          { spell: 'Triple', bonus: '+150%' },
        ],
        zeroExpRoute: 'Cerberus brings a second Hit-J alongside Diablos. Keep Double (+40%) from Grendel Cards or Triple (+150%) from the Quistis Card (Diablos Time Mag-RF, 30 AP).',
        standardRoute: 'Draw Double from early bosses or Triple from Odin and Lv. 20+ Cerberus.',
        note: 'Still skip Hit-J on Squall, Seifer, and Strange Vision Selphie (all native 255% Hit).',
      },
      {
        stat: 'Luck',
        recommendedSpells: [
          { spell: 'Float', bonus: '+20' },
          { spell: 'Death', bonus: '+38' },
          { spell: 'Aura', bonus: '+40' },
          { spell: 'Pain', bonus: '+40' },
        ],
        zeroExpRoute: 'Mug Odin in Centra Ruins (Diablos’s Mug) for an early Luck-J Scroll. Refine Aura via 4× Blue Dragon Cards → Fury Fragment → 5 Aura (Leviathan Supt Mag-RF, 30 AP) or Death (+38) via Tonberry Cards (Siren L Mag-RF, 30 AP).',
        standardRoute: 'Draw Death directly from Odin or Tonberry King (all levels) in Centra Ruins.',
        note: 'If you wait on Odin, Cactuar provides built-in Luck-J on Disc 3.',
      },
    ],
  },
  {
    disc: 3,
    title: 'Disc 3 — Endgame Spells & Ragnarok Farming',
    window: 'White SeeD Ship → Esthar → Lunatic Pandora',
    summary: 'Bahamut’s Forbid Mag-RF (0 AP, already learned), Cactuar’s full stat-J kit, and Enc-None (100 AP) on the Islands Closest to Heaven and Hell unlock Ultima, Meteor, Full-Life, and Aura.',
    slots: [
      {
        stat: 'HP',
        recommendedSpells: [
          { spell: 'Meteor', bonus: '+4,600' },
          { spell: 'Full-Life', bonus: '+4,800' },
          { spell: 'Ultima', bonus: '+6,000' },
        ],
        zeroExpRoute: 'Phoenix Card → 3 Phoenix Spirits → 300 Full-Life (Siren L Mag-RF, 30 AP). With Bahamut’s Forbid Mag-RF (0 AP): 10× Elnoyle Cards → Energy Crystal → 3 Ultima, or 100× Tri-Face Cards → 100 Curse Spikes → 1 Dark Matter (Siren Tool-RF, 30 AP — any Siren level on PC & Remastered; Siren Lv. 100 on PS1) → 100 Ultima.',
        standardRoute: 'Draw unlimited Full-Life from Bahamut (all levels), draw repeatable Ultima in Shumi Village (5,000 Gil/draw) or from Ultima Weapon, and farm hidden Draw Points on the Islands Closest to Heaven and Hell with Enc-None (Diablos, 100 AP).',
        note: 'Dark Matter via Siren’s Tool-RF works at any Siren level on PC (2000/2013) and FFVIII Remastered (2019), whereas the 1999 PS1 version requires Siren Lv. 100.',
      },
      {
        stat: 'Str',
        recommendedSpells: [
          { spell: 'Aura', bonus: '+70' },
          { spell: 'Triple', bonus: '+70' },
          { spell: 'Meteor', bonus: '+75' },
          { spell: 'Ultima', bonus: '+100' },
        ],
        zeroExpRoute: 'Bahamut’s Forbid Mag-RF (0 AP): 3× Iron Giant Cards → Star Fragment → 5 Meteor, or Dark Matter → 100 Ultima. For Aura: buy Power Wrists / Hypno Crowns at Esthar Pet Shop (Familiar) → 10 Aura Stones each (Siren Tool-RF, 30 AP) → 10 Aura (Leviathan Supt Mag-RF, 30 AP).',
        standardRoute: 'Draw Aura from Lv. 30+ Seifer in Lunatic Pandora (Seifer ignores LV Up and only carries Aura at Lv. 30–45), Meteor from Lv. 30+ Ruby Dragons or Great Salt Lake / Lunatic Pandora Draw Points, and Ultima from Shumi Village or Heaven/Hell islands.',
        note: 'Ultima (+100 Str) pushes Squall near the 255 Str cap even in a zero-EXP run.',
      },
      {
        stat: 'Vit',
        recommendedSpells: [
          { spell: 'Flare', bonus: '+26' },
          { spell: 'Meltdown', bonus: '+80' },
          { spell: 'Full-Life', bonus: '+80' },
        ],
        zeroExpRoute: 'Keep Meltdown (+80) from Gayla Cards (Diablos ST Mag-RF, 30 AP) or spare Full-Life (+80) from the Phoenix Card (Siren L Mag-RF, 30 AP).',
        standardRoute: 'Draw Meltdown from Jumbo Cactuar (all levels), Full-Life from Bahamut, or Flare (+26 Vit, much better on Elem-Def) from Bahamut and Mobile Type 8.',
        note: 'Meltdown (+80) matches Full-Life on Vit while saving Full-Life for HP (+4,800) or Spr (+85).',
      },
      {
        stat: 'Mag',
        recommendedSpells: [
          { spell: 'Meteor', bonus: '+52' },
          { spell: 'Pain', bonus: '+60' },
          { spell: 'Triple', bonus: '+70' },
          { spell: 'Ultima', bonus: '+100' },
        ],
        zeroExpRoute: 'Refine Pain (+60) from Tri-Face Cards (Diablos ST Mag-RF, 30 AP), Meteor (+52) from Iron Giant / Red Giant Cards (Bahamut Forbid Mag-RF, 0 AP), or Ultima (+100) from Dark Matter.',
        standardRoute: 'Draw Pain from Elnoyle (all levels), and farm Meteor and Ultima on the Islands Closest to Heaven and Hell with Enc-None (100 AP).',
        note: 'Give Ultima (+100) to your main mage and Pain (+60) or Meteor (+52) to your other two active heroes.',
      },
      {
        stat: 'Spr',
        recommendedSpells: [
          { spell: 'Meteor', bonus: '+34' },
          { spell: 'Reflect', bonus: '+72' },
          { spell: 'Full-Life', bonus: '+85' },
        ],
        zeroExpRoute: 'Phoenix Card → 300 Full-Life (Siren L Mag-RF, 30 AP) or Carbuncle Card → 300 Reflect (Leviathan Supt Mag-RF, 30 AP). Meteor gives +34 Spr at 100 stock and is far stronger on Str or HP.',
        standardRoute: 'Draw unlimited Full-Life from Bahamut (all levels) or from Heaven/Hell Draw Points.',
        note: 'Full-Life (+85) is the top practical Spirit junction without consuming Ultima (+95).',
      },
      {
        stat: 'Spd',
        recommendedSpells: [
          { spell: 'Haste', bonus: '+50' },
          { spell: 'Ultima', bonus: '+60' },
          { spell: 'Triple', bonus: '+70' },
        ],
        zeroExpRoute: 'Mod the Squall Card → 3 Three Stars → 300 Triple (Diablos Time Mag-RF, 30 AP) to give all three active party members the #1 Speed spell (recoverable via Left Diamond on Disc 4).',
        standardRoute: 'Farm Triple Draw Points on the Islands Closest to Heaven and Hell with Enc-None (100 AP).',
        note: 'Triple (+70) beats even Ultima (+60) on Speed and belongs on Spd-J permanently.',
      },
      {
        stat: 'Eva',
        recommendedSpells: [
          { spell: 'Holy', bonus: '+7%' },
          { spell: 'Haste', bonus: '+8%' },
          { spell: 'Stop', bonus: '+10%' },
          { spell: 'Tornado', bonus: '+13%' },
        ],
        zeroExpRoute: 'Cactuar (Cactuar Island) and Eden (Ultima Weapon) bring built-in Eva-J. Use Tornado (+13% menu display) from Abyss Worm Cards, or Holy (+7% menu display) via Krysta Cards / Moon Stones (Siren L Mag-RF, 30 AP).',
        standardRoute: 'Mug or drop Moon Stones from Esthar’s fixed Elnoyle encounter (20 Holy each) and stock Tornado, Stop, or Haste.',
        note: 'Tornado (+13% menu display) is the #1 practical Eva junction because Ultima (+24%) and Triple (+16%) belong on Str, Mag, HP, and Spd.',
      },
      {
        stat: 'Hit',
        recommendedSpells: [
          { spell: 'Double', bonus: '+40%' },
          { spell: 'Meteor', bonus: '+40%' },
          { spell: 'Aura', bonus: '+50%' },
        ],
        zeroExpRoute: 'Eden adds another Hit-J. Refine Aura (+50%) from Esthar Pet Shop Power Wrists (Siren Tool-RF 30 AP → Leviathan Supt Mag-RF 30 AP) or keep Double (+40%).',
        standardRoute: 'Draw Aura from Lv. 30+ Seifer (Lunatic Pandora) or Heaven/Hell Draw Points.',
        note: 'Skip Hit-J on Squall and Strange Vision Selphie (native 255% Hit).',
      },
      {
        stat: 'Luck',
        recommendedSpells: [
          { spell: 'Float', bonus: '+20' },
          { spell: 'Death', bonus: '+38' },
          { spell: 'Aura', bonus: '+40' },
          { spell: 'Pain', bonus: '+40' },
        ],
        zeroExpRoute: 'Cactuar unlocks built-in Luck-J. Attach Aura (+40) from Esthar Pet Shop refinement, Pain (+40) from Tri-Face Cards, Death (+38) from Tonberry Cards, or Float (+20 flat bonus).',
        standardRoute: 'Farm Aura and Pain on the Islands Closest to Heaven and Hell, or draw Aura from Lv. 30+ Seifer in Lunatic Pandora.',
        note: 'Higher Luck boosts critical hits for non-Squall attackers and improves Angelo Search odds.',
      },
    ],
  },
  {
    disc: 4,
    title: 'Disc 4 — Final Castle & Superboss Setups',
    window: 'Time Compression → Ultimecia Castle',
    summary: 'Left Diamond aboard the Ragnarok supplies infinite rare cards for refinement, and Ragnarok portals keep the Islands Closest to Heaven and Hell open for fast Draw Point restocks.',
    slots: [
      {
        stat: 'HP',
        recommendedSpells: [
          { spell: 'Full-Life', bonus: '+4,800' },
          { spell: 'Ultima', bonus: '+6,000' },
        ],
        zeroExpRoute: 'Win infinite rare cards from Left Diamond (if you completed the CC Group quest): Phoenix Card → 300 Full-Life (Siren L Mag-RF, 30 AP) and 100 Curse Spikes → Dark Matter → 100 Ultima (Siren Tool-RF, any level on PC/Remastered, Lv. 100 on PS1 → Bahamut Forbid Mag-RF, 0 AP).',
        standardRoute: 'Step through Ultimecia Castle’s portals to reach the Ragnarok and restock Full-Life and Ultima from the Islands Closest to Heaven and Hell, or draw Ultima from Omega Weapon.',
        note: 'Reach 9,999 HP (Full-Life + HP+80% or Ultima) before challenging Omega Weapon so Megiddo Flame’s fixed 9,998 damage leaves you alive.',
      },
      {
        stat: 'Str',
        recommendedSpells: [
          { spell: 'Aura', bonus: '+70' },
          { spell: 'Meteor', bonus: '+75' },
          { spell: 'Ultima', bonus: '+100' },
        ],
        zeroExpRoute: 'Refine Ultima (+100) and Meteor (+75) with Bahamut’s Forbid Mag-RF (0 AP), or Aura (+70) via Call Shop (Esthar Pet Shop + Familiar).',
        standardRoute: 'Draw Meteor from Catoblepas or Omega Weapon, and restock Ultima, Meteor, and Aura from Heaven/Hell Draw Points.',
        note: 'Put Ultima (+100) on your primary physical attacker and Meteor (+75) or Aura (+70) on your secondary hitter.',
      },
      {
        stat: 'Vit',
        recommendedSpells: [
          { spell: 'Meltdown', bonus: '+80' },
          { spell: 'Full-Life', bonus: '+80' },
        ],
        zeroExpRoute: 'Keep Meltdown (+80) on all three active party members via Diablos’s ST Mag-RF (30 AP) so Ultima and Full-Life stay free for higher-impact slots.',
        standardRoute: 'Restock Meltdown from Trabia Gaylas via the Ragnarok portals if you cast copies on bosses.',
        note: 'Meltdown (+80) stays best dedicated Vit value all the way through Omega Weapon and Ultimecia.',
      },
      {
        stat: 'Mag',
        recommendedSpells: [
          { spell: 'Holy', bonus: '+45' },
          { spell: 'Meteor', bonus: '+52' },
          { spell: 'Pain', bonus: '+60' },
          { spell: 'Ultima', bonus: '+100' },
        ],
        zeroExpRoute: 'Refine Ultima (+100) for your dedicated mage and Pain (+60) or Meteor (+52) for the rest of the party.',
        standardRoute: 'Draw Holy from Krysta inside Ultimecia Castle, Meteor from Catoblepas, and Ultima from Heaven/Hell islands.',
        note: 'For an Angel Wing Rinoa build, put Ultima (+100) on Mag and leave only Meteor in her spell list.',
      },
      {
        stat: 'Spr',
        recommendedSpells: [
          { spell: 'Reflect', bonus: '+72' },
          { spell: 'Full-Life', bonus: '+85' },
          { spell: 'Ultima', bonus: '+95' },
        ],
        zeroExpRoute: 'Keep Full-Life (+85) or Reflect (+72) on Spr to blunt Ultimecia’s and Omega Weapon’s magic.',
        standardRoute: 'Refill Full-Life via the Ragnarok portals to Heaven and Hell islands.',
        note: 'Full-Life (+85) plus Auto-Shell cuts endgame magic damage dramatically without spending Ultima.',
      },
      {
        stat: 'Spd',
        recommendedSpells: [
          { spell: 'Haste', bonus: '+50' },
          { spell: 'Triple', bonus: '+70' },
        ],
        zeroExpRoute: 'Give every active hero Triple (+70) via Squall or Quistis Card refinement (both infinitely re-winnable from Left Diamond on Disc 4).',
        standardRoute: 'Restock Triple from the Islands Closest to Heaven and Hell Draw Points.',
        note: 'Triple (+70) combined with Auto-Haste gives your team a huge turn advantage in every castle boss fight.',
      },
      {
        stat: 'Eva',
        recommendedSpells: [
          { spell: 'Holy', bonus: '+7%' },
          { spell: 'Stop', bonus: '+10%' },
          { spell: 'Tornado', bonus: '+13%' },
        ],
        zeroExpRoute: 'Keep Tornado (+13% menu display) on Eva-J, or use Holy (+7% menu display) if Tornado is junctioned to Wind Elem-Def (200% absorb).',
        standardRoute: 'Draw Holy from Krysta inside Ultimecia Castle or refill Tornado via Abyss Worm cards.',
        note: 'Tornado (+13% menu display) maximizes evasion without competing with Ultima or Triple.',
      },
      {
        stat: 'Hit',
        recommendedSpells: [
          { spell: 'Double', bonus: '+40%' },
          { spell: 'Aura', bonus: '+50%' },
          { spell: 'Triple', bonus: '+150%' },
        ],
        zeroExpRoute: 'Assign Aura (+50%) or Double (+40%) to Hit-J (Triple +150% only if Spd-J is already filled elsewhere).',
        standardRoute: 'Refill Aura from the Islands Closest to Heaven and Hell.',
        note: 'Still unnecessary on Squall and Strange Vision Selphie (native 255% Hit).',
      },
      {
        stat: 'Luck',
        recommendedSpells: [
          { spell: 'Float', bonus: '+20' },
          { spell: 'Death', bonus: '+38' },
          { spell: 'Aura', bonus: '+40' },
          { spell: 'Pain', bonus: '+40' },
        ],
        zeroExpRoute: 'Use Aura (+40), Death (+38 when not needed on ST-Def), or Pain (+40 when not on Mag or ST-Def); Float (+20 flat bonus) works as a clean spare.',
        standardRoute: 'Refill Aura and Pain from Heaven and Hell islands.',
        note: 'Before fighting Omega Weapon, move Death onto ST-Def for any party member whose level is a multiple of 5.',
      },
    ],
  },
]

export const ENDGAME_DEFENSE_LOADOUTS: EndgameDefenseLoadout[] = [
  {
    id: 'all-purpose-elem-def',
    title: 'All-Purpose Elem-Def-J ×4 (Saves Ultima)',
    target: 'General Endgame Exploration & Bosses',
    abilityNeeded: 'Elem-Def-Jx4 (Alexander or Doomtrain, 180 AP — or Elem Guard)',
    elemAtkRule: 'Leave Elem-Atk empty unless exploiting a known elemental weakness.',
    elemDefSpells: [
      'Flare (80% Fire, Ice, Thunder)',
      'Life (30% all 8 elements)',
      'Shell (20% all 8 elements)',
      'Protect (20% Fire, Ice, Thunder)',
    ],
    elemDefResult: 'Grants 150% (50% absorb) against Fire, Ice, and Thunder and 50% resistance against the other 5 elements without spending Ultima. Alternative if Ultima is free: Ultima + Full-Life + Life + Shell = 190% (90% absorb) against all 8 elements.',
    stDefSpells: [
      'Pain (100% Curse, Dark, Poison, Silence)',
      'Confuse (100%)',
      'Death (100%)',
      'Sleep (100%)',
    ],
    stDefResult: 'Covers the deadliest field and boss status ailments while leaving offensive junctions untouched.',
    recommendedAbilities: ['Auto-Haste', 'Auto-Protect', 'Auto-Shell'],
    tacticalNote: 'Flare + Life + Shell + Protect keeps Ultima available for +100 Str, +100 Mag, or +6,000 HP while turning elemental spells into free healing.',
  },
  {
    id: 'malboro-anti-bad-breath',
    title: 'Malboro Anti-Bad Breath (ST-Def-J ×4)',
    target: 'Malboro (Esthar Plains & Islands Closest to Heaven and Hell)',
    abilityNeeded: 'ST-Def-Jx4 (Cerberus or Doomtrain — or Status Guard)',
    elemAtkRule: 'Optional: Fire (Firaga or Flare) on Elem-Atk speeds up kills because Malboro is weak to Fire.',
    elemDefSpells: ['Bio (150% Poison)', 'Flare', 'Life', 'Shell'],
    elemDefResult: 'Optional comfort defense; Bad Breath’s real threat is status lock, not elemental damage.',
    stDefSpells: [
      'Confuse (100%)',
      'Berserk (100%)',
      'Sleep (100%)',
      'Pain (100% Dark, Poison, Silence, Curse)',
    ],
    stDefResult: '100% immune to Confuse, Berserk, Sleep, Darkness, Poison, Silence, and Curse. Optional swap: trade Pain for Break (100% Petrify / Petrifying) if you want to ignore the slow-petrify countdown.',
    recommendedAbilities: [
      'Initiative (Pandemona, Tonberry, or Cactuar)',
      'Auto-Haste (blocks Slow natively)',
      'Treatment or Remedy',
    ],
    tacticalNote: 'Malboro opens with an ambush Bad Breath. Pairing Initiative with Auto-Haste (which blocks Slow) ensures you stay in complete control on Turn 1.',
  },
  {
    id: 'omega-weapon-chapel',
    title: 'Omega Weapon (Ultimecia Castle Chapel)',
    target: 'Omega Weapon — Ultimecia Castle Chapel',
    abilityNeeded: 'ST-Def-J (for Death) + Defend (Brothers or Cactuar)',
    elemAtkRule: 'MUST BE EMPTY — Omega Weapon absorbs all 8 elements, so any elemental weapon junction heals it.',
    elemDefSpells: [],
    elemDefResult: 'Elem-Def is irrelevant against Omega Weapon: every attack in its script (Lv5 Death, Meteor, Megiddo Flame, Gravija, Terra Break, Ultima, Light Pillar) is non-elemental.',
    stDefSpells: [
      'Death (100% KO — mandatory for any hero whose level is a multiple of 5)',
    ],
    stDefResult: 'Completely negates Turn-1 Lv5 Death. No other status defense is needed.',
    recommendedAbilities: [
      '9,999 HP (survives Megiddo Flame’s fixed 9,998 damage)',
      'Defend (blocks all 16 hits of Terra Break)',
      'Auto-Haste',
      'Auto-Protect',
      'Auto-Shell',
      'Recover / Revive',
    ],
    tacticalNote: 'Use Defend to take 0 damage from the physical 16-hit Terra Break, but remember that Defend does NOT block Megiddo Flame (fixed 9,998 damage — stay at 9,999 HP or use Hero, Holy War, or Invincible Moon). Keep Elem-Atk empty on every attacker.',
    versionNote: 'Version difference: Omega Weapon is always fixed at Lv. 100 (1,161,000 HP) on the 1999 PS1 release, while on PC (2000/2013) and FFVIII Remastered (2019) it scales with your average party level (±20%).',
  },
  {
    id: 'ultimecia-finale',
    title: 'Ultimecia 4-Phase Finale',
    target: 'Ultimecia (4-Phase Final Battle — Ultimecia Castle Master Room)',
    abilityNeeded: 'Elem-Def-Jx4 (180 AP) & ST-Def-Jx4',
    elemAtkRule: 'Keep Elem-Atk empty for reliable neutral damage across all four phases.',
    elemDefSpells: [
      'Flare (80% Fire, Ice, Thunder)',
      'Life (30% all 8 elements)',
      'Shell (20% all 8 elements)',
      'Protect (20% Fire, Ice, Thunder) — or swap for Tornado (Wind 200%), Quake (Earth 200%), or Holy (Holy 200%)',
    ],
    elemDefResult: 'Gives 150% (50% absorb) Fire, Ice, and Thunder and 50% resistance to everything else — or slot Tornado (Wind 200% absorb), Quake (Earth 200% absorb), or Holy (Holy 200% absorb) to heal off Ultimecia’s heavy casts.',
    stDefSpells: [
      'Pain (100% Curse, Dark, Poison, Silence)',
      'Stop (100%)',
      'Slow (100%)',
      'Death (100%)',
    ],
    stDefResult: 'Protects against Phase 1 Maelstrom (Curse + Slow), Phase 2 Griever’s Pain, Stop, and KO. Equipping Auto-Haste natively blocks BOTH Slow and Stop, freeing 2 ST-Def slots!',
    recommendedAbilities: [
      'Auto-Haste (natively blocks both Slow and Stop)',
      'Auto-Shell',
      'Auto-Protect',
      'Recover / Revive',
    ],
    tacticalNote: 'Junction all six party members before entering the Master Room so whoever starts the battle can survive comfortably. Pain is top ST-Def priority because Curse disables Limit Breaks.',
  },
]
