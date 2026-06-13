// POST a CMR file to the n8n webhook that drives the validation pipeline.
// n8n stores the uploaded binary under the multipart field name — here: `data`.
const WEBHOOK_URL = import.meta.env.VITE_CMR_WEBHOOK_URL || ''

export const isWebhookConfigured = Boolean(WEBHOOK_URL)
export const UPLOAD_FIELD = 'data'

export async function uploadCmr(file) {
  if (!WEBHOOK_URL) throw new Error('Webhook URL non configurée (VITE_CMR_WEBHOOK_URL).')

  const form = new FormData()
  form.append(UPLOAD_FIELD, file, file.name)
  form.append('fileName', file.name)
  form.append('source', 'seltygo-dashboard')

  const res = await fetch(WEBHOOK_URL, { method: 'POST', body: form })
  if (!res.ok) {
    throw new Error(`Le webhook a répondu ${res.status}`)
  }

  const text = await res.text()
  let body = text
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    /* non-JSON response is fine */
  }
  return { status: res.status, body }
}
