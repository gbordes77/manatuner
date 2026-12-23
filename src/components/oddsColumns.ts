/** One grid for the header and every row, so that both percentages stay aligned. */
export const oddsColumns = {
  display: 'grid',
  gridTemplateColumns: {
    xs: 'minmax(0, 1fr) 3.1rem 3.6rem',
    sm: 'minmax(0, 1fr) minmax(110px, 30%) 4.6rem 4.6rem',
  },
  columnGap: { xs: 1, sm: 2 },
} as const
