/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FEEDBACK_ENABLED: boolean
  readonly VITE_SENTRY_DSN?: string
  readonly VITE_ANALYSIS_METRICS_ENABLED?: 'true' | 'false'
  readonly DEV: boolean
  readonly PROD: boolean
  readonly MODE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
