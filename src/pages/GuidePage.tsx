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
import { useNavigate } from 'react-router-dom'
import { SEO } from '../components/common/SEO'
import { AnimatedContainer } from '../components/common/AnimatedContainer'
import { FloatingManaSymbols } from '../components/common/FloatingManaSymbols'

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
  const navigate = useNavigate()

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
      title: 'Castability',
      description:
        'Model-based castability by turn. The default is an estimate; exact modes state their supported scope. This is the first tab you see after analysis.',
      color: '#0d47a1',
      badge: 'Core Feature',
    },
    {
      icon: <CasinoIcon sx={{ fontSize: 32 }} />,
      title: 'Mulligan',
      description:
        'Heuristic keep/mull thresholds from 10,000 sampled hands under a stated scoring policy; not a guarantee of the best play.',
      color: '#9c27b0',
      badge: 'Heuristic',
    },
    {
      icon: <AnalyticsIcon sx={{ fontSize: 32 }} />,
      title: 'Analysis',
      description:
        'Three sub-tabs under Analysis: Spells & Tempo (per-spell castability with tempo impact from tapped lands), Probabilities (mana curve chart, color distribution, land drop odds by turn), and Recommendations (prioritized fixes for your manabase). Health Score summarizes heuristic turn-two color access. Blueprint Stability also weighs land ratio and later color access; Mulligan measures opening-hand quality. These indices answer different questions, not win probability.',
      color: '#a83b00',
    },
    {
      icon: <PsychologyIcon sx={{ fontSize: 32 }} />,
      title: 'Manabase',
      description: 'Complete breakdown of your lands: basics, duals, fetches, utility.',
      color: '#006064',
    },
    {
      icon: '📋',
      title: 'Blueprint',
      description:
        'Export a saved analysis snapshot as PNG, PDF, JSON or CSV. Share it or archive your progress.',
      color: '#006064',
      badge: 'NEW',
    },
  ]

  const mathFoundations = [
    {
      title: 'Draw Math',
      formula: 'P(X≥k)',
      desc: 'Chance of drawing the required number of sources under the draw model',
      color: '#e3f2fd',
      borderColor: '#0d47a1',
      details:
        'Hypergeometric distribution — exact draws under sampling without replacement; casting adds model assumptions',
    },
    {
      title: 'Karsten Standards',
      formula: '91%',
      desc: 'Conditional color-consistency reference for UU on turn 2',
      color: '#e8f5e9',
      borderColor: '#1b5e20',
      details: KARSTEN_UU_REFERENCE,
    },
    {
      title: 'Monte Carlo',
      formula: 'n=10k',
      desc: '10,000 opening hands shuffled and evaluated',
      color: '#f3e5f5',
      borderColor: '#9c27b0',
      details: 'Each hand scored on mana efficiency, curve, colors, early game, and land balance',
    },
    {
      title: 'Smart Mulligan',
      formula: 'E[V₇]',
      desc: 'Keep or mulligan thresholds for a heuristic score',
      color: '#fff3e0',
      borderColor: '#a83b00',
      details:
        'Bellman equation: compare the hand score with the next redraw value, including any free multiplayer mulligan',
    },
    {
      title: 'Health Score',
      formula: '0-100',
      desc: 'Heuristic average of turn-two access to each required color or hybrid group',
      color: '#e0f7fa',
      borderColor: '#006064',
      details: HEALTH_SCORE_BANDS,
    },
    {
      title: 'Archetype Weights',
      formula: '4×',
      desc: 'Tailored scoring per deck type',
      color: '#fce4ec',
      borderColor: '#ad1457',
      details: 'Aggro: curve | Midrange: balance | Control: colors | Combo: pieces',
    },
  ]

  return (
    <Container maxWidth="lg" sx={{ py: 4, position: 'relative' }}>
      <SEO
        title="How to Analyze an MTG Mana Base | ManaTuner Guide"
        description="Learn to test a land swap, interpret mana estimates, mark a commander and compare mulligans. Includes a turn-two example and export tips."
        path="/guide"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'FAQPage',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'What makes ManaTuner different?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'ManaTuner combines hypergeometric draw calculations, Monte Carlo mulligan simulation (10,000 hands), and Bellman equation for heuristic-score keep/mulligan thresholds across 4 deck archetypes. It also factors in mana rocks and dorks, not just lands.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'What do Best Case and Realistic mean in Castability?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Mana estimates is the default mode. Within it, Perfect drops conditions on enough lands while Realistic includes land-draw uncertainty; selected ramp and removal assumptions apply. Exact goldfish potential is a separate supported model with foresight, no removal and full ramp survival. Neither mode includes mulligans or drawing the target spell.',
                  },
                },
                {
                  '@type': 'Question',
                  name: "Why is my castability below 90% even when I follow Karsten's recommendations?",
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Castability measures mana availability from random opening hands and draws through the target turn, without mulligans and assuming the target spell is available. It is not conditioned on your specific hand. Karsten’s published targets condition on enough lands after a specified London mulligan policy and target 89% plus mana value (91% for a two-mana spell). These are different events; see Mathematics for the model limits.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'Can I export or share my analysis?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. The Blueprint tab lets you export a saved analysis snapshot as PNG, PDF, JSON or CSV. It does not reproduce interactive Castability settings; shared links carry deck, name and tab only.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'Is my deck data saved anywhere?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Calculations and saved analyses stay in your browser. Card lookups send card names or identifiers to Scryfall; images and fonts use external services. See the privacy policy for details.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'How many lands should I run in an aggro MTG deck?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Aggro decks typically run 18-22 lands. The exact number depends on your curve peak and how many sub-2-mana plays you have. Paste your list into ManaTuner — inspect the land ratio and land-drop probabilities alongside the heuristic Health Score.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'What is the hypergeometric distribution and why does it apply to MTG?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'The hypergeometric distribution calculates the probability of drawing k successes from a finite deck without replacement. In MTG terms: given a 60-card deck with K colored sources, what is the probability of having ≥1 in your opening 7 plus draws? This draw distribution is exact. Default castability is an aggregate estimate; exact modes apply only to their stated supported resource and sequencing model.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'How many sources do I need for a turn-2 double-colored spell like Counterspell?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text:
                      KARSTEN_UU_REFERENCE +
                      ' ManaTuner’s default no-mulligan estimate answers a different question. See Mathematics for the reference policy and scope.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'Does ManaTuner work for Commander decks?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. The Atraxa example uses 99 library cards plus one explicitly marked commander and a T4–T8 priority horizon. Default castability is an estimate. Ramp and conditional lands have model-specific coverage; check the displayed limitations. ManaTuner does not validate deck legality.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'How does ManaTuner handle hybrid mana like {R/G}?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Hybrid symbols are treated as "cast if you have either color". For accelerated castability, ManaTuner assigns the hybrid cost to the color with the most available sources in your deck. The display uses a bicolor split circle for clarity.',
                  },
                },
              ],
            },
            {
              '@type': 'HowTo',
              name: 'How to analyze your MTG mana base with ManaTuner',
              description:
                "Step-by-step guide to analyzing a Magic: The Gathering deck's mana base using ManaTuner.",
              totalTime: 'PT3M',
              supply: [{ '@type': 'HowToSupply', name: 'An MTG decklist in text format' }],
              tool: [{ '@type': 'HowToTool', name: 'ManaTuner (web app)' }],
              step: [
                {
                  '@type': 'HowToStep',
                  position: 1,
                  name: 'Paste your decklist',
                  text: 'Open manatuner.app/analyzer and paste your decklist. MTGO, MTGA, and Moxfield formats are all supported. Sideboards are auto-detected.',
                  url: 'https://www.manatuner.app/analyzer',
                },
                {
                  '@type': 'HowToStep',
                  position: 2,
                  name: 'Read your Health Score',
                  text: 'After Analyze, the Health Score (0–100%) sits above the result tabs with a plain-English verdict. Bands in every format: 85+ Excellent, 70–84 Good, 55–69 Average, below 55 Needs work. It is a heuristic color-access score, not the proportion of spells cast on curve.',
                },
                {
                  '@type': 'HowToStep',
                  position: 3,
                  name: 'Check Castability per spell',
                  text: 'Castability opens in Estimate mode by default; the basic-land exact example selects Exact. Perfect drops conditions on having enough lands, while Realistic includes land-draw uncertainty. Starting player is a separate setting. Exact modes enumerate only their represented model; unsupported cases are flagged. Ramp estimates and gameplay outcomes are not generally exact.',
                },
                {
                  '@type': 'HowToStep',
                  position: 4,
                  name: 'Run the Monte Carlo mulligan',
                  text: 'The Mulligan tab simulates 10,000 opening hands with the Bellman equation to tell you a sampled-model keep/mulligan threshold for your deck and archetype.',
                },
                {
                  '@type': 'HowToStep',
                  position: 5,
                  name: 'Export your Blueprint',
                  text: 'The Blueprint tab exports a saved analysis snapshot as PNG, PDF, JSON or CSV. Interactive Castability settings are not reproduced in this snapshot.',
                },
              ],
            },
          ],
        }}
      />
      {/* Floating mana symbols background */}
      <FloatingManaSymbols />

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
            How to Use ManaTuner
          </Typography>
          <Typography variant="h5" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto', mb: 3 }}>
            Try a one-land change in Compare
          </Typography>

          <Typography sx={{ maxWidth: 680, mx: 'auto', mb: 2 }}>
            Analyze 20 Mountain and 40 Eidolon of the Great Revel as a practice list. Open Compare a
            change and replace one Mountain with one more Eidolon. On the play the chance to pay RR
            on turn two drops from 82.4% to 79.6%. That is about three fewer hands in a hundred,
            even before asking whether you drew Eidolon.
          </Typography>
          <Typography sx={{ mb: 2 }}>
            No decklist yet?{' '}
            <a href="/land-calculator" style={{ color: 'inherit' }}>
              Compare land counts
            </a>{' '}
            or{' '}
            <a href="/mana-sources" style={{ color: 'inherit' }}>
              check your colored sources
            </a>{' '}
            before you import.
          </Typography>
          <details style={{ marginBottom: 20 }}>
            <summary>Compare two sideboard plans or repeat a test</summary>
            Apply exchanges to A or B in Compare. Check each active library and the spells they
            share. Private JSON includes both lists. Import it in Compare to resolve current card
            data and recalculate. For a seeded mulligan, analyze the identical list first and open
            Replay &amp; export. A deck link alone carries no results.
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
              Go to Analyzer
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
          Quick Start
        </Typography>
        <Typography variant="body1">
          Paste a decklist and choose Analyze Manabase. Open View mana curve to check your spell
          costs, then use Castability to inspect a specific turn.
        </Typography>
      </Paper>

      {/* The 5 Tabs Section */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}
          >
            Your Results
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            The 5 Analysis Tabs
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
            Getting Started
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            Step-by-Step Guide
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
                Paste Your Deck
              </Typography>
              <Chip label="10 seconds" size="small" color="success" />
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              Copy your decklist from MTGO, MTGA, Moxfield, or any source and paste it in the text
              area. ManaTuner accepts any standard text format.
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
                💡 Tip: Click "Try Example" to see a sample deck and understand the format.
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
                Click "Analyze Manabase"
              </Typography>
              <Chip label="Instant" size="small" color="primary" />
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              ManaTuner will automatically:
            </Typography>
            <List>
              {[
                {
                  text: 'Detect all your lands and their colors',
                  sub: 'Including dual lands, fetches, and utility lands',
                },
                {
                  text: 'Parse mana costs from Scryfall',
                  sub: 'Hybrid, Phyrexian, and colorless costs handled correctly',
                },
                {
                  text: 'Calculate probabilities using hypergeometric formulas',
                  sub: 'Default estimates; exact modes show their limits',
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
                Read Your Results
              </Typography>
              <Chip label="Key Insight" size="small" color="warning" />
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              <strong>Start with Castability</strong> — check the selected mode, target turn and
              cost for your key spells. Read the assumptions before interpreting a percentage.
            </Typography>
            <Typography variant="body1" paragraph>
              Explore <strong>Mulligan Strategy</strong> - select your archetype and learn your keep
              thresholds under the selected heuristic score.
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
                🎯 Pro Tip: A key spell below 85% is a prompt to investigate, not an automatic
                instruction to add colored sources. Check its cost, target turn, land count,
                sequencing and model limits, then compare a change with the same settings.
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
            Under the Hood
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            The Math Behind ManaTuner
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mt: 1, maxWidth: 600, mx: 'auto' }}
          >
            Built on rigorous mathematical foundations: probability theory, optimal stopping theory,
            and Monte Carlo methods.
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
                    {math.details}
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
            Deep Dive into Mathematics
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
            Format Specific
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            Quick Tips by Format
          </Typography>
        </Box>

        <Grid container spacing={2}>
          {[
            {
              name: 'Limited',
              lands: '16-18',
              tips: ['40-card deck', '17 lands is default'],
              color: '#1b5e20',
            },
            {
              name: 'Standard',
              lands: '24-26',
              tips: ['Minimize taplands', 'Curve peaks T3-T4'],
              color: '#0d47a1',
            },
            {
              name: 'Pioneer',
              lands: '22-25',
              tips: ['Shocks + checks', 'Fast mana matters'],
              color: '#9c27b0',
            },
            {
              name: 'Modern',
              lands: '19-23',
              tips: ['Fetches essential', 'T1-T3 critical'],
              color: '#b71c1c',
            },
            {
              name: 'Legacy',
              lands: '18-22',
              tips: ['Duals + fetches', 'Every land untapped'],
              color: '#a83b00',
            },
            {
              name: 'Commander',
              lands: '36-38',
              tips: ['100-card singleton', 'Color identity only', 'Sol Ring + Signets'],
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
                  label={`${format.lands} lands`}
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
          Explore the Land Type Glossary
        </Button>
      </Box>

      {/* Commander / EDH section — anchor target for /guide#commander.
          Thibault persona ask #1: "don't make me read between the lines to
          know whether ManaTuner covers EDH". */}
      <Box id="commander" sx={{ mb: 6, scrollMarginTop: '80px' }}>
        <Typography sx={{ mb: 2 }}>
          <a href="/commander-lands" style={{ color: 'inherit' }}>
            Test a Commander land drop
          </a>{' '}
          with one or two commanders outside your library.
        </Typography>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Chip
            label="New in v2.5.6"
            size="small"
            sx={{ bgcolor: '#006064', color: 'white', fontWeight: 700, mb: 1.5 }}
          />
          <Typography
            variant="h4"
            component="h2"
            fontWeight={700}
            sx={{ fontFamily: '"Cinzel", serif' }}
          >
            Commander / EDH
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mt: 1, maxWidth: 640, mx: 'auto', lineHeight: 1.6 }}
          >
            Yes — ManaTuner works on 100-card Commander decks. Here&apos;s what the tool handles
            well, what it doesn&apos;t (yet), and the EDH-specific numbers to aim for.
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
                ✓ What works on EDH today
              </Typography>
              <List dense sx={{ pl: 0 }}>
                {[
                  'Hypergeometric math scales automatically to 100 cards — no hardcoded 60-card assumptions.',
                  'Singleton detection: duplicate basic lands are counted, everything else is expected to be unique.',
                  'Supported mana rocks are listed as non-land sources; detection does not imply support in every calculation mode.',
                  'Supported mana dorks can contribute to estimated effective sources; inspect the source breakdown.',
                  'Land-ramp coverage depends on the card and model. Check which producers are listed; opening-hand plans do not include ramp.',
                  'Conditional lands and fetches have model-specific restrictions. Exact results are unavailable when a mechanic is not represented.',
                  'Color identity: the deck list is analysed as-is; ManaTuner trusts your singleton + identity.',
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
                ⚠ Known caveats (being worked on)
              </Typography>
              <List dense sx={{ pl: 0 }}>
                {[
                  'Command zone: identified only via *CMDR* or an explicit Commander section. Unmarked lists have no inferred commander. Castability pins it first; library size for other spells excludes commander copies (N−1 on a 100-card paste).',
                  'ManaTuner scales its 60-card Manabase reference targets by N/60 for 100-card lists. This first-order approximation is not Karsten’s separately published 99-card table.',
                  'Castability priority horizon is T4–T8 in Commander mode (CMC 4–8 listed after the commander). Early rocks/dorks still appear below.',
                  'Multiplayer political variance (3 opponents, threat assessment, group hug) and Rule 0 are out of scope — this tool is strictly a manabase / castability lens.',
                  'Partners or Backgrounds must be entered on separate lines under Commander:. Their payment results are separate. Castability excludes mulligans and commander tax; the Mulligan tab can model the multiplayer free first mulligan and turn-one draw.',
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
                EDH manabase targets (rule of thumb)
              </Typography>
              <Grid container spacing={2}>
                {[
                  { label: 'Lands', value: '36–38', hint: '37 is the modal count on EDHREC' },
                  { label: 'Ramp', value: '10–12', hint: 'Sol Ring + Signets + Cultivate-family' },
                  {
                    label: 'Colour fixers',
                    value: '10+',
                    hint: 'Triomes, shocks, fetches, checks',
                  },
                  { label: 'Basics', value: '≥8', hint: 'Blood Moon + fetch targets' },
                  {
                    label: 'Draw',
                    value: '8–10',
                    hint: 'Rhystic Study, Esper Sentinel, signets that cycle',
                  },
                  {
                    label: 'Mana rocks turn-1',
                    value: '1–2',
                    hint: 'Sol Ring is the single highest-impact card in the format',
                  },
                ].map((t) => (
                  <Grid item xs={6} sm={4} md={2} key={t.label}>
                    <Box sx={{ textAlign: 'center', p: 1 }}>
                      <Typography
                        variant="caption"
                        sx={{ color: 'text.secondary', fontWeight: 600, letterSpacing: 0.5 }}
                      >
                        {t.label.toUpperCase()}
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
                        {t.value}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.3 }}
                      >
                        {t.hint}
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
            Try the Atraxa Commander sample
          </Button>
        </Box>
      </Box>

      {/* FAQ */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            Frequently Asked Questions
          </Typography>
        </Box>

        {[
          {
            q: 'What makes ManaTuner different?',
            a: 'ManaTuner combines hypergeometric draw calculations, Monte Carlo mulligan simulation (10,000 hands, configurable up to 50k), and Bellman equation for heuristic-score keep/mulligan thresholds across 4 deck archetypes.',
          },
          {
            q: 'What do Best Case and Realistic mean in Castability?',
            a: 'Mana estimates is the default mode. Within it, Perfect drops conditions on enough lands while Realistic includes land-draw uncertainty; selected ramp and removal assumptions apply. Exact goldfish potential is a separate supported model with foresight, no removal and full ramp survival. Neither mode includes mulligans or drawing the target spell.',
          },
          {
            q: "Why is my castability below 90% even when I follow Karsten's recommendations?",
            a: 'Castability measures mana availability from random opening hands and draws through the target turn, without mulligans and assuming the target spell is available. It is not conditioned on your specific hand. Karsten’s published targets condition on enough lands after a specified London mulligan policy and target 89% plus mana value (91% for a two-mana spell). These are different events; see Mathematics for the model limits.',
          },
          {
            q: 'Can I export or share my analysis?',
            a: 'Yes! The Blueprint tab lets you export a saved analysis snapshot as PNG, PDF, JSON or CSV. It does not reproduce interactive Castability settings; shared links carry deck, name and tab only.',
          },
          {
            q: 'Is my deck data saved anywhere?',
            a: 'Calculations and saved analyses stay in your browser. Card lookups send card names or identifiers to Scryfall; images and fonts use external services. See the privacy policy for details.',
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
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            Ready to Analyze?
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.9, mt: 0.5 }}>
            Find out if your manabase can support your game plan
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
          Go to Analyzer
        </Button>
      </Paper>
    </Container>
  )
}
