import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildPrerenderRoutes } from '../../utils/prerenderLib'
import { articlesReferenceSeed } from '../../data/articlesReferenceSeed'
import { deckNameText } from '../../utils/deckNameText'
import { frenchTypeLine } from '../../utils/frenchTypeLine'
import { createTranslator, frenchTypography, loadLanguage } from '../core'
import { T, useI18n, V } from '../index'
import { LanguageProvider } from '../LanguageProvider'
import { msgf } from '../message'
import { LANGUAGE_STORAGE_KEY } from '../preference'
import { languageOf, localizePath, toEnglishPath } from '../routes'

const NB = '\u00a0'

describe('addresses', () => {
  const { routes } = buildPrerenderRoutes(articlesReferenceSeed)
  const english = routes.filter((route) => languageOf(route) === 'en')
  const french = routes.filter((route) => languageOf(route) === 'fr')

  it('gives every public page one French address, and back', () => {
    expect(english.map((route) => localizePath(route, 'fr')).sort()).toEqual([...french].sort())
    for (const route of french) expect(localizePath(toEnglishPath(route), 'fr')).toBe(route)
    expect(new Set(routes).size).toBe(routes.length)
  })

  it('keeps the query and the fragment, where shared decks live', () => {
    expect(localizePath('/analyzer?x=1#d=abc&tab=2', 'fr')).toBe('/fr/analyseur?x=1#d=abc&tab=2')
    expect(localizePath('/fr/analyseur#d=abc', 'en')).toBe('/analyzer#d=abc')
    expect(localizePath('https://scryfall.com', 'fr')).toBe('https://scryfall.com')
    expect(localizePath('/library/author/frank-karsten', 'fr')).toBe(
      '/fr/bibliotheque/auteur/frank-karsten'
    )
  })
})

describe('French sentences', () => {
  beforeEach(() => loadLanguage('fr'))
  const fr = createTranslator('fr')
  const en = createTranslator('en')

  it('writes numbers, percentages, dates and plurals in each language', () => {
    expect([en.num(3.27, 2), fr.num(3.27, 2)]).toEqual(['3.27', '3,27'])
    expect([en.pct(82.4, 1), fr.pct(82.4, 1)]).toEqual(['82.4%', `82,4${NB}%`])
    expect([en.date('2026-12-23T12:00'), fr.date('2026-12-23T12:00')]).toEqual([
      '12/23/2026',
      '23/12/2026',
    ])
    const articles = (i18n: typeof fr, n: number) => i18n.tn('{n} article', '{n} articles', n)
    expect([0, 1, 2].map((n) => articles(en, n))).toEqual(['0 articles', '1 article', '2 articles'])
    expect([0, 1, 2].map((n) => articles(fr, n))).toEqual(['0 article', '1 article', '2 articles'])
  })

  it('agrees several words with their own number in one sentence', () => {
    const key = '{cards} library cards, {lands} lands'
    expect(fr.t(key, { cards: 60, lands: 1 })).toBe('60 cartes en bibliothèque, 1 terrain')
    expect(fr.tm('60 library cards, 24 lands')).toBe('60 cartes en bibliothèque, 24 terrains')
  })

  it('applies French typography', () => {
    expect(frenchTypography("L'un : « 80 % » ?")).toBe(`L’un${NB}: «${NB}80${NB}%${NB}»\u202f?`)
  })

  it('recognizes sentences built by an engine, including one inside another', () => {
    const problem = msgf('quantity must be a safe whole number from 1 to {DECKLIST_MAX_CARDS}.', {
      DECKLIST_MAX_CARDS: 1000,
    })
    const error = msgf('Line {line}: {problem}', { line: 3, problem })
    expect(error).toMatch(/^Line 3: quantity must be/)
    expect(fr.tm(error)).toBe(`Ligne 3${NB}: la quantité doit être un nombre entier de 1 à 1000.`)
    expect(en.tm(error)).toBe(error)
    expect(fr.tm('Unknown sentence')).toBe('Unknown sentence')
  })

  it('renames only our own deck names', () => {
    expect(deckNameText('2C White/Blue - 12/23/2026', fr)).toBe('2C Blanc/Bleu - 23/12/2026')
    expect(deckNameText('2C White/Blue - 2/3/2026', fr)).toBe('2C Blanc/Bleu - 03/02/2026')
    expect(deckNameText('2C Blanc/Bleu - 03/02/2026', en)).toBe('2C White/Blue - 2/3/2026')
    // Saved before the French site, by a browser set to French.
    expect(deckNameText('2C White/Blue - 23/12/2026', fr)).toBe('2C Blanc/Bleu - 23/12/2026')
    expect(deckNameText('2C White/Blue - 23/12/2026', en)).toBe('2C White/Blue - 23/12/2026')
    expect(deckNameText('My Red Deck - 2026', fr)).toBe('My Red Deck - 2026')
  })

  it('writes types as printed on French cards', () => {
    expect(frenchTypeLine('Legendary Artifact Creature — Golem')).toBe(
      'Créature-artefact légendaire'
    )
    expect(frenchTypeLine('Basic Land — Island')).toBe('Terrain de base')
    expect(frenchTypeLine('Instant // Land')).toBe('Éphémère // Terrain')
  })
})

