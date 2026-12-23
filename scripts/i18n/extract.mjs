/**
 * Read every sentence of the interface from the TypeScript sources.
 * Shared by `src/i18n/__tests__/completeness.test.ts` and `npm run i18n:check`.
 *
 * - `keys`: English sentences passed to t, tn, tm, msg, msgf and <T>.
 * - `hardcoded`: English prose that a reader could see and that none of them receives.
 *
 * A string that is not interface text carries `i18n-ignore: reason` on its line or the line above,
 * or its file is listed in `NOT_INTERFACE` with a reason.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'

/** Whole files whose strings are data or code, never interface sentences. */
export const NOT_INTERFACE = {
  'src/data/landSeed.ts': 'official English card names, the identity of a card in every decklist',
  'src/data/manaProducerSeed.ts': 'official English card names',
  'src/data/auditedPathways.ts': 'official English card names',
  'src/data/sampleDecks.ts': 'decklists, imported in English',
  'src/lib/validations.ts':
    'schema messages, never displayed: an invalid draft is dropped silently',
  'src/utils/mathsReferences.ts': 'not imported by the interface',
  'src/pages/calculators/CalculatorPage.tsx': 'holds both languages side by side, `fr ? … : …`',
  'src/pages/calculators/content.ts': 'holds both languages side by side, typed by language',
}

/** Data files read by the interface through `t`: these properties are sentences, the rest is not. */
export const TRANSLATED_DATA = {
  'src/data/articlesReferenceSeed.ts': ['description', 'curatorNote'],
  'src/data/glossary.ts': ['short', 'long'],
}

const TEXT_ATTRIBUTES = new Set(
  'title label placeholder aria-label alt helperText description primary secondary subtitle subheader breadcrumb ogAlt aria-description aria-roledescription aria-valuetext tooltip heading text caption message summary unit full short'.split(
    ' '
  )
)
const TEXT_PROPERTIES = new Set(
  'title label placeholder description subtitle tagline message text heading summary hint tooltip caption detail reason note answer question body main sub headline name helper aria-label badge example engine formula tab tips q a desc sub value status metric unknown'.split(
    ' '
  )
)
const TRANSLATORS = new Set(['t', 'tn', 'tm', 'msg', 'msgf'])
const ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  mdash: '—',
  ndash: '–',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  times: '×',
  ge: '≥',
  le: '≤',
  rarr: '→',
  larr: '←',
  middot: '·',
  bull: '•',
  hellip: '…',
  asymp: '≈',
  minus: '−',
}

/** The whitespace and entity rules of the JSX compiler, so that keys match at run time. */
export function jsxText(raw) {
  const lines = raw.split(/\r\n|\n|\r/)
  let last = 0
  lines.forEach((line, i) => {
    if (/[^ \t]/.test(line)) last = i
  })
  let out = ''
  lines.forEach((line, i) => {
    let text = line.replace(/\t/g, ' ')
    if (i > 0) text = text.replace(/^ +/, '')
    if (i < lines.length - 1) text = text.replace(/ +$/, '')
    if (text) out += i === last ? text : text + ' '
  })
  return out.replace(/&(#x?[\da-f]+|\w+);/gi, (whole, name) =>
    name[0] === '#'
      ? String.fromCodePoint(
          name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1))
        )
      : (ENTITIES[name] ?? whole)
  )
}

export function sourceFiles(root) {
  return readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && /\.tsx?$/.test(entry.name) && !/\.(test|d)\./.test(entry.name)
    )
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split('\\').join('/'))
    .filter((file) => !file.includes('__tests__') && !file.startsWith('src/i18n/'))
    .sort()
}

