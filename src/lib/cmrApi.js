import { supabase } from './supabase'
import { batchRows as staticBatch } from '../data/batch'
import { liveQueue as staticQueue } from '../data/queue'
import { getInspection } from '../data/inspection'

// One Supabase table (`cmr_documents`) backs everything. n8n writes validation
// results here; the dashboard reads them. If the table is missing or env is not
// set, every function falls back to the local demo data so the UI never breaks.

const ACTION = { blocked: 'Review', pending: 'Process', processing: 'In Use', validated: 'View' }
const PRI = { blocked: 'error', pending: 'tertiary', processing: 'outline', validated: 'primary' }
const REASON_CODES = [
  'Select reason...',
  'T01 - Scale Calibration Error',
  'T02 - Client Amended Manifest',
  'T03 - OCR Read Error',
]

const toBatchRow = (r) => ({
  pri: r.priority || PRI[r.status] || 'outline',
  id: r.cmr_id,
  carrier: r.carrier,
  time: r.arrival_time,
  status: r.status,
  action: ACTION[r.status] || 'View',
  disabled: r.status === 'processing',
})

const toQueueItem = (r) => ({
  id: r.cmr_id,
  status: r.status === 'validated' || r.status === 'blocked' ? r.status : 'review',
  carrier: r.carrier,
  time: r.arrival_time,
  place: r.place || '—',
})

const toDocument = (r) => ({
  cmrId: r.cmr_id,
  fileName: r.file_name || `${r.cmr_id}.pdf`,
  stamp: r.stamp || 'VALIDÉE',
  sender: r.sender || { name: r.carrier, lines: [] },
  consignee: r.consignee || { name: '', lines: [] },
  goods: r.goods || { marks: '', packages: '', nature: '', weightKg: '' },
  anomalies: r.anomalies || [],
  rows: r.comparison_rows || [],
  notes: r.notes || '',
  documentUrl: r.document_url || null,
  reasonCodes: REASON_CODES,
})

// Fallback rule: use demo data ONLY when Supabase is unconfigured or the query
// errors (e.g. table missing). When the table exists, trust it — an empty table
// yields an empty dashboard.

export async function fetchBatchRows() {
  if (!supabase) return staticBatch
  const { data, error } = await supabase
    .from('cmr_documents')
    .select('cmr_id,carrier,status,priority,arrival_time')
    .order('arrival_time', { ascending: true })
  if (error) return staticBatch
  return (data || []).map(toBatchRow)
}

export async function fetchQueue() {
  if (!supabase) return staticQueue
  const { data, error } = await supabase
    .from('cmr_documents')
    .select('cmr_id,carrier,status,arrival_time,place')
    .order('arrival_time', { ascending: false })
    .limit(20)
  if (error) return staticQueue
  return (data || []).map(toQueueItem)
}

export async function fetchDocument(cmrId) {
  if (!supabase) return getInspection(cmrId)
  const { data, error } = await supabase
    .from('cmr_documents')
    .select('*')
    .eq('cmr_id', cmrId)
    .maybeSingle()
  if (error) return getInspection(cmrId)
  return data ? toDocument(data) : null
}
