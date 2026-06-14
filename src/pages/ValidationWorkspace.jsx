import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import TopBar from '../components/TopBar'
import StatusChip from '../components/StatusChip'
import Icon from '../components/Icon'
import Skeleton from '../components/Skeleton'
import { useToast } from '../components/Toast'
import { useUpload } from '../context/UploadContext'
import { liveQueue } from '../data/queue'
import { getInspection } from '../data/inspection'
import { fetchQueue, fetchDocument } from '../lib/cmrApi'
import { isSupabaseConfigured } from '../lib/supabase'

function QueueCard({ item, active, onSelect }) {
  return (
    <button
      onClick={() => onSelect(item.id)}
      className={
        active
          ? 'w-full text-left p-3.5 border border-border-subtle rounded bg-secondary-fixed-dim/20 flex flex-col gap-2.5 relative overflow-hidden group'
          : 'w-full text-left p-3.5 border border-border-subtle rounded bg-surface hover:bg-surface-bright flex flex-col gap-2.5 transition-colors'
      }
    >
      {active && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />}
      <div className={`flex justify-between items-start ${active ? 'pl-1' : ''}`}>
        <span
          className={`font-mono-data text-mono-data ${active ? 'text-text-main font-bold' : 'text-text-muted'}`}
        >
          {item.id}
        </span>
        <StatusChip status={item.status} />
      </div>
      <div className={`font-body-sm text-body-sm text-text-main ${active ? 'pl-1' : ''}`}>
        {item.carrier}
      </div>
      <div className={`flex justify-between items-center mt-1 ${active ? 'pl-1' : ''}`}>
        <span className="font-body-sm text-body-sm text-text-muted">
          {item.time} • {item.place}
        </span>
        {active && (
          <Icon
            name="arrow_forward"
            className="text-primary text-sm group-hover:translate-x-1 transition-transform"
          />
        )}
      </div>
    </button>
  )
}

