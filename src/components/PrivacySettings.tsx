import CloseIcon from '@mui/icons-material/Close'
import DeleteIcon from '@mui/icons-material/DeleteForever'
import DownloadIcon from '@mui/icons-material/Download'
import InfoIcon from '@mui/icons-material/Info'
import StorageIcon from '@mui/icons-material/Storage'
import UploadIcon from '@mui/icons-material/Upload'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Snackbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import React, { useState } from 'react'
import { PrivacyStorage } from '../lib/privacy'
import { persistor, store } from '../store'
import { clearAnalyzer } from '../store/slices/analyzerSlice'
import { T, useI18n, msg, msgf } from '../i18n'

export const PrivacySettings: React.FC = () => {
  const { t, href, tm } = useI18n()

  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  const [showInfoDialog, setShowInfoDialog] = useState(false)
  const [showDataDialog, setShowDataDialog] = useState(false)
  const [snackbarMessage, setSnackbarMessage] = useState('')
  const [showSnackbar, setShowSnackbar] = useState(false)

  const exportData = () => {
    let data: string
    try {
      data = PrivacyStorage.exportAnalyses()
    } catch (error) {
      setSnackbarMessage(error instanceof Error ? error.message : msg('Export failed.'))
      setShowSnackbar(true)
      return
    }
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `manatuner-backup-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setSnackbarMessage(msg('Data exported successfully!'))
    setShowSnackbar(true)
  }

  const importData = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (e) => {
          const data = e.target?.result as string
          try {
            const result = PrivacyStorage.importAnalyses(data)
            setSnackbarMessage(
              msgf(
                'Imported {imported} analyses; {duplicates} duplicate IDs kept unchanged; {recovered} legacy decks require re-analysis. Import merges with existing history.',
                {
                  imported: result.imported,
                  duplicates: result.duplicates,
                  recovered: result.recovered,
                }
              )
            )
            setShowSnackbar(true)
          } catch (error) {
            setSnackbarMessage(
              error instanceof Error ? error.message : msg('Import failed. No history was changed.')
            )
            setShowSnackbar(true)
          }
        }
        reader.onerror = () => {
          setSnackbarMessage(msg('Could not read file. No history was changed.'))
          setShowSnackbar(true)
        }
        if (file.size > 10_000_000) {
          setSnackbarMessage(msg('Import exceeds 10 MB. No history was changed.'))
          setShowSnackbar(true)
          return
        }
        reader.readAsText(file)
      }
    }
    input.click()
  }

  return (
    <>
      <Card
        elevation={3}
        sx={{
          mb: 3,
          background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)',
          color: 'white',
          '& .MuiTypography-root': { color: 'white !important' },
        }}
      >
        <CardContent>
          {/* Header */}
          <Box display="flex" alignItems="center" justifyContent="center" gap={2} mb={1}>
            <StorageIcon />
            <Typography variant="h6" component="h2" sx={{ color: 'white' }}>
              {t('💾 Your Data')}
            </Typography>
          </Box>

          {/* Status Info */}
          <Box
            sx={{
              p: 1.5,
              backgroundColor: 'rgba(255,255,255,0.1)',
              borderRadius: 2,
            }}
          >
            <Typography variant="body2" sx={{ color: 'white', textAlign: 'center' }}>
              {t('📱 All your analyses are stored locally in your browser')}
            </Typography>
          </Box>

          {/* Action Buttons */}
          <Box
            display="flex"
            gap={1}
            mt={2}
            flexDirection={isMobile ? 'column' : 'row'}
            justifyContent="center"
          >
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={exportData}
              sx={{
                color: 'white',
                borderColor: 'rgba(255,255,255,0.5)',
                '&:hover': { borderColor: 'white' },
              }}
            >
              {t('Export')}
            </Button>

            <Button
              variant="outlined"
              startIcon={<UploadIcon />}
              onClick={importData}
              sx={{
                color: 'white',
                borderColor: 'rgba(255,255,255,0.5)',
                '&:hover': { borderColor: 'white' },
              }}
            >
              {t('Import (merge)')}
            </Button>

            <Button
              variant="outlined"
              startIcon={<InfoIcon />}
              onClick={() => setShowInfoDialog(true)}
              sx={{
                color: 'white',
                borderColor: 'rgba(255,255,255,0.5)',
                '&:hover': { borderColor: 'white' },
              }}
            >
              {t('Info')}
            </Button>

            <Button
              variant="outlined"
              startIcon={<DeleteIcon />}
              onClick={() => setShowDataDialog(true)}
              sx={{
                color: '#ff6b6b',
                borderColor: '#ff6b6b',
                '&:hover': {
                  borderColor: '#ff5252',
                  backgroundColor: 'rgba(255,107,107,0.1)',
                },
              }}
            >
              {t('Reset')}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Information Dialog */}
      <Dialog
        open={showInfoDialog}
        onClose={() => setShowInfoDialog(false)}
        maxWidth="sm"
        fullWidth
        fullScreen={isMobile}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <StorageIcon color="primary" /> {t('How Your Data is Stored')}{' '}
          {isMobile && (
            <IconButton onClick={() => setShowInfoDialog(false)} sx={{ ml: 'auto' }}>
              <CloseIcon />
            </IconButton>
          )}
        </DialogTitle>
        <DialogContent>
          <Typography variant="h6" color="primary" gutterBottom>
            {t('✅ Local Storage')}
          </Typography>
          <List dense>
            <ListItem>
              <ListItemText
                primary={t(
                  '• Saved analyses and the current deck stay in this browser only (no ManaTuner server)'
                )}
              />
            </ListItem>
            <ListItem>
              <ListItemText
                primary={t(
                  '• Card lookups send names or identifiers to Scryfall; images and fonts also use external services'
                )}
              />
            </ListItem>
            <ListItem>
              <ListItemText
                primary={t(
                  '• Page visits are counted by Vercel Web Analytics, without cookies, decks or clicks. You can refuse on the privacy page.'
                )}
              />
            </ListItem>
            <ListItem>
              <ListItemText
                primary={
                  import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN
                    ? t(
                        '• No account required. The Sentry SDK is configured in this build; event delivery is not confirmed.'
                      )
                    : t('• No account required. Sentry error monitoring is disabled in this build.')
                }
              />
            </ListItem>
            <ListItem>
              <ListItemText
                primary={t(
                  '• Share links encode your deck in the URL hash — anyone with the link can open it'
                )}
              />
            </ListItem>
            <ListItem>
              <ListItemText
                primary={t(
                  '• Reset requests deletion of local data; IndexedDB cleanup is asynchronous and best effort. Reload to release memory caches.'
                )}
              />
            </ListItem>
          </List>

          <Divider sx={{ my: 2 }} />

          <Typography variant="h6" color="primary" gutterBottom>
            {t('💡 Tips')}
          </Typography>
          <List dense>
            <ListItem>
              <ListItemText
                primary={t('Backup regularly')}
                secondary={t('Use Export to save your analyses as a JSON file')}
              />
            </ListItem>
            <ListItem>
              <ListItemText
                primary={t('Transfer between devices')}
                secondary={t('Export from one device, Import on another')}
              />
            </ListItem>
          </List>

          <Alert severity="info" sx={{ mt: 2 }}>
            <Typography variant="body2">
              <T>
                <strong>Privacy:</strong> External services receive connection metadata. Reset does
                not revoke shared links or delete exported files, browser history or third-party
                logs. Read the <a href={href('/privacy')}>privacy policy</a> for storage durations,
                the optional daily analysis count and error monitoring.
              </T>
            </Typography>
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowInfoDialog(false)} variant="contained">
            {t('Got it')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Data Management Dialog */}
      <Dialog open={showDataDialog} onClose={() => setShowDataDialog(false)} maxWidth="sm">
        <DialogTitle color="error">{t('⚠️ Delete all local data')}</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            {t(
              'This requests deletion of saved analyses, the current deck in this browser, caches, library progress, and preferences. IndexedDB cleanup is asynchronous and best effort. Reload afterward to release memory caches. Exported files and shared links remain.'
            )}
          </Typography>
          <Alert severity="warning" sx={{ mt: 2 }}>
            {t('This action is irreversible! Consider exporting first.')}
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDataDialog(false)}>{t('Cancel')}</Button>
          <Button
            onClick={() => {
              PrivacyStorage.clearAllLocalData()
              store.dispatch(clearAnalyzer())
              void persistor.purge()
              setShowDataDialog(false)
              setSnackbarMessage(
                msg('Local reset requested. Reload to release memory caches; see Info for limits.')
              )
              setShowSnackbar(true)
            }}
            color="error"
            variant="contained"
          >
            {t('Delete')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={showSnackbar}
        autoHideDuration={3000}
        onClose={() => setShowSnackbar(false)}
        message={tm(snackbarMessage)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  )
}

export default PrivacySettings
