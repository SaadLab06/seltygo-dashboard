import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from './Icon'

// "Audit en cours" — the scanning animation shown after a CMR is sent to n8n,
// while the pipeline runs. It climbs to a soft cap and only snaps to 100% once
// the real validated row lands (via Supabase Realtime). `complete` + `result`
// are driven by the parent; everything else is presentational.

const AMBER = '#E8A23D'

const PHASES = [
  { until: 18, label: 'Téléversement du document…' },
  { until: 42, label: 'Analyse OCR en cours…' },
  { until: 68, label: 'Lecture des données tabulaires…' },
  { until: 92, label: 'Vérification croisée ERP…' },
]

function phaseLabel(progress) {
  return (PHASES.find((p) => progress < p.until) || PHASES[PHASES.length - 1]).label
}

// Build human rejection reasons from the raw Supabase row (snake_case).
function reasonsFromRow(row) {
  if (!row) return []
  const rows = Array.isArray(row.comparison_rows) ? row.comparison_rows : []
  const fromMismatch = rows
    .filter((r) => r.mismatch)
    .map((r) => `${r.field} : ${r.expected} attendu, ${r.extracted} extrait`)
  const anomalies = Array.isArray(row.anomalies) ? row.anomalies : []
  const fromAnomalies = anomalies.map((a) => a.body || a.title).filter(Boolean)
  return [...new Set([...fromMismatch, ...fromAnomalies])]
}

export default function AuditProgress({ file, complete, result, onView, onClose }) {
  const [progress, setProgress] = useState(6)
  const targetRef = useRef(92)

  // Blurred preview of the actual uploaded image (PDFs fall back to an icon).
  const previewUrl = useMemo(() => {
    if (file && file.type && file.type.startsWith('image/')) return URL.createObjectURL(file)
    return ''
  }, [file])
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl])

  // Animate toward the cap; snap to 100% when the result lands.
  useEffect(() => {
    targetRef.current = complete ? 100 : 92
    const id = setInterval(() => {
      setProgress((p) => {
        const target = targetRef.current
        if (p >= target) return target
        const step = complete ? 7 : Math.max(0.6, (target - p) * 0.06)
        return Math.min(target, +(p + step).toFixed(1))
      })
    }, 90)
    return () => clearInterval(id)
  }, [complete])

  const done = complete && progress >= 100
  const blocked = result?.status === 'blocked'
  const reasons = reasonsFromRow(result)
  const pct = Math.round(progress)

  const accent = done ? (blocked ? '#EF4444' : '#006d3b') : AMBER

  return (
    <div className="flex flex-col items-center w-full px-2">
      {/* Header */}
      <div className="w-full flex items-center gap-2 mb-4">
        <button
          aria-label="Retour"
          onClick={onClose}
          className="p-1 -ml-1 text-text-muted hover:text-text-main rounded hover:bg-surface-container-low"
        >
          <Icon name="arrow_back" />
        </button>
        <span className="font-headline-md text-headline-md text-text-main">
          {done ? (blocked ? 'AUDIT — ANOMALIE' : 'AUDIT TERMINÉ') : 'AUDIT EN COURS'}
        </span>
      </div>

      {/* Polaroid card */}
      <div className="audit-card w-full max-w-[320px] bg-white border border-border-subtle rounded shadow-2xl p-3 pb-4">
        {/* Scan frame */}
        <div className="relative w-full aspect-square overflow-hidden bg-[#23211d] rounded-sm">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover blur-[3px] scale-105 opacity-80"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <Icon name="description" className="text-white/30 text-[88px] blur-[2px]" />
            </div>
          )}
          {/* vignette */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40" />

          {/* scanning beam — runs until done */}
          {!done && (
            <div
              className="audit-beam absolute left-0 right-0 h-[3px] pointer-events-none"
              style={{ backgroundColor: accent, boxShadow: `0 0 12px 2px ${accent}` }}
            />
          )}

          {/* completion badge */}
          {done && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45">
              <div
                className="flex flex-col items-center gap-1"
                style={{ color: blocked ? '#FCA5A5' : '#83faac' }}
              >
                <Icon
                  name={blocked ? 'gpp_bad' : 'verified'}
                  fill
                  className="text-[56px]"
                />
                <span className="font-headline-md text-headline-md font-bold tracking-widest">
                  {blocked ? 'BLOQUÉE' : 'VALIDÉE'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Status row */}
        <div className="flex items-end justify-between mt-3 mb-1.5">
          <span className="font-mono-data text-mono-data text-text-main flex items-center gap-1">
            {done ? (
              blocked ? 'Anomalie détectée' : 'Conforme'
            ) : (
              <>
                {phaseLabel(progress)}
                <span className="audit-dot" style={{ animationDelay: '0s' }}>
                  .
                </span>
                <span className="audit-dot" style={{ animationDelay: '0.2s' }}>
                  .
                </span>
                <span className="audit-dot" style={{ animationDelay: '0.4s' }}>
                  .
                </span>
              </>
            )}
          </span>
          <span className="font-mono-data text-mono-data text-text-muted">{pct}%</span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2.5 bg-surface-container rounded-sm overflow-hidden">
          <div
            className={`h-full rounded-sm transition-[width] duration-150 ${done ? '' : 'audit-bar-stripes'}`}
            style={{ width: `${progress}%`, backgroundColor: accent }}
          />
        </div>
      </div>

      {/* Result detail + CTA */}
      {done && (
        <div className="w-full max-w-[320px] mt-4 flex flex-col gap-3">
          {blocked && reasons.length > 0 && (
            <div className="bg-error-container/40 border border-error/30 rounded p-3 flex flex-col gap-2">
              <span className="font-label-caps text-label-caps text-error">MOTIFS DE REJET</span>
              <ul className="flex flex-col gap-1">
                {reasons.map((r) => (
                  <li
                    key={r}
                    className="font-body-sm text-body-sm text-text-main flex items-start gap-1.5"
                  >
                    <Icon name="error" className="text-error text-[15px] mt-0.5 shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!blocked && (
            <div className="bg-primary/5 border border-primary/20 rounded p-3 flex items-center gap-2 text-primary">
              <Icon name="check_circle" className="text-[18px]" />
              <span className="font-body-md text-body-md">
                Aucune anomalie — facture prête à générer.
              </span>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="h-10 px-4 border border-border-subtle rounded text-text-muted font-label-caps text-label-caps uppercase hover:bg-surface-container-low transition-colors"
            >
              Fermer
            </button>
            {result?.cmr_id && (
              <button
                onClick={() => onView?.(result.cmr_id)}
                className="flex-1 h-10 px-4 bg-primary text-on-primary rounded font-label-caps text-label-caps uppercase hover:bg-surface-tint transition-colors flex items-center justify-center gap-2 font-bold"
              >
                <Icon name="visibility" className="text-[18px]" />
                Voir le document
              </button>
            )}
          </div>
        </div>
      )}

      {!done && (
        <span className="font-label-caps text-label-caps text-text-muted mt-4 text-center">
          ≈ 30 secondes, pas 10 jours.
        </span>
      )}
    </div>
  )
}
