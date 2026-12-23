import type { Language } from './routes'

/** The reader's explicit choice, kept on this device only. No choice means the address decides. */
export const LANGUAGE_STORAGE_KEY = 'manatuner-language'

export function readLanguageChoice(): Language | null {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return saved === 'fr' || saved === 'en' ? saved : null
  } catch {
    return null
  }
}

/** A French browser on an English page, whose reader never chose. English stays until they do. */
export function shouldOfferFrench(current: Language): boolean {
  return (
    current === 'en' && readLanguageChoice() === null && /^fr\b/i.test(navigator.language ?? '')
  )
}

export function saveLanguageChoice(language: Language) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Private mode or blocked storage: the address still carries the language.
  }
}
