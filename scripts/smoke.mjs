// Playwright smoke test for the Mantine rebuild.
// Drives the running dev server, captures screenshots per route, and reports
// console errors. No backend is required — API calls are expected to fail and
// the test confirms the UI shell + error states still render.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = process.env.SMOKE_BASE ?? 'http://localhost:5176'
const OUT = 'screenshots'
mkdirSync(OUT, { recursive: true })

const routes = [
  { path: '/dvs', name: 'dv-list', expect: 'Disbursement Vouchers' },
  { path: '/dvs/new', name: 'dv-new', expect: 'New Disbursement Voucher' },
  { path: '/budget', name: 'budget', expect: 'Budget Registry' },
  { path: '/reports', name: 'reports', expect: 'Financial Registries' },
]

const consoleErrors = []
const pageErrors = []

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const page = await ctx.newPage()

page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text())
})
page.on('pageerror', (err) => pageErrors.push(err.message))

let failed = false

for (const r of routes) {
  try {
    await page.goto(`${BASE}${r.path}`, { waitUntil: 'networkidle', timeout: 15000 })
    // Mantine renders its root with this attribute; confirms the provider mounted.
    await page.waitForSelector('[data-mantine-color-scheme]', { timeout: 5000 })
    const hasText = await page.getByText(r.expect, { exact: false }).first().isVisible()
    await page.screenshot({ path: `${OUT}/${r.name}.png`, fullPage: true })
    console.log(`${hasText ? 'PASS' : 'FAIL'}  ${r.path}  (expected "${r.expect}" → ${hasText})`)
    if (!hasText) failed = true
  } catch (e) {
    console.log(`ERROR ${r.path}: ${e.message}`)
    failed = true
  }
}

// Interaction check: open the "New Appropriation" modal on the budget page.
try {
  await page.goto(`${BASE}/budget`, { waitUntil: 'networkidle', timeout: 15000 })
  await page.getByRole('button', { name: /New Appropriation/i }).click()
  const modalVisible = await page.getByText('New Appropriation', { exact: true }).first().isVisible()
  await page.screenshot({ path: `${OUT}/budget-modal.png` })
  console.log(`${modalVisible ? 'PASS' : 'FAIL'}  budget modal opens (→ ${modalVisible})`)
  if (!modalVisible) failed = true
} catch (e) {
  console.log(`ERROR budget modal: ${e.message}`)
  failed = true
}

// Interaction check: open the session/role popover in the header.
try {
  await page.goto(`${BASE}/dvs`, { waitUntil: 'networkidle', timeout: 15000 })
  await page.getByRole('button', { name: /clerk01/i }).click()
  // Wait for the popover's role checkbox to render rather than racing the open animation.
  const roleCheckbox = page.getByRole('checkbox', { name: 'Accounting Clerk' })
  await roleCheckbox.waitFor({ state: 'visible', timeout: 5000 })
  const rolesVisible = await roleCheckbox.isVisible()
  await page.screenshot({ path: `${OUT}/session-popover.png` })
  console.log(`${rolesVisible ? 'PASS' : 'FAIL'}  session popover opens (→ ${rolesVisible})`)
  if (!rolesVisible) failed = true
} catch (e) {
  console.log(`ERROR session popover: ${e.message}`)
  failed = true
}

await browser.close()

console.log('\n── console errors ──')
console.log(consoleErrors.length ? consoleErrors.join('\n') : '(none)')
console.log('\n── uncaught page errors ──')
console.log(pageErrors.length ? pageErrors.join('\n') : '(none)')

process.exit(failed ? 1 : 0)
