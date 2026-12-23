/**
 * Reference Articles Seed — The Competitive MTG Reading Library
 *
 * Every essential article a competitive Magic player should read,
 * curated across 15+ years of pro-level writing. Many articles are
 * preserved via archive.org after their original hosts (mostly
 * ChannelFireball 2010-2018) went offline.
 *
 * Organized into 8 categories + 3 curator tracks (First FNM / RCQ /
 * Pro Tour Preparation). Each article has a verified URL and, for
 * tracked articles, an editorial curator note.
 *
 * Credits: curation driven by Guillaume Bordes + the Videre Discord
 * community. Archive.org recoveries by KaP and others.
 *
 * @version 1.4 (2026-08-01)
 *
 * 1.4 (2026-08-01): Library gap audit seed — +11 canonical articles
 *   (Karsten hypergeometric; Reid Level One mulligan/sequencing/sideboard/
 *   role/play-draw/limited; Chapin tempo). Track rebalance: lost PVDDR
 *   mulligan off rcq track; sources-2022 + hypergeom on rcq; limited 3→6.
 *   Wizards Level One URLs normalized to /en/news/feature/ (live 200).
 * 1.3 (2026-04-18): +1 video (Battle Chads "The MTG Study That Changes
 *   Everything", April 2026) in the metagame category. Fresh data-driven
 *   video flagged by the creator as essential.
 * 1.2 (2026-04-13): +6 articles (Reid Duke Level One Full Course; Chapin
 *   Information Cascades; Zvi Elephant Method, Time Wisely, Beatdown II;
 *   PV's Rule) and +5 podcasts (Le Podcaster Mage FR series). New
 *   ArticleMedium 'podcast' + new ArticleCategory 'podcasts'.
 * 1.1 (2026-04-13): 17 link corrections, depraz-mtgo-stops rename,
 *   Depraz author fix.
 * 1.0 (2026-04-12): initial 35-article seed.
 */

import type { ReferenceArticle } from '../types/referenceArticle'