describe('language switch', () => {
  // tests/setup.js replaces localStorage with silent mocks. This one remembers.
  const saved = new Map<string, string>()
  beforeEach(() =>
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    })
  )
  afterEach(() => {
    vi.unstubAllGlobals()
    saved.clear()
    window.history.replaceState({}, '', '/')
  })

  function Page() {
    const { t, lang, setLanguage, href } = useI18n()
    const [deck, setDeck] = useState('')
    return (
      <>
        <h1>{t('Page not found')}</h1>
        <p data-testid="rich">
          <T>
            From <b>Karsten&apos;s</b> manabase math to <i>Saito&apos;s</i> tournament mindset —{' '}
            <V>{57}</V> curated references organized by skill level. Archive links included where
            available.
          </T>
        </p>
        <input aria-label="deck" value={deck} onChange={(e) => setDeck(e.target.value)} />
        <a href={href('/guide')}>guide</a>
        <button onClick={() => void setLanguage(lang === 'fr' ? 'en' : 'fr')}>switch</button>
      </>
    )
  }
  const page = <Page />
  const open = (path: string) => {
    window.history.replaceState({}, '', path)
    return render(
      <BrowserRouter>
        <LanguageProvider>
          <Routes>
            <Route path="/analyzer" element={page} />
            <Route path="/fr/analyseur" element={page} />
          </Routes>
        </LanguageProvider>
      </BrowserRouter>
    )
  }
  const click = () => act(async () => void fireEvent.click(screen.getByText('switch')))

  it('keeps the page, its address details and its state, and remembers the choice', async () => {
    await loadLanguage('fr')
    open('/analyzer?x=1#d=abc')
    fireEvent.change(screen.getByLabelText('deck'), { target: { value: '4 Forest' } })
    await click()
    expect(screen.getByRole('heading').textContent).toBe('Page introuvable')
    expect(screen.getByLabelText('deck')).toHaveProperty('value', '4 Forest')
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(
      '/fr/analyseur?x=1#d=abc'
    )
    expect(document.documentElement.lang).toBe('fr')
    expect(screen.getByText('guide').getAttribute('href')).toBe('/fr/guide')
    expect(screen.getByTestId('rich').innerHTML).toContain('57 références choisies')
    expect(screen.getByTestId('rich').innerHTML).toContain('<b>Karsten</b>')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('fr')
    await click()
    expect(screen.getByRole('heading').textContent).toBe('Page not found')
    expect(screen.getByLabelText('deck')).toHaveProperty('value', '4 Forest')
    expect(window.location.pathname).toBe('/analyzer')
  })

  it('stays in English without a choice, and opens any link in the chosen language', async () => {
    open('/analyzer').unmount()
    expect(document.documentElement.lang).toBe('en-US')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull()
    await loadLanguage('fr')
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr')
    open('/analyzer#d=abc')
    expect(screen.getByRole('heading').textContent).toBe('Page introuvable')
    expect(window.location.pathname + window.location.hash).toBe('/fr/analyseur#d=abc')
  })
})
