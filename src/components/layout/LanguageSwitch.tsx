import { Box } from '@mui/material'
import React from 'react'
import { useLocation } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { saveLanguageChoice, shouldOfferFrench } from '../../i18n/preference'
import { localizePath } from '../../i18n/routes'
import { useNotification } from '../common/notificationContext'

/**
 * EN/FR switch. A real link to the same page in the other language, so it can be opened in a
 * new tab and followed by search engines. A plain click keeps the page and everything in it.
 */
export const LanguageSwitch: React.FC = () => {
  const { lang, setLanguage } = useI18n()
  const { pathname } = useLocation()
  const { showNotification } = useNotification()
  const other = lang === 'fr' ? 'en' : 'fr'
  // Same place and same height as the switch, so the page does not move.
  const offerFrench = shouldOfferFrench(lang)
  // i18n-ignore: written in the language it offers
  const offer = 'Lire en français'
  // i18n-ignore: each language names itself
  const name = other === 'fr' ? 'EN/FR · Passer en français' : 'EN/FR · Switch to English'

  const handleClick = (event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      saveLanguageChoice(other)
      return
    }
    event.preventDefault()
    setLanguage(other).catch(() =>
      showNotification(
        // i18n-ignore: French is the language that failed to load
        'Français indisponible. Vérifiez la connexion, puis réessayez.',
        'error'
      )
    )
  }

  return (
    <Box
      component="a"
      href={localizePath(pathname, other)}
      hrefLang={other}
      lang={other}
      aria-label={offerFrench ? offer : name}
      data-testid="language-switch"
      onClick={handleClick}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        flexShrink: 0,
        ml: 1,
        // 44 px target on touch screens, compact look inside.
        minHeight: { xs: 44, md: 32 },
        color: '#fff',
        textDecoration: 'none',
        borderRadius: 4,
        '&:focus-visible': { outline: '2px solid #FFD700', outlineOffset: 2 },
        '&:hover > span': { borderColor: 'rgba(255,255,255,0.95)' },
      }}
    >
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          display: 'inline-flex',
          height: 28,
          p: '2px',
          borderRadius: 14,
          border: '1px solid rgba(255,255,255,0.55)',
          bgcolor: 'rgba(0,0,0,0.18)',
          fontSize: '0.75rem',
          fontWeight: 700,
          letterSpacing: '0.03em',
          transition: 'border-color 0.2s ease',
        }}
      >
        {offerFrench && (
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              px: 1.2,
              borderRadius: 14,
              whiteSpace: 'nowrap',
              bgcolor: '#fff',
              color: '#0D47A1',
            }}
          >
            {offer}
          </Box>
        )}
        {(offerFrench ? [] : (['en', 'fr'] as const)).map((language) => (
          <Box
            component="span"
            key={language}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              px: 0.9,
              borderRadius: 14,
              ...(language === lang && { bgcolor: '#fff', color: '#0D47A1' }),
            }}
          >
            {language.toUpperCase()}
          </Box>
        ))}
      </Box>
    </Box>
  )
}
