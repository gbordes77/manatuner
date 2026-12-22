// Same rules before sending and before storage. Free prose cannot be fully classified.
export const maxComment = 280
export function safeComment(value) {
  if (typeof value !== 'string' || value.length > maxComment) return false
  const s = value.normalize('NFKC')
  if (
    /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]|@|:\/\/|www\.|#d=|(?:\w+\.)+(?:com|org|io|net|app|gg|fr)\b|\S{65}/iu.test(
      s
    ) ||
    /(?:\d[ ().+-]*){9}/u.test(s)
  )
    return false
  // Keep prose about changes such as "I went from 24 to 25 lands".
  if (
    /^(?:(?:deck|sideboard|commander|mainboard)\s*:?\s*)?\d{1,3}\s*x?\s+\p{L}|(?:^|\s)\d{1,3}\s*x\s*\p{L}|\([a-z0-9]{2,6}\)\s*\d+|\b(?:deck|mainboard|sideboard)\s*:\s*\d+/iu.test(
      s.trim()
    )
  )
    return false
  return !/(?:\b\d{1,3}\s+\p{L}[^0-9]*){3}|(?:\b\d{1,3}\s+\p{Lu}[^0-9]*){2}|\d+\s+\p{L}[^,;]*[,;]\s*\d+\s+\p{L}/u.test(
    s
  )
}
