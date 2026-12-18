// dsh-real-endocrine 离线自检：不需要装、不需要启动宿主。
// 覆盖：清单与展示资源、28 条激素表、昼夜曲线、餐时曲线、周期地标与阶段、
// 性腺曲线、日期驱动的周期、脉冲衰减、设置持久化、工具注册。
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  ADDICTIVES,
  DEFAULT_MEALS,
  DISEASES,
  DRUGS,
  FOODS,
  HORMONES,
  HORMONE_LEVELS,
  PHASE_HINTS,
  SETTINGS_PATH,
  STYLE_HINTS,
  SUBSTANCES,
  apply,
  clamp,
  createEngine,
  cycleLandmarks,
  cyclePhase,
  dayIndex,
  formatISODate,
  gonadalValue,
  interpWrap,
  levelOf,
  mealAdj,
  parseISODate,
  phaseRanges,
  readSettings,
  renderStatus,
  renderPrompt,
  startOfToday,
  valueOf,
  writeSettings,
} from '../index.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const PLUGIN_DIR = dirname(HERE)

let pass = 0
let fail = 0
const failures = []

function ok(cond, msg) {
  if (cond) pass += 1
  else {
    fail += 1
    failures.push(msg)
  }
}

function eq(a, b, msg) {
  ok(a === b, `${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`)
}

function near(a, b, tol, msg) {
  ok(Math.abs(a - b) <= tol, `${msg} (got ${a}, want ${b}±${tol})`)
}

// 用假 req/res 直接驱动路由 handler（不起宿主、不起 HTTP 服务器）。
function runHttp(handler, method, bodyStr) {
  return new Promise((resolve) => {
    const handlers = {}
    const req = {
      method,
      on(ev, cb) { handlers[ev] = cb },
      destroy() {},
    }
    const res = {
      code: 0,
      payload: '',
      writeHead(code) { this.code = code },
      end(str) {
        this.payload = str == null ? '' : str
        resolve({ code: this.code, body: this.payload ? JSON.parse(this.payload) : null })
      },
    }
    Promise.resolve(handler(req, res)).catch((e) => resolve({ code: -1, error: e }))
    if (bodyStr != null && handlers.data) {
      queueMicrotask(() => {
        handlers.data(Buffer.from(bodyStr))
        handlers.end()
      })
    }
  })
}

const H = Object.fromEntries(HORMONES.map((h) => [h.id, h]))
const valueAt = (id, hour, opts = {}) => valueOf(H[id], hour, opts)

// ---------- 1. 清单与展示资源 ----------

const pkg = JSON.parse(readFileSync(join(PLUGIN_DIR, 'package.json'), 'utf8'))
eq(pkg.name, 'dsh-real-endocrine', 'package name')
eq(pkg.type, 'module', 'package type module')
ok(pkg.dsh && pkg.dsh.bundle && pkg.dsh.bundle.patch === './cordis.patch.yml', 'bundle patch declared')
ok(pkg.exports['./locale/*.json'], 'locale export declared')
ok(pkg.exports['./icon'], 'icon export declared')
for (const f of ['index.js', 'cordis.patch.yml', 'icon.svg', 'docs/DETAIL.md', 'locale/zh.json', 'locale/en.json']) {
  ok(existsSync(join(PLUGIN_DIR, f)), `file exists: ${f}`)
}
ok((pkg.files || []).includes('index.js'), 'files list has index.js')
ok((pkg.files || []).includes('docs'), 'files list has docs')

const patch = readFileSync(join(PLUGIN_DIR, 'cordis.patch.yml'), 'utf8')
ok(patch.includes('- insert:'), 'patch has insert')
ok(patch.includes('id: dsh-real-endocrine'), 'patch row id')
ok(patch.includes('name: dsh-real-endocrine'), 'patch row name')
ok(pkg.dsh.client && pkg.dsh.client.platform === 'web', 'client platform declared')
ok(Array.isArray(pkg.dsh.client.inject) && pkg.dsh.client.inject.length >= 3, 'client inject list declared')
ok(pkg.exports['./client'] === './client.js', 'client export declared')
ok((pkg.files || []).includes('client.js'), 'files list has client.js')
const clientSrc = readFileSync(join(PLUGIN_DIR, 'client.js'), 'utf8')
ok(clientSrc.startsWith('window.__ModuleLoader__.load('), 'client registers a lazy factory')
ok(clientSrc.includes("id: 'dsh-real-endocrine'"), 'client factory id equals package name')
ok(clientSrc.includes("API = '/real-endocrine'"), 'client calls this plugin route')
ok(!clientSrc.includes('fatfish'), 'client does not reference the old plugin')
ok(clientSrc.includes("exports.inject = ['slots', 'sidebarRight', 'sidebarRightTabs']"), 'client declares services')
ok(clientSrc.includes('sidebar.right.pane.tab'), 'client registers the sidebar tab')
ok(clientSrc.includes('conversation.session.header.actions'), 'client registers the header button')
ok(clientSrc.includes("'/real-endocrine'"), 'client uses the real-endocrine route')
const indexSrc = readFileSync(join(PLUGIN_DIR, 'index.js'), 'utf8')
ok(indexSrc.includes("scope.webServer.register"), 'host registers a web route')
ok(indexSrc.includes('scope.systemPrompt.section'), 'host registers the prompt section')
ok(indexSrc.includes('renderPrompt(engine.state(), flags.lang)'), 'prompt text is computed live per step')
ok(indexSrc.includes("special: 'pill'"), 'host defines the pill takeover')

for (const loc of ['zh', 'en']) {
  const meta = JSON.parse(readFileSync(join(PLUGIN_DIR, 'locale', `${loc}.json`), 'utf8')).meta
  ok(meta && typeof meta.title === 'string' && meta.title.length > 0, `${loc} meta.title`)
  ok(meta && typeof meta.description === 'string' && meta.description.length > 40, `${loc} meta.description`)
  eq(meta.detail, 'docs/DETAIL.md', `${loc} meta.detail`)
}
const zhTitle = JSON.parse(readFileSync(join(PLUGIN_DIR, 'locale', 'zh.json'), 'utf8')).meta.title
ok(zhTitle === '真实内分泌', 'zh title is this plugin, no template copy')

const icon = readFileSync(join(PLUGIN_DIR, 'icon.svg'), 'utf8')
ok(icon.trimStart().startsWith('<svg'), 'icon is svg')
ok(icon.includes('viewBox="0 0 36 36"'), 'icon uses 36x36 viewBox')
ok(!icon.includes('<text'), 'icon draws no text elements')
ok(!icon.includes('<rect'), 'icon draws no tile/background rect')
ok(!icon.includes('<script'), 'icon has no script')

// ---------- 2. 激素表 ----------

