import { KARSTEN_UU_REFERENCE } from '../data/karstenReference'
import AnalyticsIcon from '@mui/icons-material/Analytics'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import CasinoIcon from '@mui/icons-material/Casino'
import CheckIcon from '@mui/icons-material/CheckCircle'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import PsychologyIcon from '@mui/icons-material/Psychology'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Typography,
} from '@mui/material'
import { HEALTH_SCORE_BANDS } from '../utils/healthScore'
import React, { useEffect } from 'react'
import { T, useI18n, useLocalizedNavigate } from '../i18n'
import { SEO } from '../components/common/SEO'
import { AnimatedContainer } from '../components/common/AnimatedContainer'

interface TabDetail {
  label: string
  color: 'success' | 'primary' | 'warning' | 'error'
  text: string
}

interface TabInfo {
  icon: React.ReactNode
  title: string
  description: string
  color: string
  badge?: string
  details?: TabDetail[]
}

export const GuidePage: React.FC = () => {
  const { t, href, pct } = useI18n()

  const navigate = useLocalizedNavigate()

  // Hash-scroll on mount for deep-links like /guide#commander — the default
  // React Router behaviour scrolls to top and drops the fragment.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const hash = window.location.hash
    if (!hash) return
    // Defer to let the page render all anchors first.
    const id = hash.slice(1)
    const timer = window.setTimeout(() => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [])

  const tabs: TabInfo[] = [
    {
      icon: <ShowChartIcon sx={{ fontSize: 32 }} />,
      title: t('Castability'),
      description: t(
        'Model-based castability by turn. The default is an estimate; exact modes state their supported scope. This is the first tab you see after analysis.'
      ),
      color: '#0d47a1',
      badge: t('Core Feature'),
    },
    {
      icon: <CasinoIcon sx={{ fontSize: 32 }} />,
      title: t('Mulligan'),
      description: t(
        'Describes 10,000 random opening hands: lands, early plays and a first-turns score. It gives no keep or mulligan rule.'
      ),
      color: '#9c27b0',
      badge: t('Heuristic'),
    },
    {
      icon: <AnalyticsIcon sx={{ fontSize: 32 }} />,
      title: t('Analysis'),
      description: t(
        'Two sub-tabs under Analysis: Probabilities (mana curve chart, color distribution, land drop odds by turn), and Recommendations (prioritized fixes for your manabase). Health Score is the average chance that your lands pay for a spell on its turn. It is the only deck score, repeated in Analysis and Blueprint. Mulligan describes opening hands. Neither is a win probability.'
      ),
      color: '#a83b00',
    },
    {
      icon: <PsychologyIcon sx={{ fontSize: 32 }} />,
      title: t('Manabase'),
      description: t('Complete breakdown of your lands: basics, duals, fetches, utility.'),
      color: '#006064',
    },
    {
      icon: '📋',
      title: t('Blueprint'),
      description: t(
        'Export a saved analysis snapshot as PNG, PDF, JSON or CSV. Share it or archive your progress.'
      ),
      color: '#006064',
      badge: t('NEW'),
    },
  ]

  const mathFoundations = [
    {
      title: t('Draw Math'),
      formula: 'P(X≥k)',
      desc: t('Chance of drawing the required number of sources under the draw model'),
      color: '#e3f2fd',
      borderColor: '#0d47a1',
      details: t(
        'Hypergeometric distribution — exact draws under sampling without replacement; casting adds model assumptions'
      ),
    },
    {
      title: t('Karsten Standards'),
      formula: pct(91),
      desc: t('Conditional color-consistency reference for UU on turn 2'),
      color: '#e8f5e9',
      borderColor: '#1b5e20',
      details: t(KARSTEN_UU_REFERENCE),
    },
    {
      title: t('Monte Carlo'),
      formula: 'n=10k',
      desc: t('10,000 opening hands shuffled and evaluated'),
      color: '#f3e5f5',
      borderColor: '#9c27b0',
      details: t(
        'Each hand scored on mana efficiency, curve, colors, early game, and land balance'
      ),
    },
    {
      title: t('Opening Hands'),
      formula: t('7 cards'),
      desc: t('What your random seven-card hands look like'),
      color: '#fff3e0',
      borderColor: '#a83b00',
      details: t(
        'Share of hands by land count and first-turns score. Keep thresholds are withdrawn until they are checked against real games.'
      ),
    },
    {
      title: t('Health Score'),
      formula: '0-100',
      desc: t('Average chance that your lands pay for a spell on its turn'),
      color: '#e0f7fa',
      borderColor: '#006064',
      details: HEALTH_SCORE_BANDS,
    },
    {
      title: t('Archetype Weights'),
      formula: '4×',
      desc: t('Tailored scoring per deck type'),
      color: '#fce4ec',
      borderColor: '#ad1457',
      details: t('Aggro: curve | Midrange: balance | Control: colors | Combo: pieces'),
    },
  ]

  return (
    <Container maxWidth="lg" sx={{ py: 4, position: 'relative' }}>
      <SEO
        title={t('How to Analyze an MTG Mana Base | ManaTuner Guide')}
        description={t(
          'Learn to test a land swap, interpret mana estimates, mark a commander and compare mulligans. Includes a turn-two example and export tips.'
        )}
        path="/guide"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'FAQPage',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: t('What makes ManaTuner different?'),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: t(
                      'ManaTuner combines hypergeometric draw calculations, and a simulation of 10,000 opening hands for 4 deck archetypes. It also factors in mana rocks and dorks, not just lands.'
                    ),
                  },
                },
                {
                  '@type': 'Question',
                  name: t('What do Best Case and Realistic mean in Castability?'),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: t(
                      'Mana estimates is the default mode. Within it, Best case assumes no missed land drop while Realistic includes land-draw uncertainty; selected ramp and removal assumptions apply. Exact goldfish potential is a separate supported model with foresight, no removal and full ramp survival. Neither mode includes mulligans or drawing the target spell.'
                    ),
                  },
                },
                {
                  '@type': 'Question',
                  name: t(
                    "Why is my castability below 90% even when I follow Karsten's recommendations?"
                  ),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: t(
                      'Castability measures mana availability from random opening hands and draws through the target turn, without mulligans and assuming the target spell is available. It is not conditioned on your specific hand. Karsten’s published targets condition on enough lands after a specified London mulligan policy and target 89% plus mana value (91% for a two-mana spell). These are different events; see Mathematics for the model limits.'
                    ),
                  },
                },
                {
                  '@type': 'Question',
                  name: t('Can I export or share my analysis?'),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: t(
                      'Yes. The Blueprint tab lets you export a saved analysis snapshot as PNG, PDF, JSON or CSV. It does not reproduce interactive Castability settings; shared links carry deck, name and tab only.'
                    ),
                  },
                },
                {
                  '@type': 'Question',
                  name: t('Is my deck data saved anywhere?'),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: t(
                      'Calculations and saved analyses stay in your browser. Card lookups send card names or identifiers to Scryfall; images and fonts use external services. See the privacy policy for details.'
                    ),
                  },
                },
                {
                  '@type': 'Question',
                  name: t('How many lands should I run in an aggro MTG deck?'),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: t(
                      'Aggro decks typically run 18-22 lands. The exact number depends on your curve peak and how many sub-2-mana plays you have. Paste your list into ManaTuner — inspect the land ratio and land-drop probabilities alongside the Health Score.'
                    ),
                  },
                },
                {
                  '@type': 'Question',
                  name: t('What is the hypergeometric distribution and why does it apply to MTG?'),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: t(
                      'The hypergeometric distribution calculates the probability of drawing k successes from a finite deck without replacement. In MTG terms: given a 60-card deck with K colored sources, what is the probability of having ≥1 in your opening 7 plus draws? This draw distribution is exact. Default castability is an aggregate estimate; exact modes apply only to their stated supported resource and sequencing model.'
                    ),
                  },
                },
                {
                  '@type': 'Question',
                  name: t(
                    'How many sources do I need for a turn-2 double-colored spell like Counterspell?'
                  ),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text:
                      t(KARSTEN_UU_REFERENCE) +
                      ' ' +
                      t(
                        'ManaTuner’s default no-mulligan estimate answers a different question. See Mathematics for the reference policy and scope.'
                      ),
                  },
                },
                {
                  '@type': 'Question',
                  name: t('Does ManaTuner work for Commander decks?'),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: t(
                      'Yes. The Atraxa example uses 99 library cards plus one explicitly marked commander and a T4–T8 priority horizon. Default castability is an estimate. Ramp and conditional lands have model-specific coverage; check the displayed limitations. ManaTuner does not validate deck legality.'
                    ),
                  },
                },
                {
                  '@type': 'Question',
                  name: t('How does ManaTuner handle hybrid mana like {R/G}?'),
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: t(
                      'Hybrid symbols are treated as "cast if you have either color". For accelerated castability, ManaTuner assigns the hybrid cost to the color with the most available sources in your deck. The display uses a bicolor split circle for clarity.'
                    ),
                  },
                },
              ],
            },
            {
              '@type': 'HowTo',
              name: t('How to analyze your MTG mana base with ManaTuner'),
              description: t(
                "Step-by-step guide to analyzing a Magic: The Gathering deck's mana base using ManaTuner."
              ),
              totalTime: 'PT3M',
              supply: [{ '@type': 'HowToSupply', name: t('An MTG decklist in text format') }],
              tool: [{ '@type': 'HowToTool', name: t('ManaTuner (web app)') }],
              step: [
                {
                  '@type': 'HowToStep',
                  position: 1,
                  name: t('Paste your decklist'),
                  text: t(
                    'Open manatuner.app/analyzer and paste your decklist. MTGO, MTGA, and Moxfield formats are all supported. Sideboards are auto-detected.'
                  ),
                  url: 'https://www.manatuner.app' + href('/analyzer'),
                },
                {
                  '@type': 'HowToStep',
                  position: 2,
                  name: t('Read your Health Score'),
                  text: t(
                    'After Analyze, the Health Score (0–100%) sits above the result tabs with a plain-English verdict. Bands in every format: 80+ Excellent, 70–79 Good, 60–69 Fragile, below 60 Needs work. It averages the chance that your lands pay for each spell on its turn, before ramp and mulligans. It is not a win rate.'
                  ),
                },
                {
                  '@type': 'HowToStep',
                  position: 3,
                  name: t('Check Castability per spell'),
                  text: t(
                    'Castability opens in Estimate mode by default; the basic-land exact example selects Exact. Each spell shows two numbers: Realistic includes the risk of missing lands, Best case assumes no missed land drop. A low best case means missing colors, a wide gap means missing lands. Starting player is a separate setting. Exact modes enumerate only their represented model; unsupported cases are flagged. Ramp estimates and gameplay outcomes are not generally exact.'
                  ),
                },
                {
                  '@type': 'HowToStep',
                  position: 4,
                  name: t('Look at your opening hands'),
                  text: t(
                    'The Mulligan tab simulates 10,000 opening hands and shows how many have two to four lands, early plays and the right colors. It gives no keep or mulligan rule.'
                  ),
                },
                {
                  '@type': 'HowToStep',
                  position: 5,
                  name: t('Export your Blueprint'),
                  text: t(
                    'The Blueprint tab exports a saved analysis snapshot as PNG, PDF, JSON or CSV. Interactive Castability settings are not reproduced in this snapshot.'
                  ),
                },
              ],
            },
          ],
        }}
      />

      {/* Hero Section */}
      <AnimatedContainer animation="fadeInUp">
        <Box sx={{ textAlign: 'center', mb: 5 }}>
          <Typography
            variant="h2"
            component="h1"
            className="mt-page-title"
            color="text.primary"
            gutterBottom
            sx={{
              fontWeight: 800,
              fontSize: { xs: '2rem', md: '3rem' },
            }}
          >
            {t('How to Use ManaTuner')}
          </Typography>
          <Typography variant="h5" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto', mb: 3 }}>
            {t('Try a one-land change in Compare')}
          </Typography>

          <Typography sx={{ maxWidth: 680, mx: 'auto', mb: 2 }}>
            {t(
              'Analyze 20 Mountain and 40 Eidolon of the Great Revel as a practice list. Open Compare a change and replace one Mountain with one more Eidolon. On the play the chance to pay RR on turn two drops from 82.4% to 79.6%. That is about three fewer hands in a hundred, even before asking whether you drew Eidolon.'
            )}
          </Typography>
          <Typography sx={{ mb: 2 }}>
            <T>
              No decklist yet?{' '}
              <a href={href('/land-calculator')} style={{ color: 'inherit' }}>
                Compare land counts
              </a>{' '}
              or{' '}
              <a href={href('/mana-sources')} style={{ color: 'inherit' }}>
                check your colored sources
              </a>{' '}
              before you import.
            </T>
          </Typography>
          <details style={{ marginBottom: 20 }}>
            <summary>{t('Compare two sideboard plans or repeat a test')}</summary>
            <T>
              Apply exchanges to A or B in Compare. Check each active library and the spells they
              share. Private JSON includes both lists. Import it in Compare to resolve current card
              data and recalculate. For a seeded mulligan, analyze the identical list first and open
              Replay &amp; export. A deck link alone carries no results.
            </T>
          </details>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/analyzer')}
              startIcon={<AnalyticsIcon />}
              sx={{
                px: 4,
                py: 1.5,
                borderRadius: 3,
                fontWeight: 700,
                background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
                boxShadow: '0 8px 24px rgba(25, 118, 210, 0.3)',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: '0 12px 32px rgba(25, 118, 210, 0.4)',
                },
                transition: 'all 0.3s ease',
              }}
            >
              {t('Go to Analyzer')}
            </Button>
          </Box>
        </Box>
      </AnimatedContainer>

      {/* Quick Start Banner */}
      <Paper
        sx={{
          p: 3,
          mb: 5,
          borderRadius: 3,
          background: 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)',
          color: '#143c25',
          border: '2px solid #4caf50',
        }}
      >
        <Typography variant="h6" fontWeight={700} sx={{ color: '#2e7d32', mb: 1 }}>
          {t('Quick Start')}
        </Typography>
        <Typography variant="body1">
          {t(
            'Paste a decklist and choose Analyze Manabase. Open View mana curve to check your spell costs, then use Castability to inspect a specific turn.'
          )}
        </Typography>
      </Paper>

      {/* The 5 Tabs Section */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}
          >
            {t('Your Results')}
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            {t('The 5 Analysis Tabs')}
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {tabs.map((tab, index) => (
            <Grid item xs={12} sm={6} md={index < 3 ? 4 : 6} key={index}>
              <AnimatedContainer animation="fadeInUp" delay={index * 0.1}>
                <Card
                  sx={{
                    height: '100%',
                    borderRadius: 3,
                    border: '2px solid',
                    borderColor: tab.color,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: `0 12px 32px ${tab.color}30`,
                    },
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <Box
                        sx={{
                          width: 56,
                          height: 56,
                          borderRadius: '50%',
                          bgcolor: `${tab.color}15`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: tab.color,
                        }}
                      >
                        {tab.icon}
                      </Box>
                      <Box>
                        <Typography variant="h6" fontWeight={700}>
                          {index + 1}. {tab.title}
                        </Typography>
                        {tab.badge && (
                          <Chip
                            label={tab.badge}
                            size="small"
                            sx={{
                              bgcolor: tab.color,
                              color: 'white',
                              fontWeight: 600,
                              fontSize: '0.7rem',
                            }}
                          />
                        )}
                      </Box>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {tab.description}
                    </Typography>
                    {tab.details && (
                      <Box sx={{ mt: 2 }}>
                        {tab.details.map((detail, i) => (
                          <Box
                            key={i}
                            sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}
                          >
                            <Chip
                              label={detail.label}
                              size="small"
                              color={detail.color as 'success' | 'primary' | 'warning' | 'error'}
                              sx={{ minWidth: 60, fontWeight: 600 }}
                            />
                            <Typography variant="caption">{detail.text}</Typography>
                          </Box>
                        ))}
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </AnimatedContainer>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Step by Step Guide */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}
          >
            {t('Getting Started')}
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            {t('Step-by-Step Guide')}
          </Typography>
        </Box>

        <Accordion
          defaultExpanded
          sx={{
            borderRadius: '12px !important',
            mb: 2,
            '&:before': { display: 'none' },
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  flexShrink: 0,
                  background: 'linear-gradient(135deg, #4caf50 0%, #81c784 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 700,
                }}
              >
                1
              </Box>
              <Typography variant="h6" fontWeight={600}>
                {t('Paste Your Deck')}
              </Typography>
              <Chip label={t('10 seconds')} size="small" color="success" />
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              {t(
                'Copy your decklist from MTGO, MTGA, Moxfield, or any source and paste it in the text area. ManaTuner accepts any standard text format.'
              )}
            </Typography>
            <Paper
              sx={{
                p: 2,
                bgcolor: '#e3f2fd',
                color: '#263238',
                '& .MuiTypography-root': { color: 'inherit' },
                borderRadius: 2,
              }}
            >
              <Typography variant="body2" fontWeight={600} color="#1565c0">
                {t('💡 Tip: Click "Try Example" to open a finished result right away.')}
              </Typography>
            </Paper>
          </AccordionDetails>
        </Accordion>

        <Accordion
          sx={{
            borderRadius: '12px !important',
            mb: 2,
            '&:before': { display: 'none' },
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  flexShrink: 0,
                  background: 'linear-gradient(135deg, #2196f3 0%, #64b5f6 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 700,
                }}
              >
                2
              </Box>
              <Typography variant="h6" fontWeight={600}>
                {t('Click "Analyze Manabase"')}
              </Typography>
              <Chip label={t('Instant')} size="small" color="primary" />
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              {t('ManaTuner will automatically:')}
            </Typography>
            <List>
              {[
                {
                  text: t('Detect all your lands and their colors'),
                  sub: t('Including dual lands, fetches, and utility lands'),
                },
                {
                  text: t('Parse mana costs from Scryfall'),
                  sub: t('Hybrid, Phyrexian, and colorless costs handled correctly'),
                },
                {
                  text: t('Calculate probabilities using hypergeometric formulas'),
                  sub: t('Default estimates; exact modes show their limits'),
                },
              ].map((item, i) => (
                <ListItem key={i}>
                  <ListItemIcon>
                    <CheckIcon sx={{ color: '#1b5e20' }} />
                  </ListItemIcon>
                  <ListItemText primary={item.text} secondary={item.sub} />
                </ListItem>
              ))}
            </List>
          </AccordionDetails>
        </Accordion>

        <Accordion
          sx={{
            borderRadius: '12px !important',
            mb: 2,
            '&:before': { display: 'none' },
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  flexShrink: 0,
                  background: 'linear-gradient(135deg, #ff9800 0%, #ffb74d 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 700,
                }}
              >
                3
              </Box>
              <Typography variant="h6" fontWeight={600}>
                {t('Read Your Results')}
              </Typography>
              <Chip label={t('Key Insight')} size="small" color="warning" />
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              <T>
                <strong>Start with Castability</strong> — check the selected mode, target turn and
                cost for your key spells. Read the assumptions before interpreting a percentage.
              </T>
            </Typography>
            <Typography variant="body1" paragraph>
              <T>
                Open <strong>Mulligan</strong> to see what your random opening hands look like for
                your archetype. The tab does not tell you when to mulligan.
              </T>
            </Typography>
            <Paper
              sx={{
                p: 2,
                bgcolor: '#fff3e0',
                color: '#263238',
                '& .MuiTypography-root': { color: 'inherit' },
                borderRadius: 2,
              }}
            >
              <Typography variant="body2" fontWeight={600} color="#a83b00">
                {t(
                  '🎯 Pro Tip: A key spell below 85% is a prompt to investigate, not an automatic instruction to add colored sources. Check its cost, target turn, land count, sequencing and model limits, then compare a change with the same settings.'
                )}
              </Typography>
            </Paper>
          </AccordionDetails>
        </Accordion>
      </Box>

      {/* Mathematics Section */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}
          >
            {t('Under the Hood')}
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            {t('The Math Behind ManaTuner')}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mt: 1, maxWidth: 600, mx: 'auto' }}
          >
            {t(
              'Built on rigorous mathematical foundations: probability theory, optimal stopping theory, and Monte Carlo methods.'
            )}
          </Typography>
        </Box>

        <Grid container spacing={2}>
          {mathFoundations.map((math, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <AnimatedContainer animation="fadeInUp" delay={index * 0.08}>
                <Paper
                  sx={{
                    p: 3,
                    height: '100%',
                    borderRadius: 3,
                    bgcolor: math.color,
                    color: '#263238',
                    '& .MuiTypography-root': { color: 'inherit' },
                    border: '2px solid',
                    borderColor: math.borderColor,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: `0 12px 32px ${math.borderColor}30`,
                    },
                  }}
                >
                  <Typography
                    variant="h3"
                    fontWeight={800}
                    sx={{
                      fontFamily: 'monospace',
                      color: math.borderColor,
                      lineHeight: 1,
                      mb: 1,
                    }}
                  >
                    {math.formula}
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ color: math.borderColor }}>
                    {math.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1.5 }}>
                    {math.desc}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: 'monospace',
                      display: 'block',
                      bgcolor: 'rgba(255,255,255,0.5)',
                      color: '#263238',
                      '& .MuiTypography-root': { color: 'inherit' },
                      p: 1,
                      borderRadius: 1,
                    }}
                  >
                    {t(math.details)}
                  </Typography>
                </Paper>
              </AnimatedContainer>
            </Grid>
          ))}
        </Grid>

        <Box sx={{ textAlign: 'center', mt: 4 }}>
          <Button
            variant="outlined"
            size="large"
            onClick={() => navigate('/mathematics')}
            endIcon={<ArrowForwardIcon />}
            sx={{
              borderRadius: 3,
              borderWidth: 2,
              fontWeight: 600,
              '&:hover': { borderWidth: 2 },
            }}
          >
            {t('Deep Dive into Mathematics')}
          </Button>
        </Box>
      </Box>

      {/* Format Tips */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}
          >
            {t('Format Specific')}
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            {t('Quick Tips by Format')}
          </Typography>
        </Box>

        <Grid container spacing={2}>
          {[
            {
              name: t('Limited'),
              lands: '16-18',
              tips: [t('40-card deck'), t('17 lands is default')],
              color: '#1b5e20',
            },
            {
              name: t('Standard'),
              lands: '24-26',
              tips: [t('Minimize taplands'), t('Curve peaks T3-T4')],
              color: '#0d47a1',
            },
            {
              name: t('Pioneer'),
              lands: '22-25',
              tips: [t('Shocks + checks'), t('Fast mana matters')],
              color: '#9c27b0',
            },
            {
              name: t('Modern'),
              lands: '19-23',
              tips: [t('Fetches essential'), t('T1-T3 critical')],
              color: '#b71c1c',
            },
            {
              name: t('Legacy'),
              lands: '18-22',
              tips: [t('Duals + fetches'), t('Every land untapped')],
              color: '#a83b00',
            },
            {
              name: t('Commander'),
              lands: '36-38',
              tips: [t('100-card singleton'), t('Color identity only'), t('Sol Ring + Signets')],
              color: '#006064',
            },
          ].map((format, index) => (
            <Grid item xs={6} md={3} key={index}>
              <Paper
                sx={{
                  p: 2.5,
                  height: '100%',
                  borderRadius: 3,
                  borderTop: `4px solid ${format.color}`,
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: `0 8px 24px ${format.color}20`,
                  },
                }}
              >
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  {format.name}
                </Typography>
                <Chip
                  label={t('{lands} lands', { lands: format.lands })}
                  size="small"
                  sx={{ bgcolor: format.color, color: 'white', fontWeight: 600, mb: 1.5 }}
                />
                {format.tips.map((tip, i) => (
                  <Typography key={i} variant="body2" color="text.secondary">
                    • {tip}
                  </Typography>
                ))}
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Cross-link to Land Glossary */}
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Button
          variant="outlined"
          size="large"
          onClick={() => navigate('/land-glossary')}
          sx={{ borderRadius: 3, borderWidth: 2, fontWeight: 600, '&:hover': { borderWidth: 2 } }}
        >
          {t('Explore the Land Type Glossary')}
        </Button>
      </Box>

      {/* Commander / EDH section — anchor target for /guide#commander.
          Thibault persona ask #1: "don't make me read between the lines to
          know whether ManaTuner covers EDH". */}
      <Box id="commander" sx={{ mb: 6, scrollMarginTop: '80px' }}>
        <Typography sx={{ mb: 2 }}>
          <T>
            <a href={href('/commander-lands')} style={{ color: 'inherit' }}>
              Test a Commander land drop
            </a>{' '}
            with one or two commanders outside your library.
          </T>
        </Typography>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Chip
            label={t('New in v2.5.6')}
            size="small"
            sx={{ bgcolor: '#006064', color: 'white', fontWeight: 700, mb: 1.5 }}
          />
          <Typography
            variant="h4"
            component="h2"
            fontWeight={700}
            sx={{ fontFamily: '"Cinzel", "Cinzel Fallback", serif' }}
          >
            {t('Commander / EDH')}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mt: 1, maxWidth: 640, mx: 'auto', lineHeight: 1.6 }}
          >
            {t(
              "Yes — ManaTuner works on 100-card Commander decks. Here's what the tool handles well, what it doesn't (yet), and the EDH-specific numbers to aim for."
            )}
          </Typography>
        </Box>

        <Grid container spacing={2.5}>
          {/* What ManaTuner handles */}
          <Grid item xs={12} md={6}>
            <Paper
              sx={{
                p: 3,
                height: '100%',
                borderRadius: 3,
                borderLeft: '4px solid #4caf50',
                bgcolor: 'rgba(76, 175, 80, 0.04)',
              }}
            >
              <Typography variant="h6" fontWeight={700} sx={{ color: '#2e7d32', mb: 1.5 }}>
                {t('✓ What works on EDH today')}
              </Typography>
              <List dense sx={{ pl: 0 }}>
                {[
                  t(
                    'Hypergeometric math scales automatically to 100 cards — no hardcoded 60-card assumptions.'
                  ),
                  t(
                    'Singleton detection: duplicate basic lands are counted, everything else is expected to be unique.'
                  ),
                  t(
                    'Supported mana rocks are listed as non-land sources; detection does not imply support in every calculation mode.'
                  ),
                  t(
                    'Supported mana dorks can contribute to estimated effective sources; inspect the source breakdown.'
                  ),
                  t(
                    'Land-ramp coverage depends on the card and model. Check which producers are listed; opening-hand plans do not include ramp.'
                  ),
                  t(
                    'Conditional lands and fetches have model-specific restrictions. Exact results are unavailable when a mechanic is not represented.'
                  ),
                  t(
                    'Color identity: the deck list is analysed as-is; ManaTuner trusts your singleton + identity.'
                  ),
                ].map((item, i) => (
                  <ListItem key={i} sx={{ px: 0, py: 0.25 }}>
                    <ListItemIcon sx={{ minWidth: 30 }}>
                      <CheckIcon sx={{ color: '#1b5e20', fontSize: 18 }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={item}
                      primaryTypographyProps={{ variant: 'body2', lineHeight: 1.5 }}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Grid>

          {/* Known caveats */}
          <Grid item xs={12} md={6}>
            <Paper
              sx={{
                p: 3,
                height: '100%',
                borderRadius: 3,
                borderLeft: '4px solid #ed6c02',
                bgcolor: 'rgba(237, 108, 2, 0.04)',
              }}
            >
              <Typography variant="h6" fontWeight={700} sx={{ color: '#b26a00', mb: 1.5 }}>
                {t('⚠ Known caveats (being worked on)')}
              </Typography>
              <List dense sx={{ pl: 0 }}>
                {[
                  t(
                    'Command zone: identified only via *CMDR* or an explicit Commander section. Unmarked lists have no inferred commander. Castability pins it first; library size for other spells excludes commander copies (N−1 on a 100-card paste).'
                  ),
                  t(
                    'ManaTuner scales its 60-card Manabase reference targets by N/60 for 100-card lists. This first-order approximation is not Karsten’s separately published 99-card table.'
                  ),
                  t(
                    'Castability priority horizon is T4–T8 in Commander mode (CMC 4–8 listed after the commander). Early rocks/dorks still appear below.'
                  ),
                  t(
                    'Multiplayer political variance (3 opponents, threat assessment, group hug) and Rule 0 are out of scope — this tool is strictly a manabase / castability lens.'
                  ),
                  t(
                    'Partners or Backgrounds must be entered on separate lines under Commander:. Their payment results are separate. Castability excludes mulligans and commander tax; the Mulligan tab can model the multiplayer free first mulligan and turn-one draw.'
                  ),
                ].map((item, i) => (
                  <ListItem key={i} sx={{ px: 0, py: 0.25 }}>
                    <ListItemIcon sx={{ minWidth: 30 }}>
                      <Chip
                        label="!"
                        size="small"
                        sx={{
                          bgcolor: '#ed6c02',
                          color: 'white',
                          fontWeight: 700,
                          height: 20,
                          minWidth: 20,
                        }}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={item}
                      primaryTypographyProps={{ variant: 'body2', lineHeight: 1.5 }}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Grid>

          {/* EDH building targets */}
          <Grid item xs={12}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
                borderLeft: '4px solid #1976d2',
                bgcolor: 'rgba(25, 118, 210, 0.04)',
              }}
            >
              <Typography variant="h6" fontWeight={700} sx={{ color: '#1565c0', mb: 1.5 }}>
                {t('EDH manabase targets (rule of thumb)')}
              </Typography>
              <Grid container spacing={2}>
                {[
                  { label: t('Lands'), value: '36–38', hint: t('37 is the modal count on EDHREC') },
                  {
                    label: t('Ramp'),
                    value: '10–12',
                    hint: t('Sol Ring + Signets + Cultivate-family'),
                  },
                  {
                    label: t('Colour fixers'),
                    value: '10+',
                    hint: t('Triomes, shocks, fetches, checks'),
                  },
                  { label: t('Basics'), value: '≥8', hint: t('Blood Moon + fetch targets') },
                  {
                    label: t('Draw'),
                    value: '8–10',
                    hint: t('Rhystic Study, Esper Sentinel, signets that cycle'),
                  },
                  {
                    label: t('Mana rocks turn-1'),
                    value: '1–2',
                    hint: t('Sol Ring is the single highest-impact card in the format'),
                  },
                ].map((tip) => (
                  <Grid item xs={6} sm={4} md={2} key={tip.label}>
                    <Box sx={{ textAlign: 'center', p: 1 }}>
                      <Typography
                        variant="caption"
                        sx={{ color: 'text.secondary', fontWeight: 600, letterSpacing: 0.5 }}
                      >
                        {tip.label.toUpperCase()}
                      </Typography>
                      <Typography
                        variant="h5"
                        sx={{
                          fontWeight: 800,
                          color: '#1565c0',
                          fontFamily: 'monospace',
                          lineHeight: 1.2,
                        }}
                      >
                        {tip.value}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.3 }}
                      >
                        {tip.hint}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          </Grid>
        </Grid>

        {/* CTA to the Commander sample */}
        <Box sx={{ textAlign: 'center', mt: 3 }}>
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/analyzer?sample=edh')}
            startIcon={<AnalyticsIcon />}
            sx={{
              px: 4,
              py: 1.5,
              borderRadius: 3,
              fontWeight: 700,
              bgcolor: '#006064',
              '&:hover': { bgcolor: '#00838f' },
            }}
          >
            {t('Try the Atraxa Commander sample')}
          </Button>
        </Box>
      </Box>

      {/* FAQ */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            {t('Frequently Asked Questions')}
          </Typography>
        </Box>

        {[
          {
            q: t('What makes ManaTuner different?'),
            a: t(
              'ManaTuner combines hypergeometric draw calculations, and a simulation of opening hands (10,000 by default, up to 50,000) for 4 deck archetypes.'
            ),
          },
          {
            q: t('What do Best Case and Realistic mean in Castability?'),
            a: t(
              'Mana estimates is the default mode. Within it, Best case assumes no missed land drop while Realistic includes land-draw uncertainty; selected ramp and removal assumptions apply. Exact goldfish potential is a separate supported model with foresight, no removal and full ramp survival. Neither mode includes mulligans or drawing the target spell.'
            ),
          },
          {
            q: t("Why is my castability below 90% even when I follow Karsten's recommendations?"),
            a: t(
              'Castability measures mana availability from random opening hands and draws through the target turn, without mulligans and assuming the target spell is available. It is not conditioned on your specific hand. Karsten’s published targets condition on enough lands after a specified London mulligan policy and target 89% plus mana value (91% for a two-mana spell). These are different events; see Mathematics for the model limits.'
            ),
          },
          {
            q: t('Can I export or share my analysis?'),
            a: t(
              'Yes! The Blueprint tab lets you export a saved analysis snapshot as PNG, PDF, JSON or CSV. It does not reproduce interactive Castability settings; shared links carry deck, name and tab only.'
            ),
          },
          {
            q: t('Is my deck data saved anywhere?'),
            a: t(
              'Calculations and saved analyses stay in your browser. Card lookups send card names or identifiers to Scryfall; images and fonts use external services. See the privacy policy for details.'
            ),
          },
        ].map((faq, index) => (
          <Accordion
            key={index}
            sx={{
              borderRadius: '12px !important',
              mb: 2,
              '&:before': { display: 'none' },
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            }}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="h6" fontWeight={600}>
                {faq.q}
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body1">{faq.a}</Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>

      {/* Final CTA */}
      <Paper
        sx={{
          p: 4,
          borderRadius: 4,
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 50%, #9c27b0 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 3,
          boxShadow: '0 16px 48px rgba(25, 118, 210, 0.3)',
        }}
      >
        <Box>
          <Typography variant="h4" component="h2" fontWeight={700} color="inherit">
            {t('Ready to Analyze?')}
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.9, mt: 0.5 }}>
            {t('Find out if your manabase can support your game plan')}
          </Typography>
        </Box>
        <Button
          variant="contained"
          size="large"
          onClick={() => navigate('/analyzer')}
          startIcon={<AnalyticsIcon />}
          sx={{
            px: 5,
            py: 1.5,
            fontSize: '1.1rem',
            fontWeight: 700,
            bgcolor: 'white',
            color: '#0d47a1',
            borderRadius: 3,
            '&:hover': {
              bgcolor: 'rgba(255,255,255,0.9)',
              transform: 'translateY(-2px)',
            },
            transition: 'all 0.3s ease',
          }}
        >
          {t('Go to Analyzer')}
        </Button>
      </Paper>
    </Container>
  )
}
