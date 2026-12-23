import { Box, Button, Container, Typography } from '@mui/material'
import React, { Suspense } from 'react'
import { Helmet, HelmetProvider } from 'react-helmet-async'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Link, msg, Navigate, useI18n } from './i18n'
import { BetaBanner } from './components'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { NotificationProvider } from './components/common/NotificationProvider'
import { Footer } from './components/layout/Footer'
import { Header } from './components/layout/Header'
import { AccelerationProvider } from './contexts/AccelerationContext'

// Only HomePage is loaded immediately (landing page)
import { calculatorPaths, topics } from './pages/calculators/routes'
import { LANGUAGES, localizePath, toEnglishPath } from './i18n/routes'
import { HomePage } from './pages/HomePage'

// MTG-themed loading messages
const MTG_LOADING_MESSAGES = [
  { main: msg('Tapping mana sources...'), sub: msg('Calculating probabilities') },
  { main: msg('Shuffling up...'), sub: msg('Preparing your analysis') },
  { main: msg('Reading the stack...'), sub: msg('Processing deck data') },
  { main: msg('Resolving triggers...'), sub: msg('Loading components') },
  { main: msg('Drawing seven...'), sub: msg('Initializing analyzer') },
]

// Loading component for Suspense fallback with MTG flavor
const PageLoader = () => {
  const { t } = useI18n()

  const [messageIndex] = React.useState(() =>
    Math.floor(Math.random() * MTG_LOADING_MESSAGES.length)
  )
  const message = MTG_LOADING_MESSAGES[messageIndex]

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '50vh',
          gap: 2,
        }}
      >
        {/* WUBRG mana symbols as loading indicator */}
        <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
          {['w', 'u', 'b', 'r', 'g'].map((color, index) => (
            <Box
              key={color}
              sx={{
                animation: `mana-pulse 1.5s ease-in-out infinite`,
                animationDelay: `${index * 0.15}s`,
              }}
            >
              <i
                className={`ms ms-${color} ms-cost`}
                aria-hidden="true"
                style={{
                  fontSize: 28,
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
                }}
              />
            </Box>
          ))}
        </Box>
        <Typography variant="h6" color="text.secondary" fontFamily='"Cinzel", serif'>
          {t(message.main)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t(message.sub)}
        </Typography>
      </Box>
    </Container>
  )
}

function BootReady() {
  React.useLayoutEffect(() => {
    window.dispatchEvent(new Event('manatuner:boot-ready'))
  }, [])
  return null
}

// Lazy-loaded pages - loaded only when navigating to them
const CalculatorPage = React.lazy(() => import('./pages/calculators/CalculatorPage'))
const AnalyzerPage = React.lazy(() => import('./pages/AnalyzerPage'))
const GuidePage = React.lazy(() =>
  import('./pages/GuidePage').then((m) => ({ default: m.GuidePage }))
)
const MathematicsPage = React.lazy(() => import('./pages/MathematicsPage'))
const MyAnalysesPage = React.lazy(() => import('./pages/MyAnalysesPage'))
// PrivacyFirstPage removed - privacy info is now on HomePage
const LandGlossaryPage = React.lazy(() => import('./pages/LandGlossaryPage'))
const ReferenceArticlesPage = React.lazy(() =>
  import('./pages/ReferenceArticlesPage').then((m) => ({ default: m.ReferenceArticlesPage }))
)
const ArticleDetailPage = React.lazy(() =>
  import('./pages/ArticleDetailPage').then((m) => ({ default: m.ArticleDetailPage }))
)
const AuthorPage = React.lazy(() =>
  import('./pages/AuthorPage').then((m) => ({ default: m.AuthorPage }))
)

const AboutPage = React.lazy(() =>
  import('./components/layout/StaticPages').then((m) => ({
    default: m.AboutPage,
  }))
)

const PrivacyPage = React.lazy(() =>
  import('./components/layout/StaticPages').then((m) => ({
    default: m.PrivacyPage,
  }))
)

