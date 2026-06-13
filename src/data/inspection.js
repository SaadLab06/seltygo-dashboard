// Inspector + document data per CMR. The flagship record (CMR-DZ-9823) carries
// the weight anomaly that mirrors the n8n pipeline: order 12.5 T vs scanned 14.2 T.
const RECORDS = {
  'CMR-DZ-9823': {
    cmrId: 'CMR-DZ-9823',
    fileName: 'CMR-DZ-9823.pdf',
    stamp: 'BLOQUÉE',
    sender: { name: 'SARL Mecanor Industrie', lines: ['Zone Industrielle', 'Dély Brahim, Alger, Algérie'] },
    consignee: { name: 'Soditrans France SAS', lines: ['112 Allée des Érables', '93420 Villepinte, France'] },
    goods: { marks: 'PLT-882', packages: '6 caisses', nature: 'Équipements industriels', weightKg: '14 200' },
    anomalies: [{ title: 'CRITICAL MISMATCH', body: 'Weight: 12.5 T expected vs 14.2 T found' }],
    rows: [
      { field: 'Shipper', expected: 'SARL Mecanor Industrie', extracted: 'SARL Mecanor Industrie' },
      { field: 'Packages', expected: '6 caisses', extracted: '6 caisses' },
      { field: 'Weight', expected: '12 500 kg', extracted: '14 200 kg', mismatch: true },
      { field: 'Date', expected: '2026-06-10', extracted: '2026-06-10' },
    ],
    notes: 'Écart de poids confirmé avec le répartiteur. Réserve transporteur manquante.',
  },
  'CMR-FR-4412': {
    cmrId: 'CMR-FR-4412',
    fileName: 'CMR-FR-4412.pdf',
    stamp: 'VALIDÉE',
    sender: { name: 'Soditrans France SAS', lines: ['112 Allée des Érables', '93420 Villepinte, France'] },
    consignee: { name: 'Logistik GmbH', lines: ['Hauptstrasse 42', '10115 Berlin, Germany'] },
    goods: { marks: 'PLT-114', packages: '12 palettes', nature: 'Pièces automobiles', weightKg: '9 800' },
    anomalies: [],
    rows: [
      { field: 'Shipper', expected: 'Soditrans France SAS', extracted: 'Soditrans France SAS' },
      { field: 'Packages', expected: '12 palettes', extracted: '12 palettes' },
      { field: 'Weight', expected: '9 800 kg', extracted: '9 800 kg' },
      { field: 'Date', expected: '2026-06-12', extracted: '2026-06-12' },
    ],
    notes: '',
  },
}

const REASON_CODES = [
  'Select reason...',
  'T01 - Scale Calibration Error',
  'T02 - Client Amended Manifest',
  'T03 - OCR Read Error',
]

function fallback(cmrId) {
  return {
    cmrId,
    fileName: `${cmrId}.pdf`,
    stamp: 'VALIDÉE',
    sender: { name: 'Transport Partenaire', lines: ['Adresse expéditeur', 'Ville, Pays'] },
    consignee: { name: 'Destinataire SAS', lines: ['Adresse destinataire', 'Ville, Pays'] },
    goods: { marks: 'PLT-000', packages: '10 palettes', nature: 'Marchandises générales', weightKg: '11 000' },
    anomalies: [],
    rows: [
      { field: 'Shipper', expected: 'Transport Partenaire', extracted: 'Transport Partenaire' },
      { field: 'Packages', expected: '10 palettes', extracted: '10 palettes' },
      { field: 'Weight', expected: '11 000 kg', extracted: '11 000 kg' },
      { field: 'Date', expected: '2026-06-13', extracted: '2026-06-13' },
    ],
    notes: '',
  }
}

export function getInspection(cmrId) {
  return { ...(RECORDS[cmrId] || fallback(cmrId)), reasonCodes: REASON_CODES }
}

// Default record shown when the workspace opens.
export const inspection = getInspection('CMR-DZ-9823')
