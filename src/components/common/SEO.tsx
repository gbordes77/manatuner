import { useMemo } from 'react'
import { Helmet } from 'react-helmet-async'
import { BASE_URL, buildBreadcrumbs } from './seoMetadata'
import { useI18n } from '../../i18n'
import { localizePath, toEnglishPath } from '../../i18n/routes'

interface SEOProps {
  title: string
  description: string
  /** English path of the page. The address of the current language is derived from it. */
  path: string
  ogImage?: string
  ogAlt?: string
  breadcrumb?: string
  jsonLd?: Record<string, unknown>
  noindex?: boolean
}

export const SEO: React.FC<SEOProps> = ({
  title,
  description,
  path,
  ogImage = `${BASE_URL}/og-manatuner.jpg`,
  ogAlt,
  breadcrumb,
  jsonLd,
  noindex = false,
}) => {
  const { t, lang } = useI18n()
  const english = toEnglishPath(path)
  const french = localizePath(path, 'fr')
  const url = `${BASE_URL}${lang === 'fr' ? french : english}`
  const imageAlt =
    ogAlt ?? t('ManaTuner · MTG mana base calculator and competitive reading library')
  // Escape `<` so any literal `</script>` in serialized fields cannot
  // break out of the JSON-LD <script> block. Harmless for parsers
  // (they'll decode \u003c), critical if a future seed ever contains
  // `</script>` in a curatorNote or description.
  const jsonLdString = useMemo(
    () => (jsonLd ? JSON.stringify(jsonLd).replace(/</g, '\\u003c') : null),
    [jsonLd]
  )
  const breadcrumbsString = useMemo(
    () =>
      noindex || english === '/'
        ? null
        : JSON.stringify(buildBreadcrumbs(english, breadcrumb, lang)).replace(/</g, '\\u003c'),
    [english, noindex, breadcrumb, lang]
  )

  return (
    <Helmet htmlAttributes={{ lang: lang === 'fr' ? 'fr' : 'en-US' }}>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta
        name="robots"
        content={noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}
      />
      <link rel="alternate" hrefLang="en" href={BASE_URL + english} />
      <link rel="alternate" hrefLang="fr" href={BASE_URL + french} />
      <link rel="alternate" hrefLang="x-default" href={BASE_URL + english} />
      <meta property="og:locale" content={lang === 'fr' ? 'fr_FR' : 'en_US'} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={imageAlt} />
      <meta property="og:site_name" content="ManaTuner" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={imageAlt} />

      {jsonLdString && <script type="application/ld+json">{jsonLdString}</script>}
      {breadcrumbsString && <script type="application/ld+json">{breadcrumbsString}</script>}
    </Helmet>
  )
}
