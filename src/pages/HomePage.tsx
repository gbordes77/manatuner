import { ANALYZER_TABS } from '../data/analyzerTabs'
import AnalyticsIcon from '@mui/icons-material/Analytics'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import AutoStoriesIcon from '@mui/icons-material/AutoStories'
import BookIcon from '@mui/icons-material/Book'
import CasinoIcon from '@mui/icons-material/Casino'
import PsychologyIcon from '@mui/icons-material/Psychology'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  Paper,
  Typography,
  useTheme,
} from '@mui/material'
import React from 'react'
import { Link as RouterLink, T, useI18n, useLocalizedNavigate, V } from '../i18n'
import { articlesReferenceSeed } from '../data/articlesReferenceSeed'
import { AnimatedContainer } from '../components/common/AnimatedContainer'
import { SEO } from '../components/common/SEO'
import { Term } from '../components/common/Term'
import { prefetchAnalyzerChunk, scheduleIdlePrefetch } from '../utils/prefetchRoute'
import { saveLanguageChoice } from '../i18n/preference'

// Mana symbol component using Keyrune font
const ManaSymbol: React.FC<{
  color: 'w' | 'u' | 'b' | 'r' | 'g' | 'c'
  size?: number
  glow?: boolean
}> = ({ color, size = 24, glow = false }) => (
  <i
    className={`ms ms-${color} ms-cost`}
    aria-hidden="true"
    style={{
      fontSize: size,
      filter: glow ? 'drop-shadow(0 0 8px currentColor)' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
      transition: 'all 0.3s ease',
    }}
  />
)

// Floating mana symbols background decoration
const FloatingManaSymbols: React.FC = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  return (
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        opacity: isDark ? 0.15 : 0.08,
        zIndex: 0,
      }}
    >
      {/* Scattered mana symbols */}
      {[
        { color: 'w', top: '10%', left: '5%', size: 40, delay: 0 },
        { color: 'u', top: '20%', right: '8%', size: 35, delay: 0.5 },
        { color: 'b', bottom: '30%', left: '10%', size: 30, delay: 1 },
        { color: 'r', top: '40%', right: '5%', size: 38, delay: 1.5 },
        { color: 'g', bottom: '20%', right: '12%', size: 32, delay: 2 },
        { color: 'w', bottom: '10%', left: '20%', size: 28, delay: 2.5 },
        { color: 'u', top: '60%', left: '3%', size: 34, delay: 3 },
      ].map((symbol, index) => (
        <Box
          key={index}
          sx={{
            position: 'absolute',
            ...symbol,
            // T13: single shared keyframe name + respect reduced motion
            animation: `mtFloat ${4 + index * 0.5}s ease-in-out infinite`,
            animationDelay: `${symbol.delay}s`,
            '@keyframes mtFloat': {
              '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
              '50%': { transform: 'translateY(-20px) rotate(5deg)' },
            },
            '@media (prefers-reduced-motion: reduce)': {
              animation: 'none',
            },
          }}
        >
          <ManaSymbol color={symbol.color as 'w' | 'u' | 'b' | 'r' | 'g'} size={symbol.size} />
        </Box>
      ))}
    </Box>
  )
}

