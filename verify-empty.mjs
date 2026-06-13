import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const out = []

await page.goto(BASE, { waitUntil: 'networkidle' })
await page.waitForTimeout(800) // let supabase fetch resolve

// Batch view should now reflect the empty DB
const emptyMsg = await page.locator('text=Aucun document dans la base').count()
const pendingKpi = await page
  .locator('p', { hasText: /^\d+$/ })
  .first()
  .textContent()
  .catch(() => '?')
out.push(['Batch shows "Aucun document dans la base"', emptyMsg > 0])
out.push([`Pending KPI = ${pendingKpi} (expected 0)`, pendingKpi === '0'])

// Workspace should show the empty state
await page.click('text=Validation Mode')
await page.waitForTimeout(800)
const emptyWorkspace = await page.locator('text=FILE D’ATTENTE VIDE').count()
const taskCount = await page.locator('text=/\\d+ TASKS/').first().textContent().catch(() => '?')
out.push(['Workspace shows "FILE D’ATTENTE VIDE"', emptyWorkspace > 0])
out.push([`Queue header = "${taskCount}" (expected 0 TASKS)`, /^0 TASKS/.test(taskCount)])

await browser.close()

console.log('\n=========== EMPTY-DB VERIFICATION ===========')
let pass = true
for (const [name, ok] of out) {
  console.log(`${ok ? '✅' : '❌'} ${name}`)
  if (!ok) pass = false
}
console.log('=============================================')
console.log(pass ? 'PASS — dashboard reflects the empty database.' : 'FAIL')
process.exit(pass ? 0 : 1)
