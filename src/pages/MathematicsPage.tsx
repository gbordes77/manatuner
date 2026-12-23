import {
  KARSTEN_REFERENCE_TABLE,
  KARSTEN_REFERENCE_URL,
  KARSTEN_UU_REFERENCE,
  KARSTEN_REFERENCE_SCOPE,
  KARSTEN_MULLIGAN_POLICY,
} from '../data/karstenReference'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import CalculateIcon from '@mui/icons-material/Calculate'
import CasinoIcon from '@mui/icons-material/Casino'
import CompareArrowsIcon from '@mui/icons-material/CompareArrows'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import FunctionsIcon from '@mui/icons-material/Functions'
import ScienceIcon from '@mui/icons-material/Science'
import TimelineIcon from '@mui/icons-material/Timeline'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import {
  Alert,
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
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import React from 'react'
import { T, useI18n, useLocalizedNavigate, V } from '../i18n'
import { AnimatedContainer } from '../components/common/AnimatedContainer'
import { SEO } from '../components/common/SEO'

const MathematicsPage: React.FC = () => {
  const { t, href } = useI18n()

  const navigate = useLocalizedNavigate()

  return (
    <Container maxWidth="lg" sx={{ py: 4, position: 'relative' }}>
      <SEO
        title={t('MTG Manabase Math — Hypergeometric, Karsten, Bellman | ManaTuner')}
        description={t(
          'Understand default mana estimates, supported exact goldfish potential, saved comparisons and opening-hand simulation, with formulas and research references.'
        )}
        path="/mathematics"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: t('The Mathematics Behind MTG Mana Base Optimization'),
          description: t(
            "Hypergeometric distribution, Monte Carlo simulation, and the Bellman equation applied to Magic: The Gathering mana base analysis — based on Frank Karsten's research."
          ),
          image: 'https://www.manatuner.app/og-manatuner.jpg',
          datePublished: '2025-10-01',
          dateModified: '2026-04-13',
          author: {
            '@type': 'Person',
            name: 'Guillaume Bordes',
            url: 'https://github.com/gbordes77',
            sameAs: ['https://github.com/gbordes77'],
          },
          publisher: {
            '@type': 'Organization',
            name: 'ManaTuner',
            url: 'https://www.manatuner.app',
            logo: {
              '@type': 'ImageObject',
              url: 'https://www.manatuner.app/favicon.svg',
            },
          },
          mainEntityOfPage: 'https://www.manatuner.app' + href('/mathematics'),
          citation: [
            {
              '@type': 'ScholarlyArticle',
              // i18n-ignore: original title of the article
              name: 'How Many Sources Do You Need to Consistently Cast Your Spells?',
              author: 'Frank Karsten',
              datePublished: '2022',
              publisher: 'ChannelFireball',
              url: 'https://strategy.channelfireball.com/all-strategy/mtg/channelmagic-articles/how-many-lands-do-you-need-to-consistently-hit-your-land-drops/',
            },
          ],
          about: [
            { '@type': 'Thing', name: t('Hypergeometric distribution') },
            { '@type': 'Thing', name: t('Monte Carlo simulation') },
            { '@type': 'Thing', name: t('Bellman equation') },
            { '@type': 'Thing', name: t('Magic: The Gathering manabase') },
          ],
          keywords: t(
            'mtg mana calculator, hypergeometric distribution, Frank Karsten, Monte Carlo simulation, Bellman equation, mana base probability'
          ),
        }}
      />

      {/* ================================================================
          SECTION 1 — Hero: Start with the PROBLEM, not the math
          ================================================================ */}
      <Alert severity="info" sx={{ mb: 3 }}>
        {t(
          'Castability opens in Mana estimates by default. Exact goldfish potential is a separate mode with a restricted model. Both exclude mulligans and the chance of drawing the target spell; neither is conditioned on a hand you entered. Saved comparisons use their own fixed lands-only snapshot, described below.'
        )}
      </Alert>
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
            {t('The Mathematics Behind ManaTuner')}
          </Typography>
          <Typography variant="h5" color="text.secondary" sx={{ maxWidth: 700, mx: 'auto', mb: 3 }}>
            {t(
              "Casting your spells on curve isn't luck — it's probability. ManaTuner uses rigorous math to estimate what your mana base can deliver."
            )}
          </Typography>

          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Chip
              icon={<FunctionsIcon />}
              label={t('Exact Draw Probabilities')}
              sx={{
                bgcolor: '#e3f2fd',
                '& .MuiTypography-root': { color: 'inherit' },
                color: '#1565c0',
                fontWeight: 600,
              }}
            />
            <Chip
              icon={<CasinoIcon />}
              label={t('10,000 Simulations')}
              sx={{
                bgcolor: '#f3e5f5',
                '& .MuiTypography-root': { color: 'inherit' },
                color: '#7b1fa2',
                fontWeight: 600,
              }}
            />
            <Chip
              icon={<TrendingUpIcon />}
              label={t('Pro-Level Research')}
              sx={{
                bgcolor: '#fff3e0',
                '& .MuiTypography-root': { color: 'inherit' },
                color: '#a83b00',
                fontWeight: 600,
              }}
            />
          </Box>
        </Box>
      </AnimatedContainer>

      {/* ================================================================
          SECTION 2 — The Two Questions every deckbuilder faces
          ================================================================ */}
      <Box sx={{ mb: 6 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <AnimatedContainer animation="fadeInUp" delay={0}>
              <Paper
                sx={{
                  p: 3,
                  borderRadius: 3,
                  height: '100%',
                  border: '2px solid #1976d2',
                  bgcolor: 'rgba(25, 118, 210, 0.04)',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                  <FunctionsIcon sx={{ color: '#0d47a1', fontSize: 32 }} />
                  <Typography
                    variant="h6"
                    fontWeight={700}
                    sx={{
                      color: (theme) => (theme.palette.mode === 'dark' ? '#90caf9' : '#0d47a1'),
                    }}
                  >
                    {t('How Many Lands?')}
                  </Typography>
                </Box>
                <Typography variant="body1" paragraph>
                  {t(
                    'Land count changes your chance of hitting land drops on curve. No land count guarantees the right draws every game.'
                  )}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <T>
                    <strong>ManaTuner calculates</strong> an estimate of having enough mana each
                    turn, based on your curve.
                  </T>
                </Typography>
              </Paper>
            </AnimatedContainer>
          </Grid>
          <Grid item xs={12} md={6}>
            <AnimatedContainer animation="fadeInUp" delay={0.1}>
              <Paper
                sx={{
                  p: 3,
                  borderRadius: 3,
                  height: '100%',
                  border: '2px solid #4caf50',
                  bgcolor: 'rgba(76, 175, 80, 0.04)',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                  <TrendingUpIcon sx={{ color: '#1b5e20', fontSize: 32 }} />
                  <Typography
                    variant="h6"
                    fontWeight={700}
                    sx={{
                      color: (theme) => (theme.palette.mode === 'dark' ? '#a5d6a7' : '#1b5e20'),
                    }}
                  >
                    {t('How Many Sources per Color?')}
                  </Typography>
                </Box>
                <Typography variant="body1" paragraph>
                  <T>
                    Having enough lands is only half the puzzle. You need the <em>right colors</em>{' '}
                    at the right time. <V>{t(KARSTEN_UU_REFERENCE)}</V>
                  </T>
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <T>
                    <strong>ManaTuner tells you</strong> source-count guidelines for each color your
                    deck needs under the published assumptions.
                  </T>
                </Typography>
              </Paper>
            </AnimatedContainer>
          </Grid>
        </Grid>
      </Box>

      <Alert severity="warning" sx={{ mb: 4 }}>
        {t(
          'Exact hypergeometric draws do not make every casting estimate exact. Mana estimates pay every colored symbol with a different land and approximate conditional lands and ramp; exact mode refuses unsupported cases or those exceeding its calculation budget. Hand scores describe opening hands, not win rate.'
        )}
      </Alert>
      {/* ================================================================
          SECTION 3 — Three Engines, Three Questions
          The best section from the old page, kept and promoted
          ================================================================ */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}
          >
            {t('How It Works')}
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            <CompareArrowsIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            {t('Three Engines, Three Questions')}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ maxWidth: 700, mx: 'auto', mt: 1 }}
          >
            {t(
              'ManaTuner uses three mathematical models. Each answers a different question about your deck.'
            )}
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {[
            {
              tab: t('Castability Tab'),
              engine: t('Estimates or supported exact goldfish'),
              icon: <FunctionsIcon sx={{ fontSize: 32 }} />,
              question: t('Can I cast this spell on curve?'),
              detail: t(
                'Mana estimates approximate mana availability. Exact goldfish potential checks whether at least one legal sequence exists within its supported model, with foresight of the drawn history. Both assume the target spell is available.'
              ),
              color: '#0d47a1',
              bgColor: '#e3f2fd',
              example: t(
                'Compare the same spell, target turn and settings before interpreting a change.'
              ),
            },
            {
              tab: t('Recommendations'),
              engine: t("Frank Karsten's Research"),
              icon: <TrendingUpIcon sx={{ fontSize: 32 }} />,
              question: t('How many sources do I need?'),
              detail: t(
                "Based on Frank Karsten's published simulations: targets are conditional on enough lands after London mulligans, at 89 + mana value percent (90–96% for published turns). These are deckbuilding guidelines."
              ),
              color: '#1b5e20',
              bgColor: '#e8f5e9',
              example: t('For a two-mana spell, the published conditional target is 91%.'),
            },
            {
              tab: t('Mulligan Tab'),
              engine: t('Monte Carlo simulation'),
              icon: <CasinoIcon sx={{ fontSize: 32 }} />,
              question: t('What do my opening hands look like?'),
              detail: t(
                '10,000 random seven-card hands from your main deck by default, sorted by land count and by a first-turns score for the selected archetype. The score is not a win probability.'
              ),
              color: '#9c27b0',
              bgColor: '#f3e5f5',
              example: t(
                'A 60-card deck with 24 lands draws two to four lands in about 77% of its opening hands.'
              ),
            },
          ].map((item, index) => (
            <Grid item xs={12} md={4} key={index}>
              <AnimatedContainer animation="fadeInUp" delay={index * 0.1}>
                <Card
                  sx={{
                    height: '100%',
                    borderRadius: 3,
                    border: '2px solid',
                    borderColor: item.color,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          bgcolor: item.bgColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: item.color,
                        }}
                      >
                        {item.icon}
                      </Box>
                      <Box>
                        <Chip
                          label={item.tab}
                          size="small"
                          sx={{ fontWeight: 700, bgcolor: item.bgColor, color: item.color }}
                        />
                        <Typography variant="caption" display="block" color="text.secondary">
                          {item.engine}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                      {t('"{question}"', { question: item.question })}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      paragraph
                      sx={{ flexGrow: 1 }}
                    >
                      {item.detail}
                    </Typography>
                    <Paper sx={{ p: 1.5, bgcolor: item.bgColor, borderRadius: 2 }}>
                      <Typography variant="caption" fontWeight={600} color={item.color}>
                        {item.example}
                      </Typography>
                    </Paper>
                  </CardContent>
                </Card>
              </AnimatedContainer>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* ================================================================
          SECTION 4 — The FAQ everyone has (promoted from yellow callout)
          ================================================================ */}
      <Paper
        sx={{
          p: 4,
          mb: 6,
          borderRadius: 3,
          bgcolor: '#fff8e1',
          color: '#263238',
          '& .MuiTypography-root': { color: 'inherit' },
          border: '2px solid #ffc107',
        }}
      >
        <Typography variant="h5" fontWeight={700} color="#a83b00" gutterBottom>
          {t('Why do castability estimates differ from Karsten targets?')}
        </Typography>
        <Typography variant="body1" paragraph>
          {t('The calculation and the reference table measure different events:')}
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 2,
                bgcolor: 'rgba(255,255,255,0.7)',
                color: '#263238',
                '& .MuiTypography-root': { color: 'inherit' },
              }}
            >
              <Typography
                variant="subtitle2"
                fontWeight={700}
                sx={{ color: (theme) => (theme.palette.mode === 'dark' ? '#90caf9' : '#0d47a1') }}
                gutterBottom
              >
                {t('Mana estimates: mana available without mulligans')}
              </Typography>
              <Typography variant="body2">
                {t(
                  'This estimates mana availability from the opening hand and draws through the target turn. It assumes the spell is available and applies no mulligan policy. All colored symbols are paid at once, each by a different land. Conditional lands and acceleration are approximated.'
                )}
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper
              sx={{
                p: 2.5,
                borderRadius: 2,
                bgcolor: 'rgba(255,255,255,0.7)',
                color: '#263238',
                '& .MuiTypography-root': { color: 'inherit' },
              }}
            >
              <Typography
                variant="subtitle2"
                fontWeight={700}
                sx={{ color: (theme) => (theme.palette.mode === 'dark' ? '#a5d6a7' : '#1b5e20') }}
                gutterBottom
              >
                {t('Karsten: conditional color consistency')}
              </Typography>
              <Typography variant="body2">
                {t(
                  'The published model applies a specified London mulligan policy and conditions on drawing enough lands. Its target is 89% plus the mana value in percentage points (91% for a two-mana spell). This is a different probability.'
                )}
              </Typography>
            </Paper>
          </Grid>
        </Grid>
        <Typography
          variant="body2"
          sx={{ mt: 2, fontWeight: 600, color: '#a83b00', textAlign: 'center' }}
        >
          {t(
            'A conditional source target cannot be compared directly with unconditional castability.'
          )}
        </Typography>
      </Paper>

      {/* ================================================================
          SECTION 5 — Estimate, Exact and saved snapshot contracts
          ================================================================ */}
      <Box id="probabilities" sx={{ mb: 6, scrollMarginTop: '80px' }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}
          >
            {t('Castability Tab')}
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            {t('Two Ways to Read Your Odds')}
          </Typography>
        </Box>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, borderRadius: 3, height: '100%', border: '2px solid #4caf50' }}>
              <Typography
                variant="h6"
                fontWeight={700}
                gutterBottom
                sx={{ color: (theme) => (theme.palette.mode === 'dark' ? '#a5d6a7' : '#1b5e20') }}
              >
                {t('Mana estimates (default)')}
              </Typography>
              <Typography variant="body2" paragraph>
                <T>
                  <strong>Event:</strong> estimated mana availability from random opening hands and
                  draws through the target turn, assuming the spell is already available.
                </T>
              </Typography>
              <Typography variant="body2" paragraph>
                {t(
                  'Realistic includes land-draw uncertainty. Best case conditions on having enough lands. Colored and hybrid symbols are paid together by distinct lands. Conditional lands and ramp are approximated using the selected ramp and removal settings. Each land is read from its own rules text, and a search land makes any color of the lands it can find in your deck. Lands whose mana depends on the rest of the game are named under “How this is calculated”.'
                )}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t(
                  'These are two views within Estimate mode, not the choice between Estimate and Exact. Neither evaluates your specific observed hand or includes mulligans.'
                )}
              </Typography>
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, borderRadius: 3, height: '100%', border: '2px solid #2196f3' }}>
              <Typography
                variant="h6"
                fontWeight={700}
                gutterBottom
                sx={{ color: (theme) => (theme.palette.mode === 'dark' ? '#90caf9' : '#0d47a1') }}
              >
                {t('Exact goldfish potential (supported cases)')}
              </Typography>
              <Typography variant="body2" paragraph>
                <T>
                  <strong>Event:</strong> at least one legal mana sequence can pay the cost by the
                  target turn under the represented resource model. Choices can use the full drawn
                  history, so this is an upper bound for play without foresight.
                </T>
              </Typography>
              <Typography variant="body2" paragraph>
                {t(
                  'This mode uses 0% removal and 100% ramp survival, regardless of Estimate settings. It excludes mulligans and drawing the target spell. Unsupported mechanics or a calculation exceeding the budget produce no percentage, not 0%.'
                )}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <T>
                  <Link href={href('/analyzer?sample=exact')}>
                    Try the basic-land exact example
                  </Link>
                  : 24 Plains and 36 Savannah Lions. This is a synthetic test fixture, not a legal
                  tournament decklist.
                </T>
              </Typography>
            </Paper>
          </Grid>

          <Grid item xs={12}>
            <Paper
              sx={{
                p: 3,
                borderRadius: 3,
                bgcolor: '#e8f5e9',
                color: '#263238',
                '& .MuiTypography-root': { color: 'inherit' },
              }}
            >
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                {t('Saved results and three ways to compare')}
              </Typography>
              <Typography variant="body2">
                {t(
                  'Saved per-spell probabilities use physical-v1 lands-only potential, on the play, with no mulligans or ramp and X=2. They exclude drawing the target spell and refuse unsupported mechanics. They do not reproduce the interactive Castability settings. Compare only calculated rows under this shared contract; unavailable values are not zero. The Health Score is the average chance that lands pay for a spell on its turn, before ramp. Mulligan describes opening hands instead.'
                )}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {t(
                  'Estimated (joint-lands-v1) is the calculation of the Castability list, lands only: among 6 + T cards, every colored symbol is paid at once by a different land, and lands that enter tapped count as tapped. It opens first. Exact asks whether some land sequence can pay with foresight and refuses more decks. Tempo (tempo-v1) samples ordered draws and checks whether any legal sequence pays on T. Only a separate event requiring the spell in hand could describe drawing and paying for it. None predicts wins.'
                )}
              </Typography>
              <details style={{ marginTop: 12 }}>
                <summary>{t('Check the calculation and its limits')}</summary>
                <p>
                  {t(
                    'Burn with 20 Mountains in 60 cards has 1 − [C(40,8) + 20 C(40,7)] / C(60,8) = 82.421159% for RR on turn two. In Dimir a fourth land drawn on turn four may be a tapped Reef. In Rakdos, Haunted Ridge cannot pay for Thoughtseize on turn one. With two partners in Commander, draw from 98, excluding both partners. Compare evaluates common library spells only, without multiplayer interactions.'
                  )}
                </p>
                <p>
                  {t(
                    'Use the same payment and turn on each side. T is the printed payment value, minimum one. The estimate and Tempo allow different verified sizes up to 250. Tempo stops at turn eight. Exact requires equal sizes. All exclude ramp and mulligans. Tempo can also draw on turn one. Shock and pain costs assume sufficient life.'
                  )}
                </p>
                <p>
                  {t(
                    'Tempo pairs partial shuffles using Mulberry32 and the same random ranks. Each land pays once. Land drops respect draw order, entry and permanent face choices with knowledge through T. For 2,000 or 10,000 pairs, subtract the A-only success rate from the B-only rate. Each discordant tail uses n · KL(observed ∥ candidate) ≤ ln(80) for its binomial interval. Combine opposite endpoints and show the larger distance from the estimate. The 95% bound concerns one comparison, excluding model errors and multiple testing. Marginal bounds use ln(40). Reuse the same seed, data and version for replay.'
                  )}
                </p>
              </details>
              <Typography variant="body2">
                {t('Check the Land Glossary for entry conditions and exclusions.')}
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* ================================================================
          SECTION 6 — Deep Dive (for David and advanced players)
          All accordions collapsed by default — opt-in depth
          ================================================================ */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}
          >
            {t('For the Curious')}
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            <ScienceIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            {t('The Math Under the Hood')}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ maxWidth: 600, mx: 'auto', mt: 1 }}
          >
            {t(
              "You don't need to understand any of this to use ManaTuner — but if you're curious, here's exactly how it works."
            )}
          </Typography>
        </Box>

        {/* Hypergeometric */}
        <Accordion
          sx={{
            borderRadius: '12px !important',
            mb: 2,
            '&:before': { display: 'none' },
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            border: '2px solid #e3f2fd',
          }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  bgcolor: '#e3f2fd',
                  '& .MuiTypography-root': { color: 'inherit' },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0d47a1',
                }}
              >
                <FunctionsIcon />
              </Box>
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  {t('Hypergeometric Distribution')}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {t('The core formula behind castability')}
                </Typography>
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              {t(
                'Imagine a bag with 60 marbles: 14 red and 46 other colors. You grab 7 at random. What are the odds you got at least one red? That\'s what the hypergeometric distribution calculates — except the "marbles" are your cards and the "red" ones are your mana sources.'
              )}
            </Typography>

            <Paper
              sx={{
                p: 3,
                my: 3,
                borderRadius: 2,
                bgcolor: '#e3f2fd',
                color: '#263238',
                '& .MuiTypography-root': { color: 'inherit' },
                textAlign: 'center',
              }}
            >
              <Typography variant="overline" color="#1565c0" fontWeight={700}>
                {t('The Formula')}
              </Typography>
              <Typography
                variant="h5"
                sx={{ fontFamily: 'monospace', color: '#1565c0', fontWeight: 700 }}
              >
                P(X = k) = C(K,k) × C(N-K,n-k) / C(N,n)
              </Typography>
            </Paper>

            <Grid container spacing={2} sx={{ mb: 2 }}>
              {[
                { var: 'N', desc: t('Cards in deck (60)'), example: '60' },
                { var: 'K', desc: t('Mana sources you have'), example: t('14 red sources') },
                { var: 'n', desc: t("Cards you've seen"), example: t('7 (opening hand)') },
                { var: 'k', desc: t('Sources you need'), example: t('1 red source') },
              ].map((item, i) => (
                <Grid item xs={6} md={3} key={i}>
                  <Paper sx={{ p: 2, textAlign: 'center', borderRadius: 2 }}>
                    <Typography
                      variant="h4"
                      fontWeight={800}
                      color="primary"
                      sx={{ fontFamily: 'monospace' }}
                    >
                      {item.var}
                    </Typography>
                    <Typography variant="caption" display="block">
                      {item.desc}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" fontStyle="italic">
                      {item.example}
                    </Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            <Paper
              sx={{
                p: 2,
                bgcolor: '#e8f5e9',
                color: '#263238',
                '& .MuiTypography-root': { color: 'inherit' },
                borderRadius: 2,
              }}
            >
              <Typography variant="body2" fontWeight={600} color="#2e7d32">
                <T>
                  <strong>Concrete example:</strong> 14 red sources in a 60-card deck, opening hand
                  of 7 cards. Probability of at least 1 red source = <strong>86.1%</strong>. That
                  means roughly 1 in 7 opening hands contain no red source. This draw event differs
                  from Karsten’s conditional casting target with its stated mulligan policy.
                </T>
              </Typography>
            </Paper>
          </AccordionDetails>
        </Accordion>

        {/* Monte Carlo */}
        <Accordion
          sx={{
            borderRadius: '12px !important',
            mb: 2,
            '&:before': { display: 'none' },
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            border: '2px solid #f3e5f5',
          }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  bgcolor: '#f3e5f5',
                  '& .MuiTypography-root': { color: 'inherit' },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#9c27b0',
                }}
              >
                <CasinoIcon />
              </Box>
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  {t('Monte Carlo Simulation')}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {t('10,000 samples per kept-hand size')}
                </Typography>
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              {t(
                'The simulator shuffles the main deck and draws 10,000 opening hands by default. It counts their lands and scores their first turns. This is not a simulation of complete games or win rate.'
              )}
            </Typography>

            <Grid container spacing={2} sx={{ my: 2 }}>
              {[
                {
                  step: '1',
                  title: t('Shuffle'),
                  text: t(
                    'Your main-deck cards are randomly shuffled using an unbiased algorithm (Fisher-Yates)'
                  ),
                },
                {
                  step: '2',
                  title: t('Draw'),
                  text: t('Seven cards are drawn, as at the start of a game.'),
                },
                {
                  step: '3',
                  title: t('Describe'),
                  text: t(
                    'Count the lands, then score mana use, curve, colors and early plays for your archetype.'
                  ),
                },
              ].map((item, i) => (
                <Grid item xs={12} md={4} key={i}>
                  <Paper
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      border: '2px solid #f3e5f5',
                      height: '100%',
                    }}
                  >
                    <Typography
                      variant="h4"
                      fontWeight={800}
                      color="#9c27b0"
                      sx={{ fontFamily: 'monospace', mb: 0.5 }}
                    >
                      {item.step}
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                      {item.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {item.text}
                    </Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            <Paper
              sx={{
                p: 2,
                bgcolor: '#f3e5f5',
                color: '#263238',
                '& .MuiTypography-root': { color: 'inherit' },
                borderRadius: 2,
              }}
            >
              <Typography variant="body2" fontWeight={600} color="#7b1fa2">
                <T>
                  <strong>Why both?</strong> The hypergeometric formula gives exact draw
                  probabilities under sampling without replacement. Monte Carlo can check simple
                  draw events against those answers. Hand scores additionally depend on the scoring
                  model and sampling uncertainty; this does not establish the accuracy of every
                  castability estimate.
                </T>
              </Typography>
            </Paper>
          </AccordionDetails>
        </Accordion>

        {/* Frank Karsten */}
        <Accordion
          sx={{
            borderRadius: '12px !important',
            mb: 2,
            '&:before': { display: 'none' },
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            border: '2px solid #e8f5e9',
          }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  bgcolor: '#e8f5e9',
                  '& .MuiTypography-root': { color: 'inherit' },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#1b5e20',
                }}
              >
                <TrendingUpIcon />
              </Box>
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  {t("Frank Karsten's Research")}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {t('The gold standard for mana base construction')}
                </Typography>
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              <T>
                Frank Karsten is a <strong>Magic Pro Tour Hall of Famer</strong> and PhD
                mathematician. His{' '}
                <Link
                  href={KARSTEN_REFERENCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ fontWeight: 600 }}
                >
                  2022 research
                </Link>{' '}
                provides this reference for 60 cards with 25 lands.{' '}
                <V>{t(KARSTEN_REFERENCE_SCOPE)}</V>
              </T>
            </Typography>

            <TableContainer component={Paper} sx={{ my: 3, borderRadius: 2 }}>
              <Table>
                <TableHead>
                  <TableRow
                    sx={{
                      bgcolor: '#e8f5e9',
                      color: '#263238',
                      '& .MuiTypography-root': { color: 'inherit' },
                    }}
                  >
                    <TableCell>
                      <Typography fontWeight={700}>{t('Mana Cost')}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Typography fontWeight={700}>{t('Turn 1')}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Typography fontWeight={700}>{t('Turn 2')}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Typography fontWeight={700}>{t('Turn 3')}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Typography fontWeight={700}>{t('Turn 4')}</Typography>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {KARSTEN_REFERENCE_TABLE.map((row, i) => (
                    <TableRow key={i} sx={{ '&:hover': { bgcolor: '#f5f5f5' } }}>
                      <TableCell>{t(row.cost)}</TableCell>
                      <TableCell align="center">
                        <Chip label={row.t1} size="small" sx={{ fontWeight: 700 }} />
                      </TableCell>
                      <TableCell align="center">
                        <Chip label={row.t2} size="small" sx={{ fontWeight: 700 }} />
                      </TableCell>
                      <TableCell align="center">
                        <Chip label={row.t3} size="small" sx={{ fontWeight: 700 }} />
                      </TableCell>
                      <TableCell align="center">
                        <Chip label={row.t4} size="small" sx={{ fontWeight: 700 }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Typography variant="body2" color="text.secondary">
              <strong>{t('How to read this:')}</strong> {t(KARSTEN_UU_REFERENCE)}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {t(KARSTEN_MULLIGAN_POLICY)}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {t(
                'The table is a color-consistency reference, not a guarantee of land drops or a recommendation to remove a particular spell. ManaTuner’s default no-mulligan estimate answers a different question.'
              )}
            </Typography>
          </AccordionDetails>
        </Accordion>

        {/* Bellman Equation */}
        <Accordion
          sx={{
            borderRadius: '12px !important',
            mb: 2,
            '&:before': { display: 'none' },
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            border: '2px solid #fff3e0',
          }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  bgcolor: '#fff3e0',
                  '& .MuiTypography-root': { color: 'inherit' },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#a83b00',
                }}
              >
                <CalculateIcon />
              </Box>
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  {t('Bellman Equation (Mulligan Math)')}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {t('Why ManaTuner withdrew its keep thresholds')}
                </Typography>
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body1" paragraph>
              {t(
                'The hardest question in a game of Magic: "Is this hand good enough, or should I mulligan and risk getting a worse 6-card hand?" Bellman recursion answers it by comparing the value of keeping with the value of drawing again. The method is sound. The answer is only as good as the values it compares.'
              )}
            </Typography>
            <Typography variant="body1" paragraph>
              {t(
                'ManaTuner used a score of the first turns as that value. A six-card hand is the best six out of seven, so it often scored higher than seven random cards, and the lost card cost nothing. The resulting threshold rejected about half of all seven-card hands.'
              )}
            </Typography>

            <Paper
              sx={{
                p: 3,
                my: 3,
                borderRadius: 2,
                bgcolor: '#fff3e0',
                color: '#263238',
                '& .MuiTypography-root': { color: 'inherit' },
                textAlign: 'center',
              }}
            >
              <Typography variant="overline" color="#a83b00" fontWeight={700}>
                {t('The Logic')}
              </Typography>
              <Typography
                variant="h6"
                sx={{ fontFamily: 'monospace', color: '#a83b00', fontWeight: 700 }}
              >
                {t('Keep if value of this hand > value of drawing again')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {t(
                  'London mulligan: draw seven again, then put one card on the bottom for each mulligan taken. A free multiplayer mulligan costs no card.'
                )}
              </Typography>
            </Paper>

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
                <T>
                  <strong>In practice:</strong> the thresholds were withdrawn on 23 December 2026.
                  They will return only with a cost for the lost card measured on real games. Until
                  then the Mulligan tab describes hands and leaves the decision to you.
                </T>
              </Typography>
            </Paper>
          </AccordionDetails>
        </Accordion>
      </Box>

      {/* ================================================================
          SECTION 7 — Practical cheat sheet
          ================================================================ */}
      <Box sx={{ mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}
          >
            {t('Quick Reference')}
          </Typography>
          <Typography variant="h4" component="h2" fontWeight={700} color="text.primary">
            {t('Rules of Thumb')}
          </Typography>
        </Box>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', borderRadius: 3, border: '2px solid #1976d2' }}>
              <CardContent sx={{ p: 3 }}>
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{ color: (theme) => (theme.palette.mode === 'dark' ? '#90caf9' : '#0d47a1') }}
                  gutterBottom
                >
                  <TimelineIcon sx={{ mr: 1, verticalAlign: 'middle', fontSize: 20 }} />
                  {t('Land Count by Archetype')}
                </Typography>
                <Typography variant="body2" paragraph>
                  {t('How many lands you need depends on your average mana cost and game plan:')}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip
                    label={t('Aggro: 18-22')}
                    size="small"
                    sx={{ bgcolor: '#ffebee', color: '#c62828', fontWeight: 600 }}
                  />
                  <Chip
                    label={t('Midrange: 22-26')}
                    size="small"
                    sx={{
                      bgcolor: '#fff3e0',
                      '& .MuiTypography-root': { color: 'inherit' },
                      color: '#a83b00',
                      fontWeight: 600,
                    }}
                  />
                  <Chip
                    label={t('Control: 26-28')}
                    size="small"
                    sx={{
                      bgcolor: '#e3f2fd',
                      '& .MuiTypography-root': { color: 'inherit' },
                      color: '#1565c0',
                      fontWeight: 600,
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', borderRadius: 3, border: '2px solid #9c27b0' }}>
              <CardContent sx={{ p: 3 }}>
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{ color: (theme) => (theme.palette.mode === 'dark' ? '#ce93d8' : '#9c27b0') }}
                  gutterBottom
                >
                  <FunctionsIcon sx={{ mr: 1, verticalAlign: 'middle', fontSize: 20 }} />
                  {t('Color Sources Needed')}
                </Typography>
                <Typography variant="body2" paragraph>
                  {t("Published 60-card targets under Karsten's conditional model:")}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip
                    label={t('1 pip on T1: 14')}
                    size="small"
                    sx={{
                      bgcolor: '#f3e5f5',
                      color: '#263238',
                      '& .MuiTypography-root': { color: 'inherit' },
                      fontWeight: 600,
                    }}
                  />
                  <Chip
                    label={t('2 pips on T2: 21')}
                    size="small"
                    sx={{
                      bgcolor: '#f3e5f5',
                      color: '#263238',
                      '& .MuiTypography-root': { color: 'inherit' },
                      fontWeight: 600,
                    }}
                  />
                  <Chip
                    label={t('3 pips on T3: 23')}
                    size="small"
                    sx={{
                      bgcolor: '#f3e5f5',
                      color: '#263238',
                      '& .MuiTypography-root': { color: 'inherit' },
                      fontWeight: 600,
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* ================================================================
          Cross-links + CTA
          ================================================================ */}
      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mb: 4, flexWrap: 'wrap' }}>
        <Button variant="outlined" onClick={() => navigate('/guide')} sx={{ borderRadius: 3 }}>
          {t('Read the User Guide')}
        </Button>
        <Button
          variant="outlined"
          onClick={() => navigate('/land-glossary')}
          sx={{ borderRadius: 3 }}
        >
          {t('Land Type Glossary')}
        </Button>
      </Box>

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
            {t('Ready to Fix Your Mana?')}
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.9, mt: 0.5 }}>
            {t('Paste your decklist and get instant analysis backed by real math.')}
          </Typography>
        </Box>
        <Button
          variant="contained"
          size="large"
          onClick={() => navigate('/analyzer')}
          endIcon={<ArrowForwardIcon />}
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
          {t('Analyze Your Deck')}
        </Button>
      </Paper>
    </Container>
  )
}

export default MathematicsPage
