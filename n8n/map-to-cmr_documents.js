// ───────────────────────────────────────────────────────────────────────────
// n8n CODE NODE — "Map to cmr_documents"
// Place this AFTER your validation node (the one that outputs verdict/anomalies/
// checks/invoice) and BEFORE the HTTP Request node that writes to Supabase.
// Mode: "Run Once for All Items", Language: JavaScript.
// It turns the validation result into one row matching the dashboard's table.
// ───────────────────────────────────────────────────────────────────────────

// Accept the result whether it's the object itself or wrapped in an array.
const src = $input.first().json
const v = Array.isArray(src) ? src[0] : src.verdict ? src : src.body || src
const inv = v.invoice || {}
const checks = v.checks || {}

const blocked = String(v.verdict).toLowerCase() === 'blocked'

// Pretty title from an anomaly code, e.g. WEIGHT_MISMATCH -> "Weight Mismatch"
const titleCase = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

const anomalies = (v.anomalies || []).map((a) => ({
  title: titleCase(a.code),
  body: a.message,
}))

// Build the EXPECTED vs AI-EXTRACTED comparison rows the inspector renders.
const comparison_rows = []
if (checks.weight) {
  comparison_rows.push({
    field: 'Poids',
    expected: `${checks.weight.ordered_kg} kg`,
    extracted: `${checks.weight.declared_kg} kg`,
    mismatch: checks.weight.ok === false,
  })
}
if (checks.carrier_signature) {
  comparison_rows.push({
    field: 'Signature transporteur',
    expected: 'Présente',
    extracted: checks.carrier_signature.signed ? 'Présente' : 'Absente',
    mismatch: checks.carrier_signature.ok === false,
  })
}
if (checks.reservation) {
  comparison_rows.push({
    field: 'Réserve (case 18)',
    expected: 'Réserve si écart',
    extracted: checks.reservation.reservation_filed ? 'Notée' : 'Aucune',
    mismatch: checks.reservation.ok === false,
  })
}

// Split "A → B" route into origin / destination for sender & consignee lines.
const [origin = '', dest = ''] = String(inv.route || '').split('→').map((s) => s.trim())

const now = new Date()
const arrival_time =
  now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ' CET'

const row = {
  cmr_id: inv.cmr_ref || `CMR-${now.getTime()}`,
  carrier: inv.from_carrier || null,
  status: blocked ? 'blocked' : 'validated',
  priority: blocked ? 'error' : 'primary',
  arrival_time,
  place: origin || null,
  file_name: (inv.cmr_ref || 'cmr') + '.pdf',
  stamp: blocked ? 'BLOQUÉE' : 'VALIDÉE',
  sender: { name: inv.from_carrier || '', lines: origin ? [origin] : [] },
  consignee: { name: inv.bill_to || '', lines: dest ? [dest] : [] },
  goods: {
    marks: inv.order_ref || '',
    packages: '—',
    nature: inv.goods || '',
    weightKg: inv.declared_weight_kg != null ? String(inv.declared_weight_kg) : '',
  },
  anomalies,
  comparison_rows,
  notes: (inv.hold_reasons || []).join(' '),
}

return [{ json: row }]