eq(HORMONES.length, 28, '28 hormones')
eq(new Set(HORMONES.map((h) => h.id)).size, 28, 'hormone ids unique')
for (const h of HORMONES) {
  ok(/^[a-z][a-z0-9_]*$/.test(h.id), `id format: ${h.id}`)
  for (const k of ['name', 'en', 'organ', 'axis', 'kind', 'color', 'intro']) {
    ok(typeof h[k] === 'string' && h[k].length > 0, `${h.id} has ${k}`)
  }
  ok(typeof h.baseline === 'number' && h.baseline >= 0 && h.baseline <= 100, `${h.id} baseline in range`)
  ok(Number(h.tau) > 0, `${h.id} tau > 0`)
  ok(/^#[0-9a-f]{6}$/i.test(h.color), `${h.id} color hex`)
  ok(h.intro.length >= 20 && h.intro.length <= 160, `${h.id} intro length ${h.intro.length}`)
  ok(h.kind === 'endocrine' || h.kind === 'neuro', `${h.id} kind`)
  if (h.daily) {
    ok(h.daily.length >= 4, `${h.id} daily has >=4 points`)
    let sorted = true
    for (let i = 1; i < h.daily.length; i += 1) if (h.daily[i][0] <= h.daily[i - 1][0]) sorted = false
    ok(sorted, `${h.id} daily points ascending`)
    ok(h.daily[0][0] >= 0 && h.daily[h.daily.length - 1][0] <= 23, `${h.id} daily hours in 0..23`)
    for (const [, y] of h.daily) ok(y >= 0 && y <= 100, `${h.id} daily value in range`)
  }
}
const cyclicIds = HORMONES.filter((h) => h.cyclic).map((h) => h.id).sort()
eq(cyclicIds.join(','), 'estradiol,fsh,lh,progesterone,testosterone', 'cyclic set')
const mealIds = HORMONES.filter((h) => h.meal).map((h) => h.id).sort()
eq(mealIds.join(','), 'ghrelin,glucagon,insulin', 'meal set')
eq(HORMONES.filter((h) => h.daily).length, 7, '7 daily-curve hormones')
eq(H.dopamine.kind, 'neuro', 'dopamine marked as neuro modulator')
eq(DEFAULT_MEALS.join(','), '7,12,18', 'default meals')

// ---------- 3. 昼夜曲线（现实形状） ----------

// 皮质醇：清晨冲峰、午夜最低
ok(valueAt('cortisol', 7) > valueAt('cortisol', 22) + 30, 'cortisol: 7am far above 10pm')
ok(valueAt('cortisol', 7) > valueAt('cortisol', 16) + 15, 'cortisol: morning peak above afternoon')
ok(valueAt('cortisol', 0) < 25, 'cortisol: midnight near nadir')
ok(valueAt('cortisol', 2) <= valueAt('cortisol', 0), 'cortisol: nadir around 2am')
// 褪黑素：凌晨最高、白天接近零
ok(valueAt('melatonin', 3) >= 85, 'melatonin: after-midnight peak')
ok(valueAt('melatonin', 13) <= 10, 'melatonin: daytime suppressed')
ok(valueAt('melatonin', 23) > valueAt('melatonin', 18), 'melatonin: rises after dark')
// TSH：夜里高、下午低
ok(valueAt('tsh', 23) > valueAt('tsh', 15) + 20, 'tsh: nocturnal peak')
// 生长激素：入睡后第一峰最大
ok(valueAt('gh', 1) > valueAt('gh', 12) + 50, 'gh: first sleep peak dominates')
ok(valueAt('gh', 23) > valueAt('gh', 12), 'gh: rises near sleep onset')
// 泌乳素：睡眠中最高
ok(valueAt('prl', 3) > valueAt('prl', 12) + 20, 'prl: highest during sleep')
// ADH：夜里高
ok(valueAt('adh', 3) > valueAt('adh', 15) + 10, 'adh: nocturnal rise')
// 余弦类不越界
for (const id of ['crh', 'acth', 'aldosterone', 'epi', 'norepinephrine', 'oxytocin', 'adiponectin', 'thymosin', 'dopamine', 'pth', 't4', 't3', 'dhea_s']) {
  for (const hh of [0, 6, 12, 18]) {
    const v = valueAt(id, hh)
    ok(v >= 0 && v <= 100, `${id} @${hh}h in 0..100`)
  }
}
ok(valueAt('aldosterone', 7) > valueAt('aldosterone', 1), 'aldosterone: morning bias')
ok(valueAt('epi', 10) > valueAt('epi', 3), 'epinephrine: daytime bias')

// ---------- 4. 餐时曲线 ----------

// 胰岛素：餐后 1 小时冲高、夜里空腹最低
ok(valueAt('insulin', 8) > valueAt('insulin', 3) + 25, 'insulin: post-meal surge vs night')
ok(valueAt('insulin', 8) > valueAt('insulin', 6) + 25, 'insulin: peak after 7am meal')
ok(valueAt('insulin', 8) > valueAt('insulin', 11) + 20, 'insulin: 1h peak above 4h tail')
ok(valueAt('insulin', 2) < 25, 'insulin: overnight fasting low')
// 胃饥饿素：饭前高、饭后压低、夜里有基底峰
ok(valueAt('ghrelin', 6) > valueAt('ghrelin', 9) + 25, 'ghrelin: pre-meal up, post-meal down')
ok(valueAt('ghrelin', 11) > valueAt('ghrelin', 13) + 15, 'ghrelin: same pattern at lunch')
ok(valueAt('ghrelin', 23) > valueAt('ghrelin', 15), 'ghrelin: nocturnal rise')
// 胰高血糖素：餐前升、餐后被压
ok(valueAt('glucagon', 6.5) > valueAt('glucagon', 9) + 20, 'glucagon: pre-meal up, post-carb down')
// 改三餐时间，峰值跟着走
const mealEngine = createEngine({ now: Date.now(), meals: [8, 14, 20] })
eq(mealEngine.cfg.meals.join(','), '8,14,20', 'setMeals in constructor')
ok(mealAdj('insulin', 9, [8, 14, 20]) > mealAdj('insulin', 7, [8, 14, 20]) + 25, 'insulin peak follows new meal time')
ok(mealAdj('insulin', 9, [8, 14, 20]) >= 33, 'insulin reaches near-peak at +1h')
ok(Math.abs(mealAdj('ghrelin', 6.75, [8, 14, 20]) - 30) < 1, 'ghrelin peaks ~1.25h before meal')
ok(mealAdj('insulin', 3, DEFAULT_MEALS) === 0, 'no insulin pulse between meals at night')

// ---------- 5. 周期地标与阶段 ----------

const lm28 = cycleLandmarks(28, 5)
eq(lm28.len, 28, 'default length 28')
eq(lm28.mEnd, 5, 'default period 5 days')
eq(lm28.ov, 14, 'default ovulation day = len - 14')
eq(cycleLandmarks(35, 5).ov, 21, '35-day cycle ovulates day 21')
eq(cycleLandmarks(21, 5).ov, 8, '21-day cycle ovulates day 8')
eq(cycleLandmarks(28, 8).mEnd, 8, '8-day period respected')
ok(cycleLandmarks(28, 8).ov >= 8 + 3, 'ovulation stays clear of a long period')
for (let d = 1; d <= 5; d += 1) eq(cyclePhase(d, 28, 5), 'menstrual', `day ${d} menstrual`)
for (let d = 6; d <= 13; d += 1) eq(cyclePhase(d, 28, 5), 'follicular', `day ${d} follicular`)
eq(cyclePhase(14, 28, 5), 'ovulation', 'day 14 ovulation')
eq(cyclePhase(15, 28, 5), 'ovulation', 'day 15 ovulation')
for (let d = 16; d <= 28; d += 1) eq(cyclePhase(d, 28, 5), 'luteal', `day ${d} luteal`)
eq(cyclePhase(3, 21, 5), 'menstrual', 'short cycle day 3 menstrual')
eq(cyclePhase(7, 21, 5), 'follicular', 'short cycle day 7 follicular')
eq(cyclePhase(9, 21, 5), 'ovulation', 'short cycle day 9 ovulation')
const ranges = phaseRanges(lm28)
eq(ranges[0].from, 1, 'menstrual from 1')
eq(ranges[1].to, 13, 'follicular to 13')
eq(ranges[2].from, 14, 'ovulation from ov')
eq(ranges[3].to, 28, 'luteal to end')

// ---------- 6. 性腺曲线（现实形状） ----------

// 雌二醇：排卵前大峰、黄体期矮峰、来月经前低
ok(gonadalValue('estradiol', 13, 28, 5) > gonadalValue('estradiol', 5, 28, 5) + 50, 'E2: preovulatory surge')
ok(gonadalValue('estradiol', 21, 28, 5) > gonadalValue('estradiol', 16, 28, 5) + 20, 'E2: luteal second peak')
ok(gonadalValue('estradiol', 28, 28, 5) < gonadalValue('estradiol', 21, 28, 5) - 40, 'E2: falls before menses')
// 孕酮：黄体中期最高、来月经前骤降
ok(gonadalValue('progesterone', 21, 28, 5) > gonadalValue('progesterone', 10, 28, 5) + 50, 'P4: mid-luteal peak')
ok(gonadalValue('progesterone', 1, 28, 5) < 15, 'P4: low during menses')
ok(gonadalValue('progesterone', 28, 28, 5) < gonadalValue('progesterone', 21, 28, 5) - 40, 'P4: late-luteal drop')
// LH：排卵前一天冲峰
ok(gonadalValue('lh', 13, 28, 5) > gonadalValue('lh', 8, 28, 5) + 40, 'LH surge before ovulation')
ok(gonadalValue('lh', 13, 28, 5) > gonadalValue('lh', 14, 28, 5), 'LH peak day before ovulation day')
// FSH：月经初有一批抬升、黄体期最低
ok(gonadalValue('fsh', 2, 28, 5) > gonadalValue('fsh', 19, 28, 5), 'FSH: recruitment rise early')
// 睾酮：排卵前后略高
ok(gonadalValue('testosterone', 14, 28, 5) > gonadalValue('testosterone', 1, 28, 5) + 10, 'T: ovulation bump')
// 非 28 天周期：锚点跟着排卵日走，不按比例硬缩
ok(gonadalValue('estradiol', 20, 35, 5) > gonadalValue('estradiol', 10, 35, 5) + 40, 'E2 surge tracks ov day in 35-day cycle')
ok(gonadalValue('estradiol', 28, 35, 5) > gonadalValue('estradiol', 22, 35, 5) + 20, 'E2 luteal peak tracks ov day in 35-day cycle')

// ---------- 7. 日期驱动的周期 ----------

const today = startOfToday(Date.now())
const isoDaysAgo = (n) => formatISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - n))
eq(dayIndex(isoDaysAgo(10), Date.now()), 10, 'dayIndex counts 10 days')
eq(dayIndex(isoDaysAgo(0), Date.now()), 0, 'dayIndex today = 0')
eq(dayIndex(isoDaysAgo(30), Date.now()), 30, 'dayIndex across a month')
eq(dayIndex('2026-02-30', Date.now()), null, 'impossible date rejected')
eq(dayIndex(isoDaysAgo(-3), Date.now()), null, 'future start date is null')
eq(dayIndex('nope', Date.now()), null, 'garbage date is null')
ok(parseISODate('2026-12-15') instanceof Date, 'parse valid date')
eq(parseISODate('2026-13-01'), null, 'month 13 rejected')
eq(parseISODate('2026-02-30'), null, 'Feb 30 rejected')
eq(parseISODate('15/12/2026'), null, 'wrong format rejected')

const eng = createEngine({ now: Date.now(), startDate: isoDaysAgo(10) })
eq(eng.cycleInfo().day, 11, 'startDate 10 days ago → day 11')
eq(eng.cycleInfo().phase, 'follicular', 'day 11 is follicular')
ok(eng.cycleInfo().active, 'cycle active')
const wrapEng = createEngine({ now: Date.now(), startDate: isoDaysAgo(30) })
eq(wrapEng.cycleInfo().day, 3, '30 days ago wraps to day 3 (28-day cycle)')
const freshEng = createEngine({ now: Date.now(), startDate: isoDaysAgo(0) })
eq(freshEng.cycleInfo().day, 1, 'start date = today → day 1')
eq(freshEng.cycleInfo().phase, 'menstrual', 'day 1 is menstrual')
eq(freshEng.cycleInfo().daysToNextPeriod, 28, 'days to next period from day 1')
eq(freshEng.cycleInfo().daysToOvulation, 13, 'days to ovulation from day 1')
const noStart = createEngine({ now: Date.now() })
eq(noStart.cycleInfo().active, false, 'no start date → cycle inactive')
ok(!noStart.cycleInfo().phase, 'inactive cycle has no phase')
// 没设日期时性腺激素退回基线，不报错
for (const id of ['estradiol', 'progesterone', 'fsh', 'lh']) {
  const v = valueOf(H[id], 12, { cycle: noStart.cycleInfo() })
  ok(v >= 0 && v <= 100, `${id} fallback without cycle in range`)
}

