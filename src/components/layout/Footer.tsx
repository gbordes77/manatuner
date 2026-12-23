import FeedbackIcon from '@mui/icons-material/Feedback'
import GitHubIcon from '@mui/icons-material/GitHub'
import { Box, Chip, Container, Divider, Grid, Link, Typography, useTheme } from '@mui/material'
import React from 'react'
import { Link as UnlocalizedLink } from 'react-router-dom'
import { Link as RouterLink, T, useI18n } from '../../i18n'
import { saveLanguageChoice } from '../../i18n/preference'
import type { Language } from '../../i18n/routes'

/** Same Tally form as BetaBanner / Library — permanent feedback entry point. */
export const FEEDBACK_URL = 'https://tally.so/r/A7KRkN'

// WUBRG signature row
const WUBRGSignature: React.FC = () => {
  const { t } = useI18n()

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        '& i': {
          transition: 'all 0.2s ease',
          '&:hover': {
            transform: 'scale(1.3)',
            filter: 'drop-shadow(0 0 6px currentColor) !important',
          },
        },
      }}
    >
      <Typography
        variant="body2"
        sx={{
          mr: 0.5,
          color: (theme) => (theme.palette.mode === 'dark' ? 'grey.400' : 'grey.800'),
        }}
      >
        {t('Crafted with')}
      </Typography>
      <Typography component="span" sx={{ color: '#e91e63', mx: 0.5, fontSize: '1rem' }}>
        ❤️
      </Typography>
      <Typography
        variant="body2"
        sx={{
          ml: 0.5,
          color: (theme) => (theme.palette.mode === 'dark' ? 'grey.400' : 'grey.800'),
        }}
      >
        {t('for the MTG community')}
      </Typography>
    </Box>
  )
}

export const Footer: React.FC = () => {
  const { t, href, lang } = useI18n()
  const other: { label: string; path: string; lang: Language } =
    lang === 'fr'
      ? // i18n-ignore: each language names itself
        { label: 'English', path: '/', lang: 'en' }
      : // i18n-ignore: each language names itself
        { label: 'Français', path: '/fr/calculateur-terrains', lang: 'fr' }

  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: isDark ? 'rgba(13, 13, 15, 0.95)' : 'background.paper',
        py: 3,
        mt: 'auto',
        borderTop: 1,
        borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'divider',
        // Explicit high-contrast body text (MUI text.secondary captions were ~4.47:1)
        color: isDark ? 'grey.300' : 'grey.900',
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={6}>
            {/* WUBRG signature */}
            <WUBRGSignature />

            <Typography
              variant="body2"
              sx={{
                mt: 1,
                color: (theme) => (theme.palette.mode === 'dark' ? 'grey.400' : 'grey.800'),
              }}
            >
              {t('© 2025-2026 ManaTuner. Open source under MIT License.')}
            </Typography>

            {/* Fan Content Policy attribution — grey.800 ≈ 12.6:1 on white (WCAG AA) */}
            <Typography
              variant="caption"
              sx={{
                mt: 1,
                display: 'block',
                lineHeight: 1.4,
                color: (theme) => (theme.palette.mode === 'dark' ? 'grey.400' : 'grey.800'),
              }}
            >
              <T>
                ManaTuner is unofficial Fan Content permitted under the{' '}
                <Link
                  href="https://company.wizards.com/en/legal/fancontentpolicy"
                  target="_blank"
                  rel="noopener noreferrer"
                  color="inherit"
                  sx={{ textDecoration: 'underline' }}
                >
                  Fan Content Policy
                </Link>
                . Not approved/endorsed by Wizards. Portions of the materials used are property of
                Wizards of the Coast. ©Wizards of the Coast LLC.
              </T>
            </Typography>
          </Grid>

          <Grid item xs={12} md={6}>
            {/* Site navigation */}
            <Box
              sx={{
                display: 'flex',
                gap: 2,
                justifyContent: { xs: 'flex-start', md: 'flex-end' },
                flexWrap: 'wrap',
                mb: 1.5,
              }}
            >
              {[
                { label: t('Analyzer'), path: '/analyzer' },
                { label: t('Guide'), path: '/guide' },
                { label: t('Land calculator'), path: '/land-calculator' },
                other,
                { label: t('Mathematics'), path: '/mathematics' },
                { label: t('Land Glossary'), path: '/land-glossary' },
                { label: t('About'), path: '/about' },
                { label: t('Privacy'), path: '/privacy' },
              ].map((item) => (
                <Link
                  key={item.path}
                  {...(item === other
                    ? {
                        component: UnlocalizedLink,
                        lang: other.lang,
                        onClick: () => saveLanguageChoice(other.lang),
                      }
                    : { component: RouterLink })}
                  to={item.path}
                  color="inherit"
                  sx={{
                    transition: 'color 0.2s ease',
                    '&:hover': { color: theme.palette.primary.main },
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </Box>

            {/* External links — Feedback as chip so it stays scannable after banner dismiss */}
            <Box
              sx={{
                display: 'flex',
                gap: 1.5,
                alignItems: 'center',
                justifyContent: { xs: 'flex-start', md: 'flex-end' },
                flexWrap: 'wrap',
              }}
            >
              <Chip
                component="a"
                href={FEEDBACK_URL}
                target="_blank"
                rel="noopener noreferrer"
                clickable
                icon={<FeedbackIcon />}
                label={t('Give Feedback')}
                color="primary"
                variant="outlined"
                size="small"
                sx={{
                  fontWeight: 700,
                  height: 28,
                  borderWidth: 1.5,
                  '& .MuiChip-icon': { fontSize: '1rem' },
                  '&:hover': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    borderColor: 'primary.main',
                    '& .MuiChip-icon': { color: 'inherit' },
                  },
                }}
              />

              <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

              <Link
                href="https://github.com/gbordes77/manatuner"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  transition: 'color 0.2s ease',
                  '&:hover': { color: theme.palette.primary.main },
                }}
              >
                <GitHubIcon fontSize="small" />
                GitHub
              </Link>

              <Divider orientation="vertical" flexItem />

              <Link
                href="https://scryfall.com"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
                sx={{
                  transition: 'color 0.2s ease',
                  '&:hover': { color: theme.palette.mana.blue },
                }}
              >
                {t('Scryfall API')}
              </Link>

              <Divider orientation="vertical" flexItem />

              <Link
                href="https://andrewgioia.github.io/Keyrune/"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
                sx={{
                  transition: 'color 0.2s ease',
                  '&:hover': { color: theme.palette.mana.multicolor },
                }}
              >
                {t('Keyrune Icons')}
              </Link>
            </Box>

            {/* Mathematical credit */}
            <Typography
              variant="caption"
              sx={{
                mt: 1.5,
                display: 'block',
                textAlign: { xs: 'left', md: 'right' },
                color: (theme) => (theme.palette.mode === 'dark' ? 'grey.400' : 'grey.800'),
              }}
            >
              <T>
                Probability mathematics based on{' '}
                <Link
                  href={href('/library/author/frank-karsten')}
                  color="inherit"
                  sx={{ textDecoration: 'underline' }}
                >
                  Frank Karsten's research
                </Link>
              </T>
            </Typography>
          </Grid>
        </Grid>
      </Container>
    </Box>
  )
}