export const articlesReferenceSeed: ReferenceArticle[] = [
  // ==========================================================================
  // TRACK 1 — YOUR FIRST FNM (7 articles)
  // ==========================================================================

  {
    id: 'reid-duke-level-one-building-a-deck',
    title: 'Level One: Building a Mana Base',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2014,
    category: 'manabase',
    secondaryCategories: ['fundamentals'],
    level: 'beginner',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/building-mana-base-2014-11-24',
    description:
      "From Reid Duke's foundational Level One course on magic.wizards.com — the chapter that teaches you how to build a balanced, reliable mana base. Every concept built from the ground up, no gatekeeping, no jargon.",
    curatorNote:
      "If you only read ONE thing about manabase construction before your first FNM, make it this. Reid writes like he's patiently teaching his younger self — and the chapter is hosted directly on magic.wizards.com. It's THAT good.",
    curatorTrack: 'first-fnm',
    seriesId: 'reid-level-one',
    seriesPart: 1,
    readingTimeMin: 12,
  },

  {
    id: 'karsten-how-many-lands-2022',
    title: 'How Many Lands Do You Need in Your Deck?',
    subtitle: 'An Updated Analysis (2022)',
    author: 'Frank Karsten',
    publisher: 'TCGPlayer Infinite',
    year: 2022,
    category: 'manabase',
    level: 'beginner',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl:
      'https://www.tcgplayer.com/content/article/How-Many-Lands-Do-You-Need-in-Your-Deck-An-Updated-Analysis/cd1c1a24-d439-4a8e-b369-b936edb0b38a/',
    description:
      "Karsten's 2022 refresh of the definitive answer to 'how many lands should my deck have?' with updated hypergeometric tables adjusted for the London mulligan era. The mathematical foundation of ManaTuner.",
    curatorNote:
      'This is the article that makes ManaTuner possible. Karsten works out the math so every deckbuilder can stop guessing. If you read only one piece about manabase construction, make it this one — and read it with ManaTuner open in another tab.',
    curatorTrack: 'first-fnm',
  },

  {
    id: 'kuisma-beat-bad-luck',
    title: 'How to Beat Bad Luck',
    author: 'Matti Kuisma',
    publisher: 'Hareruya',
    year: 2021,
    category: 'mindset',
    level: 'beginner',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://article.hareruyamtg.com/article/41870/?lang=en',
    description:
      'A Finnish pro breaks down the difference between variance you should accept and variance you can fight — and how beginners confuse the two.',
    curatorNote:
      "Everyone loses their first FNM to 'bad luck'. This article is the medicine: Kuisma shows you exactly when variance is real, when it's an excuse, and what to do about both. If you've ever said 'I would have won if I had drawn my lands', read this twice.",
    curatorTrack: 'first-fnm',
  },

  {
    id: 'chapin-art-of-mulligan',
    title: 'The Art of the Mulligan',
    author: 'Patrick Chapin',
    publisher: 'StarCityGames',
    year: 2010,
    category: 'mulligan',
    level: 'beginner',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://articles.starcitygames.com/articles/the-art-of-the-mulligan/',
    description:
      "Chapin's canonical treatment of when to keep, when to mull, and why. The article that made the mulligan a skill instead of a reflex.",
    curatorNote:
      "Chapin wrote this in 2010 and it's still cited in 2026 pro-level discussions. He treats the mulligan as a mini-game you can train for, with a framework every beginner needs before their first tournament.",
    curatorTrack: 'first-fnm',
  },

  {
    id: 'saito-part-2-having-fun',
    title: 'Important Things for Tournament Success',
    subtitle: 'Part 2: Having Fun',
    author: 'Tomoharu Saito',
    publisher: 'ChannelFireball',
    year: 2013,
    category: 'mindset',
    level: 'beginner',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20220520011135/https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-2-having-fun/',
    originalUrl:
      'https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-2-having-fun/',
    description:
      'Part 2 of Saito\'s 6-part series on tournament success. On why "having fun" is not the opposite of taking Magic seriously — it\'s the engine that makes taking it seriously sustainable.',
    curatorNote:
      "If your first FNM is stressful, Saito's answer is counterintuitive: the pros who last are the ones who kept having fun. This piece will save you from burning out before you even get good.",
    curatorTrack: 'first-fnm',
    seriesId: 'saito-tournament-success',
    seriesPart: 2,
  },

  {
    id: 'reid-duke-level-one-mulligans',
    title: 'Level One: Mulligans',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'mulligan',
    secondaryCategories: ['fundamentals'],
    level: 'beginner',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/mulligans-2015-01-26',
    description:
      'The Level One chapter on mulligans: the "Two to Five Lands" default, when linear decks break that rule, and how to stop feel-drafting opening hands.',
    curatorNote:
      "Chapin gives you the philosophy. Reid gives you the default rule: keep 2–5 lands, ship the rest — then the exceptions. It's the safety net before you refine like a grinder. Read this the night before your first FNM.",
    curatorTrack: 'first-fnm',
    seriesId: 'reid-level-one',
    seriesPart: 2,
    readingTimeMin: 10,
  },

  {
    id: 'reid-duke-level-one-sequencing',
    title: 'Level One: Sequencing',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'mulligan',
    secondaryCategories: ['fundamentals'],
    level: 'beginner',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/sequencing-2015-02-16',
    description:
      'How to order spells and land drops to minimize dead turns, maximize mana use, and avoid free losses from bad sequencing.',
    curatorNote:
      'The Analyzer tells you whether you can cast a spell. Sequencing tells you in which order you should. Reid covers the skill without set spoilers — pure long-term fundamentals.',
    curatorTrack: 'first-fnm',
    seriesId: 'reid-level-one',
    seriesPart: 3,
    readingTimeMin: 12,
  },

  // ==========================================================================
  // TRACK 2 — PREPARING FOR AN RCQ (10 articles)
  // ==========================================================================

  {
    id: 'pvddr-6-heuristics',
    title: 'Six Heuristics to Make You a Better Magic Player',
    author: 'Paulo Vitor Damo da Rosa',
    publisher: 'StarCityGames',
    year: 2019,
    category: 'advanced',
    secondaryCategories: ['mindset'],
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl:
      'https://articles.starcitygames.com/magic-the-gathering/premium/six-heuristics-to-make-you-a-better-magic-player/',
    description:
      "PVDDR's decision-making shortcuts — the mental rules of thumb that let top players make good choices under pressure without grinding through every line.",
    curatorNote:
      'This is the framework that separates a regular from a competitor. PVDDR shows you the six mental shortcuts he actually uses when the clock is ticking — not theoretical, not romantic, just the heuristics that work. Worth the SCG Premium sub for this one article alone.',
    curatorTrack: 'rcq',
  },

  {
    id: 'manfield-prepare-tournament',
    title: 'How to Prepare for a Magic Tournament',
    author: 'Seth Manfield',
    publisher: 'TCGPlayer Infinite',
    year: 2020,
    category: 'mindset',
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl:
      'https://www.tcgplayer.com/content/article/How-to-Prepare-for-a-Magic-Tournament/f961017a-117e-4cea-8576-170a0414d3e1/',
    description:
      "Hall of Famer Seth Manfield's tournament preparation process — testing cadence, deck selection, sleep, diet, routine. The practical pro workflow.",
    curatorNote:
      "Before your first RCQ you'll want to know 'what do the pros actually DO the week before a tournament?'. Manfield wrote it down step by step. Copy it, adjust it, make it yours.",
    curatorTrack: 'rcq',
  },

  {
    id: 'reid-duke-level-one-sideboarding',
    title: 'Level One: Sideboarding',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'sideboard',
    level: 'intermediate',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/sideboard-2015-08-10',
    description:
      "Reid's sideboarding chapter from the Level One course on magic.wizards.com. The framework for building and piloting a 15-card sideboard that actually wins games.",
    curatorNote:
      "Sideboarding matters in best-of-three matches, including FNM events that use that structure. Check your event's format; this chapter helps you prepare a sideboard plan for local play and an RCQ.",
    curatorTrack: 'rcq',
    seriesId: 'reid-level-one',
    seriesPart: 4,
    readingTimeMin: 12,
  },

  {
    id: 'reid-duke-level-one-sideboard-plans',
    title: 'Level One: Sideboard Plans',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'sideboard',
    secondaryCategories: ['deckbuilding'],
    level: 'intermediate',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/sideboard-plans-2015-03-09',
    description:
      'How to build and execute sideboard plans: unify 15-card construction with in-match decisions, matchup by matchup.',
    curatorNote:
      'Fifteen sideboard cards mean nothing without a written plan. Reid forces the link: what comes out, what comes in, and which role you play game two. Read this the night before your first RCQ.',
    curatorTrack: 'rcq',
    seriesId: 'reid-level-one',
    seriesPart: 5,
    readingTimeMin: 14,
  },

  {
    id: 'reid-duke-mulligans-part-iii-constructed',
    title: 'Level One: Mulligans Part III — Constructed',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'mulligan',
    level: 'intermediate',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl:
      'https://magic.wizards.com/en/news/feature/mulligans-part-iii-constructed-2015-06-29',
    description:
      'Mulligans in Constructed beyond the beginner heuristic: archetype exceptions, functional hands vs pretty hands, and linear-deck traps.',
    curatorNote:
      'The 2–5 land rule breaks as soon as your deck is linear. This is the chapter you re-read before an RCQ with a deck that loses if it misses a key piece — the live replacement for lost CFB mulligan theory.',
    curatorTrack: 'rcq',
    seriesId: 'reid-level-one',
    seriesPart: 6,
    readingTimeMin: 12,
  },

  {
    id: 'pvddr-one-mistake-archive',
    title: "It's Better to Make One Mistake Everyone Sees Than Two Only You Know About",
    author: 'Paulo Vitor Damo da Rosa',
    publisher: 'ChannelFireball',
    year: 2018,
    category: 'mindset',
    secondaryCategories: ['advanced'],
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20201209132902/https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/its-better-to-make-one-mistake-everyone-sees-than-two-only-you-know-about/',
    originalUrl:
      'https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/its-better-to-make-one-mistake-everyone-sees-than-two-only-you-know-about/',
    description:
      'PVDDR on how perfectionism about visible mistakes often causes bigger invisible mistakes. A counterintuitive essay on error acceptance and growth.',
    curatorNote:
      "Rescued from archive.org. This is the article that changed how I think about my own mistakes — you'll read it once and then again a year later and see completely different things. Accept visible mistakes, hunt invisible ones.",
    curatorTrack: 'rcq',
  },

  {
    id: 'fortier-ladder-series',
    title: 'Tournament Preparation Like A Pro: Ladder And Series',
    author: 'Rémi Fortier',
    publisher: 'MTGdecks',
    year: 2022,
    category: 'mindset',
    secondaryCategories: ['metagame'],
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://mtgdecks.net/theory/tournament-preparation-ladder-and-series-mtg-157',
    description:
      "French pro Rémi Fortier's practical framework for structured tournament prep: using ladder grinding and tournament series as stepping stones instead of sporadic one-offs.",
    curatorNote:
      'Fortier is a Pro Tour veteran and one of the most structured minds in competitive MTG. This piece is the process — specific, time-boxed, actually executable. Nothing like it in the English-speaking scene at this level of rigor.',
    curatorTrack: 'rcq',
  },

  {
    id: 'zvi-using-time-wisely',
    title: 'Using Your Time Wisely',
    author: 'Zvi Mowshowitz',
    publisher: 'StarCityGames',
    year: 2010,
    category: 'mindset',
    secondaryCategories: ['advanced'],
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl:
      'https://articles.starcitygames.com/articles/feature-article-using-your-time-wisely/',
    description:
      'Zvi on time management for tournament weekends. With Magic information so readily available across multiple formats, he explains how to maximize potential through expert testing schedule and last-minute deck choice discipline.',
    curatorNote:
      "If you've ever left your deck choice to the night before, this is the article. Zvi's framework for budgeting your prep hours is the bridge between FNM-grinding and RCQ-ready. Required reading the week before any competitive event.",
    curatorTrack: 'rcq',
  },

  {
    id: 'pvddr-when-to-mulligan',
    title: 'When to Mulligan',
    author: 'Paulo Vitor Damo da Rosa',
    publisher: 'ChannelFireball',
    year: 2015,
    category: 'mulligan',
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'lost',
    primaryUrl: 'https://www.channelfireball.com/articles/when-to-mulligan/',
    description:
      "PVDDR's decision tree for mulligan decisions in constructed formats. More actionable than Chapin's abstract framework — direct rules for real tournament hands.",
    curatorNote:
      "Chapin's 'Art of the Mulligan' is the theory; this is the practice. Lost to link rot — no archive.org snapshot exists and no mirror has been found. Until recovery, read Reid Level One Mulligans + Mulligans Part III (Constructed) in this library. If you have a copy, please reach out on GitHub.",
    // Off curator tracks while lost (2026-08-01 gap audit) — stays in grid as community recovery call
  },

  // ==========================================================================
  // TRACK 3 — PRO TOUR PREPARATION (7 articles)
  // ==========================================================================

  {
    id: 'saito-part-1-concentration',
    title: 'Important Things for Tournament Success',
    subtitle: 'Part 1: Concentration',
    author: 'Tomoharu Saito',
    publisher: 'ChannelFireball',
    year: 2013,
    category: 'mindset',
    level: 'advanced',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20220520020828/https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-1-concentration/',
    originalUrl:
      'https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-1-concentration/',
    description:
      "Opening article of Saito's 6-part series. Concentration as a trainable skill — not a mood, not willpower, but a discipline with specific exercises.",
    curatorNote:
      "Saito writes about the mental state of competitive play with a rigor nobody in the English scene matches. If you've never considered that concentration is a skill you can train like any other, start here. Then read parts 3-7 below.",
    curatorTrack: 'pro-tour',
    seriesId: 'saito-tournament-success',
    seriesPart: 1,
  },

  {
    id: 'fortier-dash-method',
    title: 'Innovation And Performance In Magic: The DASH Method',
    author: 'Rémi Fortier',
    publisher: 'MTGdecks',
    year: 2022,
    category: 'advanced',
    secondaryCategories: ['metagame'],
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl:
      'https://mtgdecks.net/theory/innovation-and-perfomance-in-magic-dash-method-mtg-163',
    description:
      "Fortier's four-step framework (Diagnose, Archetype, Select, Hone) for deck innovation and tournament performance. A methodology, not a recipe.",
    curatorNote:
      "This is the article Fortier wrote after years of Pro Tour preparation. It's the kind of structured thinking about innovation that usually stays in private Discord servers. The fact that it's publicly available and in English is a minor miracle.",
    curatorTrack: 'pro-tour',
  },

  {
    id: 'dagen-puzzling-improvements',
    title: 'Puzzling Improvements',
    author: 'Pierre Dagen',
    publisher: 'Hareruya',
    year: 2021,
    category: 'advanced',
    secondaryCategories: ['mindset'],
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://article.hareruyamtg.com/article/article_en_44/?lang=en',
    description:
      'French Pro Tour regular Pierre Dagen on the small, puzzle-like decisions that compound over a tournament weekend. How to hunt edges everyone else walks past.',
    curatorNote:
      'Dagen is one of the sharpest minds on the European circuit but most of his writing stays in French. This Hareruya piece in English is the rare window into his process — focus on the accumulation of micro-edges, not the search for a silver bullet.',
    curatorTrack: 'pro-tour',
  },

  {
    id: 'moudou-game-theory-series',
    title: 'Les Bases de la Théorie des Jeux (appliquée à Magic)',
    author: 'Moudou',
    publisher: 'YouTube',
    year: 2023,
    category: 'advanced',
    level: 'advanced',
    medium: 'video-series',
    language: 'fr',
    linkStatus: 'live',
    primaryUrl: 'https://youtube.com/playlist?list=PLad4ffhFKLnfzNXJWxyBdRXO5lrkjL556',
    description:
      'French video series teaching game theory fundamentals through Magic examples. Mixed strategies, Nash equilibrium, minimax — all applied to real tournament decisions.',
    curatorNote:
      "Moudou teaches game theory the way it should be taught — every concept anchored to a Magic scenario you've actually been in. In French, but the math is universal. If you've ever wondered why pros randomize their bluffs, this series is the answer.",
    curatorTrack: 'pro-tour',
  },

  {
    id: 'chapin-61-cards-russian-roulette',
    title: '61 Cards — Magic Russian Roulette',
    author: 'Patrick Chapin',
    publisher: 'StarCityGames',
    year: 2013,
    category: 'deckbuilding',
    secondaryCategories: ['advanced'],
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://articles.starcitygames.com/articles/61-cards-magic-russian-roulette/',
    description:
      'Chapin on why cutting your deck to 60 cards is a harder decision than it looks — decision theory applied to a problem every deckbuilder faces.',
    curatorNote:
      "Every time you choose between 60 and 61 cards you're making a decision-theory problem into an ego problem. Chapin forces you to think clearly about it. One of the purest 'theory' articles ever written about Magic.",
    curatorTrack: 'pro-tour',
  },

  {
    id: 'yahi-maths-inventory',
    title: 'Comprehensive MTG Maths Inventory',
    author: 'Anaël YAHI',
    publisher: 'Google Sheets',
    year: 2023,
    category: 'metagame',
    secondaryCategories: ['advanced', 'manabase'],
    level: 'advanced',
    medium: 'spreadsheet',
    language: 'multi',
    linkStatus: 'live',
    primaryUrl:
      'https://docs.google.com/spreadsheets/d/1YvQkZyNJNKEjUlewPjmdEPDqqvnZCD5Y_IRKQ5qU-TM/edit?usp=sharing',
    description:
      'A living inventory of every mathematical tool, article, and creator relevant to competitive MTG. Community-maintained, cross-referenced.',
    curatorNote:
      "This spreadsheet is the meta-resource. Every time you wonder 'has anyone computed X for Magic?', the answer is in Anaël's inventory. ManaTuner itself belongs in this lineage — consider this the map of the territory we're all exploring.",
    curatorTrack: 'pro-tour',
  },

  {
    id: 'pvddr-best-vs-known',
    title: 'Should You Play What Is Best Or What You Know?',
    author: 'Paulo Vitor Damo da Rosa',
    publisher: 'Three For One Trading',
    year: 2024,
    category: 'metagame',
    secondaryCategories: ['mindset'],
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://www.threeforonetrading.com/en/experience-vs-meta',
    description:
      'PVDDR on the eternal tournament question: is it better to play the strongest deck or the deck you know best? His honest, nuanced answer.',
    curatorNote:
      "The most common question a grinder faces on tournament week. PVDDR's answer is not the one you'd expect from a Hall of Famer — it's actually more empathetic than dogmatic, and it will change how you think about your own deck choices.",
    curatorTrack: 'pro-tour',
  },

  {
    id: 'chapin-information-cascades',
    title: 'Information Cascades in Magic',
    author: 'Patrick Chapin',
    publisher: 'StarCityGames',
    year: 2006,
    category: 'advanced',
    secondaryCategories: ['mindset', 'metagame'],
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://articles.starcitygames.com/articles/information-cascades-in-magic/',
    description:
      "Chapin on how testing groups converge on flawed conclusions when each member trusts others' tests more than their own. The information theory framework that explains why entire metagames sometimes get stuck in local optima.",
    curatorNote:
      "The article every competitive Magic player should read once a year. Chapin shows how 'information cascades' lead testing teams astray — and how to break the loop. The intellectual ancestor of every modern 'why is this deck still tier 1' debate.",
    curatorTrack: 'pro-tour',
  },

  {
    id: 'zvi-elephant-method',
    title: 'The Elephant Method: A Case Study',
    author: 'Zvi Mowshowitz',
    publisher: 'StarCityGames',
    year: 2013,
    category: 'deckbuilding',
    secondaryCategories: ['advanced'],
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://articles.starcitygames.com/articles/the-elephant-method-a-case-study/',
    description:
      "Hall of Famer Zvi Mowshowitz walks through how he used the Elephant method to tune Team SCG's Bant Control deck for Pro Tour Dragon's Maze. The most accessible introduction to one of the deepest deckbuilding methodologies in MTG.",
    curatorNote:
      "Zvi's 'Elephant method' is one of those concepts pros reference constantly without ever defining. This case study IS the definition. Read it once and you'll understand why every PT-winning deck has a single 'elephant' card driving the build.",
    curatorTrack: 'pro-tour',
  },

  // ==========================================================================
  // TOURNAMENT MINDSET — Rest of Saito's 6-part series (4 parts)
  // ==========================================================================

  {
    id: 'saito-part-3-environment',
    title: 'Important Things for Tournament Success',
    subtitle: 'Part 3: Improving Your Magic Environment',
    author: 'Tomoharu Saito',
    publisher: 'ChannelFireball',
    year: 2013,
    category: 'mindset',
    level: 'advanced',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20220701191943/https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-3-improving-your-magic-environment/',
    originalUrl:
      'https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-3-improving-your-magic-environment/',
    description:
      'Part 3: how your physical environment, playgroup, and daily routine silently shape your competitive ceiling. Saito on the inputs nobody talks about.',
    seriesId: 'saito-tournament-success',
    seriesPart: 3,
  },

  {
    id: 'saito-part-4-metagame',
    title: 'Important Things for Tournament Success',
    subtitle: 'Part 4: Familiarizing Yourself With the Metagame',
    author: 'Tomoharu Saito',
    publisher: 'ChannelFireball',
    year: 2013,
    category: 'mindset',
    secondaryCategories: ['metagame'],
    level: 'advanced',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20220520003840/https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-4-familiarizing-yourself-with-the-metagame/',
    originalUrl:
      'https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-4-familiarizing-yourself-with-the-metagame/',
    description:
      'Part 4: how to build real metagame knowledge instead of surface-level netdeck awareness. The Saito method for mapping a format.',
    seriesId: 'saito-tournament-success',
    seriesPart: 4,
  },

  {
    id: 'saito-part-5-connections',
    title: 'Important Things for Tournament Success',
    subtitle: 'Part 5: Building Connections',
    author: 'Tomoharu Saito',
    publisher: 'ChannelFireball',
    year: 2013,
    category: 'mindset',
    level: 'advanced',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20220520002930/https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-5-building-connections-with-others-2/',
    originalUrl:
      'https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-5-building-connections-with-others-2/',
    description:
      'Part 5: competitive Magic as a social graph. How Saito built the relationships that kept him sharp over a 20-year career.',
    seriesId: 'saito-tournament-success',
    seriesPart: 5,
  },

  {
    id: 'saito-part-7-other-lessons',
    title: 'Important Things for Tournament Success',
    subtitle: 'Part 7: Other Lessons Learned',
    author: 'Tomoharu Saito',
    publisher: 'ChannelFireball',
    year: 2013,
    category: 'mindset',
    level: 'advanced',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20220627183739/https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-7-other-lessons-learned/',
    originalUrl:
      'https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/important-things-for-tournament-success-part-7-other-lessons-learned/',
    description:
      "Part 7 (there is no Part 6 — Saito's publishing order): the closing chapter of the series with the lessons that did not fit anywhere else.",
    seriesId: 'saito-tournament-success',
    seriesPart: 7,
  },

  {
    id: 'pvddr-pv-rule',
    title: "PV's Rule",
    author: 'Paulo Vitor Damo da Rosa',
    publisher: 'TCGPlayer Infinite',
    year: 2024,
    category: 'mindset',
    secondaryCategories: ['advanced'],
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl:
      'https://www.tcgplayer.com/content/article/PV-s-Rule/0d7fbcf6-570b-458a-bf02-ae46f097d515/',
    description:
      "PVDDR's eponymous decision-making rule, distilled from 20+ years of pro-level play. The single heuristic he reaches for first when a play decision feels close — short, memorable, and immediately applicable at any level.",
  },

  // ==========================================================================
  // MANABASE & MANA MATH
  // ==========================================================================

  {
    id: 'karsten-colored-sources-2022',
    title: 'How Many Sources Do You Need to Consistently Cast Your Spells? (2022 Update)',
    author: 'Frank Karsten',
    publisher: 'TCGPlayer Infinite',
    year: 2022,
    category: 'manabase',
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl:
      'https://www.tcgplayer.com/content/article/How-Many-Sources-Do-You-Need-to-Consistently-Cast-Your-Spells-A-2022-Update/dc23a7d2-0a16-4c0b-ad36-586fcca03ad8/',
    description:
      "The 2022 update of Karsten's canonical manabase tables. Adjusts for the London mulligan rule and modern format speeds. The working reference used by ManaTuner's engine.",
    readingTimeMin: 20,
    curatorTrack: 'rcq',
    curatorNote:
      "Land count is half the story — colored sources are the other half. This is the table ManaTuner's engine implements. Bring your decklist, open the Analyzer, and check every pip. Required before any multi-color RCQ list goes to print.",
  },

  {
    id: 'karsten-hypergeometric-intro',
    title: 'An Introduction to the Hypergeometric Distribution for Magic Players',
    author: 'Frank Karsten',
    publisher: 'ChannelFireball',
    year: 2018,
    category: 'manabase',
    secondaryCategories: ['advanced'],
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20201107233402/https://www.channelfireball.com/articles/an-introduction-to-the-hypergeometric-distribution-for-magic-players/',
    originalUrl:
      'https://www.channelfireball.com/articles/an-introduction-to-the-hypergeometric-distribution-for-magic-players/',
    description:
      'Karsten explains the hypergeometric distribution applied to Magic decks — the math foundation behind land counts, colored sources, and probability tools like ManaTuner.',
    readingTimeMin: 15,
    curatorTrack: 'rcq',
    curatorNote:
      "If the Karsten tables are the GPS, this article is the cartography course. Hypergeometric without unnecessary jargon — exactly ManaTuner's contract. Read it before you argue with a percentage on the Analyzer.",
  },

  {
    id: 'karsten-colored-sources-2018-archive',
    title: 'How Many Colored Mana Sources Do You Need to Consistently Cast Your Spells?',
    subtitle: 'Guilds of Ravnica Update (2018)',
    author: 'Frank Karsten',
    publisher: 'ChannelFireball',
    year: 2018,
    category: 'manabase',
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20190208133353/https://www.channelfireball.com/articles/how-many-colored-mana-sources-do-you-need-to-consistently-cast-your-spells-a-guilds-of-ravnica-update/',
    originalUrl:
      'https://www.channelfireball.com/articles/how-many-colored-mana-sources-do-you-need-to-consistently-cast-your-spells-a-guilds-of-ravnica-update/',
    description:
      "The 2018 pre-London-mulligan version, preserved for historical and cross-reference value. Still cited when a deck hasn't migrated to the modern tables.",
  },

  {
    id: 'karsten-commander-manabase',
    title: "What's an Optimal Mana Curve and Land/Ramp Count for Commander?",
    author: 'Frank Karsten',
    publisher: 'ChannelFireball',
    year: 2019,
    category: 'manabase',
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20230315090726/https://strategy.channelfireball.com/all-strategy/home/whats-an-optimal-mana-curve-and-land-ramp-count-for-commander/',
    originalUrl:
      'https://strategy.channelfireball.com/all-strategy/home/whats-an-optimal-mana-curve-and-land-ramp-count-for-commander/',
    description:
      "Karsten's adaptation of his manabase math to 100-card singleton Commander. Optimal curve, land count, and ramp targets — different formulas, same rigor as his Constructed work.",
    readingTimeMin: 18,
    curatorTrack: 'commander',
    curatorNote:
      'The anchor of the Commander track. Karsten proves that 60-card intuition breaks in singleton — you need different land counts, different ramp curves, different hypergeometric inputs. Read this first, then open ManaTuner with a Commander preset.',
  },

  // ==========================================================================
  // TRACK — COMMANDER POD (5 articles)
  // ==========================================================================

  {
    id: 'wizards-commander-brackets-2024',
    title: 'Introducing Commander Brackets',
    subtitle: 'Beta introduction — February 11, 2025',
    author: 'Gavin Verhey & Wizards of the Coast',
    publisher: 'Wizards of the Coast',
    year: 2025,
    category: 'fundamentals',
    secondaryCategories: ['deckbuilding'],
    level: 'beginner',
    medium: 'reference',
    language: 'en',
    linkStatus: 'live',
    primaryUrl:
      'https://magic.wizards.com/en/news/announcements/introducing-commander-brackets-beta',
    description:
      'The original Commander Brackets beta introduction, published February 11, 2025. A vocabulary for discussing game expectations, not a guarantee of balanced pods. This historical article is distinct from later updates.',
    readingTimeMin: 8,
    curatorTrack: 'commander',
    curatorNote:
      'Use this introduction to understand the intent of Brackets, then check Wizards’ later updates before discussing your deck. Keep the Rule 0 conversation: a bracket alone does not describe every playgroup’s expectations.',
  },

  {
    id: 'command-zone-podcast',
    title: 'The Command Zone',
    subtitle: 'Commander deckbuilding & multiplayer theory (podcast)',
    author: 'Jimmy Wong & Josh Lee Kwai',
    publisher: 'Command Zone Studios',
    year: 2015,
    category: 'podcasts',
    secondaryCategories: ['deckbuilding', 'mindset'],
    level: 'intermediate',
    medium: 'podcast',
    language: 'en',
    linkStatus: 'live',
    // thecommandzone.com now 404s (2026-04 audit). Canonical home for the
    // podcast is Apple Podcasts / Megaphone RSS. We send users to Apple
    // (nicest player for first-timers); power users can copy the RSS from
    // the Apple page description.
    primaryUrl: 'https://podcasts.apple.com/us/podcast/the-command-zone/id898023861',
    originalUrl: 'https://www.thecommandzone.com/',
    description:
      'The most-listened-to Commander podcast. Weekly deep-dives on deckbuilding, format theory, multiplayer politics, and threat assessment. Ten years of archives, searchable by topic.',
    readingTimeMin: 60,
    curatorTrack: 'commander',
    curatorNote:
      "If you commute or do dishes, this is your Commander university. Jimmy and Josh treat threat assessment, archenemy dynamics, and deck ratios with more rigor than most 60-card content. Start with any 'Deckbuilding Discussion' episode — you won't regret it.",
  },

  {
    id: 'game-knights-command-zone-studios',
    title: 'Game Knights',
    subtitle: 'Commander gameplay & political play patterns (video series)',
    author: 'Josh Lee Kwai & Jimmy Wong',
    publisher: 'Command Zone Studios',
    year: 2016,
    category: 'deckbuilding',
    secondaryCategories: ['mindset'],
    level: 'beginner',
    medium: 'video-series',
    language: 'en',
    linkStatus: 'live',
    // Channel renamed to @CommandZone (2026-04 audit, old handle
    // @CommandZoneStudios now 404s). Same team, same Game Knights show.
    primaryUrl: 'https://www.youtube.com/@CommandZone',
    originalUrl: 'https://www.youtube.com/@CommandZoneStudios',
    description:
      'The flagship 4-player Commander gameplay show. Watch pros and guests navigate pods, negotiate, bluff, and punish overextension. The fastest way to internalize table politics.',
    readingTimeMin: 60,
    curatorTrack: 'commander',
    curatorNote:
      "You can read about threat assessment for a year, or you can watch 4 episodes of Game Knights and feel it. Every episode is a masterclass in 'why not attack that player yet?' — the question that separates winners from kingmakers.",
  },

  {
    id: 'edhrec-articles-hub',
    title: 'EDHREC Articles',
    subtitle: 'Data-driven Commander deckbuilding',
    author: 'EDHREC Staff & Contributors',
    publisher: 'EDHREC',
    year: 2015,
    category: 'metagame',
    secondaryCategories: ['deckbuilding'],
    level: 'intermediate',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://edhrec.com/articles',
    description:
      'The strategy hub behind EDHREC — inclusion rates, commander statistics, theme analyses, and weekly data-driven columns. The closest thing Commander has to 17lands.',
    readingTimeMin: 12,
    curatorTrack: 'commander',
    curatorNote:
      "EDHREC is where Commander players check deck ratios, but the *Articles* section is where you learn WHY those ratios hold. Start with any Community Spotlight or 'Commander Showcase' piece, then dig into the column archives for your favorite color pair.",
  },

  // ==========================================================================
  // TRACK — LIMITED (DRAFT & SEALED) (6 articles)
  // ==========================================================================

  {
    id: 'limited-resources-podcast',
    title: 'Limited Resources',
    subtitle: 'Weekly Limited strategy with Marshall & LSV (podcast)',
    author: 'Marshall Sutcliffe & Luis Scott-Vargas',
    publisher: 'Limited Resources',
    year: 2010,
    category: 'podcasts',
    secondaryCategories: ['fundamentals'],
    level: 'beginner',
    medium: 'podcast',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://lrcast.com/',
    description:
      "15+ years of weekly Limited coverage by two Hall of Fame caliber players. Set reviews, draft archetypes, signal reading, and the format's living history.",
    readingTimeMin: 90,
    curatorTrack: 'limited',
    curatorNote:
      "If you draft or sealed at all, Limited Resources is non-negotiable. Marshall and LSV walk through every new set, every meta shift, every archetype evolution — usually the week a set drops. Start with the set review for whatever's current on Arena.",
  },

  {
    id: 'seventeen-lands-blog',
    title: '17Lands Blog',
    subtitle: 'Data-driven Limited analysis',
    author: '17Lands Team',
    publisher: '17lands.com',
    year: 2020,
    category: 'metagame',
    secondaryCategories: ['advanced'],
    level: 'intermediate',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://www.17lands.com/blog',
    description:
      'The tool that changed how Limited is studied. Win rates by card, archetype performance, game-in-hand vs. opening-hand statistics. Backed by millions of real MTGA games.',
    readingTimeMin: 15,
    curatorTrack: 'limited',
    curatorNote:
      "Before 17lands, 'this card is good' was a feel. After 17lands, it's a GIH WR percentage. This blog is where the team publishes set-level analysis — read it alongside LR to hear intuition and data agree (or disagree).",
  },

  {
    id: 'lsv-draft-signals-classic',
    title: 'Reading the Signals — A Draft Fundamentals Primer',
    author: 'Luis Scott-Vargas',
    publisher: 'ChannelFireball',
    year: 2012,
    category: 'fundamentals',
    secondaryCategories: ['mindset'],
    level: 'beginner',
    medium: 'article',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/2020*/channelfireball.com/articles/reading-the-signals',
    originalUrl: 'https://www.channelfireball.com/articles/reading-the-signals/',
    description:
      'The classic beginner primer on reading what your neighbors pass: signals, open colors, when to pivot. Cited in every draft guide ever written; the ChannelFireball original went dark when CFB migrated, archive.org preserves the canonical shape.',
    readingTimeMin: 12,
    curatorTrack: 'limited',
    curatorNote:
      "A formative draft essay — LSV made 'reading signals' legible to a whole generation. If the Wayback snapshot doesn't open on your first try, use Reid's Signals chapter in this track — same lesson, stable Wizards host.",
  },

  {
    id: 'reid-duke-signals-booster-draft',
    title: 'Level One: Signals in Booster Draft',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'fundamentals',
    level: 'beginner',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/signals-booster-draft-2015-01-19',
    description:
      'Reading draft signals: what neighbors pass, when colors are open, when to force, and when to pivot.',
    readingTimeMin: 12,
    curatorTrack: 'limited',
    curatorNote:
      "If LSV's archived classic doesn't load, start here. Same core lesson (signals, open colors, pivots) on a live Wizards URL that won't rot.",
    seriesId: 'reid-level-one',
    seriesPart: 7,
  },

  {
    id: 'reid-duke-sideboarding-limited',
    title: 'Level One: Sideboarding in Limited',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'sideboard',
    secondaryCategories: ['fundamentals'],
    level: 'beginner',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/sideboarding-limited-2015-01-12',
    description:
      'Sideboarding in Limited: using the remaining pool, answering bombs, and what changes between sealed and draft.',
    readingTimeMin: 10,
    curatorTrack: 'limited',
    curatorNote:
      'In Limited your sideboard is a pool, not a built 15. Reid kills the trap of bringing Constructed sideboard habits into sealed — essential before your first sealed RCQ or prerelease grind.',
    seriesId: 'reid-level-one',
    seriesPart: 8,
  },

  {
    id: 'reid-duke-mulligans-part-ii-limited',
    title: 'Level One: Mulligans Part II — Limited',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'mulligan',
    level: 'intermediate',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/mulligans-part-ii-limited-2015-06-15',
    description:
      'Mulligans in Limited beyond the 2–5 land rule: splashy hands, sealed vs draft, and when "almost" is a ship.',
    readingTimeMin: 12,
    curatorTrack: 'limited',
    curatorNote:
      'Seventeen lands in sealed is not twenty-four in Standard. Reid walks keepable Limited hands when the beginner rule stops being enough.',
    seriesId: 'reid-level-one',
    seriesPart: 9,
  },

  // ==========================================================================
  // FUNDAMENTALS & DECKBUILDING
  // ==========================================================================

  {
    id: 'chapin-next-level-deckbuilding',
    title: 'Next Level Deckbuilding',
    author: 'Patrick Chapin',
    publisher: 'StarCityGames',
    year: 2013,
    category: 'deckbuilding',
    level: 'intermediate',
    medium: 'reference',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://starcitygames.com/next-level-deckbuilding-ebook/',
    description:
      "Chapin's deckbuilding theory book (eBook on StarCityGames). Archetype theory, innovation cycles, and the discipline of building decks that punch above their individual card quality.",
  },

  {
    id: 'reid-duke-level-one-role-assignment',
    title: 'Level One: Role Assignment',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'fundamentals',
    secondaryCategories: ['sideboard'],
    level: 'intermediate',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/role-assignment-2015-01-05',
    description:
      "Who's the beatdown in this matchup? Reid formalizes offense/defense role assignment and the traps of getting it wrong.",
    readingTimeMin: 12,
    seriesId: 'reid-level-one',
    seriesPart: 10,
  },

  {
    id: 'reid-duke-level-one-play-or-draw',
    title: 'Level One: Play or Draw?',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'mulligan',
    secondaryCategories: ['fundamentals', 'manabase'],
    level: 'intermediate',
    medium: 'article-series',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/play-or-draw-2015-03-16',
    description:
      'Play or draw: how game length, curve, and mulligans change the die-roll decision — and when to reverse the usual choice.',
    readingTimeMin: 10,
    seriesId: 'reid-level-one',
    seriesPart: 11,
  },

  {
    id: 'chapin-next-level-magic-tempo',
    title: 'Next Level Magic Preview — Tempo',
    author: 'Patrick Chapin',
    publisher: 'StarCityGames',
    year: 2009,
    category: 'advanced',
    secondaryCategories: ['fundamentals'],
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://articles.starcitygames.com/articles/next-level-magic-preview-tempo/',
    description:
      'Excerpt from Next Level Magic on tempo: a framework linking mana resources, card economy, and initiative beyond "play on curve".',
    readingTimeMin: 15,
  },

  {
    id: 'reid-duke-level-one-full-course',
    title: 'Level One: The Full Course',
    author: 'Reid Duke',
    publisher: 'Wizards of the Coast',
    year: 2015,
    category: 'fundamentals',
    secondaryCategories: ['deckbuilding', 'mindset'],
    level: 'beginner',
    medium: 'reference',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/news/feature/level-one-full-course-2015-10-05',
    description:
      "The complete index of Reid Duke's Level One course on magic.wizards.com. Every chapter linked from one page — the most comprehensive beginner-to-intermediate competitive curriculum in MTG history. Featured chapters in this library: mana base, mulligans, sequencing, sideboarding, role assignment, play/draw, and Limited.",
  },

  {
    id: 'zvi-whos-the-beatdown-2-multitasking',
    title: "Who's the Beatdown II: Multitasking",
    author: 'Zvi Mowshowitz',
    publisher: 'TCGPlayer (legacy)',
    year: 2003,
    category: 'fundamentals',
    secondaryCategories: ['advanced'],
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20200804023440/https://magic.tcgplayer.com/db/article.asp?ID=2754',
    originalUrl: 'http://magic.tcgplayer.com/db/article.asp?ID=2754',
    description:
      "Zvi's sequel to Mike Flores's 'Who's the Beatdown?'. Where Flores teaches the binary (you are either offense or defense), Zvi teaches the harder reality: multi-axis games where you must do both at once. The natural follow-up after the original.",
  },

  {
    id: 'pvddr-ten-commandments',
    title: 'The Ten Commandments of Deckbuilding',
    author: 'Paulo Vitor Damo da Rosa',
    publisher: 'ChannelFireball',
    year: 2013,
    category: 'deckbuilding',
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'lost',
    primaryUrl: 'https://www.channelfireball.com/articles/the-ten-commandments-of-deckbuilding/',
    description:
      "PVDDR's ten-point deckbuilding checklist. Every pro who has published a deckbuilding piece since 2013 has referenced this article.",
    curatorNote:
      "Lost to link rot — no archive.org snapshot exists and no mirror has been found on SCG, TCGPlayer, or PVDDR's Substack. If you have a copy (PDF, screenshot, text dump), please reach out on GitHub.",
  },

  {
    id: 'flores-whos-the-beatdown',
    title: "Who's the Beatdown?",
    author: 'Mike Flores',
    publisher: 'StarCityGames',
    year: 1999,
    category: 'fundamentals',
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'archived',
    primaryUrl:
      'https://web.archive.org/web/20210120002241/https://articles.starcitygames.com/premium/whos-the-beatdown/',
    originalUrl: 'https://articles.starcitygames.com/premium/whos-the-beatdown/',
    description:
      "The single most-cited article in competitive Magic history. Flores' 1999 meditation on who plays offense and who plays defense in any matchup.",
  },

  // ==========================================================================
  // MULLIGAN & SEQUENCING
  // ==========================================================================

  {
    id: 'karsten-london-mulligan',
    title: 'What Are the New London Mulligan Odds?',
    author: 'Frank Karsten',
    publisher: 'ChannelFireball',
    year: 2019,
    category: 'mulligan',
    secondaryCategories: ['manabase'],
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'lost',
    primaryUrl: 'https://www.channelfireball.com/articles/what-are-the-new-london-mulligan-odds/',
    description:
      'Karsten computing the mulligan-adjusted probabilities under the London rule. The math behind every "do I keep this?" you face at turn zero.',
    curatorNote:
      'Lost to link rot — no archive.org snapshot exists at any URL variant. The 2022 update (above) incorporates London mulligan math, so the substance is preserved. If you have a copy of the original 2019 article, please reach out on GitHub.',
  },

  {
    id: 'lsv-mulligans',
    title: 'Mulligans',
    author: 'Luis Scott-Vargas',
    publisher: 'ChannelFireball',
    year: 2012,
    category: 'mulligan',
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'lost',
    primaryUrl: 'https://www.channelfireball.com/articles/mulligans/',
    description:
      "LSV's pragmatic take on mulligan decisions — less theoretical than Chapin, less systematic than PVDDR, but delightfully direct.",
    curatorNote:
      'Lost to link rot — no archive.org snapshot exists, and the LSV articles index on the strategy.channelfireball.com subdomain has no entry for it. If you have a copy, please reach out on GitHub.',
  },

  // ==========================================================================
  // SIDEBOARD
  // ==========================================================================

  {
    id: 'pvddr-how-to-sideboard',
    title: 'How to Sideboard',
    author: 'Paulo Vitor Damo da Rosa',
    publisher: 'ChannelFireball',
    year: 2014,
    category: 'sideboard',
    level: 'intermediate',
    medium: 'article',
    language: 'en',
    linkStatus: 'lost',
    primaryUrl: 'https://www.channelfireball.com/articles/how-to-sideboard/',
    description:
      "PVDDR's systematic framework for constructing and using a 15-card sideboard. The 'why' behind every slot.",
    curatorNote:
      'Lost to link rot — no archive.org snapshot exists. The live SCG URL with the same slug 302-redirects to an unrelated article. If you have a copy, please reach out on GitHub.',
  },

  // ==========================================================================
  // METAGAME, DATA & TOOLS
  // ==========================================================================

  {
    id: 'wizards-banned-restricted',
    title: 'Banned & Restricted Announcements',
    author: 'Wizards of the Coast',
    publisher: 'magic.wizards.com',
    year: 2024,
    category: 'metagame',
    level: 'beginner',
    medium: 'reference',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://magic.wizards.com/en/banned-restricted-list',
    description:
      'The official banned and restricted list for every competitive format. Always up-to-date, always the source of truth before a tournament.',
  },

  {
    id: 'boa-mtgo-getting-started',
    title: "TUTO MTGO: Est-ce mieux qu'MTGA? (oui)",
    author: 'El_Gran_Boa',
    publisher: 'YouTube',
    year: 2023,
    category: 'metagame',
    level: 'beginner',
    medium: 'video',
    language: 'fr',
    linkStatus: 'live',
    primaryUrl: 'https://youtu.be/SoK6Dlm1FPg',
    description:
      'French video by El_Gran_Boa (TCG FR channel) comparing Magic Online to MTG Arena, arguing MTGO is the better client for serious players. A natural entry point for French Arena players curious about switching.',
  },

  {
    id: 'depraz-mtgo-stops',
    title: 'Petite leçon de stops',
    author: 'Jean-Emmanuel Depraz',
    publisher: 'YouTube',
    year: 2023,
    category: 'metagame',
    level: 'intermediate',
    medium: 'video',
    language: 'fr',
    linkStatus: 'live',
    primaryUrl: 'https://youtu.be/xLFjxcKmDr4',
    description:
      'Essential French video by Pro Tour player Jean-Emmanuel Depraz on MTGO stops — the priority-passing system every online player must master to avoid catastrophic misplays.',
  },

  {
    id: 'battle-chads-mtg-study-win-rates',
    title: 'Secrets to INSANE win rates? The MTG Study That Changes Everything',
    author: 'Battle Chads, with Eduardo Sajgalik & Sahar Mirhadi',
    publisher: 'YouTube',
    year: 2026,
    category: 'metagame',
    secondaryCategories: ['advanced'],
    level: 'intermediate',
    medium: 'video',
    language: 'en',
    linkStatus: 'live',
    primaryUrl: 'https://www.youtube.com/watch?v=M8FRevbZJxs',
    description:
      'Battle Chads host a conversation with Eduardo Sajgalik (Pro Tour player, longtime competitive analyst) and Sahar Mirhadi on a data-driven MTG study of what actually drives win rates — deck choice, play patterns, and technical skill. Fresh (April 2026), highly recommended by the creator.',
  },

  // ==========================================================================
  // PODCASTS — Audio episodes for competitive players
  // ==========================================================================

  {
    id: 'pcm-15-avoir-un-plan',
    title: 'Level-up : Avoir un plan',
    subtitle: 'Episode #15',
    author: 'Charles Wickham & Théau Mery',
    publisher: 'Le Podcaster Mage',
    year: 2019,
    category: 'podcasts',
    secondaryCategories: ['mindset'],
    level: 'intermediate',
    medium: 'podcast',
    language: 'fr',
    linkStatus: 'lost',
    primaryUrl: 'https://podcastermage.podbean.com/e/15-level-up-avoir-un-plan/',
    description:
      "Deep dive sur l'un des concepts majeurs du Magic compétitif : avoir un plan. Théau et Charles expliquent comment formuler, ajuster, et exécuter un game plan tour par tour — le pendant audio du concept central de PVDDR et Reid Duke.",
    curatorNote:
      "The host closed the show's channel: the feed and the audio files are gone (checked on 2026-12-23). If you know where the episodes moved, please reach out on GitHub.",
  },

  {
    id: 'pcm-67-coherence-depraz',
    title: 'Level-up : La cohérence à Magic, avec J-E Depraz',
    subtitle: 'Episode #67',
    author: 'Charles Wickham, Théau Mery & Jean-Emmanuel Depraz',
    publisher: 'Le Podcaster Mage',
    year: 2021,
    category: 'podcasts',
    secondaryCategories: ['mindset', 'advanced'],
    level: 'advanced',
    medium: 'podcast',
    language: 'fr',
    linkStatus: 'lost',
    primaryUrl:
      'https://podcastermage.podbean.com/e/67-level-up-la-coherence-a-magic-avec-j-e-depraz/',
    description:
      "Le Pro Tour player Jean-Emmanuel Depraz (le même que sur 'Petite leçon de stops' dans cette librairie) explique pourquoi la cohérence — interne au deck et au plan de jeu — est la skill la plus sous-estimée du joueur compétitif.",
    curatorNote:
      "The host closed the show's channel: the feed and the audio files are gone (checked on 2026-12-23). If you know where the episodes moved, please reach out on GitHub.",
  },

  {
    id: 'pcm-92-tourner-cartes',
    title: 'Level-up : Tourner autour des cartes',
    subtitle: 'Episode #92',
    author: 'Charles Wickham & Théau Mery',
    publisher: 'Le Podcaster Mage',
    year: 2021,
    category: 'podcasts',
    secondaryCategories: ['mindset', 'advanced'],
    level: 'advanced',
    medium: 'podcast',
    language: 'fr',
    linkStatus: 'lost',
    primaryUrl: 'https://podcastermage.podbean.com/e/92-level-up-tourner-autours-de-cartes/',
    description:
      "Tous les tips and tricks pour 'tourner autour des cartes' — la skill de jouer autour des cartes adverses sans connaître leur main exacte. Range-finding et lecture d'informations cachées, en français.",
    curatorNote:
      "The host closed the show's channel: the feed and the audio files are gone (checked on 2026-12-23). If you know where the episodes moved, please reach out on GitHub.",
  },

  {
    id: 'pcm-125-heuristiques',
    title: "Level-up : Les heuristiques, c'est pas automatique",
    subtitle: 'Episode #125',
    author: 'Charles Wickham & Théau Mery',
    publisher: 'Le Podcaster Mage',
    year: 2022,
    category: 'podcasts',
    secondaryCategories: ['mindset', 'advanced'],
    level: 'advanced',
    medium: 'podcast',
    language: 'fr',
    linkStatus: 'lost',
    primaryUrl:
      'https://podcastermage.podbean.com/e/125-level-up-les-heuristiques-c-est-pas-automatique/',
    description:
      'Les heuristiques — ces petites règles qui permettent de prendre des décisions plus rapidement — et leurs limites. Quand les appliquer, quand les remettre en question. Le pendant audio du PVDDR Six Heuristics dans cette même librairie.',
    curatorNote:
      "The host closed the show's channel: the feed and the audio files are gone (checked on 2026-12-23). If you know where the episodes moved, please reach out on GitHub.",
  },

  {
    id: 'pcm-164-erwan-control',
    title: "Dans la peau d'un grand père à Magic, avec Erwan Maisonneuve",
    subtitle: 'Episode #164 — La science du control',
    author: 'Théau Mery & Erwan Maisonneuve',
    publisher: 'Le Podcaster Mage',
    year: 2023,
    category: 'podcasts',
    secondaryCategories: ['deckbuilding', 'advanced'],
    level: 'advanced',
    medium: 'podcast',
    language: 'fr',
    linkStatus: 'lost',
    primaryUrl:
      'https://podcastermage.podbean.com/e/164-dans-la-peau-d-un-grand-pere-a-magic-avec-erwan-maisonneuve/',
    description:
      "Erwan Maisonneuve, co-auteur du Manuel du Joueur de Control, parle de la science du control — l'art de gagner avec des decks qui jouent en réaction. Une masterclass française rare sur l'archétype le plus mal compris.",
    curatorNote:
      "The host closed the show's channel: the feed and the audio files are gone (checked on 2026-12-23). If you know where the episodes moved, please reach out on GitHub.",
  },

  // ==========================================================================
  // LOST TO LINK ROT (community call-to-action)
  // ==========================================================================

  {
    id: 'lsv-looter-problem-lost',
    title: "What's the Play? The Looter Problem",
    author: 'Luis Scott-Vargas',
    publisher: 'ChannelFireball',
    year: 2014,
    category: 'advanced',
    level: 'advanced',
    medium: 'article',
    language: 'en',
    linkStatus: 'lost',
    primaryUrl:
      'https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/luis-scott-vargas-articles/whats-the-play-the-looter-problem/',
    description:
      "LSV's classic decision-theory puzzle on sequencing with a Looter effect. Original ChannelFireball page is dead and no archive.org snapshot has been found.",
    curatorNote:
      "If you have a copy of this article — PDF, screenshot, text dump, anything — please reach out on GitHub. It's one of the few LSV 'What's the Play?' puzzles that's been truly lost, and we would love to bring it back.",
  },
]
