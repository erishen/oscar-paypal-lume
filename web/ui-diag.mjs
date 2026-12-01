import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const URL = process.env.UI_BASE || 'https://shop.erishen.cn'
const PW = process.env.UI_PW || 'admin123456'
let shotNo = 0
const shots = []
function nextShot(name) { shotNo++; shots.push('logs/' + name); return shots[shots.length - 1] }

const browser = await chromium.launch({ channel: process.env.CHROME || 'chrome', headless: true })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const page = await ctx.newPage()

const consoleErr = []
const pageErr = []
const failedReqs = []
page.on('console', m => { if (m.type() === 'error') consoleErr.push(m.text()) })
page.on('pageerror', e => pageErr.push(String(e)))
page.on('requestfailed', r => failedReqs.push(r.url() + ' :: ' + (r.failure()?.errorText || '?')))

// 1) 登录页
await page.goto(URL + '/#/login', { waitUntil: 'networkidle' })
await page.fill('#login-username', 'admin')
await page.fill('#login-password', PW)
// submit before login (to catch API error)
await page.click('button.btn')
await page.waitForTimeout(2500)
const loggedIn = await page.evaluate(() => document.body.innerText.includes('登录成功') || location.hash.includes('admin'))
await page.screenshot({ path: nextShot('login.png'), fullPage: true })

// 2) 首页（登录后）
await page.goto(URL + '/#/', { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)
await page.screenshot({ path: nextShot('home.png'), fullPage: false })

// 3) 抓关键 DOM 状态
const state = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll('img')].map(i => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0, w: i.naturalWidth }))
  const broken = imgs.filter(i => i.src && !i.ok)
  return {
    title: document.title,
    lang: document.documentElement.lang,
    bodyTextLen: document.body.innerText.length,
    imgTotal: imgs.length,
    imgBroken: broken.length,
    imgBrokenSamples: broken.slice(0, 5).map(b => b.src),
    productCards: document.querySelectorAll('[class*="product"], .card').length,
    storeName: (document.querySelector('.name, h1')?.textContent || '').trim().slice(0, 60),
  }
})

console.log('=== loggedIn:', loggedIn)
console.log('=== state ===')
console.log(JSON.stringify(state, null, 2))
console.log('=== console errors ===')
consoleErr.slice(0, 20).forEach(c => console.log('  CE:', c.slice(0, 200)))
console.log('=== page errors ===')
pageErr.slice(0, 10).forEach(c => console.log('  PE:', c.slice(0, 300)))
console.log('=== failed requests ===')
failedReqs.slice(0, 20).forEach(c => console.log('  FR:', c.slice(0, 160)))
console.log('=== screenshots ===')
shots.forEach(s => console.log('  shot:', s))

await browser.close()