// 跳日、推进、改长度都反推到同一个开始日期
eq(eng.setCycleDay(20).ok, true, 'setCycleDay ok')
eq(eng.cycleInfo().day, 20, 'setCycleDay(20)')
eq(eng.setCycleDay(0).ok, false, 'setCycleDay(0) rejected')
eq(eng.setCycleDay(999).ok, false, 'setCycleDay(999) rejected')
eq(eng.advanceCycle(5).day, 25, 'advance +5')
eq(eng.advanceCycle(-20).day, 5, 'advance -20 wraps')
eq(eng.advanceCycle(0).ok, false, 'advance 0 rejected')
const before = eng.cycleInfo().day
eq(eng.setCycleLength(35).ok, true, 'setCycleLength ok')
eq(eng.cycleInfo().length, 35, 'length now 35')
eq(eng.cycleInfo().day, before, 'changing length keeps the start-date anchor')
eq(eng.cycleInfo().ovDay, 21, 'ovulation day moves with length')
eq(eng.setCycleLength(50).ok, false, 'setCycleLength(50) rejected')
eq(eng.setCycleLength(10).ok, false, 'setCycleLength(10) rejected')
eq(eng.setPeriodLength(8).ok, true, 'setPeriodLength ok')
eq(eng.cycleInfo().periodLength, 8, 'period length now 8')
eq(eng.setPeriodLength(11).ok, false, 'setPeriodLength(11) rejected')
const future = eng.setStartDate(isoDaysAgo(-5))
eq(future.ok, false, 'future start date rejected')
eq(eng.setStartDate('2026-13-40').ok, false, 'garbage start date rejected')
eq(eng.setStartDate(isoDaysAgo(2)).ok, true, 'setStartDate ok')
eq(eng.cycleInfo().day, 3, 'start date 2 days ago → day 3')
eq(eng.setMeals([6.5, 13]).ok, false, 'fractional meal hour rejected')
eq(eng.setMeals([30]).ok, false, 'meal hour 30 rejected')
eq(eng.setMeals([]).ok, false, 'empty meals rejected')
eq(eng.setMeals([6, 13, 19]).ok, true, 'setMeals ok')
eq(eng.cfg.meals.join(','), '6,13,19', 'meals stored sorted')

// ---------- 8. 脉冲与衰减 ----------

const t0 = new Date(2026, 0, 5, 12, 0, 0).getTime()
const a = createEngine({ now: t0 })
const b = createEngine({ now: t0 })
eq(a.push('cortisol', 20).ok, true, 'push ok')
const va = a.snapshot(t0).find((x) => x.id === 'cortisol').value
const vb = b.snapshot(t0).find((x) => x.id === 'cortisol').value
ok(va > vb + 15, `push raises value (${va} vs ${vb})`)
a.tick(t0 + 600000)
ok(Math.abs(a.pulse.cortisol) < 0.5, `pulse decays over 10min (${a.pulse.cortisol})`)
eq(a.push('nope', 5).ok, false, 'unknown hormone rejected')
eq(a.push('cortisol', 'x').ok, false, 'non-number delta rejected')
eq(a.reset().ok, true, 'reset ok')
a.push('leptin', 30)
a.reset()
eq(a.pulse.leptin, 0, 'reset clears pulses')
ok(a.push('melatonin', 999).pulse <= 80, 'pulse clamped to 80')
// 28 条全部可推
for (const h of HORMONES) eq(a.push(h.id, 1).ok, true, `push ${h.id}`)

// ---------- 9. 档位与状态文本 ----------

eq(levelOf(65), '偏高', 'levelOf 65')
eq(levelOf(35), '偏低', 'levelOf 35')
eq(levelOf(50), '正常', 'levelOf 50')
eq(levelOf(64.9), '正常', 'levelOf 64.9')
eq(clamp(120, 0, 100), 100, 'clamp high')
eq(clamp(-5, 0, 100), 0, 'clamp low')

const flat = [{ name: 'X', value: 50 }]
eq(renderStatus(flat, null, true, [], 'zh'), '【内分泌状态】\n各项激素大体平稳。', 'steady status text')
const highText = renderStatus([{ name: '皮质醇', value: 80 }], null, true, [], 'zh')
ok(highText.includes('皮质醇 偏高'), 'status reports high level')
ok(!highText.includes('80'), 'redacted status hides numbers')
const plain = renderStatus([{ name: '皮质醇', value: 80 }], null, false, [], 'zh')
ok(plain.includes('80'), 'unredacted status shows numbers')
const cycText = renderStatus(flat, { active: true, phaseLabel: '排卵期', day: 14, length: 28, daysToNextPeriod: 14, daysToOvulation: 0 }, true, [], 'zh')
ok(cycText.includes('周期：排卵期 第 14/28 天'), 'status includes cycle line')
ok(cycText.includes('距排卵 0 天'), 'status includes days to ovulation')
const inactiveText = renderStatus(flat, { active: false }, true, [], 'zh')
ok(!inactiveText.includes('周期：'), 'inactive cycle omits cycle line')

// interpWrap 跨零点
near(interpWrap([[0, 10], [12, 50], [23, 20]], 23.5), 15, 0.01, 'interpWrap wraps past 23')
near(interpWrap([[2, 10], [12, 50], [22, 20]], 1), 12.5, 0.01, 'interpWrap before first point wraps')

// ---------- 10. 设置持久化 ----------

