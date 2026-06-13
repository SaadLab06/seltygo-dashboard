// Small rectangular status tag with low-saturation tints (per design spec).
const STYLES = {
  review: 'bg-secondary-container text-on-secondary-container',
  pending: 'bg-surface-container-high text-on-surface',
  processing: 'bg-secondary-container text-on-secondary-container',
  blocked: 'bg-error-container text-on-error-container',
  validated: 'bg-primary text-on-primary',
}

export default function StatusChip({ status, className = '' }) {
  const tone = STYLES[status] ?? STYLES.pending
  return (
    <span
      className={`px-2 py-0.5 rounded font-label-caps text-[10px] uppercase ${tone} ${className}`}
    >
      {status}
    </span>
  )
}
