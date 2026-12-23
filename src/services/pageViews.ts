import { inject, type BeforeSendEvent } from '@vercel/analytics'

/**
 * Counts page visits with Vercel Web Analytics: no clicks, no custom events.
 * Vercel's script sends the whole address, and shared decks live in `#d=` (`?d=` in old links),
 * so only the origin and the path may leave. See docs/privacy/DATA-FLOWS.md.
 */

// Prerendering, tests, local servers and previews use other hosts and must never count.
const COUNTED_HOST = 'www.manatuner.app'
export const VISITS_REFUSED_KEY = 'manatuner-visits-refused'

/** Set only when the browser could not save the choice: it then lasts as long as the tab. */
let unsavedChoice: boolean | null = null

export function visitsRefused(): boolean {
  if (unsavedChoice !== null) return unsavedChoice
  try {
    return localStorage.getItem(VISITS_REFUSED_KEY) === '1'
  } catch {
    // An earlier refusal may exist but cannot be read: count nothing.
    return true
  }
}

/** Returns false when the choice could not be saved for the next visit. */
export function refuseVisits(refused: boolean): boolean {
  try {
    if (refused) localStorage.setItem(VISITS_REFUSED_KEY, '1')
    else localStorage.removeItem(VISITS_REFUSED_KEY)
    unsavedChoice = null
  } catch {
    unsavedChoice = refused
  }
  startPageViews()
  return unsavedChoice === null
}

/** Runs before every send, so a refusal also applies to a tab that is already open. */
export function cleanPageView(event: BeforeSendEvent): BeforeSendEvent | null {
  if (event.type !== 'pageview' || visitsRefused()) return null
  try {
    const { origin, pathname } = new URL(event.url)
    return { type: 'pageview', url: origin + pathname }
  } catch {
    return null
  }
}

/**
 * The browser also adds the page address, parameters included, to the `Referer` header of every
 * request to our own domain. `beforeSend` cannot see it: keep only the origin there.
 */
function hideAddressFromHeaders(): void {
  if (document.head.querySelector('meta[name="referrer"]')) return
  const policy = document.createElement('meta')
  policy.name = 'referrer'
  policy.content = 'strict-origin'
  document.head.append(policy)
}

export function startPageViews(): void {
  if (window.location.hostname !== COUNTED_HOST || visitsRefused()) return
  hideAddressFromHeaders()
  inject({ mode: 'production', beforeSend: cleanPageView })
}
