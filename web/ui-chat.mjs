import { chromium } from 'playwright'
const URL = process.env.UI_BASE || 'https://shop.erishen.cn'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage()

await page.goto(URL + '/#/', { waitUntil: 'networkidle' })
await page.waitForTimeout(1000)

// 打开 Lume 助手
await page.click('.chat-fab')
await page.waitForSelector('.chat-body', { timeout: 5000 })
await page.waitForTimeout(400)

// ---- 修复 1：多行输入自动增高，无竖向滚动条 ----
const ta = page.locator('.chat-input textarea')
await ta.fill('第一行输入\n第二行再长一点的内容\n第三行')
await page.waitForTimeout(300)
const taState = await ta.evaluate(el => ({
  h: Math.round(el.getBoundingClientRect().height),
  scrollH: el.scrollHeight,
  clientH: el.clientHeight,
  hasVBar: el.scrollWidth > el.clientWidth ? 'h' : (el.scrollHeight > el.clientHeight + 1 ? 'yes' : 'no'),
}))
console.log('== 多行输入框 ==')
console.log('  height=%spx scrollH=%s clientH=%s 竖向滚动条=%s', taState.h, taState.scrollH, taState.clientH, taState.hasVBar)
const fix1 = taState.hasVBar === 'no'

// 清空输入
await ta.fill('')
await page.waitForTimeout(200)

// ---- 修复 2：tool/note 行左对齐 ----
// 发一条会触发工具调用的问题
await page.click('.chip:has-text("有什么编程书")').catch(async () => {
  await page.fill('.chat-input textarea', '有什么编程书？')
  await page.click('.chat-send')
})
// 等 tool 行出现（第 1 轮工具很快）
await page.waitForSelector('.msg.tool', { timeout: 90000 })
await page.waitForTimeout(300)
const toolState = await page.evaluate(() => {
  const row = document.querySelector('.msg.tool')
  const body = document.querySelector('.chat-body')
  const bubble = row.querySelector('.msg-bubble')
  const bodyRect = body.getBoundingClientRect()
  const bRect = bubble.getBoundingClientRect()
  const aRow = document.querySelector('.msg.assistant')
  const aLeft = aRow ? aRow.querySelector('.msg-bubble').getBoundingClientRect().left : null
  const computed = getComputedStyle(row).justifyContent
  return {
    computed,
    toolLeft: Math.round(bRect.left - bodyRect.left),
    assistantLeft: aLeft != null ? Math.round(aLeft - bodyRect.left) : null,
    aligned: Math.abs(bRect.left - (aLeft || bRect.left)) <= 2,
  }
})
console.log('== tool 行对齐 ==')
console.log('  justify-content=%s  tool行距body左边=%spx  assistant行距body左边=%spx', toolState.computed, toolState.toolLeft, toolState.assistantLeft)
const fix2 = (toolState.computed === 'flex-start' || toolState.computed === 'flow-start') && toolState.aligned

// 截图（等流式回复稍长一些更有说服力）
await page.waitForTimeout(6000)
await page.screenshot({ path: 'logs/chat-fix.png', fullPage: false })
console.log('== 结论 ==')
console.log('fix1 输入框无竖向滚动条:', fix1 ? 'PASS' : 'FAIL')
console.log('fix2 tool 行左对齐:', fix2 ? 'PASS' : 'FAIL')
console.log('shot: logs/chat-fix.png')
await browser.close()