export default function ValidationWorkspace() {
  const notify = useToast()
  const { refreshToken, openUpload } = useUpload()
  const [params] = useSearchParams()
  const initial = params.get('cmr') || 'CMR-DZ-9823'

  const [selectedId, setSelectedId] = useState(initial)
  const [queueSearch, setQueueSearch] = useState('')
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [decision, setDecision] = useState(null) // 'approved' | 'rejected'
  const [invoice, setInvoice] = useState(null)
  const [viewMode, setViewMode] = useState('scan') // 'scan' (real doc) | 'data' (reconstruction)
  const [doc, setDoc] = useState(() => (isSupabaseConfigured ? null : getInspection(initial)))
  const [queueData, setQueueData] = useState(isSupabaseConfigured ? [] : liveQueue)
  // Skeletons on the initial fetch only (realtime refreshes keep current data).
  const [queueLoading, setQueueLoading] = useState(isSupabaseConfigured)
  const [docLoading, setDocLoading] = useState(isSupabaseConfigured)

  // Load the live queue from Supabase once (empty table → empty queue).
  useEffect(() => {
    let alive = true
    fetchQueue().then((q) => {
      if (!alive) return
      if (Array.isArray(q)) setQueueData(q)
      setQueueLoading(false)
    })
    return () => {
      alive = false
    }
  }, [refreshToken])

  // Load the selected document from Supabase (null when it isn't in the DB).
  useEffect(() => {
    let alive = true
    fetchDocument(selectedId).then((data) => {
      if (!alive) return
      setDoc(data)
      setDocLoading(false)
    })
    return () => {
      alive = false
    }
  }, [selectedId, refreshToken])

  const d = doc

  // Field-level rejection: derive the failing fields + human reasons straight
  // from the comparison rows the AI produced — never hardcoded text.
  const mismatchFields = useMemo(
    () => new Set((d?.rows || []).filter((r) => r.mismatch).map((r) => r.field)),
    [d]
  )
  const rejectionReasons = useMemo(
    () =>
      (d?.rows || [])
        .filter((r) => r.mismatch)
        .map((r) => ({ field: r.field, expected: r.expected, extracted: r.extracted })),
    [d]
  )
  // Map a CMR comparison field onto its cell in the reconstructed document.
  const flag = (field) =>
    mismatchFields.has(field)
      ? 'outline outline-2 outline-error/70 bg-error/5 rounded-sm'
      : ''

  // Keep the picked queue item visible even if it arrived via ?cmr= deep link.
  const queue = useMemo(() => {
    const base = queueData.map((q) => ({ ...q }))
    if (d && !base.some((q) => q.id === selectedId)) {
      base.unshift({
        id: selectedId,
        status: 'review',
        carrier: d.sender?.name || '—',
        time: 'now',
        place: '—',
      })
    }
    const q = queueSearch.trim().toLowerCase()
    return base.filter(
      (it) => !q || it.id.toLowerCase().includes(q) || it.carrier.toLowerCase().includes(q)
    )
  }, [selectedId, queueSearch, d, queueData])

  const selectDoc = (id) => {
    setSelectedId(id)
    setDecision(null)
    setInvoice(null)
    setZoom(1)
    setRotation(0)
    setViewMode('scan')
  }

  const handleApprove = () => {
    const num = `PRO-${selectedId.replace(/[^0-9]/g, '').slice(0, 6) || '000000'}`
    setDecision('approved')
    const from = d.sender.lines?.at(-1) || d.sender.name
    const to = d.consignee.lines?.at(-1) || d.consignee.name
    setInvoice({
      number: num,
      client: d.consignee.name,
      route: `${from} → ${to}`,
      amount: '1 850,00 €',
    })
    notify('Facture générée', 'success')
  }

  const handleReject = () => {
    setDecision('rejected')
    setInvoice(null)
    notify('Document rejeté — renvoyé au transporteur', 'error')
  }

  const stamp =
    decision === 'approved' ? 'VALIDÉE' : decision === 'rejected' ? 'BLOQUÉE' : d?.stamp

  const hasScan = Boolean(d?.documentUrl)
  const showScan = viewMode === 'scan' && hasScan
  const isPdf = /\.pdf(\?|$)/i.test(d?.documentUrl || '')

  return (
    <>
      <TopBar />
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT — Live Queue */}
        <div className="w-queue-pane bg-surface border-r border-border-subtle flex flex-col shrink-0">
          <div className="px-5 py-4 border-b border-border-subtle bg-surface-bright flex justify-between items-center">
            <span className="font-headline-md text-headline-md text-text-main">LIVE QUEUE</span>
            <span className="bg-surface-container text-on-surface-variant px-2 py-0.5 rounded font-label-caps text-label-caps">
              {queue.length} TASKS
            </span>
          </div>
          <div className="p-3">
            <div className="relative">
              <Icon
                name="search"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-sm"
              />
              <input
                type="text"
                data-testid="queue-search"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder="Search CMR..."
                className="w-full pl-9 pr-3 py-1.5 border border-border-subtle rounded text-body-sm font-body-sm focus:outline-none focus:border-l-2 focus:border-l-primary bg-surface"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-3 pb-3 flex flex-col gap-2.5 scrollbar-hide">
            {queueLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-full p-3.5 border border-border-subtle rounded bg-surface flex flex-col gap-2.5"
                  >
                    <div className="flex justify-between items-start">
                      <Skeleton className="h-3 w-28" />
                      <Skeleton className="h-4 w-14 rounded" />
                    </div>
                    <Skeleton className="h-3 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                ))
              : queue.map((item) => (
                  <QueueCard
                    key={item.id}
                    item={item}
                    active={item.id === selectedId}
                    onSelect={selectDoc}
                  />
                ))}
          </div>
        </div>

        {d ? (
          <>
        {/* MIDDLE — Document Viewer */}
        <div className="flex-1 bg-[#112622] flex flex-col relative min-w-0">
          <div className="px-5 py-4 bg-[#1A332E] border-b border-[#2A4B45] flex justify-between items-center">
            <div className="flex items-center gap-3 min-w-0">
              <Icon name="description" className="text-outline-variant" />
              <span className="font-mono-data text-mono-data text-outline-variant truncate">
                DOCUMENT VIEWER / {d.fileName}
              </span>
            </div>
            <div className="flex gap-2 shrink-0 items-center">
              <button
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)))}
                className="p-1 text-outline-variant hover:text-white rounded hover:bg-[#2A4B45] transition-colors"
              >
                <Icon name="zoom_in" className="text-sm" />
              </button>
              <button
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))}
                className="p-1 text-outline-variant hover:text-white rounded hover:bg-[#2A4B45] transition-colors"
              >
                <Icon name="zoom_out" className="text-sm" />
              </button>
              <button
                aria-label="Rotate"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="p-1 text-outline-variant hover:text-white rounded hover:bg-[#2A4B45] transition-colors"
              >
                <Icon name="rotate_right" className="text-sm" />
              </button>
              {hasScan && (
                <div className="flex rounded overflow-hidden border border-[#2A4B45] ml-1">
                  <button
                    onClick={() => setViewMode('scan')}
                    className={`px-2 py-0.5 text-[11px] font-label-caps uppercase transition-colors ${
                      viewMode === 'scan'
                        ? 'bg-primary text-on-primary'
                        : 'text-outline-variant hover:text-white'
                    }`}
                  >
                    Scan
                  </button>
                  <button
                    onClick={() => setViewMode('data')}
                    className={`px-2 py-0.5 text-[11px] font-label-caps uppercase transition-colors ${
                      viewMode === 'data'
                        ? 'bg-primary text-on-primary'
                        : 'text-outline-variant hover:text-white'
                    }`}
                  >
                    Données
                  </button>
                </div>
              )}
              <span className="font-mono-data text-[11px] text-outline-variant w-10 text-center">
                {Math.round(zoom * 100)}%
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-6 flex justify-center items-start scrollbar-hide">
            <div
              className="w-full max-w-3xl bg-white shadow-2xl relative transition-transform duration-200"
              style={{ transform: `scale(${zoom}) rotate(${rotation}deg)`, transformOrigin: 'top center' }}
            >
              <div
                className={`absolute top-10 right-10 border-4 font-headline-lg text-headline-lg font-bold p-2 rotate-[-15deg] opacity-80 uppercase tracking-widest z-10 pointer-events-none ${
                  stamp === 'BLOQUÉE' ? 'border-error text-error' : 'border-primary text-primary'
                }`}
              >
                {stamp}
              </div>

              {showScan ? (
                isPdf ? (
                  <iframe
                    src={d.documentUrl}
                    title="CMR scanné"
                    className="w-full aspect-[1/1.4] bg-white border border-border-subtle"
                  />
                ) : (
                  <img
                    src={d.documentUrl}
                    alt="CMR scanné"
                    className="w-full block border border-border-subtle"
                  />
                )
              ) : (
              <div className="w-full aspect-[1/1.4] bg-surface-bright p-8 border border-border-subtle flex flex-col">
                <div className="border-b-2 border-text-main pb-4 mb-6 flex justify-between items-end">
                  <div>
                    <h2 className="font-headline-lg text-headline-lg text-text-main">
                      LETTRE DE VOITURE INTERNATIONALE
                    </h2>
                    <p className="font-body-sm text-body-sm text-text-muted uppercase tracking-wider">
                      International Consignment Note
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-data text-mono-data text-text-main border border-border-subtle p-1 px-2">
                      {d.cmrId}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 flex-1">
                  <div className={`border border-border-subtle p-3 flex flex-col gap-1 ${flag('Shipper')}`}>
                    <span className="font-label-caps text-label-caps text-text-muted">
                      1. Expéditeur (Sender)
                    </span>
                    <span className="font-body-md text-body-md text-text-main font-semibold">
                      {d.sender.name}
                    </span>
                    <span className="font-body-sm text-body-sm text-text-main">
                      {d.sender.lines.map((l) => (
                        <span key={l}>
                          {l}
                          <br />
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className="border border-border-subtle p-3 flex flex-col gap-1">
                    <span className="font-label-caps text-label-caps text-text-muted">
                      2. Destinataire (Consignee)
                    </span>
                    <span className="font-body-md text-body-md text-text-main font-semibold">
                      {d.consignee.name}
                    </span>
                    <span className="font-body-sm text-body-sm text-text-main">
                      {d.consignee.lines.map((l) => (
                        <span key={l}>
                          {l}
                          <br />
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className="col-span-2 border border-border-subtle mt-4">
                    <table className="w-full text-left">
                      <thead className="bg-surface-container-low border-b border-border-subtle font-label-caps text-label-caps text-text-muted">
                        <tr>
                          <th className="p-2 border-r border-border-subtle">Marques/N°</th>
                          <th className="p-2 border-r border-border-subtle">Nombre Colis</th>
                          <th className="p-2 border-r border-border-subtle">Nature Marchandise</th>
                          <th className="p-2 text-right">Poids Brut (kg)</th>
                        </tr>
                      </thead>
                      <tbody className="font-body-sm text-body-sm text-text-main">
                        <tr className="border-b border-border-subtle bg-secondary-container/20">
                          <td className="p-2 border-r border-border-subtle">{d.goods.marks}</td>
                          <td className={`p-2 border-r border-border-subtle ${flag('Packages')}`}>
                            {d.goods.packages}
                          </td>
                          <td className="p-2 border-r border-border-subtle">{d.goods.nature}</td>
                          <td
                            className={`p-2 text-right font-mono-data font-bold ${
                              mismatchFields.has('Weight') ? 'text-error bg-error/10' : 'text-tertiary'
                            }`}
                          >
                            {d.goods.weightKg}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT — Data Inspector */}
        <div className="w-inspector-pane bg-surface border-l border-border-subtle flex flex-col shrink-0">
          <div className="px-5 py-4 border-b border-border-subtle bg-surface-bright flex justify-between items-center">
            <span className="font-headline-md text-headline-md text-text-main">DATA INSPECTOR</span>
            <button
              aria-label="More options"
              onClick={() => notify('Options de l’inspecteur')}
              className="p-1 text-text-muted hover:text-primary transition-colors rounded hover:bg-surface-container-low"
            >
              <Icon name="more_vert" className="text-sm" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-8">
            {/* Result banner after a decision */}
            {decision === 'approved' && invoice && (
              <div className="bg-primary/10 border border-primary/30 rounded p-4 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-primary">
                  <Icon name="check_circle" className="text-[18px]" />
                  <span className="font-headline-md text-headline-md font-bold">FACTURE GÉNÉRÉE</span>
                </div>
                <div className="font-body-sm text-body-sm text-text-main grid grid-cols-2 gap-x-3 gap-y-1">
                  <span className="text-text-muted">N° Proforma</span>
                  <span className="font-mono-data">{invoice.number}</span>
                  <span className="text-text-muted">Client</span>
                  <span>{invoice.client}</span>
                  <span className="text-text-muted">Montant</span>
                  <span className="font-mono-data font-bold">{invoice.amount}</span>
                </div>
              </div>
            )}
            {decision === 'rejected' && (
              <div className="bg-error-container/40 border border-error/30 rounded p-4 flex items-center gap-2 text-error">
                <Icon name="block" className="text-[18px]" />
                <span className="font-headline-md text-headline-md font-bold">DOCUMENT REJETÉ</span>
              </div>
            )}

            {/* Anomalies */}
            {d.anomalies.length > 0 ? (
              <div className="bg-error-container/30 border border-error/20 rounded p-5 flex flex-col gap-4">
                <div className="flex items-center gap-2 text-error">
                  <Icon name="error" className="text-[18px]" />
                  <span className="font-headline-md text-headline-md font-bold">
                    {d.anomalies.length} ANOMALY DETECTED
                  </span>
                </div>
                {d.anomalies.map((a) => (
                  <div
                    key={a.title}
                    className="bg-surface p-4 rounded border border-error/20 flex flex-col gap-1.5"
                  >
                    <span className="font-label-caps text-label-caps text-text-muted">{a.title}</span>
                    <span className="font-body-md text-body-md text-text-main leading-relaxed">{a.body}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-primary/5 border border-primary/20 rounded p-4 flex items-center gap-2 text-primary">
                <Icon name="verified" className="text-[18px]" />
                <span className="font-headline-md text-headline-md font-bold">NO ANOMALY — DATA MATCHES</span>
              </div>
            )}

            {/* Field-level rejection reasons — derived from the AI comparison */}
            {rejectionReasons.length > 0 && (
              <div className="border border-error/30 rounded overflow-hidden">
                <div className="bg-error/10 px-4 py-2.5 flex items-center gap-2 text-error border-b border-error/20">
                  <Icon name="gavel" className="text-[18px]" />
                  <span className="font-headline-md text-headline-md font-bold">
                    MOTIFS DE REJET ({rejectionReasons.length})
                  </span>
                </div>
                <ul className="divide-y divide-border-subtle">
                  {rejectionReasons.map((r) => (
                    <li key={r.field} className="px-4 py-3 flex flex-col gap-1">
                      <span className="font-label-caps text-label-caps text-error">{r.field}</span>
                      <span className="font-body-sm text-body-sm text-text-main">
                        Attendu{' '}
                        <span className="font-mono-data text-text-muted">{r.expected}</span>, extrait{' '}
                        <span className="font-mono-data font-bold text-error">{r.extracted}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Comparison table */}
            <div className="border border-border-subtle rounded overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-surface-container-low border-b border-border-subtle">
                  <tr>
                    <th className="p-3 font-label-caps text-label-caps text-text-muted w-1/3">FIELD</th>
                    <th className="p-3 font-label-caps text-label-caps text-text-muted w-1/3 border-l border-border-subtle">
                      EXPECTED (ERP)
                    </th>
                    <th className="p-3 font-label-caps text-label-caps text-primary w-1/3 border-l border-border-subtle bg-primary/5">
                      AI EXTRACTED
                    </th>
                  </tr>
                </thead>
                <tbody className="font-body-sm text-body-sm">
                  {d.rows.map((row, i) =>
                    row.mismatch ? (
                      <tr key={row.field} className="border-b border-error/20 bg-error/5">
                        <td className="p-3 text-error font-medium flex items-center gap-2">
                          {row.field}
                          <Icon name="warning" className="text-[14px]" />
                        </td>
                        <td className="p-3 border-l border-border-subtle font-mono-data text-text-muted line-through">
                          {row.expected}
                        </td>
                        <td className="p-3 border-l border-l-error font-mono-data font-bold text-error bg-error/10">
                          {row.extracted}
                        </td>
                      </tr>
                    ) : (
                      <tr
                        key={row.field}
                        className={`border-b border-border-subtle ${i % 2 === 1 ? 'bg-surface-bright' : ''}`}
                      >
                        <td className="p-3 text-text-muted">{row.field}</td>
                        <td className="p-3 border-l border-border-subtle font-mono-data text-text-main">
                          {row.expected}
                        </td>
                        <td className="p-3 border-l border-border-subtle font-mono-data text-primary bg-primary/5">
                          {row.extracted}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>

            {/* Manual adjustment */}
            <div className="flex flex-col gap-4 pt-6 border-t border-border-subtle">
              <span className="font-headline-md text-headline-md text-text-main">MANUAL ADJUSTMENT</span>
              <div className="flex flex-col gap-1">
                <label className="font-label-caps text-label-caps text-text-muted">
                  OVERRIDE REASON CODE
                </label>
                <select
                  defaultValue={d.reasonCodes[2]}
                  className="w-full p-2 border border-border-subtle rounded text-body-sm font-body-sm focus:outline-none focus:border-l-2 focus:border-l-primary bg-surface"
                >
                  {d.reasonCodes.map((rc) => (
                    <option key={rc}>{rc}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1 mt-2">
                <label className="font-label-caps text-label-caps text-text-muted">OPERATOR NOTES</label>
                <textarea
                  defaultValue={d.notes}
                  className="w-full p-2 border border-border-subtle rounded text-body-sm font-body-sm focus:outline-none focus:border-l-2 focus:border-l-primary bg-surface h-24 resize-none"
                  placeholder="Enter notes here..."
                />
              </div>
            </div>
          </div>

          {/* Action bar */}
          <div className="p-4 border-t border-border-subtle bg-surface flex gap-3">
            <button
              onClick={handleReject}
              className="flex-1 h-12 border border-border-subtle text-text-muted font-label-caps text-label-caps uppercase rounded hover:bg-surface-container-low transition-colors flex items-center justify-center gap-2"
            >
              <Icon name="cancel" className="text-[18px]" />
              Reject
            </button>
            <button
              onClick={handleApprove}
              className="flex-[2] h-12 bg-primary text-on-primary font-label-caps text-label-caps uppercase rounded hover:bg-surface-tint transition-colors shadow-sm flex items-center justify-center gap-2 font-bold tracking-wider"
            >
              <Icon name="check_circle" className="text-[18px]" />
              Approve &amp; Gen Invoice
            </button>
          </div>
        </div>
          </>
        ) : docLoading ? (
          <>
            {/* MIDDLE skeleton — document viewer */}
            <div className="flex-1 bg-[#112622] flex flex-col min-w-0">
              <div className="px-5 py-4 bg-[#1A332E] border-b border-[#2A4B45]">
                <Skeleton className="h-4 w-64 opacity-30" />
              </div>
              <div className="flex-1 p-6 flex justify-center items-start">
                <div className="w-full max-w-3xl aspect-[1/1.4] bg-white/90 rounded p-8 flex flex-col gap-5">
                  <Skeleton className="h-7 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                  </div>
                  <Skeleton className="h-32 w-full mt-4" />
                </div>
              </div>
            </div>
            {/* RIGHT skeleton — inspector */}
            <div className="w-inspector-pane bg-surface border-l border-border-subtle flex flex-col shrink-0">
              <div className="px-5 py-4 border-b border-border-subtle bg-surface-bright">
                <Skeleton className="h-5 w-40" />
              </div>
              <div className="px-5 py-5 flex flex-col gap-5">
                <Skeleton className="h-16 w-full rounded" />
                <Skeleton className="h-40 w-full rounded" />
                <Skeleton className="h-24 w-full rounded" />
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-surface-container-low text-text-muted gap-3">
            <Icon name="folder_open" className="text-4xl" />
            <span className="font-headline-md text-headline-md">FILE D’ATTENTE VIDE</span>
            <span className="font-body-sm text-body-sm">Aucun document dans la base de données.</span>
            <button
              onClick={openUpload}
              className="mt-1 h-9 px-5 bg-primary text-on-primary rounded font-label-caps text-label-caps uppercase hover:bg-surface-tint transition-colors flex items-center gap-2"
            >
              <Icon name="cloud_upload" className="text-[18px]" />
              Importer un CMR
            </button>
          </div>
        )}
      </div>
    </>
  )
}
