import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PersonIcon from '@mui/icons-material/Person'
import {
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Container,
  Grid,
  Link as MuiLink,
  Stack,
  Typography,
} from '@mui/material'
import React, { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { Link as RouterLink, Navigate, T, useI18n } from '../i18n'
import { ArticleCard } from '../components/library/ArticleCard'
import { SEO } from '../components/common/SEO'
import { articlesReferenceSeed } from '../data/articlesReferenceSeed'
import { useLibraryProgress } from '../hooks/useLibraryProgress'
import { CATEGORY_LABELS, TRACK_METADATA } from '../types/referenceArticle'
import { findAuthorsBySlug, slugifyAuthor } from '../utils/libraryHelpers'

export const AuthorPage: React.FC = () => {
  const { t, tn, href } = useI18n()

  const { slug } = useParams<{ slug: string }>()
  const progress = useLibraryProgress()

  const { articles, authorNames } = useMemo(
    () => findAuthorsBySlug(articlesReferenceSeed, slug ?? ''),
    [slug]
  )

  if (articles.length === 0) {
    return <Navigate to="/library" replace />
  }

  const displayName = authorNames.join(' / ')
  const canonicalPath = `/library/author/${slug}`

  const years = articles.map((a) => a.year).sort((x, y) => x - y)
  const firstYear = years[0]
  const lastYear = years[years.length - 1]
  const yearRange = firstYear === lastYear ? String(firstYear) : `${firstYear}–${lastYear}`

  const tracks = Array.from(
    new Set(articles.map((a) => a.curatorTrack).filter((id): id is NonNullable<typeof id> => !!id))
  )
  const categories = Array.from(new Set(articles.map((a) => a.category)))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: t('Articles by {displayName} on ManaTuner', { displayName }),
    description: tn(
      '{n} curated article by {displayName} in the ManaTuner Competitive MTG Library ({yearRange}).',
      '{n} curated articles by {displayName} in the ManaTuner Competitive MTG Library ({yearRange}).',
      articles.length,
      { displayName, yearRange }
    ),
    url: `https://www.manatuner.app${href(canonicalPath)}`,
    about: {
      '@type': 'Person',
      name: displayName,
      sameAs: articles[0]?.primaryUrl,
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: articles.length,
      itemListElement: articles.map((a, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Article',
          headline: a.title,
          datePublished: `${a.year}-01-01`,
          url: `https://www.manatuner.app${href(`/library/${a.id}`)}`,
        },
      })),
    },
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4, position: 'relative' }}>
      <SEO
        title={tn(
          '{displayName} — {n} article | ManaTuner Library',
          '{displayName} — {n} articles | ManaTuner Library',
          articles.length,
          { displayName }
        )}
        description={tn(
          'Every curated piece by {displayName} in the ManaTuner Competitive MTG Library — {n} article from {yearRange}, restored from archive.org where needed.',
          'Every curated piece by {displayName} in the ManaTuner Competitive MTG Library — {n} articles from {yearRange}, restored from archive.org where needed.',
          articles.length,
          { displayName, yearRange }
        )}
        path={canonicalPath}
        breadcrumb={displayName}
        jsonLd={jsonLd}
      />

      <Breadcrumbs sx={{ mb: 3, position: 'relative', zIndex: 1 }}>
        <MuiLink component={RouterLink} to="/" underline="hover" color="inherit">
          {t('Home')}
        </MuiLink>
        <MuiLink component={RouterLink} to="/library" underline="hover" color="inherit">
          {t('Library')}
        </MuiLink>
        <Typography color="text.primary">{displayName}</Typography>
      </Breadcrumbs>

      <Button
        component={RouterLink}
        to="/library"
        startIcon={<ArrowBackIcon />}
        size="small"
        sx={{ mb: 3, textTransform: 'none', position: 'relative', zIndex: 1 }}
      >
        {t('Back to the Library')}
      </Button>

      <Box sx={{ textAlign: 'center', mb: 5, position: 'relative', zIndex: 1 }}>
        <PersonIcon sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
        <Typography
          variant="h2"
          component="h1"
          className="mt-page-title"
          color="text.primary"
          sx={{
            fontWeight: 800,
            fontFamily: '"Cinzel", "Cinzel Fallback", serif',
            fontSize: { xs: '2rem', md: '2.8rem' },
            mb: 1,
          }}
        >
          {displayName}
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400, mb: 2 }}>
          {tn('{n} article', '{n} articles', articles.length)} · {yearRange}
        </Typography>

        {slug === 'frank-karsten' && (
          <Typography sx={{ maxWidth: 680, mx: 'auto', mb: 3 }}>
            <T>
              Start with land counts for your curve, then check the colors your hardest spell needs.
              Try a{' '}
              <MuiLink color="inherit" href={href('/land-calculator')}>
                land drop
              </MuiLink>
              ,{' '}
              <MuiLink color="inherit" href={href('/mana-sources')}>
                double blue on turn two
              </MuiLink>{' '}
              or a{' '}
              <MuiLink color="inherit" href={href('/commander-lands')}>
                Commander library
              </MuiLink>
              . These examples use random draws before mulligans. Karsten’s targets use their own
              assumptions.
            </T>
          </Typography>
        )}

        <Stack direction="row" spacing={1} justifyContent="center" flexWrap="wrap" sx={{ gap: 1 }}>
          {tracks.map((track) => {
            const meta = TRACK_METADATA[track]
            return (
              <Chip
                key={track}
                label={
                  <Box component="span">
                    <Box component="span" aria-hidden="true" sx={{ mr: 0.5 }}>
                      {meta.emoji}
                    </Box>
                    {t(meta.title)}
                  </Box>
                }
                component={RouterLink}
                to={`/library#track-${track}`}
                clickable
                variant="outlined"
                color="primary"
                size="small"
                sx={{ fontWeight: 600 }}
              />
            )
          })}
          {categories.map((c) => (
            <Chip
              key={c}
              label={t(CATEGORY_LABELS[c])}
              size="small"
              variant="outlined"
              component={RouterLink}
              to={`/library?cat=${c}`}
              clickable
            />
          ))}
        </Stack>
      </Box>

      <Grid container spacing={2.5}>
        {articles.map((a) => (
          <Grid item xs={12} sm={6} md={4} key={a.id}>
            <ArticleCard
              article={a}
              showCuratorNote={!!a.curatorNote}
              isRead={progress.isRead(a.id)}
              isBookmarked={progress.isBookmarked(a.id)}
              onToggleRead={progress.toggleRead}
              onToggleBookmark={progress.toggleBookmark}
            />
          </Grid>
        ))}
      </Grid>

      {/* Footer hint to explore other authors */}
      <Box
        sx={{
          mt: 6,
          p: 3,
          borderRadius: 3,
          textAlign: 'center',
          border: '1px dashed',
          borderColor: 'divider',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          <T>
            Looking for another author? Every card in the{' '}
            <MuiLink component={RouterLink} to="/library" underline="hover">
              Library
            </MuiLink>{' '}
            links to the author's full index — click the author name on any card.
          </T>
        </Typography>
      </Box>

      {/* Anchor for slug-invariance: bots get the canonical slug even if the URL path arrived capitalized */}
      <Box sx={{ display: 'none' }} data-author-slug={slugifyAuthor(displayName)} />
    </Container>
  )
}

export default AuthorPage
