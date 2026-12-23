import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../components/common/SEO', () => ({ SEO: () => null }))

const KEY = 'manatuner-visits-refused'
const SITE = 'https://www.manatuner.app'
const LABEL = 'Do not count my visits on this device'

function memoryStorage() {
  const values = new Map<string, string>()
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => void values.set(key, value)),
    removeItem: vi.fn((key: string) => void values.delete(key)),
  }
}

const blocked = () => {
  throw new DOMException('Blocked', 'SecurityError')
}
const scripts = () => document.head.querySelectorAll('script[src*="insights"]')
const visitSite = (hostname = 'www.manatuner.app') => vi.stubGlobal('location', { hostname })

/** What Vercel's script would send for this address: it asks the registered filter first. */
function sent(url: string, type: 'pageview' | 'event' = 'pageview') {
  const [name, filter] = (window.vaq ?? [])[0] ?? []
  expect(name).toBe('beforeSend')
  return (filter as (event: object) => { url: string } | null)({ type, url })
}

let pageViews: typeof import('../pageViews')

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('localStorage', memoryStorage())
  delete window.va
  delete window.vaq
  document.head.innerHTML = ''
  pageViews = await import('../pageViews')
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('page visits', () => {
  it.each([
    ['a shared deck', '/analyzer#d=SECRETDECK&tab=2', '/analyzer'],
    ['an old shared deck', '/analyzer?d=SECRETDECK', '/analyzer'],
    ['a library search', '/library?q=karsten&lang=fr#top', '/library'],
    ['a French page', '/fr/analyseur#d=SECRETDECK', '/fr/analyseur'],
    ['the home page', '/', '/'],
  ])('sends only the page address for %s', (_, address, expected) => {
    visitSite()
    pageViews.startPageViews()
    expect(sent(SITE + address)).toEqual({ type: 'pageview', url: SITE + expected })
  })

  it('sends nothing for an unreadable address or anything but a page visit', () => {
    visitSite()
    pageViews.startPageViews()
    expect(sent('not an address#d=SECRETDECK')).toBeNull()
    expect(sent('')).toBeNull()
    expect(sent(`${SITE}/analyzer`, 'event')).toBeNull()
  })

  it('loads one script, from this site, after its filter', () => {
    visitSite()
    pageViews.startPageViews()
    pageViews.startPageViews()
    expect(scripts()).toHaveLength(1)
    expect(scripts()[0].getAttribute('src')).toBe('/_vercel/insights/script.js')
    expect(window.vaq?.[0][0]).toBe('beforeSend')
  })

  it('keeps parameters out of the Referer header, before the script loads', () => {
    visitSite()
    pageViews.startPageViews()
    const [policy, script] = document.head.querySelectorAll('meta[name="referrer"], script')
    expect(policy.getAttribute('content')).toBe('strict-origin')
    expect(script.getAttribute('src')).toContain('insights')
  })

  it.each(['127.0.0.1', 'localhost', 'manatuner.app', 'manatuner-pro.vercel.app'])(
    'does not start on %s',
    (hostname) => {
      visitSite(hostname)
      pageViews.startPageViews()
      expect(scripts()).toHaveLength(0)
      expect(window.vaq).toBeUndefined()
    }
  )
})

describe('refusal', () => {
  it('saved before the visit: the script is not loaded', () => {
    localStorage.setItem(KEY, '1')
    visitSite()
    pageViews.startPageViews()
    expect(scripts()).toHaveLength(0)
  })

  it('made during the visit: the open tab sends nothing more', () => {
    visitSite()
    pageViews.startPageViews()
    expect(sent(`${SITE}/guide`)).not.toBeNull()
    expect(pageViews.refuseVisits(true)).toBe(true)
    expect(localStorage.getItem(KEY)).toBe('1')
    expect(sent(`${SITE}/guide`)).toBeNull()
    pageViews.refuseVisits(false)
    expect(localStorage.getItem(KEY)).toBeNull()
    expect(sent(`${SITE}/guide`)).not.toBeNull()
  })

  it('counts nothing when storage cannot be read, since a refusal may be hidden there', () => {
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
    visitSite()
    expect(() => pageViews.startPageViews()).not.toThrow()
    expect(scripts()).toHaveLength(0)
  })

  it('holds for the tab, and says so, when it cannot be saved', async () => {
    vi.stubGlobal('localStorage', { ...memoryStorage(), setItem: blocked })
    visitSite()
    pageViews.startPageViews()
    const { PrivacyPage } = await import('../../components/layout/StaticPages')
    render(<PrivacyPage />)
    fireEvent.click(screen.getByLabelText(LABEL))
    expect((screen.getByLabelText(LABEL) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('could not save this choice')
    expect(sent(`${SITE}/privacy`)).toBeNull()
  })

  it('is read back by the privacy page', async () => {
    const { PrivacyPage } = await import('../../components/layout/StaticPages')
    render(<PrivacyPage />)
    const box = () => screen.getByLabelText(LABEL) as HTMLInputElement
    expect(box().checked).toBe(false)
    fireEvent.click(box())
    expect(localStorage.getItem(KEY)).toBe('1')
    cleanup()
    render(<PrivacyPage />)
    expect(box().checked).toBe(true)
    expect(screen.getByRole('status').textContent).toBe('')
  })
})
