import { Container } from '@mui/material'
import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useTheme } from '../../components/common/notificationContext'
import { SEO } from '../../components/common/SEO'
import { BASE_URL } from '../../components/common/seoMetadata'
import { KARSTEN_REFERENCE_URL } from '../../data/karstenReference'
import { hypergeom } from '../../services/castability/hypergeom'
import { useI18n } from '../../i18n'
import { saveLanguageChoice } from '../../i18n/preference'
import { calculatorPaths, topics, type Topic } from './routes'
import { content } from './content'
import {
  compareDraws,
  example,
  populations,
  readScenario,
  scenarioHash,
  type Scenario,
} from './scenario'
import './calculator.css'

interface Props {
  topic: Topic
}

// Use the hash as a key so browser history restores a previously shared scenario.
export default function CalculatorPage(props: Props) {
  const { hash } = useLocation()
  return <Calculator {...props} key={hash} hash={hash} />
}

function Calculator({ topic, hash }: Props & { hash: string }) {
  // Both languages were written side by side here, so the page reads them from `content`.
  const { lang, num, href } = useI18n()
  const { isDark } = useTheme()
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    // The persistent footer may still have focus inside the app's scroll container.
    if (document.activeElement?.closest('footer')) heading.current?.focus({ preventScroll: true })
    document.getElementById('root')?.scrollTo({ top: 0, behavior: 'instant' })
  }, [topic, lang])
  const fr = lang === 'fr'
  const other = fr ? 'en' : 'fr'
  const sources = topic === 'sources'
  const commander = topic === 'commander'
  const page = content[lang][topic]
  const paths = calculatorPaths[topic]
  const path = paths[lang]
  const initial = readScenario(topic, hash)
  const [settings, setSettings] = useState(initial ?? example(topic))
  const [shared, setShared] = useState('')
  const [broken, setBroken] = useState(!initial && hash.startsWith('#odds='))
  const update = (patch: Partial<Scenario>) => {
    setBroken(false)
    setShared('')
    setSettings({ ...settings, ...patch })
  }
  const { size, count, turn, copies, draw } = settings
  const result = compareDraws(topic, settings)
  const unit = (n: number) => (sources ? 'source' : fr ? 'terrain' : 'land') + (n === 1 ? '' : 's')
  const format = (n: number) => num(n * 100, 1)
  const pct = (n: number) => {
    const value =
      n > 0 && n < 0.0005
        ? '< ' + format(0.001)
        : n < 1 - 1e-12 && n > 0.9995
          ? '> ' + format(0.999)
          : format(n)
    return value + (fr ? ' %' : '%')
  }
  const compareLabel = fr ? 'Comparer' : 'Compare'
  const linkHash = result ? scenarioHash(settings) : ''
  const scenarioUrl = window.location.origin + path + linkHash
  async function copy() {
    try {
      await navigator.clipboard.writeText(scenarioUrl)
      setShared(fr ? 'Lien copié' : 'Link copied')
    } catch {
      setShared(fr ? 'Copiez ce lien' : 'Copy this link')
    }
  }

  return (
    <Container maxWidth="md" className={`mt-calc${isDark ? ' mt-night' : ''}`} lang={lang}>
      <SEO
        title={page.title}
        description={page.description}
        path={paths.en}
        breadcrumb={page.label}
        ogImage={`${BASE_URL}/og-${topic}-${lang}.jpg`}
        ogAlt={page.imageAlt}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': BASE_URL + path + '#page',
          name: page.title,
          url: BASE_URL + path,
          description: page.description,
          inLanguage: lang,
          isAccessibleForFree: true,
          isPartOf: { '@id': BASE_URL + '/#website' },
          mainEntity: {
            '@type': 'WebApplication',
            name: page.label + ' · ManaTuner',
            url: BASE_URL + path,
            applicationCategory: 'UtilityApplication',
            operatingSystem: fr ? 'Tous' : 'Any',
            inLanguage: lang,
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          },
        }}
      />
      <div className="mt-kicker">
        <span>Magic: The Gathering</span>
        <a
          lang={other}
          hrefLang={other}
          href={paths[other] + (linkHash === scenarioHash(example(topic)) ? '' : linkHash)}
          onClick={() => saveLanguageChoice(other)}
        >
          {fr ? 'English' : 'Français'} ↗
        </a>
      </div>
      <h1 ref={heading} tabIndex={-1}>
        {page.headline}
      </h1>
      <nav aria-label={fr ? 'Calculateurs' : 'Calculators'}>
        {topics.map((key) => (
          <a
            key={key}
            href={calculatorPaths[key][lang]}
            aria-current={key === topic ? 'page' : undefined}
          >
            {content[lang][key].label}
          </a>
        ))}
      </nav>
      <p className="mt-lead">{page.description}</p>
      <section className="mt-work" aria-label={compareLabel} tabIndex={-1}>
        <div className="mt-fields">
          <label>
            {fr ? 'Bibliothèque' : 'Library'}
            <select
              value={size}
              onChange={(e) => {
                const next = Number(e.target.value)
                update(size >= 98 && next >= 98 ? { size: next } : example(topic, next))
              }}
            >
              {populations[topic].map((n) => (
                <option key={n} value={n}>
                  {n} ·{' '}
                  {n === 40
                    ? 'Draft'
                    : n === 60
                      ? fr
                        ? 'Construit'
                        : 'Constructed'
                      : n === 99
                        ? fr
                          ? '1 commandant'
                          : '1 commander'
                        : fr
                          ? '2 commandants'
                          : '2 commanders'}
                </option>
              ))}
            </select>
          </label>
          <label>
            {sources
              ? fr
                ? 'Sources de la couleur'
                : 'Sources of one color'
              : fr
                ? 'Terrains'
                : 'Lands'}
            <input
              type="text"
              inputMode="numeric"
              value={count}
              aria-invalid={!result}
              aria-describedby={result ? undefined : 'count-error'}
              onChange={(e) => update({ count: e.target.value })}
            />
          </label>
          {sources && (
            <label>
              {fr ? 'Sources à voir' : 'Sources needed'}
              <select value={copies} onChange={(e) => update({ copies: Number(e.target.value) })}>
                {[1, 2, 3].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            {fr ? 'Tour visé' : 'Target turn'}
            <select value={turn} onChange={(e) => update({ turn: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            {fr ? 'Pioche au tour 1' : 'Draw on turn 1'}
            <select
              value={draw}
              onChange={(e) => update({ draw: e.target.value === 'DRAW' ? 'DRAW' : 'PLAY' })}
            >
              <option value="PLAY">{fr ? 'Non · je commence en duel' : 'No · on the play'}</option>
              <option value="DRAW">
                {fr ? 'Oui · en second ou à plusieurs' : 'Yes · on the draw or in a pod'}
              </option>
            </select>
          </label>
        </div>
        {broken && (
          <p role="alert">
            {fr
              ? 'Paramètres du lien invalides. Exemple par défaut affiché.'
              : 'Invalid scenario link. Showing the default example.'}
          </p>
        )}
        <div className="mt-results" aria-live="polite" aria-atomic="true">
          {result ? (
            <>
              <h2>
                {fr
                  ? `Au moins ${result.target} ${unit(result.target)} parmi ${result.seen} cartes vues`
                  : `At least ${result.target} ${unit(result.target)} in ${result.seen} cards seen`}
              </h2>
              <p>
                {fr
                  ? `Tour ${turn} · ${size} cartes · sans mulligan`
                  : `Turn ${turn} · ${size} cards · no mulligan`}
              </p>
              {[result.base, result.plus].map((odds, i) => (
                <div className="mt-row" key={i}>
                  <span>
                    {result.hits + i} {unit(result.hits + i)}
                  </span>
                  <div aria-hidden="true">
                    <div style={{ width: odds * 100 + '%' }} />
                  </div>
                  <strong>{pct(odds)}</strong>
                </div>
              ))}
              <p className="mt-change">
                <strong>
                  {result.delta > 0 && result.delta < 0.0005
                    ? '< ' + format(0.001)
                    : '+' + format(Math.max(0, result.delta))}{' '}
                  {fr ? 'pt' : 'pp'}
                </strong>
                {sources
                  ? fr
                    ? 'avec une source de plus'
                    : 'with one more source'
                  : fr
                    ? 'avec un terrain de plus'
                    : 'with one more land'}
              </p>
              {!sources && (
                <p>
                  {fr
                    ? 'Cinq terrains ou plus en main de départ'
                    : 'Five or more lands in the opening seven'}{' '}
                  · {pct(hypergeom.atLeast(size, result.hits, 7, 5))} →{' '}
                  {pct(hypergeom.atLeast(size, result.hits + 1, 7, 5))}
                </p>
              )}
            </>
          ) : (
            <p id="count-error">
              {fr
                ? `Saisissez un entier entre 0 et ${size - 1} pour comparer avec une carte de plus.`
                : `Enter a whole number from 0 to ${size - 1} to compare with one more card.`}
            </p>
          )}
        </div>
        <div className="mt-actions">
          <button type="button" onClick={copy} disabled={!result}>
            {fr ? 'Copier le lien du calcul' : 'Copy calculation link'}
          </button>
          <button type="button" onClick={() => update(example(topic))}>
            {fr ? 'Réinitialiser' : 'Reset'}
          </button>
          <span>{fr ? 'Aucune liste dans le lien.' : 'No decklist in the link.'}</span>
        </div>
        {shared && result && (
          <label className="mt-url">
            <span role="status">{shared}</span>
            <input readOnly value={scenarioUrl} onFocus={(e) => e.target.select()} />
          </label>
        )}
      </section>
      <article>
        <h2>{page.question}</h2>
        <p>{page.answer}</p>
        <Benchmarks
          topic={topic}
          fr={fr}
          pct={pct}
          select={(s) => {
            update(s)
            const panel = document.querySelector<HTMLElement>('.mt-work')
            panel?.focus({ preventScroll: true })
            panel?.scrollIntoView()
          }}
        />
        {sources && (
          <p>
            {fr
              ? 'Le repère de Frank Karsten pour le double bleu au tour 2 est de 21 sources sur 60 cartes avec 25 terrains. Sa cible de 91 % suppose au moins deux terrains vus, en commençant la partie, après son mulligan de Londres. Ici, les mains à zéro ou un terrain restent dans le calcul.'
              : 'Frank Karsten’s double-blue benchmark is 21 sources in 60 cards with 25 lands. His 91% target assumes at least two lands seen by turn two, on the play, after his London mulligan policy. This calculation includes zero- and one-land draws.'}{' '}
            <a href={KARSTEN_REFERENCE_URL}>{fr ? 'Étude de 2022 (en anglais)' : '2022 study'}</a>
          </p>
        )}
        <h2>{fr ? 'Vérifier sur une liste complète' : 'Check a full decklist'}</h2>
        <p>{page.next}</p>
        <div className="mt-links">
          <a href={href('/analyzer')}>{fr ? 'Analyser ma liste' : 'Analyze my deck'} →</a>
          <a href={href(commander ? '/guide#commander' : '/guide')}>
            {fr ? 'Voir le guide' : 'Read the walkthrough'}
          </a>
        </div>
        <p className="mt-note">
          {fr
            ? 'Le calcul ci-dessus reste dans le navigateur. L’analyseur peut envoyer les noms des cartes à Scryfall. Les paramètres du calcul ne sont pas importés.'
            : 'The numbers above stay in your browser. The analyzer can send card names to Scryfall. Calculator settings do not carry over.'}{' '}
          <a href={href('/privacy')}>{fr ? 'Confidentialité' : 'Privacy'}</a>
        </p>
        <h2>{fr ? 'Comment vérifier le résultat ?' : 'How can I verify the result?'}</h2>
        <p>
          {fr
            ? 'La loi hypergéométrique donne la probabilité de voir au moins le nombre choisi de cartes recherchées parmi les cartes vues. On part de sept cartes aléatoires et on ajoute une pioche par tour, sauf au premier tour si vous avez choisi « Non ». La taille de la bibliothèque reste identique entre les deux listes.'
            : 'The hypergeometric distribution gives the chance of seeing at least the required number of hits in a sample without replacement. Start with seven random cards and draw one per turn, skipping turn one if you chose “No”. Both lists have the same library size.'}
        </p>
        <p>
          {fr
            ? 'Aucun mulligan, lissage de main d’Arena, accélérateur ou pioche supplémentaire. Le calcul ignore l’ordre des terrains engagés et la présence du sort. Il mesure la pioche, sans garantir le paiement. Les écarts en points sont calculés avant arrondi.'
            : 'No mulligans, Arena hand smoothing, ramp or extra draws. The model ignores tapped-land sequencing and whether you drew the spell. These are draw odds. Paying a cost is a separate question. Percentage-point differences use unrounded values.'}
        </p>
        <div className="mt-links">
          <a href={href('/mathematics')}>
            {fr ? 'Formules et hypothèses' : 'Formulas and assumptions'}
          </a>
          <a
            href={href(
              commander
                ? '/library/karsten-commander-manabase'
                : sources
                  ? '/library/karsten-colored-sources-2022'
                  : '/library/karsten-how-many-lands-2022'
            )}
          >
            {fr ? 'Lire Frank Karsten (en anglais)' : 'Read Frank Karsten'}
          </a>
          {commander && (
            <a href={`https://magic.wizards.com/${lang}/formats/commander`}>
              {fr ? 'Règles du Commander' : 'Commander rules'}
            </a>
          )}
        </div>
      </article>
    </Container>
  )
}

function Benchmarks({
  topic,
  fr,
  pct,
  select,
}: {
  topic: Topic
  fr: boolean
  pct: (n: number) => string
  select: (s: Scenario) => void
}) {
  const sources = topic === 'sources'
  const commander = topic === 'commander'
  const unit = sources ? 'sources' : fr ? 'terrains' : 'lands'
  const cases: Scenario[] = commander
    ? [example(topic), example(topic, 98), { ...example(topic), draw: 'PLAY' }]
    : sources
      ? [
          example(topic),
          { ...example(topic), turn: 3 },
          { ...example(topic, 40), copies: 1, count: '3', turn: 4 },
        ]
      : [example(topic), example(topic, 40), { ...example(topic, 40), turn: 4 }]
  return (
    <table>
      <caption>
        {fr
          ? 'Exemples sans mulligan · pioche au tour 1 indiquée'
          : 'Examples without mulligans · first-turn draw shown'}
      </caption>
      <thead>
        <tr>
          <th scope="col">{fr ? 'Cartes · pioche T1' : 'Cards · draw T1'}</th>
          <th scope="col">{fr ? 'Objectif' : 'Target'}</th>
          <th scope="col">{unit.charAt(0).toUpperCase() + unit.slice(1)}</th>
          <th scope="col">{fr ? 'Probabilité' : 'Odds'}</th>
        </tr>
      </thead>
      <tbody>
        {cases.map((s) => {
          const row = compareDraws(topic, s)!
          return (
            <tr key={scenarioHash(s)}>
              <td>
                {s.size} · {s.draw === 'PLAY' ? (fr ? 'non' : 'no') : fr ? 'oui' : 'yes'}
              </td>
              <td>
                ≥ {row.target} · T{s.turn}
              </td>
              <td>
                <a
                  href={scenarioHash(s)}
                  aria-label={
                    fr
                      ? `Tester ${row.hits} et ${row.hits + 1} ${unit} au tour ${s.turn} sur ${s.size} cartes, ${s.draw === 'DRAW' ? 'avec' : 'sans'} pioche au tour 1`
                      : `Try ${row.hits} vs ${row.hits + 1} ${unit} on turn ${s.turn} in ${s.size} cards, ${s.draw === 'DRAW' ? 'with' : 'without'} a turn-one draw`
                  }
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault()
                      select(s)
                    }
                  }}
                >
                  {row.hits} → {row.hits + 1}
                </a>
              </td>
              <td>
                {pct(row.base)} → {pct(row.plus)}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
