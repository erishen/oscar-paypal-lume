import { chromium } from 'playwright'
const URL = process.env.UI_BASE || 'https://shop.erishen.cn'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
await page.goto(URL + '/#/', { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)
// 只截首屏（商品网格顶部几行封面）
await page.screenshot({ path: 'logs/home-cover.png', fullPage: false })
// 报告首屏商品封面的布局盒
const m = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll('.card .img-wrap img')].slice(0, 6)
  return imgs.map(i => {
    const r = i.getBoundingClientRect()
    const wrap = i.parentElement.getBoundingClientRect()
    return {
      sku: (i.src.split('/').pop() || '').replace('.jpg', ''),
      imgW: Math.round(r.width), imgH: Math.round(r.height),
      wrapW: Math.round(wrap.width), wrapH: Math.round(wrap.height),
      // contain 时图片应等比缩到 wrap 内、不溢出
      fits: r.width <= wrap.width + 1 && r.height <= wrap.height + 1,
    }
  })
})
console.log('== 首屏商品封面（card img-wrap）==')
m.forEach(x => console.log(`  ${x.sku}: img=${x.imgW}x${x.imgH} wrap=${x.wrapW}x${x.wrapH} containFit=${x.fits}`))
console.log('shot: logs/home-cover.png')
await browser.close()