const words = (text) => (text.match(/[A-Za-z][A-Za-z’'-]+/g) ?? []).filter((w) => /[a-z]/.test(w))
/** Two consecutive words, at least one in lower case: a sentence rather than an identifier. */
const isSentence = (text) =>
  /[A-Za-z’'][a-z’']+[,.;:!?)»”"]* +(?:[&/+·—–-] +)?[(“"«]?[A-Za-z0-9]/.test(text) && !isCss(text)
const isCss = (text) =>
  /(^|[\s(,])-?[\d.]+(px|rem|em|vh|vw|ms|s|deg|fr|%)[\s,)]|gradient\(|rgba?\(|\b(solid|dashed|ease|ease-in-out|sans-serif|monospace)\b/.test(
    `${text} `
  ) && !/[a-z]{3,}[,.]? [a-z]{2,} [a-z]{2,}/.test(text)
/** Constants that hold displayed labels, whatever their keys: `CATEGORY_LABELS`, `COLOR_NAMES`. */
const isLabelMap = (name) => /(LABEL|NAME|TITLE|COPY|MESSAGE|CHIP)S?$/i.test(name)
const isWord = (text) => /^[^A-Za-z]*[A-Z][a-z]+/.test(text) || words(text).length > 1
const BRANDS =
  /^(ManaTuner|GitHub|Scryfall|Moxfield|Discord|Reddit|Frank Karsten|Magic: The Gathering|JavaScript|BibTeX|Markdown|Guillaume Bordes|ManaTuner v|tempo-v1 ·|px system-ui|casual_edh|#deck-editor textarea\[aria-label\])$/

export function analyzeSource(file, source) {
  const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind)
  const lines = source.split('\n')
  const keys = []
  const hardcoded = []
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart()).line
  const ignored = (node) => {
    const line = lineOf(node)
    return (
      /i18n-ignore: \S/.test(lines[line]) || (line > 0 && /i18n-ignore: \S/.test(lines[line - 1]))
    )
  }
  const report = (node, text) => {
    if (!ignored(node) && !NOT_INTERFACE[file] && !TRANSLATED_DATA[file])
      hardcoded.push({
        file,
        line: lineOf(node) + 1,
        text: text.replace(/\s+/g, ' ').trim(),
        node: [node.getStart(), node.getEnd()],
      })
  }
  const addKey = (node, key, one) => keys.push({ key, one, file, line: lineOf(node) + 1 })

  const literals = (node, found = []) => {
    if (ts.isStringLiteralLike(node)) found.push(node.text)
    else if (ts.isConditionalExpression(node)) {
      literals(node.whenTrue, found)
      literals(node.whenFalse, found)
    } else if (ts.isParenthesizedExpression(node)) literals(node.expression, found)
    else if (ts.isBinaryExpression(node)) {
      literals(node.left, found)
      literals(node.right, found)
    }
    return found
  }
  const tagOf = (node) =>
    (ts.isJsxElement(node) ? node.openingElement : node).tagName?.getText() ?? ''

  /** Same numbering as `describe` in src/i18n/T.tsx. */
  const describe = (children, state = { n: 0 }) => {
    let out = ''
    for (const child of children) {
      if (ts.isJsxText(child)) out += jsxText(child.text)
      else if (ts.isJsxExpression(child)) {
        if (!child.expression) continue
        if (ts.isStringLiteralLike(child.expression)) out += child.expression.text
        else report(child, `value outside <V> in <T>: ${child.getText()}`)
      } else {
        const index = state.n++
        if (tagOf(child) === 'V') out += `{${index}}`
        else {
          const inner = ts.isJsxElement(child) ? describe(child.children, state) : ''
          out += inner ? `<${index}>${inner}</${index}>` : `<${index}/>`
        }
      }
    }
    return out
  }

  const skipCall =
    /^(console\.\w+|require|import|expect|\w*\.?(querySelector(All)?|getElementById|addEventListener|removeEventListener|includes|startsWith|endsWith|indexOf|split|join|replace|replaceAll|match|test|getItem|setItem|removeItem|createElement|getPropertyValue|get|set|has|delete))$/
  const visit = (node, shown) => {
    if (
      ts.isImportDeclaration(node) ||
      ts.isExportDeclaration(node) ||
      ts.isTypeNode(node) ||
      ts.isTypeAliasDeclaration(node) ||
      ts.isInterfaceDeclaration(node)
    )
      return
    if (ts.isCallExpression(node)) {
      const name = ts.isPropertyAccessExpression(node.expression)
        ? node.expression.name.text
        : node.expression.getText()
      if (TRANSLATORS.has(name)) {
        if (name === 'tn') {
          const [one, other] = node.arguments.map((arg) => literals(arg)[0])
          if (one === undefined || other === undefined) report(node, 'tn needs two literal forms')
          else addKey(node, other, one)
          node.arguments.slice(2).forEach((arg) => visit(arg, true))
        } else {
          literals(node.arguments[0]).forEach((key) => addKey(node, key))
          if (!ts.isStringLiteralLike(node.arguments[0])) {
            if (ts.isTemplateExpression(node.arguments[0]))
              report(node, `template literal in ${name}: ${node.arguments[0].getText()}`)
            else if (ts.isConditionalExpression(node.arguments[0]))
              visit(node.arguments[0].condition, false)
            else if (!literals(node.arguments[0]).length) visit(node.arguments[0], false)
          }
          node.arguments.slice(1).forEach((arg) => visit(arg, true))
        }
        return
      }
      if (
        skipCall.test(node.expression.getText()) ||
        (ts.isPropertyAccessExpression(node.expression) && skipCall.test(name))
      ) {
        if (ts.isPropertyAccessExpression(node.expression)) visit(node.expression.expression, shown)
        node.arguments
          .filter((arg) => !ts.isStringLiteralLike(arg))
          .forEach((arg) => visit(arg, false))
        return
      }
    }
    if (ts.isJsxElement(node) && tagOf(node) === 'T') {
      addKey(node, describe(node.children).trim())
      // Attributes and values inside the sentence still need their own translation.
      const nested = (child) => {
        if (ts.isJsxElement(child)) {
          visit(child.openingElement, false)
          child.children.forEach(nested)
        } else if (ts.isJsxSelfClosingElement(child)) visit(child, false)
        else if (ts.isJsxExpression(child) && child.expression) visit(child.expression, true)
      }
      node.children.forEach(nested)
      return
    }
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      tagOf(node) === 'Alert' &&
      /\bonClose=/.test(node.attributes.getText()) &&
      !/\bcloseText=/.test(node.attributes.getText())
    )
      report(node, 'Alert needs closeText: MUI writes "Close"')
    if (ts.isJsxText(node)) {
      const text = jsxText(node.text).trim()
      if (/[A-Za-z]{2,}/.test(text) && !BRANDS.test(text)) report(node, text)
      return
    }
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText()
      const value = node.initializer
      if (!value) return
      const owner = tagOf(node.parent.parent)
      // Diagnostic label for crash reports, never displayed.
      if (owner === 'ErrorBoundary' && name === 'label') return
      const isText = TEXT_ATTRIBUTES.has(name)
      if (ts.isStringLiteral(value)) {
        if (
          isText
            ? /[A-Za-z]{2,}/.test(value.text) && !BRANDS.test(value.text)
            : isSentence(value.text) &&
              !/^(sx|style|className|d|viewBox|rel|fontFamily|gridTemplateColumns)$/.test(name)
        )
          report(value, value.text)
      } else if (!/^(sx|style|className|component|variant)$/.test(name)) visit(value, isText)
      return
    }
    if (ts.isJsxExpression(node)) {
      if (node.expression)
        visit(
          node.expression,
          shown || ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent)
        )
      return
    }
    if (ts.isVariableDeclaration(node) && isLabelMap(node.name.getText()) && node.initializer) {
      if (ts.isObjectLiteralExpression(node.initializer)) {
        for (const property of node.initializer.properties)
          if (ts.isPropertyAssignment(property)) visit(property.initializer, true)
      } else visit(node.initializer, false)
      return
    }
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.getText().replace(/['"]/g, '')
      if (TRANSLATED_DATA[file]) {
        if (TRANSLATED_DATA[file].includes(name)) addKey(node, literals(node.initializer)[0])
        else visit(node.initializer, false)
        return
      }
      if (
        /^(@type|sx|style|fontFamily|background|transition|boxShadow|animation|border|padding|margin|gridTemplateColumns)$/.test(
          name
        )
      )
        return
      visit(node.initializer, TEXT_PROPERTIES.has(name))
      return
    }
    if (ts.isConditionalExpression(node)) {
      visit(node.condition, false)
      visit(node.whenTrue, shown)
      visit(node.whenFalse, shown)
      return
    }
    if (ts.isBinaryExpression(node)) {
      const comparison =
        /^[=!<>]=*$/.test(node.operatorToken.getText()) && node.operatorToken.getText() !== '='
      if (comparison) {
        for (const side of [node.left, node.right])
          if (!ts.isStringLiteralLike(side)) visit(side, false)
        return
      }
      visit(node.left, shown && node.operatorToken.getText() !== '&&')
      visit(node.right, shown)
      return
    }
    if (ts.isCaseClause(node)) {
      node.statements.forEach((statement) => visit(statement, false))
      return
    }
    if (ts.isElementAccessExpression(node)) {
      visit(node.expression, false)
      return
    }
    if (ts.isStringLiteralLike(node)) {
      // In a component, a lone capitalized word is a label until proven otherwise: `next: 'Next'`.
      const label = file.endsWith('x') && /^[A-Z][a-z]+$/.test(node.text)
      if (
        !BRANDS.test(node.text.trim()) &&
        (isSentence(node.text) || label || (shown && isWord(node.text)))
      )
        report(node, node.text)
      return
    }
    if (ts.isTemplateExpression(node)) {
      const fixed = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)]
      if (fixed.some(isSentence) || (shown && fixed.some((part) => /[A-Za-z]{2,}/.test(part))))
        report(node, node.getText())
      node.templateSpans.forEach((span) => visit(span.expression, shown))
      return
    }
    const passes =
      ts.isParenthesizedExpression(node) ||
      ts.isAsExpression(node) ||
      ts.isNonNullExpression(node) ||
      ts.isArrayLiteralExpression(node)
    ts.forEachChild(node, (child) => visit(child, passes && shown))
  }
  visit(sf, false)
  return { keys, hardcoded }
}

export function analyzeProject(root) {
  const keys = new Map()
  const hardcoded = []
  for (const file of sourceFiles(root)) {
    const result = analyzeSource(file, readFileSync(join(root, file), 'utf8'))
    hardcoded.push(...result.hardcoded)
    for (const entry of result.keys) {
      const known = keys.get(entry.key)
      if (known) known.where.push(`${entry.file}:${entry.line}`)
      else keys.set(entry.key, { one: entry.one, where: [`${entry.file}:${entry.line}`] })
    }
  }
  return { keys, hardcoded }
}

/** The French catalog as the site loads it. `same.json` lists what is identical on purpose. */
export function readCatalog(root) {
  const folder = join(root, 'src/i18n/fr')
  const read = (file) => JSON.parse(readFileSync(join(folder, file), 'utf8'))
  return Object.assign(
    Object.fromEntries(read('same.json').map((text) => [text, text])),
    ...readdirSync(folder)
      .filter((file) => file.endsWith('.json') && file !== 'same.json')
      .map(read)
  )
}