const dir = mkdtempSync(join(tmpdir(), 'real-endocrine-'))
const settingsPath = join(dir, 'nested', 'settings.json')
try {
  const next = { startDate: isoDaysAgo(3), cycleLength: 30, periodLength: 6, meals: [8, 13, 19], lang: 'zh' }
  writeSettings(next, settingsPath)
  const back = readSettings(settingsPath)
  eq(back.cycleLength, 30, 'settings roundtrip cycleLength')
  eq(back.startDate, isoDaysAgo(3), 'settings roundtrip startDate')
  eq(back.meals.join(','), '8,13,19', 'settings roundtrip meals')
  writeFileSync(settingsPath, 'not json', 'utf8')
  eq(Object.keys(readSettings(settingsPath)).length, 0, 'corrupt settings → empty object')
  eq(Object.keys(readSettings(join(dir, 'missing.json'))).length, 0, 'missing settings → empty object')
  writeSettings(next, settingsPath)

  // ---------- 11. 工具注册（假 ctx，不起宿主） ----------

  let captured = null
  let provided = null
  const ctx = {
    tools: { register: (def) => { captured = def } },
    provide: (n, api) => { provided = { n, api } },
    inject: () => {},
    effect: () => {},
  }
  apply(ctx, { settingsPath })
  ok(captured, 'tool registered')
  eq(captured.name, 'real_endocrine', 'tool name')
  const actions = captured.parameters.properties.action.enum
  for (const a of ['status', 'preview', 'push', 'reset', 'cycle', 'cycleStart', 'cycleDay', 'cycleLength', 'periodLength', 'meals', 'drug', 'eat', 'use', 'drugClear']) {
    ok(actions.includes(a), `tool action ${a}`)
  }
  eq(captured.parameters.required[0], 'action', 'action required')
  ok(captured.description.includes('行为刻度'), 'tool description carries the behavior-scale boundary')
  ok(captured.description.includes('不参与拒绝'), 'tool description carries the safety boundary')
  ok(typeof captured.output.render === 'function', 'tool has output render')

  const status = await captured.execute({ action: 'status' })
  eq(status.ok, true, 'status ok')
  eq(status.masked, true, 'status masked for the agent')
  eq(status.items.length, 28, 'status lists 28 hormones')
  ok(!('value' in status.items[0]), 'status hides raw values')
  ok('level' in status.items[0], 'status shows levels')
  eq(status.hormones.length, 28, 'status lists hormone catalog')
  ok(status.cycle.active, 'status cycle active from persisted settings')
  eq(status.cycle.day, 4, 'persisted startDate 3 days ago → day 4')
  ok(status.preview.includes('【内分泌状态】'), 'status preview text')

  const pushed = await captured.execute({ action: 'push', hormone: 'melatonin', delta: 80 })
  eq(pushed.ok, true, 'tool push ok')
  ok(pushed.preview.includes('褪黑素 偏高'), 'push shows up in preview')
  const badPush = await captured.execute({ action: 'push', hormone: 'nope', delta: 1 })
  eq(badPush.ok, false, 'tool push unknown hormone fails')
  const unknown = await captured.execute({ action: 'dance' })
  eq(unknown.ok, false, 'unknown action fails')
  const resetOut = await captured.execute({ action: 'reset' })
  eq(resetOut.ok, true, 'tool reset ok')
  const drugOut = await captured.execute({ action: 'drug', drug: 'ibuprofen' })
  eq(drugOut.ok, true, 'tool drug ok')
  ok(drugOut.preview.includes('体内：布洛芬'), 'tool drug shows in preview')
  const badDrug = await captured.execute({ action: 'drug', drug: 'aspirin' })
  eq(badDrug.ok, false, 'tool unknown drug fails')
  const clearOut = await captured.execute({ action: 'drugClear' })
  eq(clearOut.ok, true, 'tool drugClear ok')
  ok(!clearOut.preview.includes('体内：'), 'drugClear clears the status line')
  const eatOut = await captured.execute({ action: 'eat', drug: 'sweets' })
  eq(eatOut.ok, true, 'tool eat ok')
  ok(eatOut.preview.includes('体内：高糖'), 'food intake shows in preview')
  const wrongCat = await captured.execute({ action: 'use', drug: 'sweets' })
  eq(wrongCat.ok, false, 'tool rejects wrong category')
  const useOut = await captured.execute({ action: 'use', drug: 'coffee' })
  eq(useOut.ok, true, 'tool use ok')
  const previewOut = await captured.execute({ action: 'preview' })
  eq(previewOut.ok, true, 'tool preview ok')
  ok(previewOut.prompt.includes('【身体状态 · 只改说话方式】'), 'tool preview returns the prompt text')

  const started = await captured.execute({ action: 'cycleStart', date: isoDaysAgo(13) })
  eq(started.ok, true, 'tool cycleStart ok')
  eq(started.day, 14, 'cycleStart lands on day 14')
  const persistedNow = JSON.parse(readFileSync(settingsPath, 'utf8'))
  eq(persistedNow.startDate, isoDaysAgo(13), 'cycleStart persisted')
  const badStart = await captured.execute({ action: 'cycleStart', date: isoDaysAgo(-2) })
  eq(badStart.ok, false, 'tool cycleStart rejects future')
  const dayOut = await captured.execute({ action: 'cycleDay', day: 6 })
  eq(dayOut.day, 6, 'tool cycleDay')
  const lenOut = await captured.execute({ action: 'cycleLength', value: 32 })
  eq(lenOut.length, 32, 'tool cycleLength')
  eq(lenOut.ovDay, 18, 'tool cycleLength moves ovulation day')
  const perOut = await captured.execute({ action: 'periodLength', value: 4 })
  eq(perOut.periodLength, 4, 'tool periodLength')
  const mealOut = await captured.execute({ action: 'meals', meals: [7, 13, 19] })
  eq(mealOut.settings.meals.join(','), '7,13,19', 'tool meals')
  const persistedAfter = JSON.parse(readFileSync(settingsPath, 'utf8'))
  eq(persistedAfter.cycleLength, 32, 'cycleLength persisted')
  eq(persistedAfter.periodLength, 4, 'periodLength persisted')
  const cycleOut = await captured.execute({ action: 'cycle' })
  eq(cycleOut.ok, true, 'tool cycle ok')
  eq(cycleOut.cycle.day, 6, 'tool cycle reports current day')

  ok(provided && provided.n === 'realEndocrine', 'service provided')
  eq(provided.api.hormoneIds.length, 28, 'service lists hormone ids')
  ok(typeof provided.api.getView === 'function', 'service getView')
  ok(typeof provided.api.setStartDate === 'function', 'service setStartDate')

  // ---------- 12. HTTP 路由（面板走的那条） ----------

  const services = []
  let routeDef = null
  let promptDef = null
  const ctxR = {
    tools: { register: () => {} },
    provide: () => {},
    inject: (names, cb) => {
      for (const n of names) services.push(n)
      const scope = {}
      if (names.includes('webServer')) scope.webServer = { register: (def) => { routeDef = def } }
      if (names.includes('systemPrompt')) scope.systemPrompt = { section: (def) => { promptDef = def; return () => {} } }
      cb(scope)
    },
    effect: (fn) => { fn() },
  }
  apply(ctxR, { settingsPath })
  ok(services.includes('webServer'), 'webServer service used')
  ok(routeDef, 'route registered')
  eq(routeDef.name, 'real-endocrine', 'route name')
  eq(routeDef.kind, 'exact', 'route kind exact')
  eq(routeDef.path, '/real-endocrine', 'route path')
  ok(services.includes('systemPrompt'), 'systemPrompt service used')
  ok(promptDef && promptDef.name === 'real-endocrine', 'prompt section registered')
  eq(promptDef.order, 900, 'prompt section order')
  eq(typeof promptDef.text, 'function', 'prompt text is a live function')

  const got = await runHttp(routeDef.handler, 'GET')
  eq(got.code, 200, 'GET 200')
  eq(got.body.items.length, 28, 'GET lists 28 items')
  ok(!got.body.masked, 'GET unmasked for the panel')
  eq(got.body.items[0].curve.length, 24, 'GET includes 24h curve')
  ok(typeof got.body.items[0].value === 'number', 'GET includes raw values')
  ok(got.body.cycle && 'phaseLabel' in got.body.cycle, 'GET includes cycle')
  ok(Array.isArray(got.body.hormones) && got.body.hormones.length === 28, 'GET includes hormone catalog')
  ok(typeof got.body.preview === 'string', 'GET includes status text')
  ok(Array.isArray(got.body.foods) && got.body.foods.length === 17, 'GET lists 17 foods')
  ok(Array.isArray(got.body.addictives) && got.body.addictives.length === 11, 'GET lists 11 addictives')
  ok(Array.isArray(got.body.withdrawals), 'GET includes withdrawal list')
  ok(got.body.grapefruit && typeof got.body.grapefruit.active === 'boolean', 'GET includes grapefruit window')

  const pushRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'push', hormone: 'cortisol', delta: 30 }))
  eq(pushRoute.code, 200, 'POST push 200')
  ok(pushRoute.body.items.find((x) => x.id === 'cortisol').pulse > 0, 'POST push recorded a pulse')
  const resetRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'reset' }))
  eq(resetRoute.code, 200, 'POST reset 200')
  eq(resetRoute.body.items.find((x) => x.id === 'cortisol').pulse, 0, 'POST reset cleared pulses')
  const drugRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'drug', drug: 'zolpidem' }))
  eq(drugRoute.code, 200, 'POST drug 200')
  ok(drugRoute.body.activeDrugs.some((d) => d.id === 'zolpidem'), 'POST drug active in view')
  const badDrugRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'drug', drug: 'aspirin' }))
  eq(badDrugRoute.code, 400, 'POST unknown drug 400')
  const eatRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'eat', drug: 'sweets' }))
  eq(eatRoute.code, 200, 'POST eat 200')
  ok(eatRoute.body.activeDrugs.some((d) => d.id === 'sweets'), 'food shows in active list')
  const useRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'use', drug: 'coffee' }))
  eq(useRoute.code, 200, 'POST use 200')
  const wrongCatRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'eat', drug: 'ibuprofen' }))
  eq(wrongCatRoute.code, 400, 'POST category mismatch 400')
  const clearRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'drugClear' }))
  eq(clearRoute.code, 200, 'POST drugClear 200')
  eq(clearRoute.body.activeDrugs.length, 0, 'POST drugClear empties')
  const badAction = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'explode' }))
  eq(badAction.code, 400, 'POST unknown action 400')
  const badDateRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'cycleStart', date: isoDaysAgo(-4) }))
  eq(badDateRoute.code, 400, 'POST future date 400')
  const putRoute = await runHttp(routeDef.handler, 'PUT')
  eq(putRoute.code, 405, 'PUT 405')
  const mealsRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'meals', meals: [6, 12, 19] }))
  eq(mealsRoute.code, 200, 'POST meals 200')
  eq(mealsRoute.body.settings.meals.join(','), '6,12,19', 'POST meals applied')
  const lenRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'cycleLength', value: 30 }))
  eq(lenRoute.code, 200, 'POST cycleLength 200')
  eq(lenRoute.body.cycle.length, 30, 'POST cycleLength applied')
  const settingsRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'settings', injectPrompt: true }))
  eq(settingsRoute.code, 200, 'POST settings 200')
  eq(settingsRoute.body.settings.injectPrompt, true, 'injection flag returned')
  eq(typeof settingsRoute.body.promptPreview, 'string', 'prompt preview included')
  eq(JSON.parse(readFileSync(settingsPath, 'utf8')).injectPrompt, true, 'injection flag persisted')
  const settingsOff = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'settings', injectPrompt: false }))
  eq(settingsOff.body.settings.injectPrompt, false, 'injection flag off')
  const langRoute = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'settings', lang: 'ko' }))
  eq(langRoute.body.settings.lang, 'ko', 'language switch returned')
  eq(JSON.parse(readFileSync(settingsPath, 'utf8')).lang, 'ko', 'language persisted')
  const langBack = await runHttp(routeDef.handler, 'POST', JSON.stringify({ action: 'settings', lang: 'zh' }))
  eq(langBack.body.settings.lang, 'zh', 'language switched back')
  const persistedRoute = JSON.parse(readFileSync(settingsPath, 'utf8'))
  eq(persistedRoute.cycleLength, 30, 'route mutations persist')
  eq(persistedRoute.meals.join(','), '6,12,19', 'route meals persist')
} finally {
  rmSync(dir, { recursive: true, force: true })
}

ok(SETTINGS_PATH.endsWith('real-endocrine.json'), 'settings path name')

// ---------- 13. 每条激素的偏高/偏低科普 ----------

eq(Object.keys(HORMONE_LEVELS).length, 28, 'levels defined for all 28')
for (const h of HORMONES) {
  ok(typeof h.high === 'string' && h.high.length >= 12 && h.high.length <= 120, `${h.id} high text length ${h.high.length}`)
  ok(typeof h.low === 'string' && h.low.length >= 12 && h.low.length <= 120, `${h.id} low text length ${h.low.length}`)
  ok(h.high !== h.intro && h.low !== h.intro, `${h.id} level text distinct from intro`)
  ok(HORMONE_LEVELS[h.id] && HORMONE_LEVELS[h.id].high === h.high, `${h.id} levels merged onto hormone`)
}
// 现实规律抽查：高低影响必须和真实生理/临床表现对得上
ok(HORMONE_LEVELS.insulin.high.includes('过低'), 'insulin high → blood sugar pushed too low')
ok(HORMONE_LEVELS.tsh.high.includes('甲减'), 'tsh high is what hypothyroidism shows first')
ok(HORMONE_LEVELS.tsh.low.includes('甲亢'), 'tsh low is suppressed in hyperthyroidism')
ok(HORMONE_LEVELS.melatonin.high.includes('困'), 'melatonin high → drowsy')
ok(HORMONE_LEVELS.progesterone.low.includes('着床'), 'low progesterone → implantation trouble')
ok(HORMONE_LEVELS.cortisol.high.includes('感染'), 'cortisol high → infection risk')
ok(HORMONE_LEVELS.adh.low.includes('尿崩'), 'low ADH → diabetes insipidus')
ok(HORMONE_LEVELS.leptin.high.includes('瘦素抵抗'), 'high leptin → leptin resistance')
const snapEngine = createEngine({ now: Date.now() })
const snapCortisol = snapEngine.snapshot(Date.now()).find((x) => x.id === 'cortisol')
ok(typeof snapCortisol.high === 'string' && snapCortisol.high.length > 0, 'snapshot carries high text')
ok(typeof snapCortisol.low === 'string' && snapCortisol.low.length > 0, 'snapshot carries low text')
// 面板：阶段格子可点跳 + 高低两行渲染
ok(clientSrc.includes("act({ action: 'cycleDay', day: Math.floor((range.from + range.to) / 2) })"), 'panel phase click jumps to mid-phase day')
ok(clientSrc.includes("t('jumpTo') + phaseShort(p.id)"), 'phase segments advertise click-to-jump')
ok(clientSrc.includes("'re-hi'") && clientSrc.includes("'re-lo'"), 'panel renders high/low styles')
ok(clientSrc.includes("React.createElement('span', { className: 're-hi' }, t('high'))"), 'panel renders high label')
ok(clientSrc.includes("React.createElement('span', { className: 're-lo' }, t('low'))"), 'panel renders low label')

// ---------- 14. 药物 ----------

