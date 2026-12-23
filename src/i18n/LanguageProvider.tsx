import React, { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { I18nContext, type I18n } from './context'
import { createTranslator, isFrenchReady, loadLanguage } from './core'
import { readLanguageChoice, saveLanguageChoice } from './preference'
import { languageOf, localizePath, type Language } from './routes'

/**
 * The address carries the language, so both versions can be shared and indexed. A choice made
 * with the button wins on this device: a link in the other language opens in the chosen one.
 */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [ready, setReady] = useState(isFrenchReady)
  const wanted = readLanguageChoice() ?? languageOf(pathname)
  // Never show a half-translated page: French waits for its catalog.
  const lang: Language = wanted === 'fr' && !ready ? 'en' : wanted

  // The analyzer cleans its address without the router, so the browser has the current one.
  const goTo = useCallback(
    (language: Language) => {
      const { pathname: path, search, hash } = window.location
      if (languageOf(path) !== language)
        navigate(localizePath(path + search + hash, language), {
          replace: true,
          preventScrollReset: true,
        })
    },
    [navigate]
  )

  useLayoutEffect(() => {
    if (wanted === 'fr' && !ready) {
      loadLanguage('fr').then(
        () => setReady(true),
        () => console.error('[i18n] French catalog unavailable')
      )
    }
    if (languageOf(pathname) !== wanted) goTo(wanted)
  }, [wanted, ready, pathname, goTo])

  useLayoutEffect(() => {
    document.documentElement.lang = lang === 'fr' ? 'fr' : 'en-US'
  }, [lang])

  const setLanguage = useCallback(
    async (language: Language) => {
      await loadLanguage(language)
      saveLanguageChoice(language)
      setReady(isFrenchReady())
      goTo(language)
    },
    [goTo]
  )

  const value = useMemo<I18n>(
    () => ({
      ...createTranslator(lang),
      href: (to) => localizePath(to, lang),
      setLanguage,
    }),
    [lang, setLanguage]
  )
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

/** Language of a screen shown when the application, and its router, could not start. */
export function LanguageFallback({ children }: { children: React.ReactNode }) {
  const wanted = readLanguageChoice() ?? languageOf(window.location.pathname)
  const lang: Language = wanted === 'fr' && isFrenchReady() ? 'fr' : 'en'
  const value: I18n = {
    ...createTranslator(lang),
    href: (to) => localizePath(to, lang),
    setLanguage: () => Promise.resolve(),
  }
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
