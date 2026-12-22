/** Regenerate the seven public link previews from static HTML. No fonts or images fetched. */
import { chromium } from '@playwright/test'
import { resolve } from 'node:path'

const cards = [
  [
    'manatuner',
    'MTG MANA BASE CALCULATOR',
    'Can you cast it<br>on time?',
    'Test a land swap · Explore the strategy library',
    'M',
    'T',
  ],
  [
    'lands-en',
    'LAND CALCULATOR',
    'How many lands<br>in 60 cards?',
    'Compare land drops on the play or draw',
    '23',
    '24',
  ],
  [
    'lands-fr',
    'CALCULATEUR DE TERRAINS',
    'Combien de terrains<br>sur 60 cartes ?',
    'Comparez vos chances de poser un terrain à chaque tour',
    '23',
    '24',
  ],
  [
    'sources-en',
    'COLORED SOURCES',
    'Double blue<br>by turn two?',
    'Check the odds of drawing your sources',
    'U',
    'U',
  ],
  [
    'sources-fr',
    'SOURCES DE MANA',
    'Double bleu<br>au tour 2 ?',
    'Calculez vos chances de piocher les deux sources',
    'U',
    'U',
  ],
  [
    'commander-en',
    'COMMANDER · EDH',
    'How many lands<br>in Commander?',
    'Test a 99 or 98-card library',
    '36',
    '37',
  ],
  [
    'commander-fr',
    'COMMANDER · EDH',
    'Combien de terrains<br>en Commander ?',
    'Testez une bibliothèque de 99 ou 98 cartes',
    '36',
    '37',
  ],
]

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  for (const [slug, topic, title, caption, a, b] of cards) {
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;color:#122844;background:linear-gradient(118deg,#fafcff 16%,#e0eefc);padding:62px 68px;font-family:Arial,sans-serif}
    header,footer{display:flex;align-items:center;justify-content:space-between}
    header{font:bold 46px Georgia,serif;letter-spacing:-2px}
    small{display:flex;gap:12px}i{width:26px;height:26px;border-radius:50%;box-shadow:0 2px 6px #0002,inset 0 0 0 1px #0002}
    section{margin-top:83px;font-size:23px;letter-spacing:4px;color:#0b559f;font-weight:700}
    h1{font-size:76px;letter-spacing:-3px;margin:17px 0 0;line-height:1.04}
    footer{position:absolute;bottom:60px;width:1064px;border-top:2px solid #b9cddd;padding-top:26px;font-size:26px;color:#325270}
    strong{color:#122844}
    main{position:absolute;right:80px;top:182px;width:310px}
    b{position:absolute;display:grid;place-items:center;width:180px;height:245px;border:6px solid white;color:white;
    background:linear-gradient(144deg,#2265bc,#0c3365);border-radius:20px;box-shadow:0 17px 30px #152b5038;transform:rotate(-12deg);font:bold 78px Georgia,serif}
    b+b{background:linear-gradient(144deg,#179580,#024745);transform:rotate(12deg);left:139px;top:25px}
    b:after{content:'';position:absolute;inset:10px;border:1px solid #fff9;border-radius:9px}
    </style>
    <header>ManaTuner<small>${['#fff7cd', '#2474c8', '#24213a', '#c43c36', '#0a8066'].map((c) => `<i style="background:${c}"></i>`).join('')}</small></header>
    <section>${topic}</section><h1>${title}</h1>
    <main><b>${a}</b><b>${b}</b></main>
    <footer>${caption}<strong>manatuner.app</strong></footer>`)
    await page.screenshot({ path: resolve('public', `og-${slug}.jpg`), quality: 87 })
  }
} finally {
  await browser.close()
}
