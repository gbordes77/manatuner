import { useTheme } from '@mui/material/styles'
import React from 'react'
import Joyride, { STATUS, type Step } from 'react-joyride'
import { msg, useI18n } from '../i18n'

const steps: Step[] = [
  {
    target: '#deck-editor textarea[aria-label]',
    title: msg('Your deck'),
    content: msg('Paste your list, one card per line. MTGA, Moxfield and MTGO exports work.'),
    disableBeacon: true,
    placement: 'bottom',
  },
  {
    target: '[data-tour="analyze"]',
    title: msg('Analyze'),
    content: msg(
      'You get a verdict, then the spells that lower your score the most. Try Example shows a result right away.'
    ),
    placement: 'bottom',
  },
]

/** Short tour, started only by the visitor from the Analyzer introduction. */
const Onboarding: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const { t } = useI18n()

  const theme = useTheme()
  return (
    <Joyride
      steps={steps.map((step) => ({
        ...step,
        title: t(String(step.title)),
        content: t(String(step.content)),
      }))}
      run
      continuous
      showSkipButton
      callback={({ status }) => {
        if (status === STATUS.FINISHED || status === STATUS.SKIPPED) onFinish()
      }}
      styles={{
        options: {
          primaryColor: theme.palette.primary.main,
          textColor: theme.palette.text.primary,
          backgroundColor: theme.palette.background.paper,
          arrowColor: theme.palette.background.paper,
          overlayColor: 'rgba(0, 0, 0, 0.35)',
          zIndex: 10000,
        },
      }}
      locale={{
        back: t('Back'),
        close: t('Close'),
        last: t('Got it'),
        next: t('Next'),
        open: t('Open the dialog'),
        skip: t('Skip tour'),
      }}
    />
  )
}

export default Onboarding