eq(DRUGS.length, 16, '16 drugs')
eq(new Set(DRUGS.map((d) => d.id)).size, 16, 'drug ids unique')
const hormoneIds = new Set(HORMONES.map((h) => h.id))
for (const d of DRUGS) {
  ok(typeof d.name === 'string' && d.name.length > 0, `${d.id} has name`)
  ok(typeof d.note === 'string' && d.note.length > 0, `${d.id} has note`)
  ok(typeof d.intro === 'string' && d.intro.length >= 20 && d.intro.length <= 160, `${d.id} intro length ${d.intro.length}`)
  ok(Number(d.halfLife) > 0, `${d.id} halfLife > 0`)
  if (d.special !== 'pill' && d.direct !== false) {
    const keys = Object.keys(d.effects)
    ok(keys.length > 0, `${d.id} has effects`)
    for (const k of keys) {
      ok(hormoneIds.has(k), `${d.id} effect targets known hormone ${k}`)
      ok(Math.abs(d.effects[k]) <= 60, `${d.id} effect ${k} magnitude`)
    }
  }
}
eq(DRUGS.filter((d) => d.special === 'pill').length, 1, 'exactly one pill (cycle takeover)')
eq(DRUGS.filter((d) => d.special === 'ec').length, 1, 'exactly one emergency contraception')
// 分类：咖啡因、酒、香烟归「成瘾性物品」，不在药物栏
for (const banned of ['coffee', 'tea', 'beer', 'nicotine', 'alcohol']) {
  ok(!DRUGS.some((d) => d.id.includes(banned)), `no ${banned} in the drug category`)
}

// 半衰期代谢：布洛芬 3 小时，劲是 +6，6 个半衰期后基本清干净
const dt0 = new Date(2026, 5, 1, 8, 0, 0).getTime()
const de = createEngine({ now: dt0 })
const dFresh = createEngine({ now: dt0 })
eq(de.takeDrug('ibuprofen', dt0).ok, true, 'take ibuprofen ok')
const adhA = de.snapshot(dt0).find((x) => x.id === 'adh').value
const adhB = dFresh.snapshot(dt0).find((x) => x.id === 'adh').value
near(adhA - adhB, 6, 1.5, 'ibuprofen raises ADH action by ~6')
const later = dt0 + 6 * 10800 * 1000
const adhA2 = de.snapshot(later).find((x) => x.id === 'adh').drugAdj
const adhB2 = dFresh.snapshot(later).find((x) => x.id === 'adh').drugAdj
near(adhA2 - adhB2, 0, 0.01, 'ibuprofen cleared after 6 half-lives')
de.tick(dt0 + 11 * 10800 * 1000)
eq(de.activeDrugs(dt0 + 11 * 10800 * 1000).length, 0, 'drug pruned after 10 half-lives')

// 叠加：吃两粒劲加倍；未知药拒绝；清空全没
const de2 = createEngine({ now: dt0 })
de2.takeDrug('ibuprofen', dt0)
de2.takeDrug('ibuprofen', dt0)
const adhC = de2.snapshot(dt0).find((x) => x.id === 'adh').value
near(adhC - adhB, 12, 2, 'double dose doubles effect')
eq(de2.takeDrug('aspirin', dt0).ok, false, 'unknown drug rejected')
eq(de2.clearDrugs(dt0).ok, true, 'clearDrugs ok')
eq(de2.activeDrugs(dt0).length, 0, 'clearDrugs empties')

// 长半衰期：优甲乐挂 7 天，3 天后还剩一大半
const levo = createEngine({ now: dt0 })
levo.takeDrug('levothyroxine', dt0)
const t4A = levo.snapshot(dt0 + 86400000 * 3).find((x) => x.id === 't4').value
const t4B = createEngine({ now: dt0 + 86400000 * 3 }).snapshot(dt0 + 86400000 * 3).find((x) => x.id === 't4').value
ok(t4A - t4B > 15, `levothyroxine still strong after 3 days (${Math.round(t4A - t4B)})`)

// 避孕药：抑制排卵，LH 峰和雌孕酮起伏全平；28 天后自己解除
const pe = createEngine({ now: dt0, startDate: formatISODate(new Date(dt0 - 3 * 86400000)) })
eq(pe.takeDrug('ocp', dt0).ok, true, 'take ocp ok')
ok(pe.cycleInfo(dt0).anovulatory, 'pill suppresses ovulation')
eq(pe.cycleInfo(dt0).pillDaysLeft, 28, 'pill covers 28 days')
const lhFlat = []
const e2Flat = []
for (let d = 1; d <= 28; d += 1) {
  lhFlat.push(gonadalValue('lh', d, 28, 5, true))
  e2Flat.push(gonadalValue('estradiol', d, 28, 5, true))
}
ok(Math.max(...lhFlat) - Math.min(...lhFlat) < 1, 'no LH surge on the pill')
ok(Math.max(...e2Flat) - Math.min(...e2Flat) < 1, 'flat E2 on the pill')
ok(gonadalValue('lh', 13, 28, 5, false) >= 95, 'LH surge returns off the pill')
ok(!pe.cycleInfo(dt0 + 29 * 86400000).anovulatory, 'pill expires after 28 days')
const p4OnPill = pe.snapshot(dt0).find((x) => x.id === 'progesterone')
ok(p4OnPill.value < 20, `flat low progesterone on the pill (${p4OnPill.value})`)
eq(pe.clearDrugs(dt0).ok, true, 'clear lifts pill')
ok(!pe.cycleInfo(dt0).anovulatory, 'pill suppression cleared')
ok(!pe.cycleInfo(dt0).ecActive, 'clear lifts EC too')

// 紧急避孕药：排卵前吃压掉本轮排卵，排卵后吃没得压，效力到本轮结束
const ecBefore = createEngine({ now: dt0, startDate: formatISODate(new Date(dt0 - 3 * 86400000)) })
eq(ecBefore.takeDrug('ec', dt0).ok, true, 'take EC ok')
ok(ecBefore.cycleInfo(dt0).ecActive, 'EC active until cycle end')
ok(ecBefore.cycleInfo(dt0).ecCancelled, 'EC before ovulation cancels this cycle')
const lhEc = []
const p4Ec = []
const e2Ec = []
for (let d = 1; d <= 28; d += 1) {
  lhEc.push(gonadalValue('lh', d, 28, 5, false, true))
  p4Ec.push(gonadalValue('progesterone', d, 28, 5, false, true))
  e2Ec.push(gonadalValue('estradiol', d, 28, 5, false, true))
}
ok(Math.max(...lhEc) - Math.min(...lhEc) < 1, 'no LH surge after EC')
ok(Math.max(...p4Ec) < 20, 'no luteal progesterone after EC')
ok(Math.max(...e2Ec) > 70, 'follicular estrogen still rises after EC')
ok(!ecBefore.cycleInfo(dt0 + 26 * 86400000).ecActive, 'EC effect ends with the cycle')
const ecAfter = createEngine({ now: dt0, startDate: formatISODate(new Date(dt0 - 20 * 86400000)) })
eq(ecAfter.takeDrug('ec', dt0).cancelled, false, 'EC after ovulation does not cancel it')
ok(gonadalValue('lh', 13, 28, 5, false, false) >= 95, 'LH surge intact when EC did not cancel')
const ecOnPill = createEngine({ now: dt0 })
ecOnPill.takeDrug('ocp', dt0)
ecOnPill.takeDrug('ec', dt0)
ok(ecOnPill.cycleInfo(dt0).anovulatory, 'daily pill still wins over EC')

// 避孕药状态要跨重启活下来（pillUntil 存设置文件）
const dirP = mkdtempSync(join(tmpdir(), 'real-endocrine-pill-'))
const pillPath = join(dirP, 'settings.json')
try {
  writeSettings({ startDate: isoDaysAgo(3), cycleLength: 28, periodLength: 5, meals: [7, 12, 18], pillUntil: dt0 + 28 * 86400000 }, pillPath)
  const restored = createEngine(readSettings(pillPath))
  ok(restored.cycleInfo(dt0).anovulatory, 'pill survives restart via settings')
  writeSettings({ startDate: isoDaysAgo(3), cycleLength: 28, periodLength: 5, meals: [7, 12, 18], ecUntil: dt0 + 10 * 86400000, ecCancelled: true }, pillPath)
  const restoredEc = createEngine(readSettings(pillPath))
  ok(restoredEc.cycleInfo(dt0).ecCancelled, 'EC survives restart via settings')
} finally {
  rmSync(dirP, { recursive: true, force: true })
}

// 状态文本带用药行；面板有吃药卡片
const drugText = renderStatus([{ name: 'X', value: 50 }], { active: false }, true, [{ name: '布洛芬', remainHours: 1.2 }], 'zh')
ok(drugText.includes('体内：布洛芬（剩 1.2 小时）'), 'status text lists active substances')
const ecText = renderStatus([{ name: 'X', value: 50 }], { active: false, ecCancelled: true }, true, [{ name: '紧急避孕药', remainHours: 5 }], 'zh')
ok(ecText.includes('紧急避孕药：本轮无排卵'), 'status text flags EC cancellation')
ok(clientSrc.includes("cat === 'drug' ? 'drug'"), 'panel routes drugs to the drug action')
ok(clientSrc.includes("cat === 'food' ? 'eat'"), 'panel routes food to eat')
ok(clientSrc.includes(": 'use', drug: subId"), 'panel routes addictives to use')
ok(clientSrc.includes('成瘾物'), 'panel has the addictive tab')
ok(clientSrc.includes('drug: subId'), 'panel sends the selected substance')
ok(clientSrc.includes("action: 'drugClear'"), 'panel can clear drugs')
ok(clientSrc.includes('避孕药生效中'), 'panel warns about the pill')
ok(clientSrc.includes('紧急避孕药：'), 'panel warns about EC')
ok(clientSrc.includes('戒断中：'), 'panel shows withdrawal')
ok(clientSrc.includes('西柚生效中'), 'panel shows the grapefruit window')
ok(clientSrc.includes('提示词注入'), 'panel has the injection card')
ok(clientSrc.includes("action: 'settings'"), 'panel can toggle injection')
ok(clientSrc.includes('promptPreview'), 'panel shows the live prompt preview')
ok(clientSrc.includes('re-pop'), 'expanded blocks spring in')
ok(!clientSrc.includes('border-radius:0 12px'), 'no square-edged expandable blocks')
ok(clientSrc.includes('re-dd-pop'), 'panel uses a custom glass dropdown')
ok(!clientSrc.includes("React.createElement('select'"), 'no native selects left')
ok(clientSrc.includes("document.addEventListener('click'"), 'dropdown closes on outside click')
ok(!clientSrc.includes('re-dd-mask'), 'no clipped fixed mask left')
ok(clientSrc.includes('한국어'), 'panel offers Korean')
ok(clientSrc.includes("action: 'settings', lang:"), 'panel can switch language')
ok(clientSrc.includes('PHASE_LONG'), 'panel translates phase names')
ok(clientSrc.includes('现实条件'), 'panel has the conditions card')
ok(clientSrc.includes("action: 'conditions'"), 'panel can set conditions')
ok(clientSrc.includes("action: 'disease'"), 'panel can trigger and clear diseases')
ok(clientSrc.includes('re-dz-head'), 'panel has the disease list')
ok(clientSrc.includes('condLabel'), 'panel explains disease requirements')
ok(clientSrc.includes("type: 'range'"), 'stress is a draggable slider')
ok(clientSrc.includes('DZ_NAME_EN') && clientSrc.includes('DZ_NAME_KO'), 'disease names translated')
ok(clientSrc.includes('dzName(d, lang)'), 'disease names follow the language switch')
ok(clientSrc.includes('HINT_EN') && clientSrc.includes('HINT_KO'), 'hormone intros translated')
ok(clientSrc.includes('HHIGH_EN') && clientSrc.includes('HLOW_KO'), 'hormone high/low translated')
ok(clientSrc.includes('SINTRO_EN') && clientSrc.includes('SINTRO_KO'), 'substance intros translated')
ok(clientSrc.includes('NOTE_EN') && clientSrc.includes('NOTE_KO'), 'substance notes translated')
ok(clientSrc.includes("LVL_KO = { '偏高': '높음'"), 'level words translated')
ok(clientSrc.includes('levelColor'), 'panel colors levels by severity')
ok(clientSrc.includes('blur(40px) saturate(220%)'), 'panel header uses liquid glass')
ok(clientSrc.includes('old.remove()'), 'panel refreshes its style tag on reload')
ok(clientSrc.includes('clockText'), 'panel formats the clock as HH:MM')

