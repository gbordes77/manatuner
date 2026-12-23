/* eslint-disable react-refresh/only-export-components -- the key builder is shared with the test */
import React from 'react'
import { lookup } from './core'
import { useI18n } from './context'

/** A dynamic value inside `<T>`. Its place may move in the translated sentence. */
export const V = ({ children }: { children: React.ReactNode }) => <>{children}</>

/**
 * A sentence with inline elements. `<T>Play <b>24 lands</b> in <V>{n}</V> cards</T>` has the key
 * `Play <0>24 lands</0> in {1} cards`. Elements and values are numbered in reading order.
 */
export function T({ children }: { children: React.ReactNode }) {
  const { lang } = useI18n()
  if (lang === 'en') return <>{children}</>
  const { key, slots } = describe(children)
  const entry = lookup(key)
  if (typeof entry !== 'string') {
    if (import.meta.env.DEV) console.warn(`[i18n] missing French: ${key}`)
    return <>{children}</>
  }
  return <>{rebuild(entry, slots)}</>
}

export function describe(children: React.ReactNode) {
  const slots: React.ReactElement[] = []
  const walk = (node: React.ReactNode): string => {
    if (node === null || node === undefined || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(walk).join('')
    if (!React.isValidElement(node)) return ''
    const index = slots.push(node) - 1
    if (node.type === V) return `{${index}}`
    const inner = walk((node.props as { children?: React.ReactNode }).children)
    return inner ? `<${index}>${inner}</${index}>` : `<${index}/>`
  }
  return { key: walk(children).trim(), slots }
}

function rebuild(text: string, slots: React.ReactElement[]): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  const token = /<(\d+)>(.*?)<\/\1>|<(\d+)\/>|\{(\d+)\}/gs
  let last = 0
  for (const match of text.matchAll(token)) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    last = match.index + match[0].length
    const index = Number(match[1] ?? match[3] ?? match[4])
    const slot = slots[index]
    if (!slot) continue
    nodes.push(
      match[1] === undefined
        ? React.cloneElement(slot, { key: index })
        : React.cloneElement(slot, { key: index }, ...rebuild(match[2], slots))
    )
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}
