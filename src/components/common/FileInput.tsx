import { Box } from '@mui/material'
import React from 'react'
import { useI18n } from '../../i18n'

/**
 * The browser writes "Choose file" itself, in its own language. French replaces that button so
 * the page never mixes languages; English keeps the native control.
 */
export function FileInput(props: Omit<React.ComponentProps<'input'>, 'type' | 'ref'>) {
  const { lang, t } = useI18n()
  if (lang === 'en')
    return <input {...props} type="file" style={{ display: 'block', maxWidth: '100%' }} />
  return (
    <Box
      component={props['aria-label'] ? 'label' : 'span'}
      sx={{
        display: 'block',
        position: 'relative',
        '& input': { position: 'absolute', opacity: 0, width: '1px', height: '1px' },
        '& input:focus-visible + span': { outline: '2px solid', outlineOffset: '2px' },
        '& input:disabled + span': { opacity: 0.5, cursor: 'default' },
      }}
    >
      <input {...props} type="file" />
      <Box
        component="span"
        aria-hidden
        sx={{
          display: 'inline-block',
          my: 0.5,
          px: 1.5,
          py: 0.75,
          border: '1px solid',
          borderColor: 'primary.main',
          borderRadius: 1,
          color: 'primary.main',
          fontSize: '0.875rem',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        {t('Choose a file')}
      </Box>
    </Box>
  )
}