// ---------- 15. 食物、成瘾物、西柚与戒断 ----------

eq(FOODS.length, 17, '17 foods')
eq(ADDICTIVES.length, 11, '11 addictives')
eq(SUBSTANCES.length, 16 + 17 + 11, 'registry has all 44 substances')
eq(new Set(SUBSTANCES.map((s) => s.id)).size, 44, 'substance ids unique across categories')
for (const list of [FOODS, ADDICTIVES]) {
  for (const d of list) {
    ok(typeof d.name === 'string' && d.name.length > 0, `${d.id} has name`)
    ok(typeof d.note === 'string' && d.note.length > 0, `${d.id} has note`)
    ok(typeof d.intro === 'string' && d.intro.length >= 20 && d.intro.length <= 160, `${d.id} intro length ${d.intro.length}`)
    ok(Number(d.halfLife) > 0, `${d.id} halfLife > 0`)
    if (d.special !== 'grapefruit') {
      const keys = Object.keys(d.effects)
      ok(keys.length > 0, `${d.id} has effects`)
      for (const k of keys) {
        ok(hormoneIds.has(k), `${d.id} effect targets known hormone ${k}`)
        ok(Math.abs(d.effects[k]) <= 60, `${d.id} effect ${k} magnitude`)
      }
    }
  }
}
eq(FOODS.filter((f) => f.special === 'grapefruit').length, 1, 'exactly one grapefruit')
ok(SUBSTANCES.every((s) => ['drug', 'food', 'addict'].includes(s.cat)), 'every substance categorized')

// 分类路由：用错动作要被拒
const routeEng = createEngine({ now: dt0 })
eq(routeEng.takeSubstance('sweets', dt0, 'drug').ok, false, 'food rejected by drug action')
eq(routeEng.takeSubstance('ibuprofen', dt0, 'food').ok, false, 'drug rejected by food action')
eq(routeEng.eatFood('sweets', dt0).ok, true, 'eat food ok')
eq(routeEng.useAddictive('coffee', dt0).ok, true, 'use addictive ok')
eq(routeEng.takeSubstance('sweets', dt0, 'food').cat, 'food', 'category reported')

// 西柚：拖住走 CYP3A4 的物质，不走的不受影响
const gfEng = createEngine({ now: dt0 })
const noGf = createEngine({ now: dt0 })
gfEng.takeDrug('prednisone', dt0)
gfEng.eatFood('grapefruit', dt0)
noGf.takeDrug('prednisone', dt0)
const gfCheck = dt0 + 12 * 3600000
const gfVal = gfEng.snapshot(gfCheck).find((x) => x.id === 'cortisol').drugAdj
const noGfVal = noGf.snapshot(gfCheck).find((x) => x.id === 'cortisol').drugAdj
ok(gfVal > noGfVal + 3, `grapefruit slows CYP3A4 substance (${Math.round(gfVal)} vs ${Math.round(noGfVal)})`)
const gfIbu = createEngine({ now: dt0 })
const noGfIbu = createEngine({ now: dt0 })
gfIbu.takeDrug('ibuprofen', dt0)
gfIbu.eatFood('grapefruit', dt0)
noGfIbu.takeDrug('ibuprofen', dt0)
const ibuCheck = dt0 + 6 * 3600000
near(
  gfIbu.snapshot(ibuCheck).find((x) => x.id === 'adh').drugAdj,
  noGfIbu.snapshot(ibuCheck).find((x) => x.id === 'adh').drugAdj,
  0.01,
  'grapefruit leaves non-CYP3A4 substances alone',
)

// 戒断：连用满七天、断24 小时起生效，120 小时后淡出；连用不够不给
const wdEng = createEngine({ now: dt0 })
for (let d = 0; d < 7; d += 1) wdEng.useAddictive('alcohol', dt0 + d * 86400000)
eq(wdEng.withdrawals(dt0 + 6 * 86400000).length, 0, 'no withdrawal while still using')
const wdCheck = dt0 + 6 * 86400000 + 30 * 3600000
const wdList = wdEng.withdrawals(wdCheck)
eq(wdList.length, 1, 'withdrawal active 24h+ after 7-day streak')
eq(wdList[0].id, 'alcohol', 'alcohol withdrawal reported')
eq(wdList[0].streak, 7, 'streak counted across seven days')
const wdFresh = createEngine({ now: wdCheck })
const epiWd = wdEng.snapshot(wdCheck).find((x) => x.id === 'epi').drugAdj
const epiBase = wdFresh.snapshot(wdCheck).find((x) => x.id === 'epi').drugAdj
ok(epiWd > epiBase + 5, `withdrawal raises epi (${epiWd} vs ${epiBase})`)
eq(wdEng.withdrawals(dt0 + 6 * 86400000 + 130 * 3600000).length, 0, 'withdrawal fades out after 120h')
const shortEng = createEngine({ now: dt0 })
for (let d = 0; d < 3; d += 1) shortEng.useAddictive('nicotine', dt0 + d * 86400000)
eq(shortEng.withdrawals(dt0 + 3 * 86400000 + 30 * 3600000).length, 0, 'streak under 7 days no withdrawal')
const sameDay = createEngine({ now: dt0 })
sameDay.useAddictive('coffee', dt0)
sameDay.useAddictive('coffee', dt0 + 3600000)
eq(sameDay.getUseLog().coffee.streak, 1, 'same-day redose keeps streak')
sameDay.useAddictive('coffee', dt0 + 86400000)
eq(sameDay.getUseLog().coffee.streak, 2, 'next day increments streak')

// 使用记录与西柚窗口要跨重启活下来
const dirS = mkdtempSync(join(tmpdir(), 'real-endocrine-sub-'))
const subPath = join(dirS, 'settings.json')
try {
  writeSettings({
    startDate: isoDaysAgo(3), cycleLength: 28, periodLength: 5, meals: [7, 12, 18],
    useLog: { coffee: { lastUsed: dt0, lastDay: 99999, streak: 9 } },
    grapefruitUntil: dt0 + 86400000,
  }, subPath)
  const restoredSub = createEngine(readSettings(subPath))
  eq(restoredSub.withdrawals(dt0 + 30 * 3600000).length, 1, 'useLog survives restart')
  ok(restoredSub.state(dt0).grapefruit.active, 'grapefruit window survives restart')
} finally {
  rmSync(dirS, { recursive: true, force: true })
}

// ---------- 16. 提示词注入文本 ----------

