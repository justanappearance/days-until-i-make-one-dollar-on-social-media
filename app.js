const MONTH_NAMES = ['January','February','March','April','May','June',
  'July','August','September','October','November','December']
const DAY_HEADERS = ['Su','Mo','Tu','We','Th','Fr','Sa']
const START_DATE = new Date(2026, 6, 27) // July 27, 2026 — the day this goal was set

const GROWTH_PLATFORMS = [
  { key: 'youtube', label: 'YouTube (Main)', color: '#ef4444' },
  { key: 'youtube2', label: 'YouTube (2nd Channel)', color: '#f97316' },
  { key: 'instagram', label: 'Instagram', color: '#eab308' },
  { key: 'tiktok', label: 'TikTok', color: '#38bdf8' },
]


function formatDate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function renderMonth(year, month, todayStr, entryMap, today) {
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const startDow = firstDay.getDay()

  const monthEl = document.createElement('div')
  monthEl.className = 'month'

  const nameEl = document.createElement('div')
  nameEl.className = 'month-name'
  nameEl.textContent = `${MONTH_NAMES[month]} ${year}`
  monthEl.appendChild(nameEl)

  const headersEl = document.createElement('div')
  headersEl.className = 'day-headers'
  for (const label of DAY_HEADERS) {
    const h = document.createElement('div')
    h.className = 'day-header'
    h.textContent = label
    headersEl.appendChild(h)
  }
  monthEl.appendChild(headersEl)

  const gridEl = document.createElement('div')
  gridEl.className = 'day-grid'

  for (let i = 0; i < startDow; i++) {
    const blank = document.createElement('div')
    blank.className = 'day-cell empty'
    gridEl.appendChild(blank)
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day)
    const dateStr = formatDate(date)
    const isFuture = date > today
    const isBeforeStart = date < START_DATE
    const isToday = dateStr === todayStr

    const cell = document.createElement('div')
    cell.className = 'day-cell'

    if (isBeforeStart || isFuture) {
      cell.classList.add('empty')
    } else if (entryMap[dateStr]) {
      cell.classList.add('milestone')
    } else {
      cell.classList.add('counted')
    }

    if (isToday) cell.classList.add('today')
    if (dateStr === formatDate(START_DATE)) cell.classList.add('start')

    const num = document.createElement('span')
    num.className = 'day-number'
    num.textContent = day
    cell.appendChild(num)

    gridEl.appendChild(cell)
  }

  monthEl.appendChild(gridEl)
  return monthEl
}

function renderGrowthChart(stats) {
  const startStr = formatDate(START_DATE)
  const byPlatform = {}
  for (const row of stats) {
    if (row.date < startStr) continue
    if (!byPlatform[row.platform]) byPlatform[row.platform] = []
    byPlatform[row.platform].push(row)
  }

  const hasData = Object.keys(byPlatform).length > 0
  document.getElementById('growth-empty').hidden = hasData
  if (!hasData) return

  const allDates = [...new Set(stats.filter(r => r.date >= startStr).map(r => r.date))].sort()

  const datasets = GROWTH_PLATFORMS.filter(p => byPlatform[p.key]).map(p => {
    const rowsByDate = Object.fromEntries(byPlatform[p.key].map(r => [r.date, r.count]))
    return {
      label: p.label,
      data: allDates.map(d => rowsByDate[d] ?? null),
      borderColor: p.color,
      backgroundColor: p.color,
      spanGaps: true,
      tension: 0.2,
      pointRadius: 2,
      pointHitRadius: 15,
    }
  })

  if (byPlatform.youtube || byPlatform.youtube2) {
    const mainByDate = Object.fromEntries((byPlatform.youtube ?? []).map(r => [r.date, r.count]))
    const secondByDate = Object.fromEntries((byPlatform.youtube2 ?? []).map(r => [r.date, r.count]))
    datasets.push({
      label: 'YouTube (Total)',
      data: allDates.map(d => {
        if (!(d in mainByDate) && !(d in secondByDate)) return null
        return (mainByDate[d] ?? 0) + (secondByDate[d] ?? 0)
      }),
      borderColor: '#a855f7',
      backgroundColor: '#a855f7',
      borderDash: [5, 5],
      spanGaps: true,
      tension: 0.2,
      pointRadius: 2,
      pointHitRadius: 15,
    })
  }

  new Chart(document.getElementById('growth-chart'), {
    type: 'line',
    data: {
      labels: allDates,
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Sub / Follower Count',
          align: 'center',
          color: '#f8fafc',
          font: { size: 15, weight: '600' },
          padding: { bottom: 16 },
        },
        legend: {
          position: 'bottom',
          align: 'center',
          labels: { color: '#f8fafc', boxWidth: 12, boxHeight: 12, padding: 16 },
        },
        tooltip: {
          backgroundColor: '#1e293b',
          titleColor: '#f8fafc',
          bodyColor: '#f8fafc',
          borderColor: '#334155',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 10,
          boxPadding: 4,
          displayColors: true,
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 8 } },
        y: { grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
      },
    },
  })
}

