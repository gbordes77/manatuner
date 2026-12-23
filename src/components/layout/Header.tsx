import AnalyticsIcon from '@mui/icons-material/Analytics'
import AutoStoriesIcon from '@mui/icons-material/AutoStories'
import CloseIcon from '@mui/icons-material/Close'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import FeedbackIcon from '@mui/icons-material/Feedback'
import FunctionsIcon from '@mui/icons-material/Functions'
import GitHubIcon from '@mui/icons-material/GitHub'
import HistoryIcon from '@mui/icons-material/History'
import HomeIcon from '@mui/icons-material/Home'
import InfoIcon from '@mui/icons-material/Info'
import LandscapeIcon from '@mui/icons-material/Landscape'
import MenuIcon from '@mui/icons-material/Menu'
import GuideIcon from '@mui/icons-material/MenuBook'
import SchoolIcon from '@mui/icons-material/School'
import {
  AppBar,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme as useMuiTheme,
} from '@mui/material'
import React, { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Link as RouterLink, useI18n, useLocalizedNavigate } from '../../i18n'
import { toEnglishPath } from '../../i18n/routes'
import { useTheme } from '../common/notificationContext'
import { FEEDBACK_URL } from './Footer'
import { LanguageSwitch } from './LanguageSwitch'

// Mana symbol component using Keyrune font
const ManaSymbol: React.FC<{ color: 'w' | 'u' | 'b' | 'r' | 'g'; size?: number }> = ({
  color,
  size = 18,
}) => (
  <i
    className={`ms ms-${color} ms-cost`}
    aria-hidden="true"
    style={{
      fontSize: size,
      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))',
    }}
  />
)

// WUBRG mana bar component
const ManaBar: React.FC = () => (
  <Box
    sx={{
      display: 'flex',
      gap: 0.5,
      alignItems: 'center',
      opacity: 0.9,
      '& i': {
        transition: 'transform 0.2s ease, filter 0.2s ease',
        cursor: 'default',
        '&:hover': {
          transform: 'scale(1.2)',
          filter: 'drop-shadow(0 0 6px currentColor) !important',
        },
      },
    }}
  >
    <ManaSymbol color="w" size={16} />
    <ManaSymbol color="u" size={16} />
    <ManaSymbol color="b" size={16} />
    <ManaSymbol color="r" size={16} />
    <ManaSymbol color="g" size={16} />
  </Box>
)

// QW2: shared hover/idle prefetch (deduped)
import { prefetchAnalyzerChunk } from '../../utils/prefetchRoute'

const prefetchAnalyzer = () => prefetchAnalyzerChunk()

