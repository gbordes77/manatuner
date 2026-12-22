import { summarize } from './summary.mjs'

const byId = (id) => document.getElementById(id)
const labels = { yes: 'Yes', partly: 'Partly', no: 'No' }
const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 })
const rate = (n) => (n === null ? '—' : percent.format(n))
const date = (key, monthly = false) =>
  new Date(monthly ? key + '-01' : key).toLocaleDateString('fr-FR', {
    timeZone: 'UTC',
    month: 'short',
    ...(monthly ? { year: 'numeric' } : { day: 'numeric' }),
  })
const element = (tag, text, className) => {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  if (className) node.className = className
  return node
}
const dark = document.documentElement.classList
dark.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches)
byId('theme').onclick = () => dark.toggle('dark')
let rows = []
let comments = []
let filter
let limit = 10

function bar(label, fraction, number, color = 'yes') {
  const line = element('div', undefined, 'bar ' + color)
  const meter = element('progress')
  meter.max = 1
  meter.value = fraction ?? 0
  meter.setAttribute('aria-hidden', 'true')
  line.append(
    element('span', label),
    meter,
    element('span', number),
    element('strong', rate(fraction))
  )
  return line
}

function showComments(reset = true) {
  if (reset) limit = 10
  const answer = byId('answer').value
  const matches = comments.filter(
    (c) =>
      (!answer || c.answer === answer) &&
      (!filter || (c[filter.group] && c.labels.includes(filter.topic)))
  )
  byId('comments-title').textContent = 'Commentaires (' + matches.length + ')'
  byId('clear').hidden = !filter
  if (filter)
    byId('clear').textContent =
      (filter.group === 'problems' ? 'Frustrations' : 'Suggestions') + ' · ' + filter.topic + ' ×'
  const list = byId('comments')
  list.replaceChildren()
  if (!matches.length) list.append(element('p', 'Aucun commentaire pour cette sélection.'))
  for (const row of matches.slice(0, limit)) {
    const item = element('article')
    const time = element(
      'time',
      new Date(row.date).toLocaleDateString('fr-FR', { timeZone: 'UTC' })
    )
    time.dateTime = row.date
    const text = element('p', row.comment)
    text.dir = 'auto'
    item.append(time, element('strong', labels[row.answer], row.answer), text)
    list.append(item)
  }
  byId('more').hidden = limit >= matches.length
  document.querySelectorAll('.topics button').forEach((button) => {
    button.setAttribute(
      'aria-pressed',
      String(filter?.group === button.parentElement.id && filter.topic === button.value)
    )
  })
}
function render() {
  filter = undefined
  byId('answer').value = ''
  const days = Number(byId('period').value)
  const data = summarize(rows, days)
  comments = data.comments
  byId('total').textContent = data.total
  byId('written').textContent =
    comments.length + (comments.length > 1 ? ' commentaires' : ' commentaire')
  byId('rate').textContent = rate(data.rate)
  byId('distribution').replaceChildren(
    ...Object.entries(labels).map(([answer, label]) =>
      bar(label, data.total ? data[answer] / data.total : null, data[answer], answer)
    )
  )
  byId('interval').textContent = (days === 30 ? 'Jours' : 'Mois') + ' avec réponse · Yes / total'
  const trend = byId('trend')
  trend.replaceChildren()
  for (const point of data.trend.slice().reverse()) {
    trend.append(bar(date(point.period, days !== 30), point.rate, point.yes + ' / ' + point.total))
  }
  if (!data.total) trend.append(element('p', 'Aucune réponse sur cette période.'))
  for (const [group, counts] of Object.entries(data.topics)) {
    const panel = byId(group)
    panel.replaceChildren()
    const ranked = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3)
    if (!ranked.length) panel.append(element('p', 'Aucun thème détecté.'))
    for (const [topic, count] of ranked) {
      const button = element('button', topic)
      button.value = topic
      button.append(element('b', count))
      button.onclick = () => {
        filter = filter?.group === group && filter.topic === topic ? undefined : { group, topic }
        byId('answer').value = ''
        showComments()
        if (matchMedia('(max-width:900px)').matches) byId('comments-title').scrollIntoView()
      }
      panel.append(button)
    }
  }
  showComments()
  byId('report').hidden = false
}

async function request(path, token) {
  const response = await fetch('/' + path, {
    method: 'POST',
    credentials: 'omit',
    redirect: 'error',
    headers: { Authorization: 'Bearer ' + token },
  })
  if (!response.ok) throw Error()
  return response.json()
}
async function load() {
  const scope = byId('scope').value
  rows = []
  comments = []
  byId('comments').replaceChildren()
  byId('report').hidden = true
  byId('notice').hidden = scope !== 'validation'
  byId('status').textContent = 'Lecture des réponses…'
  byId('scope').disabled = byId('refresh').disabled = byId('period').disabled = true
  try {
    rows = await request(scope, sessionStorage.getItem('access'))
    sessionStorage.setItem('source', scope)
    render()
    byId('period').disabled = false
    byId('status').textContent = ''
  } catch {
    byId('status').textContent =
      'Lecture impossible. Réessayez ou rouvrez Retours ManaTuner sur ce Mac.'
  } finally {
    byId('scope').disabled = byId('refresh').disabled = false
  }
}
byId('clear').onclick = () => {
  filter = undefined
  showComments()
}
byId('answer').onchange = () => showComments()
byId('more').onclick = () => {
  limit += 10
  showComments(false)
}
byId('scope').onchange = byId('refresh').onclick = load
byId('period').onchange = render

const [code, scope] = location.hash.slice(1).split('.')
history.replaceState(null, '', '/')
try {
  if (code) {
    const { session } = await request('session', code)
    sessionStorage.setItem('access', session)
    sessionStorage.setItem('source', scope)
  }
  if (!sessionStorage.getItem('access')) throw Error()
  byId('scope').value = sessionStorage.getItem('source') === 'validation' ? 'validation' : 'live'
  await load()
} catch {
  document.querySelector('.tools').hidden = true
  byId('status').textContent = 'Accès privé. Ouvrez Retours ManaTuner depuis votre Mac.'
}