function renderTotalPostsChart(stats) {
  const startStr = formatDate(START_DATE)
  const byPlatform = {}
  for (const row of stats) {
    if (row.date < startStr) continue
    if (!row.platform.endsWith('_posts')) continue
    const key = row.platform.slice(0, -'_posts'.length)
    if (!byPlatform[key]) byPlatform[key] = []
    byPlatform[key].push(row)
  }

  const hasData = Object.keys(byPlatform).length > 0
  document.getElementById('total-posts-empty').hidden = hasData
  if (!hasData) return

  const allDates = [...new Set(Object.values(byPlatform).flat().map(r => r.date))].sort()

  const datasets = GROWTH_PLATFORMS.filter(p => byPlatform[p.key]).map(p => {
    const rowsByDate = Object.fromEntries(byPlatform[p.key].map(r => [r.date, r.count]))
    return {
      label: p.label,
      data: allDates.map(d => rowsByDate[d] ?? null),
      borderColor: p.color,
      backgroundColor: p.color,
      spanGaps: true,
      tension: 0.2,
      pointRadius: 2,
      pointHitRadius: 15,
    }
  })

  if (byPlatform.youtube || byPlatform.youtube2) {
    const mainByDate = Object.fromEntries((byPlatform.youtube ?? []).map(r => [r.date, r.count]))
    const secondByDate = Object.fromEntries((byPlatform.youtube2 ?? []).map(r => [r.date, r.count]))
    datasets.push({
      label: 'YouTube (Total)',
      data: allDates.map(d => {
        if (!(d in mainByDate) && !(d in secondByDate)) return null
        return (mainByDate[d] ?? 0) + (secondByDate[d] ?? 0)
      }),
      borderColor: '#a855f7',
      backgroundColor: '#a855f7',
      borderDash: [5, 5],
      spanGaps: true,
      tension: 0.2,
      pointRadius: 2,
      pointHitRadius: 15,
    })
  }

  new Chart(document.getElementById('total-posts-chart'), {
    type: 'line',
    data: {
      labels: allDates,
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Total Posts Over Time',
          align: 'center',
          color: '#f8fafc',
          font: { size: 15, weight: '600' },
          padding: { bottom: 16 },
        },
        legend: {
          position: 'bottom',
          align: 'center',
          labels: { color: '#f8fafc', boxWidth: 12, boxHeight: 12, padding: 16 },
        },
        tooltip: {
          backgroundColor: '#1e293b',
          titleColor: '#f8fafc',
          bodyColor: '#f8fafc',
          borderColor: '#334155',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 10,
          boxPadding: 4,
          displayColors: true,
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 8 } },
        y: { grid: { color: '#334155' }, ticks: { color: '#94a3b8', precision: 0 } },
      },
    },
  })
}

// Post/video counts are stored as running totals, so frequency is the diff between
// a date and the previous date that has data for that platform (usually "yesterday",
// but skips cleanly over any missed collection days).
function diffsByDate(rows) {
  const sorted = [...rows].sort((a, b) => (a.date < b.date ? -1 : 1))
  const diffs = {}
  for (let i = 1; i < sorted.length; i++) {
    diffs[sorted[i].date] = sorted[i].count - sorted[i - 1].count
  }
  return diffs
}

