import { useTheme } from '@mui/material/styles'
import React from 'react'
import Joyride, { STATUS, type Step } from 'react-joyride'

const steps: Step[] = [
  {
    target: '#deck-editor textarea[aria-label]',
    title: 'Your deck',
    content: 'Paste your list, one card per line. MTGA, Moxfield and MTGO exports work.',
    disableBeacon: true,
    placement: 'bottom',
  },
  {
    target: '[data-tour="analyze"]',
    title: 'Analyze',
    content:
      'You get a verdict, then the spells that lower your score the most. Try Example shows a result right away.',
    placement: 'bottom',
  },
]

/** Short tour, started only by the visitor from the Analyzer introduction. */
const Onboarding: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const theme = useTheme()
  return (
    <Joyride
      steps={steps}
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
      locale={{ back: 'Back', close: 'Close', last: 'Got it', next: 'Next', skip: 'Skip tour' }}
    />
  )
}

export default Onboarding