const steady = renderPrompt({ hour: 10, cycle: { active: false }, items: [], drugs: [], withdrawals: [] }, 'zh')
ok(steady.includes('【身体状态 · 只改说话方式】'), 'prompt has the header')
ok(steady.includes('各项平稳'), 'steady state reports all normal')
ok(steady.includes('不读取本段'), 'prompt carries the boundary line')
ok(steady.includes('状态平稳，按你平时的风格说话'), 'steady state falls back to a neutral line')
const cycPrompt = renderPrompt({ hour: 20, cycle: { active: true, day: 20, length: 28, phase: 'luteal', phaseLabel: '黄体期', anovulatory: false, ecActive: false }, items: [], drugs: [], withdrawals: [] }, 'zh')
ok(cycPrompt.includes('月经周期第 20/28 天（黄体期）'), 'prompt reports the cycle day and phase')
ok(cycPrompt.includes('黄体期：容易烦躁'), 'luteal phase gives its style command')
const abnPrompt = renderPrompt({ hour: 9, cycle: { active: false }, items: [{ id: 'cortisol', name: '皮质醇', value: 85 }, { id: 'melatonin', name: '褪黑素', value: 12 }], drugs: [], withdrawals: [] }, 'zh')
ok(abnPrompt.includes('档位：褪黑素偏低、皮质醇偏高'), 'prompt lists out-of-range hormones')
ok(abnPrompt.includes('皮质醇偏高：应激模式'), 'prompt carries the cortisol style command')
ok(abnPrompt.includes('褪黑素偏低（清醒时段）'), 'style command follows the actual direction')
ok(!abnPrompt.includes('褪黑素偏高（犯困）'), 'no opposite-direction command for melatonin')
const pillPrompt = renderPrompt({ hour: 12, cycle: { active: true, day: 6, length: 28, phase: 'follicular', phaseLabel: '卵泡期', anovulatory: true, ecActive: false }, items: [], drugs: [], withdrawals: [] }, 'zh')
ok(pillPrompt.includes('避孕药生效中'), 'prompt notes the pill')
const wdPrompt = renderPrompt({ hour: 15, cycle: { active: false }, items: [], drugs: [{ name: '咖啡' }], withdrawals: [{ name: '酒精' }] }, 'zh')
ok(wdPrompt.includes('体内：咖啡'), 'prompt lists what is in the body')
ok(wdPrompt.includes('戒断中（酒精）'), 'prompt carries withdrawal')
const nightPrompt = renderPrompt({ hour: 23.5, cycle: { active: false }, items: [], drugs: [], withdrawals: [] }, 'zh')
ok(nightPrompt.includes('深夜时段'), 'late night gets its own line')
ok(nightPrompt.includes('23:30'), 'clock rendered as HH:MM')
eq(Object.keys(STYLE_HINTS).length, 8, 'eight hormones carry style commands')
for (const [id, pair] of Object.entries(STYLE_HINTS)) {
  ok(typeof pair.high === 'string' && pair.high.length >= 10, `${id} high command`)
  ok(typeof pair.low === 'string' && pair.low.length >= 10, `${id} low command`)
}
eq(Object.keys(PHASE_HINTS).length, 4, 'all four cycle phases carry style commands')
const defaultPrompt = renderPrompt({ hour: 10, cycle: { active: false }, items: [], drugs: [], withdrawals: [] })
ok(defaultPrompt.includes('말투만') || defaultPrompt.includes('아래 방식'), 'Korean is the default language')
ok(!defaultPrompt.includes('【身体状态'), 'default prompt is not Chinese')
const koPrompt = renderPrompt({ hour: 20, cycle: { active: true, day: 20, length: 28, phase: 'luteal', phaseLabel: '黄体期', anovulatory: false, ecActive: false }, items: [], drugs: [], withdrawals: [] }, 'ko')
ok(koPrompt.includes('말투만'), 'Korean prompt switches to Korean')
ok(koPrompt.includes('황체기'), 'Korean prompt uses Korean phase name')
ok(koPrompt.includes('아래 방식으로 말하라'), 'Korean command line')
const enPrompt = renderPrompt({ hour: 9, cycle: { active: false }, items: [{ id: 'cortisol', name: '皮质醇', value: 85 }], drugs: [], withdrawals: [] }, 'en')
ok(enPrompt.includes('speaking style only'), 'English prompt switches to English')
ok(enPrompt.includes('Cortisol high: stress mode'), 'English style command')
ok(enPrompt.includes('never read this section'), 'English boundary line')
const enStatus = renderStatus([{ id: 'melatonin', name: '褪黑素', value: 12 }], { active: true, phase: 'ovulation', phaseLabel: '排卵期', day: 14, length: 28, daysToNextPeriod: 14, daysToOvulation: 0 }, true, [], 'en')
ok(enStatus.includes('Endocrine state'), 'English status title')
ok(enStatus.includes('Melatonin low'), 'English level words')
ok(enStatus.includes('Ovulation day 14/28'), 'English cycle line')

// 自动保存：每次改动（含吃东西、增减激素）都写盘，脉冲和体内残留重启能恢复
ok(indexSrc.includes('pulse: engine.pulse'), 'save persists hormone pulses')
ok(indexSrc.includes('taken: engine.getTaken()'), 'save persists intake list')
const pg = createEngine({ now: dt0 })
pg.push('cortisol', 40)
const pg2 = createEngine({ now: dt0, pulse: pg.pulse })
eq(pg2.pulse.cortisol, 40, 'pulse restored from settings after restart')
const tk = createEngine({ now: dt0 })
tk.takeDrug('ibuprofen', dt0)
eq(tk.getTaken().length, 1, 'intake recorded')
const tk2 = createEngine({ now: dt0, taken: tk.getTaken() })
eq(tk2.getTaken().length, 1, 'intake restored from settings after restart')
ok(tk2.snapshot(dt0).find((x) => x.id === 'adh').drugAdj > 0, 'restored intake still acts')

// ---------- 17. 疾病系统 ----------

eq(DISEASES.length, 24, '24 diseases')
eq(new Set(DISEASES.map((d) => d.slug)).size, 24, 'disease slugs unique')
for (const d of DISEASES) {
  ok(typeof d.name === 'string' && d.name.length > 0, `${d.slug} has name`)
  ok(d.kind === 'physical' || d.kind === 'mental', `${d.slug} has kind`)
  ok(typeof d.intro === 'string' && d.intro.length >= 10, `${d.slug} has intro`)
  ok(d.body && d.body.light && d.body.moderate && d.body.severe, `${d.slug} has three body tiers`)
  ok(d.voice && d.voice.light, `${d.slug} has voice lines`)
  ok(typeof d.onset === 'number' && d.onset > 0, `${d.slug} has onset`)
  ok(typeof d.gain === 'number' && d.gain >= 0, `${d.slug} has gain`)
  for (const hid of Object.keys(d.hormones || {})) ok(hormoneIds.has(hid), `${d.slug} targets known hormone ${hid}`)
}
eq(DISEASES.filter((d) => d.cyclic).length, 2, 'two cyclic diseases (PMS, dysmenorrhea)')
ok(DISEASES.filter((d) => d.kind === 'mental').length >= 10, 'mental diseases present')
ok(DISEASES.filter((d) => d.cond).length >= 14, 'diseases declare real conditions')
ok(!indexSrc.includes('flareChance'), 'no random flares left')
ok(indexSrc.includes('condMet('), 'diseases derive from conditions')

// 手动触发：起病、拉激素；手动中断：清零
const de1 = createEngine({ now: dt0 })
eq(de1.triggerDisease('hyperthyroidism', dt0).ok, true, 'trigger disease ok')
const de1s = de1.state(dt0)
const thy = de1s.diseases.find((x) => x.slug === 'hyperthyroidism')
ok(thy.active && thy.severity >= 35, 'triggered disease is active')
const t4With = de1s.items.find((x) => x.id === 't4').value
const t4Without = createEngine({ now: dt0 }).snapshot(dt0).find((x) => x.id === 't4').value
ok(t4With > t4Without + 5, `disease pulls T4 up (${t4With} vs ${t4Without})`)
eq(de1.cureDisease('hyperthyroidism').ok, true, 'cure disease ok')
ok(!de1.state(dt0).diseases.find((x) => x.slug === 'hyperthyroidism').active, 'cured disease inactive')

// 周期调制：痛经/PMS 经期自动生效，非经期不生效；心理病经期加重
const cycEng = createEngine({ now: dt0, startDate: formatISODate(new Date(dt0 - 3 * 86400000)) })
const dysOn = cycEng.state(dt0).diseases.find((x) => x.slug === 'dysmenorrhea')
ok(dysOn.eff > 0, 'dysmenorrhea active during menstrual phase')
const pmsEng = createEngine({ now: dt0, startDate: formatISODate(new Date(dt0 - 20 * 86400000)) })
ok(pmsEng.state(dt0).diseases.find((x) => x.slug === 'dysmenorrhea').eff === 0, 'dysmenorrhea silent outside period')
ok(pmsEng.state(dt0).diseases.find((x) => x.slug === 'pms').eff > 0, 'PMS active in luteal phase')

// 吃药缓解：痛风吃布洛芬，严重度掉
const goutEng = createEngine({ now: dt0 })
goutEng.triggerDisease('gout', dt0)
const goutBefore = goutEng.state(dt0).diseases.find((x) => x.slug === 'gout').severity
goutEng.takeDrug('ibuprofen', dt0)
const goutAfter = goutEng.state(dt0).diseases.find((x) => x.slug === 'gout').severity
ok(goutAfter < goutBefore, `ibuprofen relieves gout (${goutBefore} -> ${goutAfter})`)

// 注入只带「表现」，不带病名
const dzPrompt = renderPrompt({
  hour: 10,
  cycle: { active: true, day: 3, length: 28, phase: 'menstrual', phaseLabel: '月经期', anovulatory: false, ecActive: false },
  items: [], drugs: [], withdrawals: [],
  diseases: [{ slug: 'dysmenorrhea', name: '痛经', eff: 60, voice: { light: '语气软，怕动', moderate: '话少，忍着', severe: '疼得不想说话' } }],
}, 'zh')
ok(dzPrompt.includes('话少，忍着'), 'prompt carries the disease voice line')
ok(dzPrompt.includes('状态：话少，忍着'), 'disease lines carry the state prefix')
ok(!dzPrompt.includes('痛经'), 'prompt does not name the disease')
const dzPromptEn = renderPrompt({
  hour: 10,
  cycle: { active: true, day: 3, length: 28, phase: 'menstrual', phaseLabel: '月经期', anovulatory: false, ecActive: false },
  items: [], drugs: [], withdrawals: [],
  diseases: [{ slug: 'depressive', name: '抑郁发作', eff: 50, voice: { light: 'a', moderate: 'b', severe: 'c' } }],
}, 'en')
ok(dzPromptEn.includes('State: b'), 'English disease prefix')