const NotFoundPage = () => {
  const { t } = useI18n()
  return (
    <Container maxWidth="sm" sx={{ py: 8, textAlign: 'center' }}>
      <Helmet>
        <title>{t('Page not found — ManaTuner')}</title>
        <meta name="robots" content="noindex,follow" />
        <meta name="description" content={t('This ManaTuner page does not exist.')} />
      </Helmet>
      <Typography variant="h2" fontWeight="bold" color="text.secondary" gutterBottom>
        404
      </Typography>
      <Typography variant="h5" component="h1" gutterBottom>
        {t('Page not found')}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        {t("This page doesn't exist. Maybe your spell fizzled?")}
      </Typography>
      <Button variant="contained" component={Link} to="/">
        {t('Back to Home')}
      </Button>
    </Container>
  )
}

/**
 * English path → page. Each page also answers at its French address, with the same element:
 * React keeps its state (deck, results, open tab) when only the language changes.
 */
const pages: Array<[path: string, element: React.ReactElement]> = [
  ['/', <HomePage />],
  ['/analyzer', <AnalyzerPage />],
  ...topics.map((topic): [string, React.ReactElement] => [
    calculatorPaths[topic].en,
    <CalculatorPage key={topic} topic={topic} />,
  ]),
  ['/guide', <GuidePage />],
  ['/mathematics', <MathematicsPage />],
  ['/my-analyses', <MyAnalysesPage />],
  ['/land-glossary', <LandGlossaryPage />],
  [
    '/library',
    <ErrorBoundary label="Library.Index">
      <ReferenceArticlesPage />
    </ErrorBoundary>,
  ],
  [
    '/library/author/:slug',
    <ErrorBoundary label="Library.Author">
      <AuthorPage />
    </ErrorBoundary>,
  ],
  [
    '/library/:slug',
    <ErrorBoundary label="Library.Article">
      <ArticleDetailPage />
    </ErrorBoundary>,
  ],
  ['/about', <AboutPage />],
  ['/privacy', <PrivacyPage />],
]

function App() {
  const { t } = useI18n()

  const analyzer = toEnglishPath(useLocation().pathname) === '/analyzer'
  return (
    <HelmetProvider>
      <ErrorBoundary>
        <NotificationProvider>
          <AccelerationProvider>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: '100vh',
              }}
            >
              {/* Skip navigation for keyboard/screen reader users */}
              <Box
                component="a"
                href="#main-content"
                sx={{
                  position: 'absolute',
                  left: '-9999px',
                  top: 'auto',
                  width: '1px',
                  height: '1px',
                  overflow: 'hidden',
                  '&:focus': {
                    position: 'fixed',
                    top: 8,
                    left: 8,
                    width: 'auto',
                    height: 'auto',
                    overflow: 'visible',
                    zIndex: 9999,
                    bgcolor: 'primary.main',
                    color: 'white',
                    px: 2,
                    py: 1,
                    borderRadius: 1,
                    fontWeight: 600,
                    textDecoration: 'none',
                    boxShadow: 3,
                  },
                }}
              >
                {t('Skip to main content')}
              </Box>

              {(!analyzer || !import.meta.env.VITE_FEEDBACK_ENABLED) && <BetaBanner />}
              <Header />

              <Box
                component="main"
                id="main-content"
                sx={{
                  flexGrow: 1,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    {pages.map(([path, element]) =>
                      LANGUAGES.map((language) => (
                        <Route
                          key={language + path}
                          path={localizePath(path, language)}
                          element={element}
                        />
                      ))
                    )}
                    <Route path="/mes-analyses" element={<Navigate to="/my-analyses" replace />} />
                    <Route path="/reading-list" element={<Navigate to="/library" replace />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                  <BootReady />
                </Suspense>
              </Box>

              <Footer />
            </Box>
          </AccelerationProvider>
        </NotificationProvider>
      </ErrorBoundary>
    </HelmetProvider>
  )
}

export default App
