import { chromium } from 'playwright'

const BASE = process.env.BASE || 'http://localhost:4173'
const WEBHOOK = '103f99d2-6d62-45af-b636-f04de84eef69'

// 1x1 PNG
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

let webhookReq = null
page.on('response', async (r) => {
  if (r.url().includes(WEBHOOK)) {
    webhookReq = { status: r.status(), method: r.request().method() }
  }
})

const out = []
await page.goto(BASE, { waitUntil: 'networkidle' })

// Open modal via New Batch
await page.click('[data-testid="new-batch"]')
await page.waitForSelector('text=IMPORTER UN CMR', { timeout: 3000 })
out.push(['Upload modal opens from New Batch', true])

// Set the file
await page.setInputFiles('input[type="file"]', {
  name: 'cmr-demo.png',
  mimeType: 'image/png',
  buffer: png,
})
await page.waitForSelector('text=cmr-demo.png', { timeout: 3000 })
out.push(['Selected file shows in modal', true])

// Submit → real POST to the webhook
await page.click('text=Lancer la validation')

// Detect success the moment it renders (modal auto-closes ~1.8s later)
const success = await page
  .waitForSelector('text=Document envoyé', { timeout: 15000 })
  .then(() => true)
  .catch(() => false)

out.push(['Webhook received the POST', !!webhookReq])
out.push([`Webhook method/status = ${webhookReq ? webhookReq.method + ' ' + webhookReq.status : 'none'}`, webhookReq?.status === 200])
out.push(['Modal shows success state', success])

await browser.close()

console.log('\n=========== UPLOAD → WEBHOOK TEST ===========')
let pass = true
for (const [name, ok] of out) {
  console.log(`${ok ? '✅' : '❌'} ${name}`)
  if (!ok) pass = false
}
console.log('=============================================')
console.log(pass ? 'PASS — file uploads and reaches the n8n webhook.' : 'FAIL')
process.exit(pass ? 0 : 1)
