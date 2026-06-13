// KPI cards + table rows for the Batch View (global queue dashboard).
export const kpis = [
  { label: 'Pending Items', value: '142', icon: 'inbox_customize', tone: 'error' },
  { label: 'System Uptime', value: '98.4%', icon: 'monitoring', tone: 'secondary' },
  { label: 'Avg. Processing', value: '28s', icon: 'timer', tone: 'neutral' },
]

export const statusTabs = ['All Status', 'Pending', 'Processing', 'Blocked']

const CARRIERS = [
  'Transports El Djazaïr',
  'Soditrans France',
  'Oceanic Transit Co.',
  'Swift Haulage',
  'Global Freightways',
  'Apex Logistics',
  'Milano Freight',
  'Logistik GmbH',
]
const STATUSES = ['blocked', 'pending', 'processing', 'validated']
const PRI = { blocked: 'error', pending: 'tertiary', processing: 'outline', validated: 'primary' }
const ACTION = { blocked: 'Review', pending: 'Process', processing: 'In Use', validated: 'View' }

// Deterministically generate 142 rows so filtering + pagination genuinely work.
function buildRows() {
  const rows = []
  for (let i = 0; i < 142; i++) {
    const status = STATUSES[i % STATUSES.length]
    const carrier = CARRIERS[i % CARRIERS.length]
    const h = String(8 + Math.floor(i / 12)).padStart(2, '0')
    const m = String((i * 7) % 60).padStart(2, '0')
    const s = String((i * 13) % 60).padStart(2, '0')
    rows.push({
      pri: PRI[status],
      id: `CMR-${9982 + i}-${String.fromCharCode(65 + (i % 6))}${(i % 9) + 1}`,
      carrier,
      time: `${h}:${m}:${s} CET`,
      status,
      action: ACTION[status],
      disabled: status === 'processing',
    })
  }
  return rows
}

export const batchRows = buildRows()
export const PAGE_SIZE = 8