// 条件推导：睡得晚才失眠、天冷才感冒、压力大才焦虑；条件消失就恢复
const condEng = createEngine({ now: dt0, conditions: { sleep: 'late', stress: 0, weather: 'normal' } })
condEng.tick(dt0 + 2 * 3600 * 1000)
ok(condEng.state(dt0 + 2 * 3600 * 1000).diseases.find((x) => x.slug === 'insomnia_disorder').active, 'late nights bring insomnia')
const condEng2 = createEngine({ now: dt0, conditions: { sleep: 'exhausted', stress: 80, weather: 'cold' } })
condEng2.tick(dt0 + 2 * 3600 * 1000)
const dz2 = condEng2.state(dt0 + 2 * 3600 * 1000).diseases
ok(dz2.find((x) => x.slug === 'cold').active, 'cold weather brings a cold')
ok(dz2.find((x) => x.slug === 'anxiety').active, 'high stress brings anxiety')
ok(!dz2.find((x) => x.slug === 'gout').active, 'chronic disease stays manual-only')
const condEng3 = createEngine({ now: dt0, conditions: { sleep: 'late', stress: 0, weather: 'normal' } })
condEng3.tick(dt0 + 2 * 3600 * 1000)
eq(condEng3.setConditions({ sleep: 'normal' }).ok, true, 'setConditions ok')
condEng3.tick(dt0 + 6 * 3600 * 1000)
ok(!condEng3.state(dt0 + 6 * 3600 * 1000).diseases.find((x) => x.slug === 'insomnia_disorder').active, 'insomnia recovers when sleep normalizes')
// 手动中断：条件不变就不复发，条件一变又能再触发
const mo = createEngine({ now: dt0, conditions: { sleep: 'late', stress: 0, weather: 'normal' } })
mo.tick(dt0 + 2 * 3600 * 1000)
eq(mo.cureDisease('insomnia_disorder').ok, true, 'manual cure ok')
mo.tick(dt0 + 3 * 3600 * 1000)
ok(!mo.state(dt0 + 3 * 3600 * 1000).diseases.find((x) => x.slug === 'insomnia_disorder').active, 'manual cure holds while conditions unchanged')
mo.setConditions({ sleep: 'exhausted' })
mo.tick(dt0 + 4 * 3600 * 1000)
ok(mo.state(dt0 + 4 * 3600 * 1000).diseases.find((x) => x.slug === 'insomnia_disorder').active, 'condition change lifts the manual cure')
// 条件持久化
const condSave = mkdtempSync(join(tmpdir(), 'real-endocrine-cond-'))
try {
  writeSettings({ startDate: isoDaysAgo(3), cycleLength: 28, periodLength: 5, meals: [7, 12, 18], conditions: { sleep: 'late', stress: 70, weather: 'cold' } }, join(condSave, 's.json'))
  const restoredCond = createEngine(readSettings(join(condSave, 's.json')))
  eq(restoredCond.getConditions().sleep, 'late', 'sleep condition survives restart')
  eq(restoredCond.getConditions().stress, 70, 'stress condition survives restart')
} finally {
  rmSync(condSave, { recursive: true, force: true })
}

// ---------- 18. 审校修复与现实联动 ----------

for (const d of DISEASES) {
  ok(d.voice.light && d.voice.moderate && d.voice.severe, `${d.slug} has three voice tiers`)
}
const zol = DRUGS.find((d) => d.id === 'zolpidem')
ok(Object.keys(zol.effects).length === 0 && zol.direct === false, 'zolpidem claims no direct hormone effect')
eq(DISEASES.find((d) => d.slug === 'pms').ovOffset, 6, 'PMS only bites in late luteal')
ok(DISEASES.find((d) => d.slug === 'ptsd').hormones.cortisol < 0, 'PTSD models low baseline cortisol')
ok(clientSrc.includes('越界激素'), 'panel stats label is out-of-range not abnormal')

// 紧急避孕药：排卵前两天以外才算排卵前
const ecDay13 = createEngine({ now: dt0, startDate: formatISODate(new Date(dt0 - 12 * 86400000)) })
ecDay13.takeDrug('ec', dt0)
ok(!ecDay13.isEcCancelled(), 'EC on the LH-surge day does not cancel ovulation')
const ecDay12 = createEngine({ now: dt0, startDate: formatISODate(new Date(dt0 - 11 * 86400000)) })
ecDay12.takeDrug('ec', dt0)
ok(ecDay12.isEcCancelled(), 'EC two days before ovulation still cancels it')

// 黄体说话指令只给经前那几天
const lutealCyc = (day) => ({
  active: true, day, length: 28, phase: 'luteal', phaseLabel: '黄体期', ovDay: 14,
  anovulatory: false, ecActive: false,
})
const noCond = { sleep: 'normal', stress: 0, weather: 'normal' }
ok(renderPrompt({ hour: 10, cycle: lutealCyc(24), items: [], drugs: [], withdrawals: [], conditions: noCond }, 'zh').includes('容易烦躁'), 'late luteal keeps the phase line')
ok(!renderPrompt({ hour: 10, cycle: lutealCyc(17), items: [], drugs: [], withdrawals: [], conditions: noCond }, 'zh').includes('容易烦躁'), 'mid luteal is not irritable by default')

// PMS 晚黄体期才生效
const pmsMid = createEngine({ now: dt0, startDate: formatISODate(new Date(dt0 - 15 * 86400000)) })
eq(pmsMid.state(dt0).diseases.find((x) => x.slug === 'pms').eff, 0, 'PMS silent mid-luteal')
const pmsLate = createEngine({ now: dt0, startDate: formatISODate(new Date(dt0 - 19 * 86400000)) })
ok(pmsLate.state(dt0).diseases.find((x) => x.slug === 'pms').eff > 0, 'PMS active in the week before the period')

// 条件直接拉激素（不经疾病）
const stHigh = createEngine({ now: dt0, conditions: { sleep: 'normal', stress: 85, weather: 'normal' } })
const stLow = createEngine({ now: dt0, conditions: { sleep: 'normal', stress: 0, weather: 'normal' } })
const corHi = stHigh.snapshot(dt0).find((x) => x.id === 'cortisol').value
const corLo = stLow.snapshot(dt0).find((x) => x.id === 'cortisol').value
ok(corHi > corLo + 8, `stress raises cortisol directly (${corHi} vs ${corLo})`)
const coldEng = createEngine({ now: dt0, conditions: { sleep: 'normal', stress: 0, weather: 'cold' } })
const neCold = coldEng.snapshot(dt0).find((x) => x.id === 'norepinephrine').value
const neWarm = stLow.snapshot(dt0).find((x) => x.id === 'norepinephrine').value
ok(neCold > neWarm, `cold weather raises norepinephrine (${neCold} vs ${neWarm})`)

// 食物直接加重疾病
const saltEng = createEngine({ now: dt0 })
saltEng.triggerDisease('hypertension', dt0)
const htBefore = saltEng.state(dt0).diseases.find((x) => x.slug === 'hypertension').severity
saltEng.eatFood('salty', dt0)
const htAfter = saltEng.state(dt0).diseases.find((x) => x.slug === 'hypertension').severity
ok(htAfter >= htBefore + 8, `salty meal worsens hypertension (${htBefore} -> ${htAfter})`)

// 激素反馈疾病：甲亢叠高 T4 后加重更快
const thyEng = createEngine({ now: dt0 })
thyEng.triggerDisease('hyperthyroidism', dt0)
thyEng.push('t4', 45)
thyEng.tick(dt0 + 3600 * 1000)
const thySev = thyEng.state(dt0 + 3600 * 1000).diseases.find((x) => x.slug === 'hyperthyroidism').severity
ok(thySev > 35 + 0.2 * 60 + 5, `high T4 accelerates hyperthyroidism (${thySev})`)

// 条件进注入
const condPrompt = renderPrompt({
  hour: 10, cycle: { active: false }, items: [], drugs: [], withdrawals: [],
  conditions: { sleep: 'late', stress: 75, weather: 'cold' },
}, 'zh')
ok(condPrompt.includes('现实条件：压力75，晚睡，转冷'), 'conditions reach the prompt')
// ---------- 19. 三餐自动记（模仿人类节律） ----------

const mealEng = createEngine({ now: dt0 })
const m10 = mealEng.state(dt0).mealMarks
eq(m10.length, 3, 'three meal slots')
eq(m10[0].mark, 'done', '7am slot auto-eaten by 10am')
eq(m10[1].mark, 'pending', 'noon slot pending at 10am')
eq(m10[2].mark, 'pending', 'dinner pending at 10am')
const mealEng2 = createEngine({ now: dt0 + 5.5 * 3600 * 1000 })
mealEng2.eatFood('skip-meal', dt0 + 5.5 * 3600 * 1000)
const m1230 = mealEng2.state(dt0 + 5.5 * 3600 * 1000).mealMarks
eq(m1230[0].mark, 'done', 'breakfast untouched by a noon skip')
eq(m1230[1].mark, 'skip', 'noon slot flips to skip in its window')
eq(m1230[2].mark, 'pending', 'dinner still pending')
const mealPrompt = renderPrompt({
  hour: 10, cycle: { active: false }, items: [], drugs: [], withdrawals: [],
  conditions: { sleep: 'normal', stress: 0, weather: 'normal' },
  mealMarks: [{ hour: 7, mark: 'done' }, { hour: 12, mark: 'done' }, { hour: 18, mark: 'pending' }],
}, 'zh')
ok(mealPrompt.includes('三餐：7:00✓、12:00✓'), 'prompt lists finished meals')
const mealPromptEn = renderPrompt({
  hour: 10, cycle: { active: false }, items: [], drugs: [], withdrawals: [],
  conditions: { sleep: 'normal', stress: 0, weather: 'normal' },
  mealMarks: [{ hour: 7, mark: 'done' }, { hour: 12, mark: 'skip' }],
}, 'en')
ok(mealPromptEn.includes('Meals: 7:00✓, 12:00✗'), 'English meal line with skip mark')

// ---------- 20. 每日摄入记录 ----------

const ivEng = createEngine({ now: dt0 })
ivEng.eatFood('salty', dt0)
ivEng.takeDrug('ibuprofen', dt0)
ivEng.useAddictive('coffee', dt0)
ivEng.eatFood('protein-meal', dt0 + 3600 * 1000)
eq(ivEng.getIntake().length, 4, 'intake logs every ingestion')
eq(ivEng.state(dt0 + 3600 * 1000).intake.length, 4, 'intake reaches state')
const ivEng2 = createEngine({ now: dt0, intake: ivEng.getIntake() })
eq(ivEng2.getIntake().length, 4, 'intake survives restart')
const ivOld = createEngine({ now: dt0, intake: [{ at: dt0 - 8 * 86400000, id: 'salty', cat: 'food' }] })
eq(ivOld.getIntake().length, 0, 'intake older than 7 days is dropped')
const ivSeed = createEngine({ now: dt0, taken: [{ id: 'coffee', takenAt: dt0 - 3600 * 1000 }] })
eq(ivSeed.getIntake().length, 1, 'first run backfills intake from what is still in the body')
eq(ivSeed.getIntake()[0].cat, 'addict', 'backfill carries the right category')
ok(indexSrc.includes('intake: engine.getIntake()'), 'save persists intake')
ok(clientSrc.includes('今日摄入'), 'panel has the intake card')

if (fail > 0) {
  console.log(`SELF-CHECK FAIL  pass=${pass} fail=${fail}`)
  for (const f of failures) console.log(`  ✗ ${f}`)
  process.exit(1)
}
console.log(`SELF-CHECK PASS  pass=${pass} fail=0`)