export const HomePage: React.FC = () => {
  const { t, href, int, lang } = useI18n()

  const navigate = useLocalizedNavigate()
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  // QW2: idle-prefetch Analyzer chunk so first CTA click is near-instant
  React.useEffect(() => {
    scheduleIdlePrefetch(() => prefetchAnalyzerChunk())
  }, [])

  // Features displayed on the home page
  const features = [
    {
      icon: <ShowChartIcon sx={{ fontSize: 40 }} />,
      title: t('Castability'),
      description: (
        <>
          <T>
            Model-based <Term id="castability">cast probability</Term>. The default estimate
            includes mana rocks and dorks; exact modes cover only their stated supported model.
          </T>
        </>
      ),
      color: theme.palette.mana.blue,
      manaColor: 'u' as const,
    },
    {
      icon: <AnalyticsIcon sx={{ fontSize: 40 }} />,
      title: t('Analysis Dashboard'),
      description: t(
        'Count spells by mana value in the mana curve chart. Check color sources and land drops by turn.'
      ),
      color: theme.palette.mana.green,
      manaColor: 'g' as const,
    },
    {
      icon: <CasinoIcon sx={{ fontSize: 40 }} />,
      title: t('Opening Hand Simulator'),
      description: (
        <>
          <T>
            <Term id="monte-carlo">10,000 simulated hands</Term> show how often you start with
            enough lands.
          </T>
        </>
      ),
      color: '#9c27b0',
      manaColor: 'b' as const,
    },
    {
      icon: <PsychologyIcon sx={{ fontSize: 40 }} />,
      title: t('Export Blueprint'),
      description: t(
        'Download your analysis as PNG, PDF, JSON or CSV. Share on Discord or archive.'
      ),
      color: theme.palette.mana.multicolor,
      manaColor: 'w' as const,
      isNew: true,
    },
  ]

  // Les fondations mathématiques avec mana colors
  const mathFoundations = [
    {
      title: t('Castability Models'),
      desc: t('Default estimates and explicit exact-model limits'),
      formula: t('Per spell'),
      techTerm: t('Hypergeometric distribution'),
      manaColor: 'u' as const,
      color: isDark ? 'rgba(14, 104, 171, 0.15)' : '#e3f2fd',
      borderColor: theme.palette.mana.blue,
    },
    {
      title: t('Colored Source Targets'),
      desc: t('Compare your sources with published benchmarks for specific costs and turns'),
      formula: t('By cost'),
      techTerm: t('Frank Karsten tables'),
      manaColor: 'g' as const,
      color: isDark ? 'rgba(0, 115, 62, 0.15)' : '#e8f5e9',
      borderColor: theme.palette.mana.green,
    },
    {
      title: t('Opening Hands'),
      desc: t('10,000 random hands sorted by land count and first-turns quality'),
      formula: t('7 cards'),
      techTerm: t('Monte Carlo simulation'),
      manaColor: 'r' as const,
      color: isDark ? 'rgba(211, 32, 42, 0.15)' : '#fff3e0',
      borderColor: theme.palette.mana.red,
    },
  ]

  return (
    <Container maxWidth="lg" sx={{ position: 'relative' }}>
      <SEO
        title={t('MTG Mana Base Calculator & Strategy Library | ManaTuner')}
        description={t(
          'Can you cast your spells on time? Check your MTG mana curve, test a land swap and explore a curated strategy library. Free, no account needed.'
        )}
        path="/"
      />
      {/* Floating mana symbols background */}
      <FloatingManaSymbols />

      {/* Hero Section */}
      <AnimatedContainer animation="fadeInUp">
        <Box sx={{ textAlign: 'center', py: 3, position: 'relative', zIndex: 1 }}>
          {/* WUBRG mana row */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              gap: 1.5,
              mb: 2,
              '& i': {
                transition: 'all 0.3s ease',
                cursor: 'default',
                '&:hover': {
                  transform: 'scale(1.2) translateY(-4px)',
                  filter: 'drop-shadow(0 0 12px currentColor) !important',
                },
              },
            }}
          >
            <ManaSymbol color="w" size={32} />
            <ManaSymbol color="u" size={32} />
            <ManaSymbol color="b" size={32} />
            <ManaSymbol color="r" size={32} />
            <ManaSymbol color="g" size={32} />
          </Box>

          <Typography
            variant="h2"
            component="h1"
            gutterBottom
            sx={{
              fontWeight: 800,
              fontSize: { xs: '2rem', md: '3.5rem' },
              fontFamily: '"Cinzel", "Cinzel Fallback", serif',
              color: 'text.primary',
              background: 'none',
              WebkitTextFillColor: 'currentColor',
              maxWidth: 850,
              mx: 'auto',
              lineHeight: 1.14,
            }}
          >
            {t('Can your lands pay for your spells?')}
          </Typography>
          <Typography
            color="text.secondary"
            sx={{ fontSize: { xs: '1rem', md: '1.2rem' }, maxWidth: 580, mx: 'auto', mb: 1 }}
          >
            {t(
              'Check your mana curve and test a land swap. See which spells get easier or harder to cast each turn.'
            )}
          </Typography>
          <Typography variant="body2" sx={{ mb: 2.5, fontWeight: 700 }}>
            {t('Free · No account required · Calculated in your browser')}
          </Typography>

          {/* CTA Buttons — P1-1: primary path to paste/analyze above the fold;
              secondary Try Example deep-links so competitive users skip the pitch. */}
          <Box
            sx={{
              display: 'flex',
              gap: 2,
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <AnimatedContainer animation="scaleIn" delay={0.2}>
              <Button
                variant="contained"
                size="large"
                onClick={() => navigate('/analyzer')}
                onMouseEnter={() => prefetchAnalyzerChunk()}
                onFocus={() => prefetchAnalyzerChunk()}
                startIcon={<AnalyticsIcon />}
                sx={{
                  px: { xs: 2, sm: 5 },
                  py: 1.8,
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  borderRadius: 3,
                  // Gold multicolor button
                  background: `linear-gradient(135deg, ${theme.palette.mana.multicolor} 0%, #FFD700 50%, ${theme.palette.mana.multicolor} 100%)`,
                  color: '#1a1a2e',
                  boxShadow: `0 8px 32px ${theme.palette.mana.multicolor}50`,
                  border: '2px solid rgba(255,255,255,0.3)',
                  '&:hover': {
                    background: `linear-gradient(135deg, #FFD700 0%, #FFC107 50%, #FFD700 100%)`,
                    boxShadow: `0 12px 40px ${theme.palette.mana.multicolor}70`,
                    transform: 'translateY(-3px)',
                  },
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                {t('Paste a deck & analyze')}
              </Button>
            </AnimatedContainer>
            <AnimatedContainer animation="scaleIn" delay={0.28}>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate('/analyzer?sample=midrange')}
                onMouseEnter={() => prefetchAnalyzerChunk()}
                onFocus={() => prefetchAnalyzerChunk()}
                sx={{
                  px: 3,
                  py: 1.8,
                  fontSize: '1rem',
                  fontWeight: 600,
                  borderRadius: 3,
                  borderWidth: 2,
                  textTransform: 'none',
                  borderColor: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.25)',
                  color: 'text.primary',
                  '&:hover': {
                    borderWidth: 2,
                    borderColor: theme.palette.primary.main,
                    bgcolor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(25,118,210,0.06)',
                  },
                }}
              >
                {t('Try an example deck · Constructed')}
              </Button>
            </AnimatedContainer>
          </Box>
          <Button href={href('/analyzer?sample=edh')} sx={{ mt: 2 }}>
            {t('Try Commander · Atraxa')}
          </Button>
          <Button href={href('/analyzer?sample=exact')} sx={{ mt: 2 }}>
            {t('Try a basic-land exact example')}
          </Button>

          {/* P2-2: product output preview above the fold — not only bullets.
              Stylized sample result so newcomers see a real Health Score shape. */}
          <Paper
            elevation={0}
            data-testid="hero-product-preview"
            sx={{
              mt: 3,
              mx: 'auto',
              maxWidth: 420,
              p: 2,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.72)',
              backdropFilter: 'blur(8px)',
              textAlign: 'left',
            }}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 700, letterSpacing: 0.4, opacity: 0.85, display: 'block', mb: 0.5 }}
            >
              {t('What if my Health Score is excellent?')}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.45, mb: 1 }}>
              {t(
                'On average, your lands pay for a spell on its turn at least 80% of the time. One key spell can still be far below: check it before cutting a land.'
              )}
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
              <Chip size="small" label={t('Check spells by turn')} variant="outlined" />
              <Chip size="small" label={t('Compare two builds')} variant="outlined" />
            </Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: 'block', mt: 1, fontStyle: 'italic' }}
            >
              {t(
                'Castability can also model supported mana artifacts (rocks) and creatures (dorks).'
              )}
            </Typography>
          </Paper>

          {/* Privacy reassurance line — sits directly under the CTAs so
              Léo (first visit, wary of handing over a decklist) and
              Thibault (pod EDH, trust-first) see the claim before clicking
              anything. Matches the PrivacySettings copy verbatim. */}
          <Typography
            variant="body2"
            sx={{
              mt: 1.5,
              textAlign: 'center',
              color: 'text.secondary',
              fontSize: '0.85rem',
              lineHeight: 1.5,
              maxWidth: 560,
              mx: 'auto',
            }}
          >
            <T>
              Free. No signup.{' '}
              <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
                Calculations and saved analyses stay in this browser.
              </Box>{' '}
              Card lookups and images use Scryfall; fonts use external providers.{' '}
              <a href={href('/privacy')}>See our privacy policy.</a>
            </T>
          </Typography>

          <Box
            component="nav"
            aria-label={t('Quick mana calculators')}
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '8px 18px',
              mt: 2,
              fontSize: '.94rem',
              '& a': { color: 'inherit', textUnderlineOffset: '4px', fontWeight: 600, py: 0.75 },
            }}
          >
            <a href={href('/analyzer')}>{t('Mana curve calculator')}</a>
            <RouterLink to="/land-calculator">{t('How many lands?')}</RouterLink>
            <RouterLink to="/mana-sources">{t('Colored sources')}</RouterLink>
            <RouterLink to="/commander-lands">{t('Commander lands')}</RouterLink>
            {lang === 'en' && (
              <a href="/fr/calculateur-terrains" lang="fr" onClick={() => saveLanguageChoice('fr')}>
                {/* i18n-ignore: French link of the English page */}
                Calculateurs en français
              </a>
            )}
          </Box>
        </Box>
      </AnimatedContainer>

      {/* V-A Respiration — connective thesis + tinted "Canon" band.
          Sits between the hero (Analyzer CTA alone) and Math Foundations,
          resolving CharlesW's "pubés l'un après l'autre" complaint by
          replacing the two-CTA stack with: action (Analyzer) → pause →
          editorial thesis → Library in its own section. Library stays
          primary-tier (solid blue→purple gradient CTA) but is no longer
          a visual peer of the Analyzer hero button. */}
      <Box sx={{ position: 'relative', zIndex: 1 }}>
        {/* Breathing room — tuned 2026-04-21 across 3 rounds:
            72/112 → 48/72 → 24/36 → 14/20 to match the gap below the
            bridge (symmetric spacing around the thesis). */}
        <Box sx={{ height: { xs: 14, md: 20 } }} aria-hidden="true" />

        {/* Connective thesis — italic Cinzel, flanked by thin rules
            so the eye reads "new chapter" rather than "next block". */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: { xs: 2, md: 3 },
            maxWidth: 720,
            mx: 'auto',
            px: 3,
          }}
        >
          <Box sx={{ flex: 1, height: '1px', bgcolor: 'divider', opacity: 0.4 }} />
          <Typography
            sx={{
              fontFamily: '"Cinzel", "Cinzel Fallback", serif',
              fontStyle: 'italic',
              fontWeight: 500,
              fontSize: { xs: '1.02rem', md: '1.25rem' },
              textAlign: 'center',
              color: 'text.primary',
              opacity: 0.78,
              letterSpacing: '0.01em',
              lineHeight: 1.55,
              whiteSpace: { xs: 'normal', md: 'nowrap' },
            }}
          >
            <T>
              The math tells you what to play.
              <Box component="span" sx={{ display: { xs: 'block', md: 'inline' }, ml: { md: 1 } }}>
                The canon tells you why.
              </Box>
            </T>
          </Typography>
          <Box sx={{ flex: 1, height: '1px', bgcolor: 'divider', opacity: 0.4 }} />
        </Box>

        {/* Breathing room before the band — tuned 2026-04-21: 40/64 → 28/40 → 14/20.
            The band's own py:5-7 already provides inner breathing. */}
        <Box sx={{ height: { xs: 14, md: 20 } }} aria-hidden="true" />

        {/* The Canon band — editorially distinct: overline, Cinzel H2,
            knowledge-tier blue→purple CTA, and a credit-line listing the
            pros. Radial-gradient tint cues "this is a room of its own"
            without a hard section break. */}
        <Box
          sx={{
            position: 'relative',
            py: { xs: 5, md: 7 },
            px: 2,
            mx: { xs: -2, sm: -3 },
            background: isDark
              ? 'radial-gradient(ellipse at center, rgba(14, 104, 171, 0.12) 0%, rgba(106, 27, 154, 0.07) 55%, transparent 100%)'
              : 'radial-gradient(ellipse at center, rgba(14, 104, 171, 0.055) 0%, rgba(106, 27, 154, 0.035) 55%, transparent 100%)',
            borderTop: '1px solid',
            borderBottom: '1px solid',
            borderColor: isDark ? 'rgba(125, 180, 255, 0.12)' : 'rgba(14, 104, 171, 0.1)',
          }}
        >
          <Box sx={{ textAlign: 'center', maxWidth: 680, mx: 'auto' }}>
            <Typography
              variant="overline"
              sx={{
                color: theme.palette.mana.blue,
                fontWeight: 700,
                letterSpacing: 2.5,
                fontSize: '0.85rem',
                display: 'block',
                mb: 1,
              }}
            >
              {t('The Canon')}
            </Typography>
            <Typography
              variant="h4"
              component="h2"
              sx={{
                fontFamily: '"Cinzel", "Cinzel Fallback", serif',
                fontWeight: 700,
                fontSize: { xs: '1.5rem', md: '1.85rem' },
                mb: 1.5,
                lineHeight: 1.25,
              }}
            >
              {t('Competitive MTG, curated.')}
            </Typography>
            <Typography
              variant="body1"
              sx={{
                color: 'text.secondary',
                maxWidth: 560,
                mx: 'auto',
                mb: 3,
                lineHeight: 1.6,
                fontSize: { xs: '0.95rem', md: '1rem' },
              }}
            >
              <T>
                From{' '}
                <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  Karsten&apos;s
                </Box>{' '}
                manabase math to{' '}
                <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  Saito&apos;s
                </Box>{' '}
                tournament mindset — <V>{articlesReferenceSeed.length}</V> curated references
                organized by skill level. Archive links included where available.
              </T>
            </Typography>

            <Button
              variant="contained"
              size="large"
              component={RouterLink}
              to="/library"
              startIcon={<AutoStoriesIcon />}
              sx={{
                px: 4,
                py: 1.6,
                fontSize: '1rem',
                fontWeight: 700,
                borderRadius: 3,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #0E68AB 0%, #6A1B9A 100%)',
                color: 'white',
                boxShadow: '0 8px 28px rgba(14, 104, 171, 0.45)',
                border: '1px solid rgba(125, 180, 255, 0.4)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #1976D2 0%, #7B1FA2 100%)',
                  boxShadow: '0 12px 36px rgba(14, 104, 171, 0.6)',
                  transform: 'translateY(-3px)',
                },
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              {t('Browse the Library')}
            </Button>

            <Typography
              variant="caption"
              sx={{
                display: 'block',
                mt: 2,
                color: 'text.secondary',
                fontSize: '0.78rem',
                letterSpacing: '0.03em',
              }}
            >
              {t('{n} references · 5 curated tracks · Karsten · PVDDR · Saito · Chapin · Budde', {
                n: articlesReferenceSeed.length,
              })}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Math Foundations with mana symbols */}
      <Box sx={{ my: 3, position: 'relative', zIndex: 1 }}>
        <Box sx={{ textAlign: 'center', mb: 2.5 }}>
          <Typography
            variant="overline"
            sx={{
              color: theme.palette.mana.multicolor,
              fontWeight: 700,
              letterSpacing: 2,
              fontSize: '0.85rem',
            }}
          >
            {t('Powered By')}
          </Typography>
          <Typography
            variant="h4"
            component="h2"
            fontWeight={700}
            sx={{ mt: 0.5, fontFamily: '"Cinzel", "Cinzel Fallback", serif' }}
          >
            {t('Rigorous Mathematics')}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mt: 1, maxWidth: 500, mx: 'auto' }}
          >
            {t('Not guesswork. Real math behind every number — so you can trust the advice.')}
          </Typography>
        </Box>

        <Grid container spacing={2} justifyContent="center" alignItems="stretch">
          {mathFoundations.map((foundation, index) => (
            <Grid item xs={6} md={4} key={index} sx={{ display: 'flex' }}>
              <AnimatedContainer animation="fadeInUp" delay={index * 0.1} sx={{ width: '100%' }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    textAlign: 'center',
                    borderRadius: 3,
                    bgcolor: foundation.color,
                    border: '2px solid',
                    borderColor: foundation.borderColor,
                    height: '100%',
                    minHeight: 140,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    overflow: 'hidden',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: `0 8px 24px ${foundation.borderColor}40`,
                    },
                  }}
                >
                  <Typography
                    variant="h5"
                    fontWeight={800}
                    sx={{
                      color: foundation.borderColor,
                      lineHeight: 1,
                      mb: 0.5,
                    }}
                  >
                    {foundation.title}
                  </Typography>
                  <Typography
                    variant="body1"
                    fontWeight={600}
                    sx={{
                      fontFamily: 'monospace',
                      color: foundation.borderColor,
                      opacity: 0.8,
                      mb: 1,
                    }}
                  >
                    {foundation.formula}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {foundation.desc}
                  </Typography>
                  {/* Pro-level term — discreet badge at the bottom, for
                      competitive players who want to know exactly what
                      maths powers the tool. Invisible to beginners, a
                      trust signal to experts. */}
                  <Box
                    sx={{
                      mt: 1.5,
                      pt: 1,
                      borderTop: `1px dashed ${foundation.borderColor}40`,
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        display: 'block',
                        fontFamily: 'monospace',
                        fontSize: '0.7rem',
                        color: foundation.borderColor,
                        opacity: 0.7,
                        letterSpacing: '0.03em',
                      }}
                    >
                      {foundation.techTerm}
                    </Typography>
                  </Box>
                </Paper>
              </AnimatedContainer>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* The Competitive Library showcase — essential section, positioned
          right after Rigorous Mathematics because the library is the
          intellectual bedrock that the math section name-drops (Karsten,
          Hypergeometric, Bellman). */}
      <Box sx={{ my: 5, position: 'relative', zIndex: 1 }}>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography
            variant="overline"
            sx={{
              color: theme.palette.mana.blue,
              fontWeight: 700,
              letterSpacing: 2,
              fontSize: '0.85rem',
            }}
          >
            {t('The Intellectual Canon')}
          </Typography>
          <Typography
            variant="h4"
            component="h2"
            sx={{
              mt: 0.5,
              fontFamily: '"Cinzel", "Cinzel Fallback", serif',
              fontWeight: 700,
              fontSize: { xs: '1.6rem', md: '2.1rem' },
            }}
          >
            {t('The Competitive Reading Library')}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mt: 1.5, maxWidth: 680, mx: 'auto', lineHeight: 1.6 }}
          >
            <T>
              Every essential article a Magic player should read, in one place. From Karsten's
              manabase math to Saito's tournament mindset —{' '}
              <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
                five curated tracks across every format
              </Box>
              , with available archives and unavailable sources clearly labeled.
            </T>
          </Typography>
        </Box>

        <Grid container spacing={2.5} justifyContent="center">
          {[
            {
              id: 'first-fnm',
              emoji: '🎴',
              title: t('Your First FNM'),
              count: articlesReferenceSeed.filter((article) => article.curatorTrack === 'first-fnm')
                .length,
              tagline: t('Starting out'),
              accent: theme.palette.mana.blue,
              description: t(
                'Reid Duke · Karsten · Chapin · Kuisma · Saito — the foundations that win your first round.'
              ),
              href: '/library#track-first-fnm',
            },
            {
              id: 'rcq',
              emoji: '🏆',
              title: t('Preparing for an RCQ'),
              count: articlesReferenceSeed.filter((article) => article.curatorTrack === 'rcq')
                .length,
              tagline: t('Leveling up'),
              accent: theme.palette.mana.green,
              description: t(
                "PVDDR's 6 Heuristics · Manfield's prep routine · ladder strategy essentials — the curriculum from FNM regular to RCQ competitor."
              ),
              href: '/library#track-rcq',
            },
            {
              id: 'pro-tour',
              emoji: '🎯',
              title: t('Pro Tour Preparation'),
              count: articlesReferenceSeed.filter((article) => article.curatorTrack === 'pro-tour')
                .length,
              tagline: t('Mastering'),
              accent: theme.palette.mana.red,
              description: t(
                "Saito's 6-part mindset series · Dagen · Moudou game theory — the international canon rescued from link rot."
              ),
              href: '/library#track-pro-tour',
            },
            {
              id: 'commander',
              emoji: '👑',
              title: t('Commander Pod'),
              count: articlesReferenceSeed.filter((article) => article.curatorTrack === 'commander')
                .length,
              tagline: t('Piloting 100 cards'),
              accent: '#6B3FA0',
              description: t(
                'Karsten adapted for singleton · Bracket System · Command Zone · Game Knights · EDHREC — the EDH canon 60-card sites ignore.'
              ),
              href: '/library#track-commander',
            },
            {
              id: 'limited',
              emoji: '📦',
              title: t('Limited (Draft & Sealed)'),
              count: articlesReferenceSeed.filter((article) => article.curatorTrack === 'limited')
                .length,
              tagline: t('Cracking packs'),
              accent: '#D4B85A',
              description: t(
                'Limited Resources · 17Lands · LSV — the signals, the curves, and the data-driven coverage that changed how Limited is played.'
              ),
              href: '/library#track-limited',
            },
          ].map((track, idx) => (
            <Grid item xs={12} sm={6} md={4} key={track.id}>
              <AnimatedContainer animation="fadeInUp" delay={idx * 0.1}>
                <Card
                  component={RouterLink}
                  to={track.href}
                  sx={{
                    display: 'block',
                    textDecoration: 'none',
                    '&:focus-visible': {
                      outline: '3px solid',
                      outlineColor: 'primary.main',
                      outlineOffset: 3,
                    },
                    height: '100%',
                    borderRadius: 3,
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'divider',
                    background: isDark
                      ? `linear-gradient(180deg, ${track.accent}15 0%, rgba(255,255,255,0.02) 100%)`
                      : `linear-gradient(180deg, ${track.accent}10 0%, rgba(255,255,255,1) 100%)`,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-6px)',
                      boxShadow: `0 16px 40px ${track.accent}35`,
                      borderColor: track.accent,
                    },
                  }}
                >
                  {/* Accent stripe */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 3,
                      background: track.accent,
                    }}
                  />
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
                      <Typography aria-hidden="true" sx={{ fontSize: '1.8rem', lineHeight: 1 }}>
                        {track.emoji}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          ml: 'auto',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: track.accent,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                        }}
                      >
                        {t('{count} articles', { count: track.count })}
                      </Typography>
                    </Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontFamily: '"Cinzel", "Cinzel Fallback", serif',
                        fontWeight: 700,
                        lineHeight: 1.2,
                      }}
                    >
                      {track.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        display: 'block',
                        mt: 0.25,
                        mb: 1.25,
                        color: track.accent,
                        fontWeight: 600,
                        fontStyle: 'italic',
                      }}
                    >
                      {track.tagline}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ lineHeight: 1.55, fontSize: '0.85rem' }}
                    >
                      {track.description}
                    </Typography>
                  </CardContent>
                </Card>
              </AnimatedContainer>
            </Grid>
          ))}
        </Grid>

        {/* CTA to browse the full library */}
        <Box sx={{ textAlign: 'center', mt: 4 }}>
          <Button
            variant="outlined"
            size="large"
            component={RouterLink}
            to="/library"
            startIcon={<AutoStoriesIcon />}
            endIcon={<ArrowForwardIcon />}
            sx={{
              px: 4,
              py: 1.25,
              fontWeight: 700,
              fontSize: '1rem',
              borderRadius: 3,
              borderWidth: 2,
              borderColor: theme.palette.mana.blue,
              color: isDark ? theme.palette.mana.blue : theme.palette.primary.main,
              textTransform: 'none',
              '&:hover': {
                borderWidth: 2,
                backgroundColor: `${theme.palette.mana.blue}15`,
                transform: 'translateY(-2px)',
                boxShadow: `0 8px 24px ${theme.palette.mana.blue}30`,
              },
              transition: 'all 0.3s ease',
            }}
          >
            {t('Browse the Full Library')}
          </Button>
        </Box>
      </Box>

      {/* Features Grid with mana-colored accents */}
      <Box sx={{ my: 3, position: 'relative', zIndex: 1 }}>
        <Typography
          variant="h4"
          component="h2"
          fontWeight={700}
          sx={{ mb: 2.5, textAlign: 'center', fontFamily: '"Cinzel", "Cinzel Fallback", serif' }}
        >
          {t('What You Get')}
        </Typography>
        <Grid container spacing={3}>
          {features.map((feature, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <AnimatedContainer animation="fadeInUp" delay={index * 0.1}>
                <Card
                  sx={{
                    height: '100%',
                    borderRadius: 3,
                    transition: 'all 0.3s ease',
                    border: '1px solid',
                    borderColor: 'divider',
                    position: 'relative',
                    overflow: 'hidden',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: `0 16px 40px ${feature.color}30`,
                      borderColor: feature.color,
                      '& .feature-mana': {
                        transform: 'scale(1.3)',
                        opacity: 0.3,
                      },
                    },
                  }}
                >
                  {/* Background mana symbol */}
                  <Box
                    className="feature-mana"
                    sx={{
                      position: 'absolute',
                      bottom: -10,
                      right: -10,
                      opacity: 0.1,
                      transition: 'all 0.3s ease',
                    }}
                  >
                    <ManaSymbol color={feature.manaColor} size={80} />
                  </Box>

                  <CardContent sx={{ textAlign: 'center', py: 3, position: 'relative', zIndex: 1 }}>
                    <Box
                      sx={{
                        width: 72,
                        height: 72,
                        borderRadius: '50%',
                        bgcolor: `${feature.color}15`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mx: 'auto',
                        mb: 2,
                        color: feature.color,
                        border: `2px solid ${feature.color}30`,
                      }}
                    >
                      {feature.icon}
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 1,
                      }}
                    >
                      <Typography variant="h6" fontWeight={700}>
                        {feature.title}
                      </Typography>
                      {(feature as { isNew?: boolean }).isNew && (
                        <Box
                          component="span"
                          sx={{
                            bgcolor: theme.palette.mana.multicolor,
                            color: '#1a1a2e',
                            fontSize: '0.6rem',
                            fontWeight: 800,
                            px: 0.8,
                            py: 0.2,
                            borderRadius: 1,
                            letterSpacing: 0.5,
                          }}
                        >
                          {t('NEW')}
                        </Box>
                      )}
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {feature.description}
                    </Typography>
                  </CardContent>
                </Card>
              </AnimatedContainer>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* How It Works */}
      <Card
        sx={{
          my: 3,
          borderRadius: 4,
          background: isDark
            ? 'linear-gradient(135deg, rgba(26,26,30,0.8) 0%, rgba(13,13,15,0.9) 100%)'
            : 'linear-gradient(135deg, #fafafa 0%, #f5f5f5 100%)',
          border: '1px solid',
          borderColor: 'divider',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <CardContent sx={{ py: 3, px: 4 }}>
          <Typography
            variant="h4"
            component="h2"
            fontWeight={700}
            sx={{ mb: 2.5, textAlign: 'center', fontFamily: '"Cinzel", "Cinzel Fallback", serif' }}
          >
            {t('How It Works')}
          </Typography>
          <Grid container spacing={3} alignItems="center">
            {[
              {
                num: '1',
                title: t('Paste Your Deck'),
                desc: t('MTGO, MTGA, Moxfield & more'),
                mana: 'w',
              },
              {
                num: '2',
                title: t('Get Probabilities'),
                desc: t('Mana estimates for supported spells and turns'),
                mana: 'u',
              },
              {
                num: '3',
                title: t('Know Your Opening Hands'),
                desc: t('See how often you start with two to four lands'),
                mana: 'g',
              },
            ].map((step, index) => (
              <Grid item xs={12} md={4} key={index}>
                <Box sx={{ textAlign: 'center' }}>
                  <Box
                    sx={{
                      width: 64,
                      height: 64,
                      borderRadius: '50%',
                      background: `linear-gradient(135deg,
                        ${theme.palette.mana.white} 0%,
                        ${theme.palette.mana.blue} 25%,
                        #9c27b0 50%,
                        ${theme.palette.mana.red} 75%,
                        ${theme.palette.mana.green} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 2,
                      boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                      position: 'relative',
                    }}
                  >
                    <Typography variant="h4" fontWeight={800} color="white">
                      {step.num}
                    </Typography>
                  </Box>
                  <Typography variant="h6" fontWeight={700}>
                    {step.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {step.desc}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Guide Banner */}
      <Paper
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 3,
          py: 2,
          mb: 2,
          borderRadius: 3,
          background: isDark
            ? 'linear-gradient(135deg, rgba(90, 60, 90, 0.2) 0%, rgba(30, 30, 50, 0.3) 100%)'
            : 'linear-gradient(135deg, #f3e5f5 0%, #e8eaf6 100%)',
          flexWrap: 'wrap',
          gap: 2,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <BookIcon sx={{ color: '#9c27b0', fontSize: 28 }} />
          <Typography variant="body1">
            <T>
              <strong>New to manabase theory?</strong> Explore the models and assumptions behind
              mana analysis
            </T>
          </Typography>
        </Box>
        <Button
          component={RouterLink}
          to="/mathematics"
          endIcon={<ArrowForwardIcon />}
          sx={{
            fontWeight: 600,
            color: '#9c27b0',
          }}
        >
          {t('Learn the Math')}
        </Button>
      </Paper>

      {/* Privacy - with mana symbols */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          gap: 3,
          py: 1.5,
          flexWrap: 'wrap',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {[
          {
            icon: <i className="ms ms-w ms-cost" aria-hidden="true" style={{ fontSize: 16 }} />,
            text: t('Local calculations'),
          },
          {
            icon: <i className="ms ms-u ms-cost" aria-hidden="true" style={{ fontSize: 16 }} />,
            text: t('No account required'),
          },
          {
            icon: <i className="ms ms-g ms-cost" aria-hidden="true" style={{ fontSize: 16 }} />,
            text: t('Auto-saved'),
          },
        ].map((item, index) => (
          <Typography
            key={index}
            variant="body2"
            color="text.secondary"
            sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
          >
            {item.icon} {item.text}
          </Typography>
        ))}
      </Box>

      {/* Social Proof */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          gap: { xs: 2, md: 4 },
          py: 2,
          flexWrap: 'wrap',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {[
          { value: t('Free & Open Source'), sub: t('MIT License') },
          { value: int(10000), sub: t('Samples per kept-hand size') },
          { value: String(ANALYZER_TABS.length), sub: t('Analysis tabs') },
          { value: t('No account'), sub: t('Required to analyze') },
        ].map((stat, index) => (
          <Box key={index} sx={{ textAlign: 'center', minWidth: 100 }}>
            <Typography variant="h6" fontWeight={700} color="primary" sx={{ lineHeight: 1.2 }}>
              {stat.value}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {stat.sub}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* Final CTA with WUBRG gradient */}
      <Paper
        sx={{
          p: 3,
          mt: 2,
          mb: 3,
          borderRadius: 4,
          background: `linear-gradient(135deg,
            ${theme.palette.mana.blue} 0%,
            #7B1FA2 50%,
            ${theme.palette.mana.red} 100%)`,
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
          boxShadow: '0 16px 48px rgba(0,0,0,0.3)',
          position: 'relative',
          zIndex: 1,
          overflow: 'hidden',
        }}
      >
        {/* Background mana symbols */}
        <Box sx={{ position: 'absolute', top: 10, left: 20, opacity: 0.2 }}>
          <ManaSymbol color="w" size={40} />
        </Box>
        <Box sx={{ position: 'absolute', bottom: 10, right: 100, opacity: 0.2 }}>
          <ManaSymbol color="g" size={35} />
        </Box>

        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Typography
            variant="h4"
            component="h2"
            color="inherit"
            fontWeight={700}
            fontFamily='"Cinzel", "Cinzel Fallback", serif'
          >
            {t('Ready to Optimize?')}
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.9, mt: 0.5 }}>
            {t('Find out if your manabase can support your game plan')}
          </Typography>
        </Box>
        <Button
          variant="contained"
          size="large"
          onClick={() => navigate('/analyzer')}
          onMouseEnter={() => prefetchAnalyzerChunk()}
          onFocus={() => prefetchAnalyzerChunk()}
          startIcon={<AnalyticsIcon />}
          sx={{
            px: 5,
            py: 1.5,
            fontSize: '1.1rem',
            fontWeight: 700,
            bgcolor: theme.palette.mana.multicolor,
            color: '#1a1a2e',
            borderRadius: 3,
            border: '2px solid rgba(255,255,255,0.3)',
            position: 'relative',
            zIndex: 1,
            '&:hover': {
              bgcolor: '#FFD700',
              transform: 'translateY(-2px)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            },
            transition: 'all 0.3s ease',
          }}
        >
          {t('Start Now — Free')}
        </Button>
      </Paper>
    </Container>
  )
}
