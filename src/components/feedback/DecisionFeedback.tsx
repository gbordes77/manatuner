import CloseIcon from '@mui/icons-material/Close'
import { Box, Button, IconButton, TextField, Typography } from '@mui/material'
import { useRef, useState } from 'react'
import { maxComment, safeComment } from './comment.mjs'
import { useI18n, msg } from '../../i18n'

const hiddenKey = 'manatuner-decision-feedback-hidden'
const answers = { yes: msg('Yes'), partly: msg('Partly'), no: msg('No') } as const
type Answer = keyof typeof answers

function hidden() {
  try {
    return sessionStorage.getItem(hiddenKey) === '1'
  } catch {
    return false
  }
}

// Deliberately receives no props from the analyzer, including deck data.
export function DecisionFeedback() {
  const { t, tm } = useI18n()

  const [dismissed, setDismissed] = useState(hidden)
  const [answer, setAnswer] = useState<Answer>()
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const submission = useRef<{ body: string; key: string }>()
  const valid = safeComment(comment)

  function finish(success: boolean) {
    try {
      sessionStorage.setItem(hiddenKey, '1')
    } catch {
      // The form still closes when storage is disabled.
    }
    submission.current = undefined
    setComment('')
    if (success) setSent(true)
    else setDismissed(true)
  }

  async function send() {
    if (!answer || !valid || sending) return
    setError('')
    setSending(true)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    try {
      const body = JSON.stringify({ answer, comment: comment.trim() })
      if (submission.current?.body !== body) {
        submission.current = { body, key: crypto.randomUUID() }
      }
      const response = await fetch('/api/feedback', {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': submission.current.key },
        body,
        signal: controller.signal,
      })
      if (response.status === 204) finish(true)
      else if (response.status === 429)
        setError(msg('Feedback limit reached. Please try again later.'))
      else if (response.status === 400)
        setError(msg('Please check your comment or send just your answer.'))
      else throw Error()
    } catch {
      setError(msg('We couldn’t confirm delivery. Your reply is still here. Please try again.'))
    } finally {
      clearTimeout(timer)
      setSending(false)
    }
  }

  if (dismissed) return null
  return (
    <Box
      component="aside"
      aria-label={t('Optional feedback')}
      sx={{
        mt: 2,
        position: 'relative',
        zIndex: 1,
        maxWidth: 890,
        containerType: 'inline-size',
        mx: 'auto',
        borderRadius: '16px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#22262d' : '#f5f8fc'),
        p: { xs: 1.5, sm: 2 },
        '@media print': { display: 'none' },
      }}
    >
      <Box role="status">{sent && t('Thank you for helping improve ManaTuner.')}</Box>
      {!sent && (
        <>
          <Box
            sx={{
              display: 'grid',
              alignItems: 'center',
              gap: 1.5,
              '@container (min-width: 710px)': {
                gridTemplateColumns: 'minmax(0, 1fr) 270px',
                pr: 5,
              },
            }}
          >
            <Typography
              id="feedback-question"
              variant="body2"
              fontWeight={650}
              sx={{ fontSize: '0.95rem', pr: 5, '@container (min-width: 710px)': { pr: 0 } }}
            >
              {t('Did ManaTuner help you make a better deckbuilding decision?')}
            </Typography>
            <IconButton
              aria-label={t('Dismiss for this session')}
              onClick={() => finish(false)}
              disabled={sending}
              sx={{
                width: 44,
                height: 44,
                color: 'text.secondary',
                position: 'absolute',
                top: { xs: '10px', sm: '16px' },
                right: '6px',
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
            <Box
              role="radiogroup"
              aria-labelledby="feedback-question"
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 1,
                maxWidth: 360,
              }}
            >
              {(Object.keys(answers) as Answer[]).map((value) => (
                <Box
                  component="label"
                  key={value}
                  sx={{
                    position: 'relative',
                    cursor: sending ? 'wait' : 'pointer',
                    '& input': {
                      position: 'absolute',
                      opacity: 0,
                      inset: 0,
                      m: 0,
                      width: '100%',
                      height: '100%',
                      cursor: 'inherit',
                    },
                    '& input:focus-visible + span': {
                      outline: '2px solid',
                      outlineColor: 'primary.main',
                      outlineOffset: 3,
                    },
                    '&:hover span': { borderColor: 'primary.main' },
                  }}
                >
                  <input
                    type="radio"
                    name="decision-feedback"
                    value={value}
                    checked={answer === value}
                    disabled={sending}
                    onChange={() => {
                      setAnswer(value)
                      setError('')
                    }}
                  />
                  <Box
                    component="span"
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      minHeight: 44,
                      borderRadius: '12px',
                      border: '1px solid',
                      borderColor: answer === value ? 'primary.main' : 'text.secondary',
                      bgcolor: answer === value ? 'primary.main' : 'background.paper',
                      color: answer === value ? 'primary.contrastText' : 'text.primary',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                    }}
                  >
                    {t(answers[value])}
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
          {answer && (
            <>
              <TextField
                fullWidth
                multiline
                minRows={2}
                maxRows={5}
                value={comment}
                sx={{ mt: 2.5, '& textarea': { fontSize: 16 } }}
                label={t('Comment (optional)')}
                error={!valid}
                placeholder={
                  answer === 'yes'
                    ? t('What helped you decide?')
                    : t('What was missing or unclear?')
                }
                disabled={sending}
                inputProps={{ maxLength: maxComment, spellCheck: false }}
                onChange={(event) => {
                  setComment(event.target.value)
                  setError('')
                }}
                helperText={
                  (valid
                    ? t('Leave out decklists, links and personal details.')
                    : t(
                        'Use a single line of plain text without decklists, links or personal details.'
                      )) +
                  ' ' +
                  comment.length +
                  '/' +
                  maxComment
                }
              />
              {error && (
                <Typography role="alert" color="error" variant="body2" mt={1}>
                  {tm(error)}
                </Typography>
              )}
              <Box display="flex" flexWrap="wrap" alignItems="center" gap={1.5} mt={1.5}>
                <Button
                  variant="contained"
                  disableElevation
                  disabled={!valid || sending}
                  onClick={send}
                  sx={{ minHeight: 44, textTransform: 'none' }}
                >
                  {sending ? t('Sending…') : t('Send feedback')}
                </Button>
                <Typography variant="caption" color="text.secondary" sx={{ flex: '1 1 165px' }}>
                  {t('Private feedback. No deck is attached.')}
                </Typography>
              </Box>
            </>
          )}
        </>
      )}
    </Box>
  )
}
