import { createContext, useCallback, useContext } from 'react'
import { useNavigate, type NavigateOptions } from 'react-router-dom'
import { ENGLISH, type Translator } from './core'
import { localizePath, type Language } from './routes'

export interface I18n extends Translator {
  /** Localized address of an internal page, written with its English path. */
  href: (to: string) => string
  /** Switch language and stay on the same page, in the same state. */
  setLanguage: (language: Language) => Promise<void>
}

// Components rendered outside the provider (unit tests, boot screens) stay in English.
export const I18nContext = createContext<I18n>({
  ...ENGLISH,
  href: (to) => to,
  setLanguage: () => Promise.resolve(),
})

export const useI18n = () => useContext(I18nContext)

/** `navigate('/analyzer')` goes to the page in the current language. */
export function useLocalizedNavigate() {
  const navigate = useNavigate()
  const { lang } = useI18n()
  return useCallback(
    (to: string | number, options?: NavigateOptions) =>
      typeof to === 'number' ? navigate(to) : navigate(localizePath(to, lang), options),
    [navigate, lang]
  )
}
