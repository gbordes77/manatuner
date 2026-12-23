import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import TerrainIcon from '@mui/icons-material/Terrain'
import TrophyIcon from '@mui/icons-material/EmojiEvents'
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
  useMediaQuery,
  useTheme,
} from '@mui/material'
import React from 'react'
import { msg, T, useI18n, useLocalizedNavigate } from '../i18n'
import { AnimatedContainer } from '../components/common/AnimatedContainer'
import { SEO } from '../components/common/SEO'

interface LandCategory {
  rank: number
  name: string
  description: string
  whyPowerful: string
  examples: string[]
  etbTapped: string
  colorFix: string
  downside: string
}

const LAND_CATEGORIES: LandCategory[] = [
  {
    rank: 1,
    name: msg('Original Dual Land'),
    description: msg(
      'The original Alpha/Beta dual lands with two basic land types and no drawback.'
    ),
    whyPowerful: msg(
      "The absolute best lands ever printed. They produce 2 colors, always enter untapped, have basic land types (fetchable!), and have ZERO downside. Reserved List means they'll never be reprinted, making them the gold standard all other duals are measured against."
    ),
    examples: [
      msg('Underground Sea'),
      msg('Tropical Island'),
      msg('Volcanic Island'),
      msg('Tundra'),
      msg('Bayou'),
      msg('Savannah'),
      msg('Scrubland'),
      msg('Badlands'),
      msg('Taiga'),
      msg('Plateau'),
    ],
    etbTapped: msg('No'),
    colorFix: msg('2 colors'),
    downside: msg('None (only price and Reserved List)'),
  },
  {
    rank: 2,
    name: msg('Fetchland'),
    description: msg('Lands that sacrifice to search your library for another land.'),
    whyPowerful: msg(
      'The most versatile lands in Magic. They thin your deck (improving draw quality), shuffle away bad cards, trigger landfall multiple times, and most importantly can find Shocklands or Original Duals giving you access to any color combination.'
    ),
    examples: [
      msg('Scalding Tarn'),
      msg('Flooded Strand'),
      msg('Polluted Delta'),
      msg('Misty Rainforest'),
      msg('Arid Mesa'),
    ],
    etbTapped: msg('No (but fetched land might be)'),
    colorFix: msg('Any 2 colors (via fetchable duals)'),
    downside: msg('1 life + fetched land cost'),
  },
  {
    rank: 3,
    name: msg('Rainbow Land'),
    description: msg('Lands that produce any color of mana.'),
    whyPowerful: msg(
      'Access to all five colors comes with card-specific costs and restrictions. Some enter tapped, some cost life, and some have limited uses; check the individual card before planning an early turn.'
    ),
    examples: [
      msg('Mana Confluence'),
      msg('City of Brass'),
      msg('Gemstone Mine'),
      msg('Grand Coliseum'),
    ],
    etbTapped: msg('Varies by card'),
    colorFix: msg('All 5 colors'),
    downside: msg('1 life per tap (or limited uses)'),
  },
  {
    rank: 4,
    name: msg('Shockland'),
    description: msg('Dual lands with basic land types that can enter untapped for 2 life.'),
    whyPowerful: msg(
      'The backbone of competitive Modern/Pioneer manabases. They have basic land types (fetchable!), provide 2 colors, and you choose whether to pay life for tempo or enter tapped when life matters more.'
    ),
    examples: [
      msg('Sacred Foundry'),
      msg('Hallowed Fountain'),
      msg('Steam Vents'),
      msg('Overgrown Tomb'),
      msg('Blood Crypt'),
    ],
    etbTapped: msg('Optional (pay 2 life for untapped)'),
    colorFix: msg('2 colors'),
    downside: msg('2 life if untapped'),
  },
  {
    rank: 5,
    name: msg('Horizon Land'),
    description: msg('Dual lands that can be sacrificed to draw a card.'),
    whyPowerful: msg(
      "Excellent in aggressive and low-curve decks. Early game they fix your mana, late game when you're flooded you can cash them in for a card. The card draw option makes them never truly dead."
    ),
    examples: [
      msg('Sunbaked Canyon'),
      msg('Fiery Islet'),
      msg('Silent Clearing'),
      msg('Waterlogged Grove'),
      msg('Nurturing Peatland'),
    ],
    etbTapped: msg('No'),
    colorFix: msg('2 colors'),
    downside: msg('1 life per colored mana + no long-term mana'),
  },
  {
    rank: 6,
    name: msg('Fastland'),
    description: msg('Dual lands that enter untapped if you control 2 or fewer other lands.'),
    whyPowerful: msg(
      'Useful for early plays: they enter untapped while you control two or fewer other lands. This depends on your battlefield, not the turn number; ramp or missed land drops can change the timing.'
    ),
    examples: [
      msg('Inspiring Vantage'),
      msg('Seachrome Coast'),
      msg('Blackcleave Cliffs'),
      msg('Copperline Gorge'),
      msg('Blooming Marsh'),
    ],
    etbTapped: msg('Only if you control 3+ lands'),
    colorFix: msg('2 colors'),
    downside: msg('Enters tapped in late game'),
  },
  {
    rank: 7,
    name: msg('Checkland'),
    description: msg(
      'Dual lands that enter untapped if you control a land with a basic land type.'
    ),
    whyPowerful: msg(
      "Great budget option and synergize perfectly with Shocklands (which have basic types). Reliable untapped mana once you've established your manabase."
    ),
    examples: [
      msg('Clifftop Retreat'),
      msg('Glacial Fortress'),
      msg('Dragonskull Summit'),
      msg('Rootbound Crag'),
      msg('Sunpetal Grove'),
    ],
    etbTapped: msg('Only if no basic land type in play'),
    colorFix: msg('2 colors'),
    downside: msg('Unreliable turn 1, needs setup'),
  },
  {
    rank: 8,
    name: msg('Painland'),
    description: msg('Dual lands that deal 1 damage when tapped for colored mana.'),
    whyPowerful: msg(
      "Always untapped, always available. The 1 life cost is minimal in most matchups, and you can tap for colorless when you don't need colored mana to save life."
    ),
    examples: [
      msg('Battlefield Forge'),
      msg('Caves of Koilos'),
      msg('Shivan Reef'),
      msg('Llanowar Wastes'),
      msg('Adarkar Wastes'),
    ],
    etbTapped: msg('No'),
    colorFix: msg('2 colors + colorless'),
    downside: msg('1 life per colored mana'),
  },
  {
    rank: 9,
    name: msg('Conditional Land'),
    description: msg('Lands with time-based or situational conditions for entering untapped.'),
    whyPowerful: msg(
      "Cards like Starting Town are excellent in aggressive decks - untapped turns 1-3 when it matters, and the 'downside' of entering tapped later rarely affects aggro strategies."
    ),
    examples: [
      msg('Starting Town'),
      msg('Fabled Passage'),
      msg('Port Town'),
      msg('Den of the Bugbear'),
    ],
    etbTapped: msg('Depends on condition (turn number, life total, etc.)'),
    colorFix: msg('Varies (often any color)'),
    downside: msg('Conditional, may enter tapped'),
  },
  {
    rank: 10,
    name: msg('Triome'),
    description: msg('Lands that produce 3 colors but always enter tapped.'),
    whyPowerful: msg(
      'Excellent color fixing for 3+ color decks. Having basic land types makes them fetchable. The cycling ability provides late-game utility.'
    ),
    examples: [
      msg("Raffine's Tower"),
      msg("Spara's Headquarters"),
      msg("Jetmir's Garden"),
      msg("Xander's Lounge"),
      msg("Ziatora's Proving Ground"),
    ],
    etbTapped: msg('Yes (always)'),
    colorFix: msg('3 colors'),
    downside: msg('Always tapped, slow'),
  },
  {
    rank: 11,
    name: msg('Utility Land'),
    description: msg('Lands with special abilities beyond mana production.'),
    whyPowerful: msg(
      "Provide unique effects that can't be replicated by spells. Cavern of Souls makes creatures uncounterable, Mutavault is a creature land, etc."
    ),
    examples: [
      msg('Cavern of Souls'),
      msg('Mutavault'),
      msg('Command Tower'),
      msg('Reflecting Pool'),
    ],
    etbTapped: msg('Usually no'),
    colorFix: msg('Varies'),
    downside: msg('Often limited color production'),
  },
  {
    rank: 12,
    name: msg('Basic Land'),
    description: msg('The fundamental lands of Magic: Plains, Island, Swamp, Mountain, Forest.'),
    whyPowerful: msg(
      'Immune to non-basic land hate (Blood Moon, Back to Basics). Always untapped, no life cost. Essential for fetch targets and checkland enablers.'
    ),
    examples: [msg('Plains'), msg('Island'), msg('Swamp'), msg('Mountain'), msg('Forest')],
    etbTapped: msg('No'),
    colorFix: msg('1 color only'),
    downside: msg('Single color, no flexibility'),
  },
]