function renderPostFrequencyChart(stats) {
  const startStr = formatDate(START_DATE)
  const byPlatform = {}
  for (const row of stats) {
    if (row.date < startStr) continue
    if (!row.platform.endsWith('_posts')) continue
    const key = row.platform.slice(0, -'_posts'.length)
    if (!byPlatform[key]) byPlatform[key] = []
    byPlatform[key].push(row)
  }

  const hasData = Object.values(byPlatform).some(rows => rows.length > 1)
  document.getElementById('posts-empty').hidden = hasData
  if (!hasData) return

  const allDates = [...new Set(Object.values(byPlatform).flat().map(r => r.date))].sort()

  const datasets = GROWTH_PLATFORMS.filter(p => byPlatform[p.key]).map(p => {
    const diffs = diffsByDate(byPlatform[p.key])
    return {
      label: p.label,
      data: allDates.map(d => diffs[d] ?? null),
      backgroundColor: p.color,
      borderColor: p.color,
      borderRadius: 4,
    }
  })

  if (byPlatform.youtube || byPlatform.youtube2) {
    const mainDiffs = diffsByDate(byPlatform.youtube ?? [])
    const secondDiffs = diffsByDate(byPlatform.youtube2 ?? [])
    datasets.push({
      label: 'YouTube (Total)',
      data: allDates.map(d => {
        if (!(d in mainDiffs) && !(d in secondDiffs)) return null
        return (mainDiffs[d] ?? 0) + (secondDiffs[d] ?? 0)
      }),
      backgroundColor: '#a855f7',
      borderColor: '#a855f7',
      borderRadius: 4,
    })
  }

  new Chart(document.getElementById('posts-chart'), {
    type: 'bar',
    data: {
      labels: allDates,
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: 'Posting Frequency (posts/day, approximate)',
          align: 'center',
          color: '#f8fafc',
          font: { size: 15, weight: '600' },
          padding: { bottom: 16 },
        },
        legend: {
          position: 'bottom',
          align: 'center',
          labels: { color: '#f8fafc', boxWidth: 12, boxHeight: 12, padding: 16 },
        },
        tooltip: {
          backgroundColor: '#1e293b',
          titleColor: '#f8fafc',
          bodyColor: '#f8fafc',
          borderColor: '#334155',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 10,
          boxPadding: 4,
          displayColors: true,
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 8 } },
        y: { grid: { color: '#334155' }, ticks: { color: '#94a3b8', precision: 0 } },
      },
    },
  })
}

async function init() {
  const calendar = document.getElementById('calendar')
  calendar.innerHTML = '<p class="loading">Loading...</p>'

  let entries = []
  try {
    const resp = await fetch('/api/entries')
    if (resp.ok) entries = await resp.json()
  } catch (e) {
    console.error('Failed to load entries', e)
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayStr = formatDate(today)

  const entryMap = {}
  for (const e of entries) entryMap[e.date] = e

  const dayCount = Math.floor((today - START_DATE) / 864e5) + 1 // inclusive of start date; keeps counting forever
  document.getElementById('day-count').textContent = dayCount

  let stats = []
  try {
    const resp = await fetch('/api/stats')
    if (resp.ok) stats = await resp.json()
  } catch (e) {
    console.error('Failed to load platform stats', e)
  }
  renderGrowthChart(stats)
  renderTotalPostsChart(stats)
  renderPostFrequencyChart(stats)

  calendar.innerHTML = ''

  let cursor = new Date(START_DATE.getFullYear(), START_DATE.getMonth(), 1)
  const end = new Date(today.getFullYear(), today.getMonth(), 1)
  while (cursor <= end) {
    calendar.appendChild(renderMonth(cursor.getFullYear(), cursor.getMonth(), todayStr, entryMap, today))
    cursor.setMonth(cursor.getMonth() + 1)
  }
}

init()
