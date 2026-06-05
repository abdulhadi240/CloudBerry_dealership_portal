import { chromium } from 'playwright'
import { mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dir = dirname(fileURLToPath(import.meta.url))
const SS = join(__dir, '..', 'screenshots')
mkdirSync(SS, { recursive: true })

const BASE = 'http://localhost:3000'
const EMAIL = 'testcustomer@cloudberry.demo'
const PASS  = 'Demo1234!'

const browser = await chromium.launch({ headless: false, slowMo: 600 })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }) // mobile — matches screenshot reference
const page = await ctx.newPage()

async function shot(name) {
  await page.waitForTimeout(400)
  await page.screenshot({ path: join(SS, `${name}.png`) })
  console.log(`  📸 ${name}`)
}

console.log('\n=== CUSTOMER FLOW ===\n')

// ── 1. Login page ──
console.log('1. Login page')
await page.goto(BASE)
await page.waitForLoadState('networkidle')
await shot('01-login')

// ── 2. Login error ──
console.log('2. Wrong password error')
await page.fill('input[type="email"]', EMAIL)
await page.fill('input[type="password"]', 'wrongpass')
await page.click('button[type="submit"]')
await page.waitForSelector('text=Invalid', { timeout: 5000 }).catch(() => {})
await shot('02-login-error')

// ── 3. Successful login ──
console.log('3. Logging in...')
await page.fill('input[type="password"]', PASS)
await page.click('button[type="submit"]')
await page.waitForURL('**/dashboard**', { timeout: 10000 })
await page.waitForLoadState('networkidle')
await shot('03-dashboard-first-visit')

// ── 4. Profile incomplete warning shows ──
console.log('4. Dashboard — profile incomplete banner')
await shot('04-dashboard-no-profile')

// ── 5. Go to profile ──
console.log('5. Profile page')
await page.goto(`${BASE}/dashboard/profile`)
await page.waitForLoadState('networkidle')
await shot('05-profile-empty')

// ── 6. Fill profile ──
console.log('6. Filling profile...')
await page.fill('input[placeholder="John Smith"]', 'John Smith')
await page.fill('input[type="tel"]', '(916) 555-0100')
await page.fill('input[type="date"]', '1990-05-15')
await page.fill('input[placeholder="123 Main St"]', '4520 Folsom Blvd')
await page.fill('input[placeholder="Austin"]', 'Sacramento')
await page.fill('input[placeholder="TX"]', 'CA')
await page.fill('input[placeholder="78701"]', '95820')
await page.selectOption('select', 'employed')
await page.waitForTimeout(300)
await shot('06-profile-filled')

// ── 7. Fill employer + income ──
await page.fill('input[placeholder="Acme Corp"]', 'State of California')
await page.fill('input[placeholder="5,000"]', '5500')
await shot('07-profile-with-employment')

// ── 8. Save profile ──
console.log('7. Saving profile...')
await page.click('button[type="submit"]')
await page.waitForSelector('text=saved successfully', { timeout: 8000 }).catch(() => {})
await shot('08-profile-saved')

// ── 9. Back to dashboard — CTA should show ──
console.log('8. Dashboard after profile complete')
await page.goto(`${BASE}/dashboard`)
await page.waitForLoadState('networkidle')
await shot('09-dashboard-with-cta')

// ── 10. Start new application ──
console.log('9. New application — vehicle selection')
await page.goto(`${BASE}/dashboard/application`)
await page.waitForLoadState('networkidle')
await shot('10-application-step1-vehicles')

// ── 11. Select a vehicle ──
console.log('10. Selecting a vehicle...')
await page.locator('.cursor-pointer').first().click()
await page.waitForTimeout(600)
await shot('11-vehicle-selected')

// ── 12. Continue to confirm ──
console.log('11. Confirmation step')
await page.click('button:has-text("Continue")')
await page.waitForTimeout(600)
await shot('12-application-step2-confirm')

// ── 13. Submit application ──
console.log('12. Creating application...')
await page.click('button:has-text("Submit Application")')
await page.waitForTimeout(2000)
await shot('13-application-step3-upload-docs')

// ── 14. Document upload step ──
console.log('13. Document upload step')
await shot('14-document-upload')

// ── 15. Back to dashboard — application shows ──
console.log('14. Navigating back to dashboard')
await page.goto(`${BASE}/dashboard`)
await page.waitForLoadState('networkidle')
await shot('15-dashboard-with-application')

console.log('\n✅ All screenshots captured → /screenshots/\n')
await browser.close()