export const Header: React.FC = () => {
  const { t } = useI18n()

  const muiTheme = useMuiTheme()
  const { isDark } = useTheme()
  // Logo, five entries, the language switch and two links need 1200 px. Below, the menu holds them.
  const isMobile = useMediaQuery(muiTheme.breakpoints.down('lg'))
  // The English path identifies the page in both languages.
  const pathname = toEnglishPath(useLocation().pathname)
  const navigate = useLocalizedNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [learnAnchor, setLearnAnchor] = useState<null | HTMLElement>(null)

  const handleMobileMenuToggle = () => {
    setMobileMenuOpen(!mobileMenuOpen)
  }

  const handleNavigation = (path: string) => {
    navigate(path)
    setMobileMenuOpen(false)
    setLearnAnchor(null)
  }

  // P1-2: Primary conversion paths stay top-level; docs grouped under Learn.
  // Home is logo-only. Target: ≤5 desktop top-level items.
  const primaryNav = [
    { label: t('Analyzer'), path: '/analyzer', icon: AnalyticsIcon },
    { label: t('My Analyses'), path: '/my-analyses', icon: HistoryIcon },
    { label: t('Library'), path: '/library', icon: AutoStoriesIcon },
  ] as const

  const learnNav = [
    { label: t('Guide'), path: '/guide', icon: GuideIcon },
    { label: t('Land calculator'), path: '/land-calculator', icon: LandscapeIcon },
    { label: t('Mana sources'), path: '/mana-sources', icon: FunctionsIcon },
    { label: t('Commander lands'), path: '/commander-lands', icon: AnalyticsIcon },
    { label: t('Mathematics'), path: '/mathematics', icon: FunctionsIcon },
    { label: t('Land Glossary'), path: '/land-glossary', icon: LandscapeIcon },
    { label: t('About'), path: '/about', icon: InfoIcon },
  ] as const

  const learnPaths = learnNav.map((i) => i.path)
  const isLearnActive = learnPaths.some((p) => pathname === p || pathname.startsWith(p + '/'))

  // Mobile drawer: Home + primary + Learn group
  const mobilePrimary = [{ label: t('Home'), path: '/', icon: HomeIcon }, ...primaryNav]

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        background: isDark
          ? 'linear-gradient(180deg, rgba(13,13,15,0.95) 0%, rgba(26,26,30,0.9) 100%)'
          : 'linear-gradient(180deg, rgba(21,101,192,1) 0%, rgba(13,71,161,1) 100%)',
        borderBottom: '1px solid',
        borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)',
      }}
    >
      <Toolbar sx={{ position: 'relative' }}>
        {/* Logo with WUBRG — out of the flow on wide screens, so that the nav stays truly centered */}
        <Box
          component={RouterLink}
          to="/"
          aria-label={t('ManaTuner - Back to home')}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            textDecoration: 'none',
            color: 'inherit',
            flexShrink: 0,
            position: { xs: 'static', xl: 'absolute' },
            left: { xl: 24 },
            mr: { xs: 'auto', lg: 0 },
          }}
        >
          {/* Mana symbols as logo accent. A phone keeps the room for the menu and the languages. */}
          <Box sx={{ display: { xs: 'none', sm: 'flex' } }}>
            <ManaBar />
          </Box>

          <Typography
            variant="h6"
            component="span"
            sx={{
              fontWeight: 700,
              fontFamily: '"Cinzel", "Cinzel Fallback", serif',
              letterSpacing: '0.05em',
              ml: 0.5,
            }}
          >
            ManaTuner
          </Typography>
        </Box>

        {/* Navigation - truly centered in full toolbar width */}
        {!isMobile && (
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              flexGrow: 1,
              justifyContent: 'center',
            }}
          >
            {primaryNav.map((item) => {
              const isAnalyzer = item.path === '/analyzer'
              const isActive = pathname === item.path

              return (
                <Button
                  key={item.path}
                  component={RouterLink}
                  to={item.path}
                  color="inherit"
                  variant={isAnalyzer ? 'contained' : isActive ? 'outlined' : 'text'}
                  onMouseEnter={isAnalyzer ? prefetchAnalyzer : undefined}
                  startIcon={<item.icon />}
                  sx={{
                    borderColor: isActive ? 'rgba(255,255,255,0.5)' : 'transparent',
                    textTransform: 'none',
                    ...(isAnalyzer && {
                      background: 'linear-gradient(135deg, #E9B54C 0%, #FFD700 50%, #E9B54C 100%)',
                      color: '#1a1a2e',
                      fontWeight: 'bold',
                      px: 2.5,
                      boxShadow: '0 2px 12px rgba(233, 181, 76, 0.5)',
                      border: '1px solid rgba(255,255,255,0.3)',
                      '&:hover': {
                        background:
                          'linear-gradient(135deg, #FFD700 0%, #FFC107 50%, #FFD700 100%)',
                        boxShadow: '0 4px 20px rgba(255, 215, 0, 0.6)',
                        transform: 'translateY(-1px)',
                      },
                      '& .MuiSvgIcon-root': {
                        color: '#1a1a2e',
                      },
                    }),
                    ...(item.path === '/library' && {
                      background: 'linear-gradient(135deg, #0E68AB 0%, #6A1B9A 100%)',
                      color: '#ffffff',
                      fontWeight: 700,
                      px: 2.5,
                      border: '1px solid rgba(255, 255, 255, 0.45)',
                      boxShadow:
                        '0 2px 14px rgba(14, 104, 171, 0.65), 0 0 18px rgba(125, 180, 255, 0.35)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #1976D2 0%, #7B1FA2 100%)',
                        boxShadow:
                          '0 4px 22px rgba(14, 104, 171, 0.85), 0 0 28px rgba(125, 180, 255, 0.65)',
                        transform: 'translateY(-1px)',
                      },
                      '& .MuiSvgIcon-root': {
                        color: '#ffffff',
                      },
                      animation: 'libraryPulse 2.8s ease-out 0.8s 1',
                      '@keyframes libraryPulse': {
                        '0%, 100%': {
                          boxShadow:
                            '0 2px 14px rgba(14, 104, 171, 0.65), 0 0 18px rgba(125, 180, 255, 0.35)',
                        },
                        '50%': {
                          boxShadow:
                            '0 2px 14px rgba(14, 104, 171, 0.9), 0 0 34px rgba(180, 120, 255, 0.8)',
                        },
                      },
                      transition: 'all 0.3s ease',
                      '@media (prefers-reduced-motion: reduce)': {
                        animation: 'none',
                        transition: 'none',
                      },
                    }),
                  }}
                >
                  {item.label}
                </Button>
              )
            })}

            {/* Learn dropdown — Guide, Math, Lands, About */}
            <Button
              color="inherit"
              variant={isLearnActive ? 'outlined' : 'text'}
              startIcon={<SchoolIcon />}
              endIcon={<ExpandMoreIcon sx={{ fontSize: 18 }} />}
              onClick={(e) => setLearnAnchor(e.currentTarget)}
              aria-haspopup="menu"
              aria-expanded={Boolean(learnAnchor)}
              aria-controls={learnAnchor ? 'learn-menu' : undefined}
              sx={{
                textTransform: 'none',
                borderColor: isLearnActive ? 'rgba(255,255,255,0.5)' : 'transparent',
                fontWeight: isLearnActive ? 700 : 500,
                backgroundColor: isLearnActive ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                },
              }}
            >
              {t('Learn')}
            </Button>
            <Menu
              id="learn-menu"
              anchorEl={learnAnchor}
              open={Boolean(learnAnchor)}
              onClose={() => setLearnAnchor(null)}
              MenuListProps={{ 'aria-label': t('Learn pages') }}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
              transformOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
              {learnNav.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.path
                return (
                  <MenuItem
                    key={item.path}
                    component={RouterLink}
                    to={item.path}
                    selected={isActive}
                    onClick={() => setLearnAnchor(null)}
                    sx={{ minWidth: 200, gap: 1 }}
                  >
                    <Icon fontSize="small" color={isActive ? 'primary' : 'inherit'} />
                    {item.label}
                  </MenuItem>
                )
              })}
            </Menu>
          </Box>
        )}

        <LanguageSwitch />

        {/* Feedback — permanent entry (survives banner dismiss). Desktop: chip; mobile: icon. */}
        {!isMobile ? (
          <Chip
            component="a"
            href={FEEDBACK_URL}
            target="_blank"
            rel="noopener noreferrer"
            clickable
            icon={<FeedbackIcon sx={{ fontSize: '1rem !important' }} />}
            label={t('Feedback')}
            size="small"
            sx={{
              ml: 1,
              height: 28,
              fontWeight: 700,
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.55)',
              bgcolor: 'rgba(255,255,255,0.12)',
              '& .MuiChip-icon': { color: '#fff' },
              '&:hover': {
                bgcolor: 'rgba(255,255,255,0.22)',
                borderColor: 'rgba(255,255,255,0.85)',
              },
            }}
          />
        ) : (
          <Tooltip title={t('Give feedback')}>
            <IconButton
              color="inherit"
              component="a"
              href={FEEDBACK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('Give feedback')}
              sx={{ ml: 0.5 }}
            >
              <FeedbackIcon />
            </IconButton>
          </Tooltip>
        )}

        {/* GitHub link */}
        <Tooltip title={t('View source code on GitHub')}>
          <IconButton
            color="inherit"
            component="a"
            href="https://github.com/gbordes77/manatuner"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('View source code on GitHub')}
            sx={{ ml: 0.5, display: { xs: 'none', sm: 'inline-flex' } }}
          >
            <GitHubIcon />
          </IconButton>
        </Tooltip>

        {/* Mobile menu button */}
        {isMobile && (
          <IconButton
            color="inherit"
            edge="end"
            sx={{ ml: 1 }}
            onClick={handleMobileMenuToggle}
            aria-label={t('Open navigation menu')}
          >
            <MenuIcon />
          </IconButton>
        )}
      </Toolbar>

      {/* Mobile Drawer */}
      <Drawer
        anchor="right"
        open={mobileMenuOpen}
        onClose={handleMobileMenuToggle}
        PaperProps={{
          sx: {
            width: 280,
            backgroundColor: muiTheme.palette.background.paper,
          },
        }}
      >
        {/* Drawer Header with WUBRG */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
            background: isDark
              ? 'linear-gradient(135deg, #1a1a1e 0%, #2d2d35 100%)'
              : 'linear-gradient(135deg, #1565C0 0%, #0D47A1 100%)',
            color: 'white',
          }}
        >
          <Box display="flex" alignItems="center" gap={1} mb={1}>
            <ManaBar />
          </Box>
          <Box display="flex" alignItems="center" justifyContent="space-between" width="100%">
            <Typography
              variant="h6"
              fontWeight="bold"
              fontFamily='"Cinzel", "Cinzel Fallback", serif'
            >
              ManaTuner
            </Typography>
            <IconButton
              color="inherit"
              onClick={handleMobileMenuToggle}
              aria-label={t('Close navigation menu')}
            >
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>

        <Divider />

        {/* Navigation Items — primary then Learn group */}
        <List sx={{ pt: 1 }}>
          {mobilePrimary.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.path
            const isAnalyzer = item.path === '/analyzer'

            return (
              <ListItem
                key={item.path}
                disablePadding
                sx={{ px: isAnalyzer ? 1 : 0, py: isAnalyzer ? 0.5 : 0 }}
              >
                <ListItemButton
                  onClick={() => handleNavigation(item.path)}
                  selected={isActive}
                  sx={{
                    py: 1.5,
                    ...(isAnalyzer && {
                      background: 'linear-gradient(135deg, #E9B54C 0%, #FFD700 100%)',
                      borderRadius: 2,
                      my: 0.5,
                      '&:hover': {
                        background: 'linear-gradient(135deg, #FFD700 0%, #FFC107 100%)',
                      },
                    }),
                    '&.Mui-selected': {
                      backgroundColor: isAnalyzer
                        ? undefined
                        : muiTheme.palette.primary.main + '20',
                      borderRight: isAnalyzer
                        ? 'none'
                        : `3px solid ${muiTheme.palette.primary.main}`,
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: isAnalyzer
                        ? '#1a1a2e'
                        : isActive
                          ? muiTheme.palette.primary.main
                          : 'inherit',
                      minWidth: 40,
                    }}
                  >
                    <Icon />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontWeight: isAnalyzer || isActive ? 'bold' : 'normal',
                      color: isAnalyzer
                        ? '#1a1a2e'
                        : isActive
                          ? muiTheme.palette.primary.main
                          : 'inherit',
                    }}
                  />
                </ListItemButton>
              </ListItem>
            )
          })}
        </List>

        <List
          subheader={
            <ListSubheader component="div" sx={{ bgcolor: 'transparent', lineHeight: '36px' }}>
              {t('Learn')}
            </ListSubheader>
          }
        >
          {learnNav.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.path
            return (
              <ListItem key={item.path} disablePadding>
                <ListItemButton onClick={() => handleNavigation(item.path)} selected={isActive}>
                  <ListItemIcon
                    sx={{
                      color: isActive ? muiTheme.palette.primary.main : 'inherit',
                      minWidth: 40,
                    }}
                  >
                    <Icon />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontWeight: isActive ? 'bold' : 'normal',
                      color: isActive ? muiTheme.palette.primary.main : 'inherit',
                    }}
                  />
                </ListItemButton>
              </ListItem>
            )
          })}
        </List>

        <Divider sx={{ my: 1 }} />

        <List>
          <ListItem disablePadding>
            <ListItemButton
              component="a"
              href={FEEDBACK_URL}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ py: 1.5 }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: 'primary.main' }}>
                <FeedbackIcon />
              </ListItemIcon>
              <ListItemText
                primary={t('Give Feedback')}
                primaryTypographyProps={{ fontWeight: 700, color: 'primary.main' }}
              />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton
              component="a"
              href="https://github.com/gbordes77/manatuner"
              target="_blank"
              rel="noopener noreferrer"
              sx={{ py: 1.5 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <GitHubIcon />
              </ListItemIcon>
              <ListItemText primary="GitHub" />
            </ListItemButton>
          </ListItem>
        </List>
      </Drawer>
    </AppBar>
  )
}
