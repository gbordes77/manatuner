import React from 'react'
import {
  Link as RouterLink,
  Navigate as RouterNavigate,
  type LinkProps,
  type NavigateProps,
} from 'react-router-dom'
import { useI18n } from './context'

/** Router link written with the English path, rendered in the current language. */
export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, ...props },
  ref
) {
  const { href } = useI18n()
  return <RouterLink ref={ref} to={typeof to === 'string' ? href(to) : to} {...props} />
})

export function Navigate({ to, ...props }: NavigateProps) {
  const { href } = useI18n()
  return <RouterNavigate to={typeof to === 'string' ? href(to) : to} {...props} />
}
