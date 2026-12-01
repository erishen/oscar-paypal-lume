import { chromium } from 'playwright'
const URL = process.env.UI_BASE || 'https://shop.erishen.cn'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage()

// 记录每个图片请求的真实 HTTP 结果
const httpResult = new Map()
page.on('response', r => { if (r.url().includes('/static/media/')) httpResult.set(r.url().split('/').pop(), r.status()) })

await page.goto(URL + '/#/', { waitUntil: 'load' })
// 滚动到底，触发所有 lazy 图片
for (let y = 0; y < 10; y++) {
  await page.evaluate(v => window.scrollTo(0, v * 600), 1)
  await page.waitForTimeout(300)
}
await page.evaluate(() => window.scrollTo(0, 0))
await page.waitForTimeout(800)

const report = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll('img')].filter(i => i.src.includes('/static/media/'))
  const ok = imgs.filter(i => i.complete && i.naturalWidth > 0)
  const pending = imgs.filter(i => !(i.complete && i.naturalWidth > 0))
  return { total: imgs.length, ok: ok.length, pending: pending.length, pendingSrcs: pending.map(i => i.src.split('/').pop()) }
})

// 对 pending 的 ISBN 看真实 HTTP
for (const f of report.pendingSrcs.slice(0, 12)) {
  console.log('  pending:', f, 'http=', httpResult.get(f))
}
console.log('MEDIA total=', report.total, 'ok=', report.ok, 'pending=', report.pending)
console.log('sample http:', [...httpResult].slice(0, 6).map(([k, v]) => k + '=' + v).join(' '))
await browser.close()
