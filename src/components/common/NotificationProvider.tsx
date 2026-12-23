import { Alert, AlertColor, CssBaseline, GlobalStyles, Snackbar } from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'
import React, {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  getServerStorageStatus,
  isBrowserStorageUnavailable,
  readBrowserStorage,
  subscribeToBrowserStorage,
  writeBrowserStorage,
} from '../../lib/browserStorage'
import { darkTheme, lightTheme } from '../../theme'
import { CombinedContext, CombinedContextType } from './notificationContext'
import { useI18n } from '../../i18n'

interface NotificationProviderProps {
  children: ReactNode
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const { t, tm } = useI18n()

  const [notification, setNotification] = useState<{
    open: boolean
    message: string
    severity: AlertColor
  }>({
    open: false,
    message: '',
    severity: 'info',
  })

  const [isDark, setIsDark] = useState(() => readBrowserStorage('manatuner-theme') === 'dark')
  const storageUnavailable = useSyncExternalStore(
    subscribeToBrowserStorage,
    isBrowserStorageUnavailable,
    getServerStorageStatus
  )

  useEffect(() => {
    writeBrowserStorage('manatuner-theme', isDark ? 'dark' : 'light')
  }, [isDark])

  const showNotification = useCallback((message: string, severity: AlertColor = 'info') => {
    setNotification({
      open: true,
      message,
      severity,
    })
  }, [])

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev
      // Defer snackbar to after state commit
      queueMicrotask(() => {
        showNotification(next ? t('Dark theme enabled') : t('Light theme enabled'), 'success')
      })
      return next
    })
  }, [showNotification, t])

  const handleClose = useCallback(() => {
    setNotification((prev) => ({ ...prev, open: false }))
  }, [])

  // T13: stable context value
  const contextValue: CombinedContextType = useMemo(
    () => ({
      showNotification,
      isDark,
      toggleTheme,
    }),
    [showNotification, isDark, toggleTheme]
  )

  return (
    <CombinedContext.Provider value={contextValue}>
      <ThemeProvider theme={isDark ? darkTheme : lightTheme}>
        <CssBaseline />
        <GlobalStyles
          styles={{
            body: {
              background: isDark ? darkTheme.palette.background.default : 'var(--bg-primary)',
            },
          }}
        />
        {storageUnavailable && (
          <Alert severity="warning">
            {t(
              'Browser storage is unavailable or full. You can still analyze, compare and export decks. Changes may be lost when you reload or close this page.'
            )}
          </Alert>
        )}
        {children}

        <Snackbar
          open={notification.open}
          autoHideDuration={4000}
          onClose={handleClose}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          sx={{
            '& .MuiSnackbarContent-root': {
              borderRadius: 2,
              backdropFilter: 'blur(10px)',
            },
          }}
        >
          <Alert
            onClose={handleClose}
            closeText={t('Close')}
            severity={notification.severity}
            variant="filled"
            sx={{
              borderRadius: 2,
              fontWeight: 500,
              '& .MuiAlert-icon': {
                fontSize: '1.2rem',
              },
            }}
          >
            {tm(notification.message)}
          </Alert>
        </Snackbar>
      </ThemeProvider>
    </CombinedContext.Provider>
  )
}
