import { Box, CircularProgress } from '@mui/material'
import { useI18n } from '../../i18n'

// Loading component for PersistGate
export const PersistLoader = () => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    }}
  >
    <CircularProgress size={48} sx={{ color: 'white' }} />
  </Box>
)

// Error boundary for production
export const ErrorFallback = ({ error: _error }: { error: Error }) => {
  const { t } = useI18n()
  return (
    <div
      style={{
        padding: '20px',
        textAlign: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <h1>{t('🎯 ManaTuner')}</h1>
      <p>{t('Something went wrong loading the application.')}</p>
      <button
        onClick={() => window.location.reload()}
        style={{
          padding: '10px 20px',
          background: 'white',
          color: '#667eea',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer',
          marginTop: '10px',
        }}
      >
        {t('Reload Page')}
      </button>
    </div>
  )
}
