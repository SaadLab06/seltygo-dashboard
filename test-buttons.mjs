import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const results = []
const consoleErrors = []
let page

const ok = (name) => results.push({ name, pass: true })
const fail = (name, detail) => results.push({ name, pass: false, detail })

async function check(name, fn) {
  try {
    await fn()
    ok(name)
  } catch (e) {
    fail(name, e.message)
  }
}

async function toastShown(expectSub) {
  // toasts live in the fixed bottom-right container
  await page.waitForSelector('text=' + expectSub, { timeout: 2000 })
}

const run = async () => {
  const browser = await chromium.launch()
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const benign = (t) =>
    /supabase\.co|Failed to load resource|cmr_documents|relation .* does not exist|404 \(/i.test(t)
  page.on('console', (m) => {
    if (m.type() === 'error' && !benign(m.text())) consoleErrors.push(m.text())
  })
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message))

  // ---------- BATCH VIEW ----------
  await page.goto(BASE, { waitUntil: 'networkidle' })

  await check('Batch view renders KPI 142', async () => {
    await page.waitForSelector('text=Pending Items')
    await page.waitForSelector('text=142')
  })

  await check('Filter tab "Blocked" filters rows', async () => {
    await page.click('text=Blocked')
    await page.waitForTimeout(150)
    const chips = await page.locator('tbody >> text=blocked').count()
    const others = await page.locator('tbody >> text=validated').count()
    if (chips === 0) throw new Error('no blocked rows after filter')
    if (others > 0) throw new Error('non-blocked rows still present')
  })

  await check('Filter tab "All Status" restores rows', async () => {
    await page.click('text=All Status')
    await page.waitForTimeout(150)
    const rows = await page.locator('tbody tr').count()
    if (rows < 8) throw new Error('expected full page of rows, got ' + rows)
  })

  await check('Search filters table', async () => {
    await page.fill('[data-testid="batch-search"]', 'CMR-9982')
    await page.waitForTimeout(200)
    const rows = await page.locator('tbody tr').count()
    if (rows !== 1) throw new Error('expected 1 row, got ' + rows)
    await page.fill('[data-testid="batch-search"]', '')
    await page.waitForTimeout(150)
  })

  await check('Pagination next/prev works', async () => {
    const firstBefore = await page.locator('tbody tr td:nth-child(2)').first().textContent()
    await page.click('[aria-label="Next page"]')
    await page.waitForTimeout(150)
    const firstAfter = await page.locator('tbody tr td:nth-child(2)').first().textContent()
    if (firstBefore === firstAfter) throw new Error('page did not change')
    await page.click('[aria-label="Previous page"]')
    await page.waitForTimeout(150)
  })

  await check('More Filters shows toast', async () => {
    await page.click('text=More Filters')
    await toastShown('Filtres avancés')
  })

  await check('Hold Task shows toast', async () => {
    await page.click('text=Hold Task')
    await toastShown('attente')
  })

  await check('Finalize Invoice shows toast', async () => {
    await page.click('text=Finalize Invoice')
    await toastShown('finalisée')
  })

  await check('TopBar notification icon shows toast', async () => {
    await page.click('[aria-label="Notifications"]')
    await toastShown('notifications')
  })
  await check('TopBar history icon shows toast', async () => {
    await page.click('[aria-label="History"]')
    await toastShown('Historique')
  })
  await check('TopBar print icon shows toast', async () => {
    await page.click('[aria-label="Print"]')
    await toastShown('impression')
  })
  await check('Avatar shows toast', async () => {
    await page.click('[aria-label="Operator profile"]')
    await toastShown('Profil')
  })

  // sidebar toasts
  await check('Sidebar Invoice History toast', async () => {
    await page.click('text=Invoice History')
    await toastShown('Invoice History')
  })
  await check('Sidebar Anomaly Reports toast', async () => {
    await page.click('text=Anomaly Reports')
    await toastShown('Anomaly Reports')
  })
  await check('Sidebar Settings toast', async () => {
    await page.click('text=Settings')
    await toastShown('Settings')
  })
  await check('Sidebar Support toast', async () => {
    await page.click('text=Support')
    await toastShown('Support')
  })
  await check('Sidebar Sign Out toast', async () => {
    await page.click('text=Sign Out')
    await toastShown('Déconnexion')
  })

  await check('Row action navigates to Validation', async () => {
    // pick a pending row's Process button
    await page.locator('tbody tr', { hasText: 'Process' }).first().locator('text=Process').click()
    await page.waitForURL('**/validation**', { timeout: 3000 })
    await page.waitForSelector('text=DATA INSPECTOR')
  })

  // ---------- VALIDATION WORKSPACE ----------
  await check('Sidebar Dashboard returns to Batch view', async () => {
    await page.click('text=Dashboard')
    await page.waitForSelector('text=Pending Items')
  })

  await check('TopBar nav to Validation Mode', async () => {
    await page.click('text=Validation Mode')
    await page.waitForSelector('text=LIVE QUEUE')
    await page.waitForSelector('text=DATA INSPECTOR')
  })

  await check('Default doc shows weight anomaly', async () => {
    await page.waitForSelector('text=1 ANOMALY DETECTED')
    await page.waitForSelector('text=14 200 kg')
  })

  await check('Queue search filters queue', async () => {
    await page.fill('[data-testid="queue-search"]', 'FR-4412')
    await page.waitForTimeout(200)
    const cards = await page.locator('button', { hasText: 'CMR-' }).count()
    await page.fill('[data-testid="queue-search"]', '')
    await page.waitForTimeout(150)
    if (cards < 1) throw new Error('queue search returned nothing')
  })

  await check('Selecting clean doc swaps inspector to NO ANOMALY', async () => {
    await page.locator('button', { hasText: 'CMR-FR-4412' }).first().click()
    await page.waitForSelector('text=NO ANOMALY')
  })

  await check('Re-select anomaly doc restores anomaly', async () => {
    await page.locator('button', { hasText: 'CMR-DZ-9823' }).first().click()
    await page.waitForSelector('text=1 ANOMALY DETECTED')
  })

  await check('Zoom in changes percentage', async () => {
    const before = await page.locator('text=/%/').first().textContent()
    await page.click('[aria-label="Zoom in"]')
    await page.waitForTimeout(120)
    const after = await page.locator('text=/%/').first().textContent()
    if (before === after) throw new Error('zoom % did not change')
  })
  await check('Zoom out works', async () => {
    await page.click('[aria-label="Zoom out"]')
    await page.waitForTimeout(120)
  })
  await check('Rotate works', async () => {
    await page.click('[aria-label="Rotate"]')
    await page.waitForTimeout(120)
  })
  await check('Inspector more options toast', async () => {
    await page.click('[aria-label="More options"]')
    await toastShown('inspecteur')
  })

  await check('Approve generates invoice', async () => {
    await page.click('text=Approve & Gen Invoice')
    await page.waitForSelector('text=FACTURE GÉNÉRÉE')
    await toastShown('Facture générée')
  })

  await check('Reject blocks document', async () => {
    await page.locator('button', { hasText: 'CMR-FR-4412' }).first().click()
    await page.click('text=Reject')
    await page.waitForSelector('text=DOCUMENT REJETÉ')
  })

  await browser.close()

  // ---------- REPORT ----------
  const passed = results.filter((r) => r.pass).length
  const failed = results.filter((r) => !r.pass)
  console.log('\n================ BUTTON TEST REPORT ================')
  for (const r of results) {
    console.log(`${r.pass ? '✅' : '❌'} ${r.name}${r.detail ? '  →  ' + r.detail : ''}`)
  }
  console.log('----------------------------------------------------')
  console.log(`PASSED ${passed}/${results.length}`)
  if (consoleErrors.length) {
    console.log('\n⚠️  CONSOLE ERRORS:')
    consoleErrors.forEach((e) => console.log('   - ' + e))
  } else {
    console.log('No console errors.')
  }
  console.log('====================================================\n')
  process.exit(failed.length || consoleErrors.length ? 1 : 0)
}

run().catch((e) => {
  console.error('FATAL', e)
  process.exit(1)
})