const getRankColor = (rank: number): string => {
  if (rank === 1) return '#FFD700' // Gold
  if (rank === 2) return '#9e9e9e' // Silver
  if (rank === 3) return '#CD7F32' // Bronze
  if (rank <= 6) return '#1976d2' // Blue
  if (rank <= 9) return '#9c27b0' // Purple
  return '#607d8b' // Grey
}

const getRankGradient = (rank: number): string => {
  if (rank === 1) return 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
  if (rank === 2) return 'linear-gradient(135deg, #C0C0C0 0%, #9e9e9e 100%)'
  if (rank === 3) return 'linear-gradient(135deg, #CD7F32 0%, #8B4513 100%)'
  return `linear-gradient(135deg, ${getRankColor(rank)} 0%, ${getRankColor(rank)}dd 100%)`
}

export const LandGlossaryPage: React.FC = () => {
  const { t, href, lang } = useI18n()

  const theme = useTheme()
  const navigate = useLocalizedNavigate()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  const rankingFactors = [
    { title: t('Tempo'), desc: t('Does it enter untapped?'), icon: '⚡', color: '#f44336' },
    {
      title: t('Flexibility'),
      desc: t('How many colors? Fetchable?'),
      icon: '🎨',
      color: '#2196f3',
    },
    {
      title: t('Synergy'),
      desc: t('Basic land types? Enables others?'),
      icon: '🔗',
      color: '#4caf50',
    },
    { title: t('Downside'), desc: t('Life cost? Conditions?'), icon: '⚠️', color: '#ff9800' },
  ]

  const deckTips = [
    {
      type: t('Aggro'),
      desc: t('Prioritize untapped lands. Fetchlands, Fastlands, and Rainbow Lands.'),
      color: '#f44336',
    },
    {
      type: t('Midrange'),
      desc: t('Balance Fetchlands + Shocklands, add Checklands and basics.'),
      color: '#ff9800',
    },
    {
      type: t('Control'),
      desc: t('Can afford some taplands. Triomes become more playable.'),
      color: '#2196f3',
    },
  ]

  return (
    <Container maxWidth="lg" sx={{ py: 4, position: 'relative' }}>
      <SEO
        title={t('MTG Dual Lands Guide · Fetch, Shock, Fast & Check | ManaTuner')}
        description={t(
          'Compare MTG land types and see when each enters tapped. Check examples of fetchlands, shocklands, fastlands and checklands before changing your mana base.'
        )}
        path="/land-glossary"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: t('MTG Dual Land Types Ranked from Best to Worst'),
              description: t(
                'Complete ranking of all MTG dual land types: fetchlands, shocklands, fastlands, checklands, triomes, and more with explanations.'
              ),
              image: 'https://www.manatuner.app/og-manatuner.jpg',
              datePublished: '2025-10-01',
              dateModified: '2026-12-14',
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
              mainEntityOfPage: 'https://www.manatuner.app' + href('/land-glossary'),
            },
            {
              '@type': 'DefinedTermSet',
              '@id': 'https://www.manatuner.app/land-glossary#termset',
              name: t('MTG Dual Land Types'),
              url: 'https://www.manatuner.app' + href('/land-glossary'),
              hasDefinedTerm: LAND_CATEGORIES.map((cat) => ({
                '@type': 'DefinedTerm',
                name: t(cat.name),
                description: `${t(cat.description)} ${t(cat.whyPowerful)}`,
                url: `https://www.manatuner.app/land-glossary#${cat.name.toLowerCase().replace(/\s+/g, '-')}`,
                inDefinedTermSet: 'https://www.manatuner.app/land-glossary#termset',
              })),
            },
          ],
        }}
      />

      {/* Header */}
      <AnimatedContainer animation="fadeInUp">
        <Box sx={{ mb: 5 }}>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mb: 2 }}>
            {t('Back')}
          </Button>

          <Box sx={{ textAlign: 'center' }}>
            <Typography
              variant="h2"
              component="h1"
              className="mt-page-title"
              color="text.primary"
              gutterBottom
              sx={{
                fontWeight: 800,
                fontSize: { xs: '2rem', md: '3rem' },
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
              }}
            >
              <TerrainIcon sx={{ fontSize: { xs: 40, md: 56 }, color: '#1976d2' }} />
              {t('MTG Land Type Glossary')}
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 700, mx: 'auto' }}>
              <T>
                A dual land can count toward two colors but usually pays for one at a time. Compare
                when each land enters tapped, then{' '}
                <a href={href('/mana-sources')} style={{ color: 'inherit' }}>
                  test your colored sources
                </a>
                .
              </T>
            </Typography>
            <details style={{ maxWidth: 720, margin: '12px auto' }}>
              <summary>{t('What changes in Compare · Tempo?')}</summary>
              <T>
                A Restless Reef drawn on turn four enters tapped. Gloomlake Verge makes blue
                immediately and needs an Island or Swamp for black. Checklands inspect earlier
                types, fastlands want at most two other lands, slowlands at least two. Battle lands
                count two basics. A Pathway keeps one face. Shocks assume life is available. Triomes
                and surveil lands enter tapped and retain types. Deck manipulation and creature
                activations are excluded. Only verified cards qualify. Fetches, filters, bounce
                lands, Exotic Orchard, Command Tower and Reflecting Pool fall outside tempo-v1.
              </T>
            </details>
          </Box>
        </Box>
      </AnimatedContainer>

      {/* Ranking Factors */}
      <Paper
        sx={{
          p: 3,
          mb: 5,
          borderRadius: 3,
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
          <TrophyIcon sx={{ color: '#FFD700', fontSize: 28 }} />
          <Typography variant="h5" fontWeight={700}>
            {t('Why This Ranking?')}
          </Typography>
        </Box>
        <Grid container spacing={2}>
          {rankingFactors.map((factor, index) => (
            <Grid item xs={6} md={3} key={index}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  textAlign: 'center',
                  borderRadius: 2,
                  border: '2px solid',
                  borderColor: factor.color,
                  bgcolor: `${factor.color}08`,
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: `0 4px 12px ${factor.color}30`,
                  },
                }}
              >
                <Typography variant="h4" sx={{ mb: 0.5 }}>
                  {factor.icon}
                </Typography>
                <Typography variant="subtitle1" fontWeight={700} sx={{ color: factor.color }}>
                  {factor.title}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {factor.desc}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* Land Categories */}
      <Box sx={{ mb: 5 }}>
        <Grid container spacing={3}>
          {LAND_CATEGORIES.map((category, index) => (
            <Grid item xs={12} key={category.name}>
              <AnimatedContainer animation="fadeInUp" delay={index * 0.05}>
                <Card
                  id={category.name.toLowerCase().replace(/\s+/g, '-')}
                  sx={{
                    scrollMarginTop: 85,
                    borderRadius: 3,
                    overflow: 'hidden',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateX(8px)',
                      boxShadow: `0 8px 32px ${getRankColor(category.rank)}30`,
                    },
                  }}
                >
                  <Box
                    sx={{
                      height: 6,
                      background: getRankGradient(category.rank),
                    }}
                  />
                  <CardContent sx={{ p: 3 }}>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2,
                        mb: 2,
                        flexWrap: 'wrap',
                      }}
                    >
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          background: getRankGradient(category.rank),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: category.rank <= 3 ? '#000' : '#fff',
                          fontWeight: 800,
                          fontSize: '1.2rem',
                          boxShadow: `0 4px 12px ${getRankColor(category.rank)}40`,
                        }}
                      >
                        #{category.rank}
                      </Box>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="h5" fontWeight={700}>
                          {t(category.name)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {t(category.description)}
                        </Typography>
                      </Box>
                    </Box>

                    <Paper
                      sx={{
                        p: 2,
                        mb: 2,
                        borderRadius: 2,
                        bgcolor: `${getRankColor(category.rank)}10`,
                        borderLeft: `4px solid ${getRankColor(category.rank)}`,
                      }}
                    >
                      <Typography
                        variant="subtitle2"
                        fontWeight={700}
                        sx={{ color: getRankColor(category.rank), mb: 0.5 }}
                      >
                        {t("Why it's powerful:")}
                      </Typography>
                      <Typography variant="body2">{t(category.whyPowerful)}</Typography>
                    </Paper>

                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6} md={3}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                          fontWeight={600}
                        >
                          {t('Examples')}
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                          {category.examples.slice(0, isMobile ? 3 : 5).map((ex) => (
                            <Chip
                              key={ex}
                              label={t(ex)}
                              title={lang === 'fr' ? ex : undefined}
                              data-card={ex}
                              size="small"
                              sx={{
                                bgcolor: `${getRankColor(category.rank)}15`,
                                borderColor: getRankColor(category.rank),
                                fontWeight: 500,
                              }}
                              variant="outlined"
                            />
                          ))}
                        </Box>
                      </Grid>
                      <Grid item xs={6} sm={3} md={3}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                          fontWeight={600}
                        >
                          {t('ETB Tapped?')}
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {t(category.etbTapped)}
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3} md={3}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                          fontWeight={600}
                        >
                          {t('Color Fixing')}
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {t(category.colorFix)}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                          fontWeight={600}
                        >
                          {t('Downside')}
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {t(category.downside)}
                        </Typography>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              </AnimatedContainer>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Building Tips */}
      <Paper
        sx={{
          p: 4,
          borderRadius: 4,
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 50%, #9c27b0 100%)',
          color: 'white',
          mb: 4,
        }}
      >
        <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
          {t('Building Your Manabase - Quick Tips')}
        </Typography>
        <Grid container spacing={3}>
          {deckTips.map((tip, index) => (
            <Grid item xs={12} md={4} key={index}>
              <Paper
                sx={{
                  p: 2.5,
                  borderRadius: 2,
                  bgcolor: 'rgba(255,255,255,0.95)',
                  height: '100%',
                }}
              >
                <Chip
                  label={tip.type}
                  sx={{
                    bgcolor: tip.color,
                    color: 'white',
                    fontWeight: 700,
                    mb: 1.5,
                  }}
                />
                <Typography variant="body2" color="text.primary">
                  {tip.desc}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* Cross-links */}
      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 4, flexWrap: 'wrap' }}>
        <Button variant="contained" onClick={() => navigate('/analyzer')} sx={{ borderRadius: 3 }}>
          {t('Analyze Your Deck')}
        </Button>
        <Button
          variant="outlined"
          onClick={() => navigate('/mathematics')}
          sx={{ borderRadius: 3 }}
        >
          {t('The Math Behind It')}
        </Button>
      </Box>
    </Container>
  )
}

export default LandGlossaryPage
