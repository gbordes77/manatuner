import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DecisionFeedback } from './DecisionFeedback'

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.unstubAllGlobals()
})

it('is voluntary, dismissible for the tab, and silent until Send', () => {
  const request = vi.fn()
  vi.stubGlobal('fetch', request)
  const { unmount } = render(<DecisionFeedback />)
  expect(screen.queryByRole('textbox')).toBeNull()
  fireEvent.click(screen.getByRole('radio', { name: 'Partly' }))
  expect(screen.getByRole('textbox')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /Dismiss/ }))
  unmount()
  render(<DecisionFeedback />)
  expect(screen.queryByRole('radio')).toBeNull()
  expect(request).not.toHaveBeenCalled()
})

it('blocks pasted lists, preserves a failed draft, and retries with the same submission key', async () => {
  const request = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValueOnce({ status: 204 })
  vi.stubGlobal('fetch', request)
  render(<DecisionFeedback />)
  fireEvent.click(screen.getByRole('radio', { name: 'No' }))
  const send = screen.getByRole('button', { name: 'Send feedback' })
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: '4 Opt\n56 Island' } })
  expect(send).toBeDisabled()
  fireEvent.change(input, { target: { value: 'Compare 2 versions on 1 screen' } })
  fireEvent.click(send)
  expect(await screen.findByRole('alert')).toHaveTextContent('try again')
  expect(input).toHaveValue('Compare 2 versions on 1 screen')
  fireEvent.click(send)
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Thank you'))
  expect(request).toHaveBeenCalledTimes(2)
  const [url, init] = request.mock.calls[0]
  expect(url).toBe('/api/feedback')
  expect(init.credentials).toBe('omit')
  expect(init.referrerPolicy).toBe('no-referrer')
  expect(JSON.parse(init.body)).toEqual({ answer: 'no', comment: 'Compare 2 versions on 1 screen' })
  expect(request.mock.calls[1][1].headers).toEqual(init.headers)
  expect(sessionStorage.getItem('manatuner-decision-feedback-hidden')).toBe('1')
})

it('accepts a vote without a comment and never confirms a rate-limited write', async () => {
  const request = vi.fn().mockResolvedValue({ status: 429 })
  vi.stubGlobal('fetch', request)
  render(<DecisionFeedback />)
  fireEvent.click(screen.getByRole('radio', { name: 'Yes' }))
  fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('limit')
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ answer: 'yes', comment: '' })
  expect(screen.queryByText(/Thank you/)).toBeNull()
})
