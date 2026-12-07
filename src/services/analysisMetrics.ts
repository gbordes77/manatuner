export async function reportAnalysisCompleted(): Promise<void> {
  if (import.meta.env.VITE_ANALYSIS_METRICS_ENABLED !== 'true') return

  try {
    await fetch('/api/metrics/analysis-completed', {
      method: 'POST',
      // With no-referrer, WebKit can send Origin: null in same-origin mode.
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    })
  } catch {
    // The result is already available. Do not retry an increment with an unknown outcome.
  }
}
