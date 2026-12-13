import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { normalizeDeckName } from '../../lib/deckName'
import { AnalysisResult } from '../../services/deckAnalyzer'

interface SnackbarState {
  open: boolean
  message: string
  severity: 'success' | 'warning' | 'error' | 'info'
}

export interface DeckRevision {
  readonly revision: number
  readonly deckList: string
  readonly deckName: string
}

interface AnalyzerState {
  deckList: string
  deckName: string
  analysisResult: AnalysisResult | null
  analyzedDeck: DeckRevision | null
  deckRevision: number
  isAnalyzing: boolean
  isDeckMinimized: boolean
  activeTab: number
  snackbar: SnackbarState
}

export const initialAnalyzerState: AnalyzerState = {
  deckList: '',
  deckName: '',
  analysisResult: null,
  analyzedDeck: null,
  deckRevision: 0,
  isAnalyzing: false,
  isDeckMinimized: false,
  activeTab: 0,
  snackbar: {
    open: false,
    message: '',
    severity: 'success',
  },
}

function invalidateDeck(state: AnalyzerState) {
  state.deckRevision += 1
  state.analysisResult = null
  state.analyzedDeck = null
  state.isAnalyzing = false
  state.isDeckMinimized = false
}

const analyzerSlice = createSlice({
  name: 'analyzer',
  initialState: initialAnalyzerState,
  reducers: {
    invalidateAnalysis: (state) => {
      invalidateDeck(state)
    },

    setDeckList: (state, action: PayloadAction<string>) => {
      if (state.deckList === action.payload) return
      state.deckList = action.payload
      invalidateDeck(state)
    },

    setDeckName: (state, action: PayloadAction<string>) => {
      const name = normalizeDeckName(action.payload)
      if (state.deckName === name) return
      state.deckName = name
      invalidateDeck(state)
    },

    setAnalysisResult: {
      prepare: (result: AnalysisResult | null, deck?: DeckRevision) => ({
        payload: { result, deck },
      }),
      reducer: (
        state,
        {
          payload: { result, deck },
        }: PayloadAction<{
          result: AnalysisResult | null
          deck?: DeckRevision
        }>
      ) => {
        if (deck && deck.revision !== state.deckRevision) return
        state.analysisResult = result
        state.analyzedDeck = result
          ? (deck ?? {
              revision: state.deckRevision,
              deckList: state.deckList.trim(),
              deckName: state.deckName,
            })
          : null
        state.isAnalyzing = false
        state.isDeckMinimized = Boolean(result)
      },
    },

    setIsAnalyzing: (state, action: PayloadAction<boolean>) => {
      state.isAnalyzing = action.payload
    },

    setIsDeckMinimized: (state, action: PayloadAction<boolean>) => {
      state.isDeckMinimized = action.payload
    },

    setActiveTab: (state, action: PayloadAction<number>) => {
      state.activeTab = action.payload
    },

    showSnackbar: (state, action: PayloadAction<Omit<SnackbarState, 'open'>>) => {
      state.snackbar = {
        open: true,
        message: action.payload.message,
        severity: action.payload.severity,
      }
    },

    hideSnackbar: (state) => {
      state.snackbar.open = false
    },

    clearAnalyzer: (state) => {
      state.deckList = ''
      state.deckName = ''
      invalidateDeck(state)
      state.activeTab = 0
    },
  },
})

export const {
  setDeckList,
  invalidateAnalysis,
  setDeckName,
  setAnalysisResult,
  setIsAnalyzing,
  setIsDeckMinimized,
  setActiveTab,
  showSnackbar,
  hideSnackbar,
  clearAnalyzer,
} = analyzerSlice.actions

export default analyzerSlice.reducer
