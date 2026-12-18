// dsh-real-endocrine — host half.
// 28 条激素按现实生理建模：昼夜节律（关键点曲线或余弦）、餐时曲线（默认 7/12/18 三餐）、脉冲衰减；
// 月经周期由「上次月经开始日期」驱动，阶段随真实日期自动跨天推进。
// 本版不含药物、不含提示词注入、不含面板（后续步骤加）。
// 数值是 0-100 行为刻度，不是医学指标；只影响语气与风格，不参与拒绝、权限与不可逆动作的判定。
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { DISEASES, DISEASE_BY_SLUG } from './diseases.js'
export { DISEASES, DISEASE_BY_SLUG }

export const name = 'dsh-real-endocrine'
export const inject = ['tools']

export const ROUTE = '/real-endocrine'
export const SETTINGS_PATH = join(homedir(), '.dsh', 'real-endocrine.json')
export const DEFAULT_MEALS = [7, 12, 18]

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

// 给模型看的档位：只回答偏高/偏低/正常，不回答具体数值。
export function levelOf(v) {
  const n = Number(v) || 0
  return n >= 65 ? '偏高' : n <= 35 ? '偏低' : '正常'
}

export function hourOf(now = Date.now()) {
  const d = new Date(now)
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600
}

export function diurnal(hour, phase) {
  return Math.cos((2 * Math.PI * (hour - phase)) / 24)
}

// ---------- 日期工具：周期完全由真实日期驱动 ----------

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

// 饮食直接加重的疾病：盐→高血压、酒→痛风与反流（只在病已存在时加重）。
const DIET_DZ = {
  salty: [{ slug: 'hypertension', amount: 8 }],
  fried: [{ slug: 'hypertension', amount: 6 }],
  alcohol: [{ slug: 'gout', amount: 12 }, { slug: 'gerd', amount: 8 }],
}
export function parseISODate(s) {
  const m = DATE_RE.exec(String(s == null ? '' : s).trim())
  if (!m) return null
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null
  const dt = new Date(y, mo - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null
  return dt
}

export function formatISODate(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function startOfToday(now = Date.now()) {
  const d = new Date(now)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

// 从 startDate 到 now 实际过了几个日历日；startDate 非法或在未来返回 null。
export function dayIndex(startDate, now = Date.now()) {
  const s = parseISODate(startDate)
  if (!s) return null
  const days = Math.round((startOfToday(now) - s) / 86400000)
  return days < 0 ? null : days
}

// ---------- 插值 ----------

// 关键点按小时循环插值（0..24，跨零点）。
export function interpWrap(pts, x) {
  if (!pts || pts.length === 0) return 0
  let v = ((x % 24) + 24) % 24
  if (v < pts[0][0]) v += 24
  for (let i = 0; i < pts.length; i += 1) {
    const [x0, y0] = pts[i]
    const [x1, y1] = i === pts.length - 1 ? [pts[0][0] + 24, pts[0][1]] : pts[i + 1]
    if (v >= x0 && v <= x1) {
      const t = (v - x0) / (x1 - x0 || 1)
      return y0 + (y1 - y0) * t
    }
  }
  return pts[0][1]
}

// 有序关键点线性插值，范围外夹到端点。
export function interpPoints(pts, x) {
  if (!pts || pts.length === 0) return 0
  if (x <= pts[0][0]) return pts[0][1]
  for (let i = 1; i < pts.length; i += 1) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1]
      const [x1, y1] = pts[i]
      const t = (x - x0) / (x1 - x0 || 1)
      return y0 + (y1 - y0) * t
    }
  }
  return pts[pts.length - 1][1]
}

// ---------- 28 条激素 ----------
// baseline/amp/phase：无关键点曲线时的「基线 + 余弦」参数；daily：24 小时关键点曲线（覆盖余弦）；
// cyclic：随月经周期走关键点曲线；meal：餐时曲线；tau：脉冲衰减时间常数（秒）。
// intro 是面板上的科普说明（点开才看）。
export const HORMONES = [
  // 下丘脑-垂体
  { id: 'crh', name: 'CRH', en: 'CRH', organ: '下丘脑', axis: 'HPA', kind: 'endocrine',
    baseline: 30, amp: 8, phase: 5, tau: 180, color: '#7aa2ff',
    intro: '促肾上腺皮质激素释放激素：应激链的第一棒，命令垂体放 ACTH。脉冲式分泌，夜里到清晨最活跃，长期偏高会把整条 HPA 轴推着走。' },
  { id: 'acth', name: 'ACTH', en: 'ACTH', organ: '垂体前叶', axis: 'HPA', kind: 'endocrine',
    baseline: 28, amp: 12, phase: 6, tau: 180, color: '#6f93f2',
    intro: '垂体前叶放的，催肾上腺皮质产皮质醇。夜里脉冲多、清晨最密，皮质醇的早高峰排在它后面。' },
  { id: 'tsh', name: 'TSH', en: 'TSH', organ: '垂体前叶', axis: 'HPT', kind: 'endocrine',
    baseline: 48, amp: 0, phase: 0, tau: 1800, color: '#f0b35a',
    daily: [[0, 68], [3, 75], [6, 58], [9, 42], [12, 34], [15, 28], [18, 36], [21, 56], [23, 68]],
    intro: '促甲状腺激素：垂体指挥甲状腺产 T4/T3。夜里 22 点到凌晨 3 点最高、下午最低，甲减的人整条曲线会抬高。' },
  { id: 'gh', name: '生长激素', en: 'GH', organ: '垂体前叶', axis: '垂体', kind: 'endocrine',
    baseline: 22, amp: 0, phase: 0, tau: 600, color: '#57c7b8',
    daily: [[0, 62], [1, 88], [2, 60], [3, 44], [4, 28], [5, 18], [6, 14], [8, 10], [12, 8], [16, 8], [20, 12], [22, 24], [23, 44]],
    intro: '生长激素：深睡时脉冲式放出，入睡后 1-2 小时第一峰最大，管修复、体脂分配与长个；运动和饥饿也能触发小峰。' },
  { id: 'fsh', name: 'FSH', en: 'FSH', organ: '垂体前叶', axis: 'HPG', kind: 'endocrine', cyclic: true,
    baseline: 40, amp: 0, phase: 0, tau: 600, color: '#ff9ecb',
    intro: '促卵泡激素：月经刚开始时抬高一批卵泡，排卵前和 LH 一起小峰一下，黄体期被孕酮压到最低。' },
  { id: 'lh', name: 'LH', en: 'LH', organ: '垂体前叶', axis: 'HPG', kind: 'endocrine', cyclic: true,
    baseline: 25, amp: 0, phase: 0, tau: 300, color: '#ff7fa8',
    intro: '促黄体生成素：排卵前 24-36 小时突然冲一个大峰，这个峰就是排卵的扳机；其余时间低平波动。' },
  { id: 'prl', name: '泌乳素', en: 'Prolactin', organ: '垂体前叶', axis: '垂体', kind: 'endocrine',
    baseline: 45, amp: 0, phase: 0, tau: 600, color: '#b48cff',
    daily: [[0, 58], [3, 72], [5, 66], [7, 46], [9, 36], [12, 30], [15, 28], [18, 32], [21, 42], [23, 52]],
    intro: '泌乳素：睡眠中升最高、白天最低，管泌乳；餐后和应激时也会短暂升高，偏高会抑制促性腺激素。' },
  { id: 'adh', name: 'ADH', en: 'ADH', organ: '垂体后叶', axis: '垂体后叶', kind: 'endocrine',
    baseline: 50, amp: 0, phase: 0, tau: 240, color: '#5ad1c8',
    daily: [[0, 62], [3, 66], [6, 56], [9, 42], [12, 38], [15, 36], [18, 46], [21, 56], [23, 60]],
    intro: '抗利尿激素：让肾脏把水收回来。夜里升高、白天低，所以晨尿最浓；脱水或失血时大量释放。' },
  { id: 'oxytocin', name: '催产素', en: 'Oxytocin', organ: '垂体后叶', axis: '垂体后叶', kind: 'endocrine',
    baseline: 35, amp: 3, phase: 21, tau: 120, color: '#7fd8c0',
    intro: '催产素：宫缩和哺乳时大量释放，拥抱、牵手这类亲密接触也促它脉冲式分泌，没有明显昼夜节律。' },
  // 甲状腺与甲状旁腺
  { id: 't4', name: 'T4', en: 'T4', organ: '甲状腺', axis: 'HPT', kind: 'endocrine',
    baseline: 55, amp: 2, phase: 9, tau: 3600, color: '#f2b25c',
    intro: '甲状腺素：甲状腺的主产品，半衰期约 7 天，全天水平很稳，只随 TSH 有很小的起伏，管全身代谢速度。' },
  { id: 't3', name: 'T3', en: 'T3', organ: '甲状腺', axis: 'HPT', kind: 'endocrine',
    baseline: 46, amp: 5, phase: 10, tau: 1800, color: '#e9c46a',
    intro: '三碘甲状腺原氨酸：T4 脱碘来的活性型，早晨略高，直接决定细胞代谢速率；甲亢时它先高。' },
  { id: 'pth', name: 'PTH', en: 'PTH', organ: '甲状旁腺', axis: '钙磷', kind: 'endocrine',
    baseline: 40, amp: 3, phase: 16, tau: 300, color: '#c9a3ff',
    intro: '甲状旁腺激素：血钙一低就放，把骨里的钙调进血里。昼夜差异很小，主要跟着血钙和维生素 D 走。' },
  // 肾上腺
  { id: 'cortisol', name: '皮质醇', en: 'Cortisol', organ: '肾上腺皮质', axis: 'HPA', kind: 'endocrine',
    baseline: 45, amp: 0, phase: 0, tau: 120, color: '#ff8f6b',
    daily: [[0, 16], [2, 12], [4, 26], [6, 62], [8, 86], [10, 72], [13, 56], [16, 46], [19, 36], [21, 26], [23, 17]],
    intro: '皮质醇：凌晨 3-4 点开始爬，6-8 点到顶，之后一路下滑，午夜最低。升血糖、抗炎、扛应激，长期偏高伤代谢。' },
  { id: 'aldosterone', name: '醛固酮', en: 'Aldosterone', organ: '肾上腺皮质', axis: '肾上腺皮质', kind: 'endocrine',
    baseline: 40, amp: 8, phase: 7, tau: 300, color: '#ffb86b',
    intro: '醛固酮：肾素-血管紧张素系统管它，清晨最高，管钠钾平衡与血压，从躺着变站着时也会临时多放一点。' },
  { id: 'dhea_s', name: 'DHEA-S', en: 'DHEA-S', organ: '肾上腺皮质', axis: '肾上腺皮质', kind: 'endocrine',
    baseline: 45, amp: 6, phase: 9, tau: 3600, color: '#e8a87c',
    intro: 'DHEA-S：肾上腺皮质产的弱雄激素，跟着 ACTH 走、早晨最高，是性激素的原料库，随年龄慢慢下降。' },
  { id: 'epi', name: '肾上腺素', en: 'Epinephrine', organ: '肾上腺髓质', axis: '肾上腺髓质', kind: 'endocrine',
    baseline: 15, amp: 4, phase: 10, tau: 20, color: '#ff5c7a',
    intro: '肾上腺素：交感神经点火后几秒内冲高，心率、血压、血糖一起拉起来，半衰期只有几分钟，回落也快。' },
  { id: 'norepinephrine', name: '去甲肾上腺素', en: 'Norepinephrine', organ: '肾上腺髓质', axis: '肾上腺髓质', kind: 'endocrine',
    baseline: 30, amp: 7, phase: 9, tau: 60, color: '#f26d7d',
    intro: '去甲肾上腺素：交感神经的主力，维持清醒与血压，清晨升高、白天维持高位，应激时和肾上腺素一起冲。' },
  // 胰岛
  { id: 'insulin', name: '胰岛素', en: 'Insulin', organ: '胰岛', axis: '胰岛', kind: 'endocrine',
    baseline: 18, amp: 0, phase: 0, tau: 60, color: '#6ee7a8', meal: 'insulin',
    intro: '胰岛素：胰岛 β 细胞餐后放出，唯一降血糖的激素，餐后约 1 小时冲高、3-4 小时回落，夜里空腹时最低。' },
  { id: 'glucagon', name: '胰高血糖素', en: 'Glucagon', organ: '胰岛', axis: '胰岛', kind: 'endocrine',
    baseline: 45, amp: 0, phase: 0, tau: 60, color: '#9ad06f', meal: 'glucagon',
    intro: '胰高血糖素：胰岛 α 细胞产的升糖激素，餐前升高、进食后被碳水压下去，和胰岛素一对反着走。' },
  // 性腺（随周期走）
  { id: 'estradiol', name: '雌二醇', en: 'Estradiol', organ: '卵巢', axis: 'HPG', kind: 'endocrine', cyclic: true,
    baseline: 40, amp: 0, phase: 0, tau: 900, color: '#ff9ecb',
    intro: '雌二醇：卵泡和黄体分泌，月经刚完最低，排卵前冲一个大峰，黄体期第二个矮峰，来月经前跌回低点。' },
  { id: 'progesterone', name: '孕酮', en: 'Progesterone', organ: '卵巢', axis: 'HPG', kind: 'endocrine', cyclic: true,
    baseline: 28, amp: 0, phase: 0, tau: 900, color: '#c58cff',
    intro: '孕酮：排卵后黄体开始产，黄体中期最高，来月经前骤降；它还会把基础体温抬高 0.3-0.5 度。' },
  { id: 'testosterone', name: '睾酮', en: 'Testosterone', organ: '卵巢/肾上腺', axis: 'HPG', kind: 'endocrine', cyclic: true,
    baseline: 40, amp: 6, phase: 7, tau: 600, color: '#ffd166',
    intro: '睾酮：女性也产（卵巢加肾上腺），排卵前后略高、早晨最高，管性欲、肌肉与干劲。' },
  // 其余
  { id: 'melatonin', name: '褪黑素', en: 'Melatonin', organ: '松果体', axis: '松果体', kind: 'endocrine',
    baseline: 30, amp: 0, phase: 0, tau: 90, color: '#8b9bff',
    daily: [[0, 84], [2, 95], [3, 92], [4, 80], [5, 58], [6, 30], [7, 12], [9, 6], [13, 3], [17, 6], [19, 16], [20, 36], [21, 58], [22, 74], [23, 82]],
    intro: '褪黑素：天黑后开闸，凌晨 2-4 点最高，天亮被光压回去。它是生物钟的对时信号，乱照光就乱。' },
  { id: 'leptin', name: '瘦素', en: 'Leptin', organ: '脂肪组织', axis: '脂肪因子', kind: 'endocrine',
    baseline: 50, amp: 0, phase: 0, tau: 600, color: '#f29ec4',
    daily: [[0, 60], [3, 66], [6, 52], [9, 42], [12, 38], [15, 40], [18, 46], [21, 56], [23, 60]],
    intro: '瘦素：脂肪组织产的饱腹信号，夜里最高、白天低、餐后小升；长期偏高常见于瘦素抵抗。' },
  { id: 'adiponectin', name: '脂联素', en: 'Adiponectin', organ: '脂肪组织', axis: '脂肪因子', kind: 'endocrine',
    baseline: 50, amp: 4, phase: 2, tau: 1800, color: '#8fd3b1',
    intro: '脂联素：脂肪组织产的胰岛素增敏激素，水平相对平稳、夜里略高，越高代谢越健康。' },
  { id: 'ghrelin', name: '胃饥饿素', en: 'Ghrelin', organ: '胃', axis: '胃肠', kind: 'endocrine',
    baseline: 28, amp: 0, phase: 0, tau: 120, color: '#f0a868', meal: 'ghrelin',
    intro: '胃饥饿素：胃在饭前放的「饿了」信号，每餐前 1-2 小时冲高、吃完被压下去，夜里还有一个基底高峰。' },
  { id: 'thymosin', name: '胸腺素', en: 'Thymosin', organ: '胸腺', axis: '免疫', kind: 'endocrine',
    baseline: 45, amp: 3, phase: 11, tau: 3600, color: '#c4d36e',
    intro: '胸腺素：胸腺产的免疫激素，帮 T 细胞成熟，青春期后随胸腺萎缩逐年下降，昼夜波动很小。' },
  { id: 'dopamine', name: '多巴胺', en: 'Dopamine', organ: '中脑·纹状体', axis: '神经', kind: 'neuro',
    baseline: 50, amp: 8, phase: 14, tau: 300, color: '#b48cff',
    intro: '多巴胺：不是内分泌腺激素，是神经调质，管动机与「什么值得注意」；这里按行为刻度单列一条。' },
]

// 每条激素「偏高 / 偏低」的现实影响（面板展开看；只做科普，不进提示词）。
// 写的是真实生理与常见临床表现，不写诊断结论。
export const HORMONE_LEVELS = {
  crh: {
    high: '长期偏高把整条 HPA 轴推着走，皮质醇跟着升，人更焦虑、睡浅、食欲乱。',
    low: '应激反应迟钝，遇到刺激时血压心率上不去，乏力没精神。',
  },
  acth: {
    high: '催肾上腺多放皮质醇，长期高会向心性肥胖、肌无力、骨质疏松。',
    low: '皮质醇跟着低，乏力、血压偏低，应激时容易出危险。',
  },
  tsh: {
    high: '甲状腺被催着干活，甲减时 TSH 最先升高：怕冷、乏力、便秘、体重涨。',
    low: '甲状腺被按住，甲亢时 TSH 被压到很低：心悸、怕热、消瘦、手抖。',
  },
  gh: {
    high: '青春期前会疯长（巨人症），成年后手脚下巴变大（肢端肥大症），血糖偏高。',
    low: '成人多半只是体脂偏高、精力差；儿童会生长迟缓、长不高。',
  },
  fsh: {
    high: '提示卵巢功能下降（围绝经期 FSH 先升高），男性精子生成也受影响。',
    low: '不排卵、经量少甚至闭经，男性性欲和精子受影响。',
  },
  lh: {
    high: '排卵前的大峰是正常信号，排卵就靠它；平时偏高常见于多囊卵巢综合征。',
    low: '不排卵、闭经，促性腺激素不足时卵巢和睾丸都闲着。',
  },
  prl: {
    high: '压住促性腺激素，月经变乱、不排卵、溢乳；男性性欲下降、勃起差。',
    low: '通常没有明显症状，只在垂体功能低下时出现。',
  },
  adh: {
    high: '肾脏拼命收水，尿少、血钠被稀释，严重时恶心头痛甚至抽搐。',
    low: '尿多、口渴、脱水，严重时得尿崩症，一小时能尿几升。',
  },
  oxytocin: {
    high: '宫缩加强、哺乳时奶阵明显，心理上更信任亲近的人。',
    low: '分娩时宫缩弱、哺乳期奶阵少，日常没有明显症状。',
  },
  t4: {
    high: '代谢加速：心悸、怕热、多汗、消瘦、手抖、月经变少（甲亢）。',
    low: '代谢变慢：怕冷、乏力、嗜睡、便秘、体重涨、月经变多（甲减）。',
  },
  t3: {
    high: '比 T4 更敏感，心慌、消瘦、焦虑失眠先出现（甲亢）。',
    low: '大病、节食或恢复期 T3 先降，乏力怕冷、恢复慢。',
  },
  pth: {
    high: '骨钙溶进血里，骨质疏松、肾结石、恶心便秘（甲旁亢）。',
    low: '血钙低，手脚发麻、肌肉抽搐，严重时喉痉挛（甲旁减）。',
  },
  cortisol: {
    high: '升血糖升血压、向心性肥胖、皮肤变薄长紫纹、易感染、情绪不稳。',
    low: '乏力、低血压、体重下降、食欲差，应激时最危险。',
  },
  aldosterone: {
    high: '保钠排钾：血压高、血钾低，肌肉无力、心律不齐。',
    low: '排钠保钾：血压偏低、血钾高，严重时心律失常。',
  },
  dhea_s: {
    high: '雄激素偏多，女性可能痤疮、多毛、月经乱。',
    low: '常伴皮质醇一起低：疲劳、应激能力差；单纯偏低多见于肾上腺功能减退早期。',
  },
  epi: {
    high: '心率血压飙升、心悸手抖、恐慌发作、血糖升高。',
    low: '应激时血压撑不上去、容易晕厥，平时症状不明显。',
  },
  norepinephrine: {
    high: '血管收缩、血压升高、焦虑紧绷、注意力一直绷着。',
    low: '血压偏低、体位性头晕、提不起注意力。',
  },
  insulin: {
    high: '血糖被压得过低：心慌出汗手抖、饿得慌；长期偏高与肥胖、胰岛素抵抗相关。',
    low: '血糖降不下来：多尿、口渴、消瘦（1 型糖尿病）。',
  },
  glucagon: {
    high: '肝糖原分解、血糖升高，和胰岛素对着干，糖尿病时它不被抑制。',
    low: '血糖容易偏低，乏力、出汗、手抖，常见于胰岛素过量。',
  },
  estradiol: {
    high: '乳腺胀、水肿、情绪波动、月经量多，长期偏高子宫内膜增生风险升。',
    low: '潮热盗汗、阴道干涩、骨量流失，月经乱或闭经。',
  },
  progesterone: {
    high: '嗜睡、体温升高 0.3-0.5 度、乳房胀、情绪偏低落。',
    low: '黄体功能不足：经前点滴出血、月经提前，备孕时不易着床。',
  },
  testosterone: {
    high: '女性痤疮、多毛、月经乱；男性情绪亢奋、红细胞偏多。',
    low: '女性性欲低、疲劳、骨密度降；男性勃起差、肌肉少、情绪低落。',
  },
  melatonin: {
    high: '白天犯困、反应慢、头晕，第二天没精神。',
    low: '入睡难、节律往后拖，熬夜和乱照光之后最明显。',
  },
  leptin: {
    high: '瘦素抵抗：能量够了还觉得饿，食欲压不住，越胖越高。',
    low: '饥饿感暴增、食欲强、体温低，极端节食和闭经时常见。',
  },
  adiponectin: {
    high: '胰岛素更敏感、血管炎症少，代谢越健康。',
    low: '肥胖、胰岛素抵抗、2 型糖尿病和心血管风险都跟着升。',
  },
  ghrelin: {
    high: '饿得快、食量大，节食减肥后反弹时它升高，更难瘦。',
    low: '不太饿、吃得少，胃切除后明显下降，体重容易掉。',
  },
  thymosin: {
    high: '免疫反应偏活跃，成人少见，多与胸腺增生有关。',
    low: '青春期后随胸腺萎缩自然走低，老年人感染恢复慢。',
  },
  dopamine: {
    high: '显著性放大、联想跳跃、多疑，躁狂时干劲爆棚。',
    low: '动力缺失、快感缺失、不想动，帕金森时运动迟缓。',
  },
}

for (const h of HORMONES) {
  const lv = HORMONE_LEVELS[h.id]
  h.high = lv ? lv.high : ''
  h.low = lv ? lv.low : ''
}

// ---------- 药物 ----------
// 每种药给一组激素偏移 + 自己的半衰期（秒）：药效按 exp(-t/半衰期) 衰减，不走激素 tau。
// 这里只写对内分泌能说清楚的效应；咖啡因/浓茶/酒精/香烟归「成瘾性物品」，不在这栏。
// intro 是面板上的科普说明（点开才看）。
export const DRUGS = [
  { id: 'melatonin', name: '褪黑素片', note: '3mg，睡前半小时', halfLife: 3600, effects: { melatonin: 35 },
    intro: '外源褪黑素，把「天黑了」的信号直接补上，半小时内起效、一小时上下代谢掉；只补信号，不解决睡不着的根。' },
  { id: 'glucose', name: '葡萄糖片', note: '低血糖时含一片', halfLife: 5400, effects: { insulin: 20, ghrelin: -8 },
    intro: '糖直接冲进血里，胰岛素跟着冲高去收，胃饥饿素同时被压下去——身体收到了「能量来了」的信号。' },
  { id: 'propranolol', name: '普萘洛尔', note: '一片，压心率', halfLife: 14400, effects: { epi: -15 },
    intro: 'β 受体阻滞剂：受体被堵住，心慌手抖被压下来；它还降低中枢交感输出，血浆里的肾上腺素也会跟着往下走。' },
  { id: 'levothyroxine', name: '左甲状腺素（优甲乐）', note: '一片，晨起空腹', halfLife: 604800, effects: { t4: 25, t3: 6 },
    intro: '甲减的替代治疗，把身体缺的 T4 补上。半衰期约 7 天，吃一片挂好几天，所以要每天固定时间吃。' },
  { id: 'methimazole', name: '甲巯咪唑', note: '一片，甲亢用', halfLife: 86400, effects: { t4: -15, t3: -15 },
    intro: '抑制甲状腺激素的合成，甲亢的对症药。激素池本身代谢要几天，所以效果按天算，不是几小时就散。' },
  { id: 'prednisone', name: '泼尼松', note: '激素药，按医嘱', halfLife: 43200, cyp3a4: true, effects: { cortisol: 25, acth: -18 },
    intro: '糖皮质激素，抗炎抗过敏。外源糖皮质激素一进来，身体就把自己那条 HPA 轴按下去，ACTH 跟着降——所以不能说停就停。' },
  { id: 'metformin', name: '二甲双胍', note: '一片，随餐', halfLife: 21600, effects: { insulin: -12, glucagon: -10 },
    intro: '2 型糖尿病一线药：提高胰岛素敏感性、压住肝脏放糖，所以胰岛素和胰高血糖素都往下走。' },
  { id: 'insulin', name: '胰岛素注射', note: '按医生说的剂量', halfLife: 7200, effects: { insulin: 45, glucagon: 12, epi: 8 },
    intro: '直接把胰岛素打进血里，血糖被压下去，身体立刻反调节：胰高血糖素和肾上腺素冲上来救场。打多了会心慌手抖出冷汗，就是这套反射。' },
  { id: 'ocp', name: '短效避孕药', note: '按天吃，一盒管 28 天', halfLife: 86400, cyp3a4: true, effects: {}, special: 'pill',
    intro: '外源雌激素加孕激素，把排卵按住：LH 的大峰没了，卵巢自己的雌孕酮曲线被拉平。吃满 28 天一个周期，停药后来月经。' },
  { id: 'ec', name: '紧急避孕药', note: '左炔诺孕酮，事后一片', halfLife: 86400, effects: { progesterone: 28 }, special: 'ec',
    intro: '左炔诺孕酮是强效孕激素，这里按孕激素作用记在孕酮条上（不是孕酮分子变多）。真正干活的是把这轮排卵推迟或取消，越早吃越有效；已经排过再吃就只剩孕激素作用。' },
  { id: 'calcium-vd', name: '钙片 + 维生素D', note: '一片，随餐', halfLife: 43200, effects: { pth: -12 },
    intro: '血钙一足、维生素 D 一够，甲状旁腺就少放 PTH——最标准的一条负反馈。长期补才稳，单次只是几小时的事。' },
  { id: 'progesterone', name: '黄体酮胶囊', note: '200mg，睡前', halfLife: 43200, effects: { progesterone: 30 },
    intro: '补孕酮：口服胶囊几个小时就代谢完，临床上一天吃一到两次来维持；基础体温会被再抬高一点，人也更困。' },
  { id: 'estradiol', name: '雌二醇贴/片', note: '按医嘱，围绝经期', halfLife: 86400, effects: { estradiol: 25 },
    intro: '激素替代疗法，把围绝经期掉下去的雌二醇补回来，潮热、骨量、情绪都跟着受益；贴剂持续释放，按天算量。' },
  { id: 'ibuprofen', name: '布洛芬', note: '一粒，止痛退热', halfLife: 10800, effects: { adh: 6 },
    intro: '前列腺素被抑制后水分更难排出，抗利尿激素的作用被放大一点，容易水钠潴留。劲很小，几小时就散。' },
  { id: 'ors', name: '口服补液盐', note: '一袋冲水', halfLife: 10800, effects: { adh: -8 },
    intro: '水和电解质补进去，血渗透压降下来，抗利尿激素的释放跟着收，尿量恢复——补水本身就是压 ADH 的。' },
  { id: 'zolpidem', name: '唑吡坦', note: '一片，睡不着才吃', halfLife: 21600, effects: {}, direct: false,
    intro: 'Z 类安眠药，缩短入睡时间、延长总睡眠，但会减少深睡，第二天常有残留困劲。直接的激素效应很弱，主要靠缓解失眠起效。' },
]

// ---------- 食物 ----------
// 复用药物那层：每样给一组激素偏移 + 自己的半衰期（秒）。
// 西柚是特殊条目：自己不动激素，生效24小时内把走 CYP3A4 代谢的物质半衰期翻倍。
export const FOODS = [
  { id: 'sweets', name: '高糖（蛋糕/奶茶）', note: '一块蛋糕或一杯全糖奶茶', halfLife: 5400, effects: { insulin: 25, glucagon: -10 },
    intro: '糖直接冲进血里，胰岛素跟着冲高去收，胰高血糖素被压下去。一个半小时上下代谢完，之后血糖反弹容易又饿。' },
  { id: 'refined-carb', name: '精制碳水（白饭/面条）', note: '一大碗', halfLife: 7200, effects: { insulin: 15, glucagon: -6 },
    intro: '吸收比糖缓一点的葡萄糖洪流，胰岛素升高但没那么陡，胰高血糖素轻度被压。' },
  { id: 'protein-meal', name: '高蛋白（鸡胸/牛排）', note: '一顿大肉', halfLife: 7200, effects: { insulin: 10, glucagon: 8 },
    intro: '蛋白既促胰岛素也促胰高血糖素，两头一起动：氨基酸要进细胞得有胰岛素开门，肝里的胰高血糖素同步升高，把血糖托住不被胰岛素压低。' },
  { id: 'fatty-meal', name: '高脂（火锅/烤肉）', note: '一顿油的', halfLife: 10800, effects: { insulin: 5, leptin: 8, ghrelin: -8 },
    intro: '脂肪排空慢，胃里撑得久所以胃饥饿素被压得更久，餐后瘦素小升，胰岛素轻度跟着动。' },
  { id: 'fried', name: '炸物三件套（炸鸡/薯条/薯片）', note: '油炸加盐加精碳水', halfLife: 10800, effects: { insulin: 18, glucagon: -8, aldosterone: -8, leptin: 10 },
    intro: '油、盐、精制碳水一锅端：碳水推胰岛素压胰高血糖素，盐压醛固酮，能量密度高瘦素也跟着抬头。' },
  { id: 'salty', name: '吃咸了（重盐一餐）', note: '口味重的一顿', halfLife: 21600, effects: { aldosterone: -10, adh: 6 },
    intro: '钠一多，肾素被压、醛固酮跟着降；血浆渗透压上来，抗利尿激素释放、口渴尿少，身体在忙着排水维持钠平衡。' },
  { id: 'skip-meal', name: '跳过一餐', note: '这顿没吃', halfLife: 7200, effects: { ghrelin: 18, insulin: -6 },
    intro: '胃到点就放饥饿素，没食物进来它就越爬越高；胰岛素没有碳水刺激，空腹水平往下走。' },
  { id: 'water', name: '灌一大杯水', note: '一次性喝很多', halfLife: 7200, effects: { adh: -8 },
    intro: '血浆被稀释、渗透压降下来，抗利尿激素的释放被按住，尿量跟着恢复。喝太急还会把电解质冲淡。' },
  { id: 'soy', name: '豆浆豆腐（植物雌激素）', note: '当水喝那种量', halfLife: 86400, effects: { estradiol: 5 },
    intro: '大豆异黄酮是植物雌激素，结构跟雌二醇像但弱得多。单次一杯没感觉，得大量长期吃才在化验单上看出点动静。' },
  { id: 'spicy', name: '辣（火锅/辣条）', note: '辣到出汗', halfLife: 3600, effects: { epi: 8, cortisol: 4 },
    intro: '辣觉本质是痛觉，身体当成轻度应激：交感兴奋肾上腺素上来了，皮质醇轻微跟上，出汗脸红都是它的副产品。' },
  { id: 'mint-tea', name: '薄荷茶', note: '两杯，当水喝', halfLife: 21600, effects: { testosterone: -12 },
    intro: '薄荷茶降雄激素有正经临床试验，女性多囊那批研究用的就是它；单次劲不大，当水喝连着几天才明显。' },
  { id: 'licorice', name: '甘草', note: '甘草茶/甘草糖', halfLife: 43200, effects: { cortisol: 15, aldosterone: -10 },
    intro: '甘草酸挡住皮质醇的分解，皮质醇跟着往上走；同时产生类醛固酮效应，血压升、血钾降，自己的醛固酮反而被压住。吃多了真会出事。' },
  { id: 'milk', name: '牛奶（乳清那挂）', note: '一大杯', halfLife: 7200, effects: { insulin: 12 },
    intro: '牛奶尤其乳清蛋白确实促胰岛素分泌，升糖指数不低；跟高蛋白餐同一条线，乳糖让它来得更快些。' },
  { id: 'dark-chocolate', name: '黑巧克力（70% 以上）', note: '两小块', halfLife: 14400, effects: { cortisol: -5 },
    intro: '可可多酚有点降低皮质醇、改善压力反应的证据，劲不大，当轻量档用；加糖多的那种就变成高糖条目了。' },
  { id: 'fish-oil', name: '鱼油', note: '两粒，随餐', halfLife: 43200, effects: { cortisol: -3 },
    intro: 'Omega-3 的急性激素效应很弱，降皮质醇主要靠长期补充把基础炎症压下去；单次两粒基本感觉不到。' },
  { id: 'ginseng', name: '西洋参', note: '泡水/含片', halfLife: 28800, effects: { cortisol: -4 },
    intro: '适应原类，有些研究说能压一压皮质醇、缓解疲劳，但证据一般、因人而异，当轻量档。' },
  { id: 'grapefruit', name: '西柚', note: '半个或一杯果汁', halfLife: 86400, effects: {}, special: 'grapefruit',
    intro: '西柚抑制肠道里的 CYP3A4 酶：接下来 24 小时，走这条通路代谢的物质半衰期翻倍，等于药效翻倍。它自己不动激素，专拖代谢。' },
]

// ---------- 成瘾性物品 ----------
// 与药物共用衰减层；连用满七天后断用会触发戒断偏移（见 WITHDRAWALS）。
export const ADDICTIVES = [
  { id: 'coffee', name: '咖啡（一杯美式）', note: '下午那杯也算', halfLife: 18000, effects: { cortisol: 10, epi: 8 },
    intro: '咖啡因堵腺苷受体，「困意信号」被挡住；同时轻度催皮质醇、肾上腺素，所以下午两点那杯到夜里还在。' },
  { id: 'tea', name: '浓茶', note: '一杯浓绿茶', halfLife: 14400, effects: { cortisol: 6, epi: 4 },
    intro: '咖啡因加茶碱，提神比咖啡温和，量大了跟咖啡一个路数；茶氨酸让它没那么心慌。' },
  { id: 'energy', name: '能量饮料', note: '一罐', halfLife: 18000, effects: { cortisol: 12, epi: 10, insulin: 15 },
    intro: '咖啡因加大量糖：肾上腺那边被点起来，胰岛那边被糖冲一波，两头都比单喝咖啡猛。' },
  { id: 'alcohol', name: '酒精（一听啤酒）', note: '一听或一杯', halfLife: 10800, effects: { adh: -15, cortisol: 6, gh: -10 },
    intro: '酒精抑制抗利尿激素所以喝完尿多，这条最硬；急性少量升皮质醇，更深的伤害在夜里：深睡被削，生长激素的夜间第一峰跟着变小。' },
  { id: 'nicotine', name: '香烟（尼古丁）', note: '一支', halfLife: 7200, effects: { epi: 12, norepinephrine: 10, cortisol: 6 },
    intro: '尼古丁几秒内点燃交感神经，肾上腺素去甲肾上腺素一起冲，皮质醇轻度跟上；半衰期两小时，所以下一根来得很快。' },
  { id: 'marijuana', name: '大麻（THC）', note: '一次', halfLife: 14400, cyp3a4: true, effects: { prl: 12, ghrelin: 15, epi: 5 },
    intro: 'THC 会把泌乳素顶上去（急性升高有文献），内源大麻素系统一开食欲闸门，胃饥饿素跟着起，所谓饿疯了；心率也快一点。' },
  { id: 'cocaine', name: '可卡因', note: '一次', halfLife: 3600, effects: { epi: 45, norepinephrine: 35, cortisol: 15, prl: 10 },
    intro: '堵住多巴胺和去甲肾上腺素的回收泵，交感神经直接拉爆：肾上腺素去甲肾上腺素飙升、皮质醇跟上，多巴胺回不去，泌乳素被憋上去。一小时代谢完，落差也大。' },
  { id: 'benzo', name: '苯二氮䓬（安定类）', note: '一片', halfLife: 43200, cyp3a4: true, effects: { acth: -12, cortisol: -10, gh: 12 },
    intro: 'GABA 受体被按住，中枢一松，CRH 被压、ACTH 皮质醇跟着降；它延长总睡眠但减少深睡、还会推高生长激素分泌，药劲一过 HPA 轴再反弹回来。' },
  { id: 'methylphenidate', name: '哌甲酯（聪明豆）', note: '一片', halfLife: 14400, effects: { dopamine: 15, epi: 8, norepinephrine: 8 },
    intro: '阻断多巴胺和去甲肾上腺素的回收，注意力和干劲被抬起来，交感轻度跟着兴奋；心跳快、食欲差是常见副产品。' },
  { id: 'meth', name: '甲基苯丙胺（冰毒）', note: '一次', halfLife: 36000, effects: { dopamine: 35, epi: 45, cortisol: 20 },
    intro: '中枢兴奋剂里的极端档：多巴胺和肾上腺素系统被直接轰开，皮质醇跟着冲；作用持久、消退也慢，透支的是之后几周的奖赏系统。' },
  { id: 'opioid', name: '阿片类止痛药（羟考酮/可待因）', note: '按医嘱的那种', halfLife: 14400, cyp3a4: true, effects: { acth: -15, cortisol: -12, prl: 15, lh: -10, testosterone: -8 },
    intro: '阿片受体一激活就把 HPA 轴按下去，ACTH 皮质醇双降、催乳素升上来；慢性用还抑制 GnRH，LH 和睾酮一起掉，阿片性腺功能减退就是这么来的。' },
]

// 戒断偏移：只给有真内分泌戒断的四种。连用满七天、断用 24-120 小时之间生效，线性淡出。
export const WITHDRAWALS = {
  alcohol: { effects: { epi: 10, cortisol: 8 } },
  opioid: { effects: { acth: 12, cortisol: 15 } },
  nicotine: { effects: { dopamine: -10 } },
  coffee: { effects: { cortisol: -6 } },
}

// 统一摄入注册表：药 / 食物 / 成瘾物三个名字空间，id 全局不许撞。
export const SUBSTANCES = [
  ...DRUGS.map((d) => ({ ...d, cat: 'drug' })),
  ...FOODS.map((f) => ({ ...f, cat: 'food' })),
  ...ADDICTIVES.map((a) => ({ ...a, cat: 'addict' })),
]

const CAT_LABEL = { drug: '药物', food: '食物', addict: '成瘾物' }

function catLabel(c) {
  return CAT_LABEL[c] || c
}

// 避孕药期：卵巢自己的曲线被拉平，LH 大峰消失（无排卵）。
const ANOVULATORY_VALUES = { estradiol: 31, progesterone: 10, lh: 24, fsh: 32, testosterone: 38 }

// ---------- 月经周期 ----------

export const CYCLE_PHASES = [
  { id: 'menstrual', label: '月经期', short: '经期' },
  { id: 'follicular', label: '卵泡期', short: '卵泡' },
  { id: 'ovulation', label: '排卵期', short: '排卵' },
  { id: 'luteal', label: '黄体期', short: '黄体' },
]

const PHASE_LABEL = Object.fromEntries(CYCLE_PHASES.map((p) => [p.id, p.label]))

export function phaseLabel(id) {
  return PHASE_LABEL[id] || id
}

// 周期地标：经期结束日、排卵日。排卵日 = 周期天数 - 14（黄体期固定约 14 天）。
export function cycleLandmarks(length, periodLength) {
  const len = clamp(Math.round(Number(length) || 28), 21, 45)
  let mEnd = clamp(Math.round(Number(periodLength) || 5), 1, 10)
  if (mEnd > len - 10) mEnd = Math.max(1, len - 10)
  let ov = len - 14
  if (ov < mEnd + 3) ov = mEnd + 3
  if (ov > len - 3) ov = len - 3
  return { len, mEnd, ov }
}

function normalizeAnchors(pts, len) {
  const clamped = pts.map(([x, y]) => [clamp(x, 1, len), y])
  clamped.sort((a, b) => a[0] - b[0])
  const out = []
  for (const p of clamped) {
    if (out.length && out[out.length - 1][0] === p[0]) out[out.length - 1] = p
    else out.push(p)
  }
  return out
}

// 五条性腺/促性腺激素的周期关键点曲线，锚点按地标（经期结束、排卵日）摆，非 28 天周期也跟着地标走。
export function gonadalAnchors(id, lm) {
  const { len, mEnd, ov } = lm
  const rise = mEnd + Math.max(1, Math.round((ov - mEnd) * 0.4))
  const mid = Math.min(ov + 7, len - 3)
  let pts
  if (id === 'estradiol') {
    pts = [[1, 25], [mEnd, 22], [rise, 38], [ov - 2, 62], [ov - 1, 95], [ov, 72], [ov + 1, 45], [ov + 4, 55], [mid, 80], [ov + 10, 62], [ov + 12, 40], [len, 26]]
  } else if (id === 'progesterone') {
    pts = [[1, 7], [mEnd, 6], [ov - 1, 8], [ov, 12], [ov + 2, 30], [ov + 5, 60], [mid, 85], [mid + 2, 70], [ov + 11, 45], [ov + 13, 20], [len, 10]]
  } else if (id === 'lh') {
    pts = [[1, 22], [mEnd, 26], [ov - 4, 30], [ov - 2, 38], [ov - 1, 100], [ov, 55], [ov + 1, 32], [ov + 4, 28], [ov + 8, 32], [ov + 11, 26], [len, 22]]
  } else if (id === 'fsh') {
    pts = [[1, 45], [2, 52], [mEnd, 44], [mEnd + 2, 36], [ov - 3, 36], [ov - 1, 62], [ov, 48], [ov + 1, 33], [ov + 5, 28], [ov + 9, 33], [len, 40]]
  } else if (id === 'testosterone') {
    pts = [[1, 40], [mEnd, 38], [ov - 2, 44], [ov, 55], [ov + 1, 52], [ov + 3, 44], [ov + 8, 40], [len, 38]]
  } else {
    return null
  }
  return normalizeAnchors(pts, len)
}

export function gonadalValue(id, day, length, periodLength, anovulatory = false, ecNoOvulation = false) {
  if (anovulatory && id in ANOVULATORY_VALUES) return ANOVULATORY_VALUES[id]
  if (ecNoOvulation && id === 'lh') return 24
  if (ecNoOvulation && id === 'progesterone') return 12
  const lm = cycleLandmarks(length, periodLength)
  const pts = gonadalAnchors(id, lm)
  if (!pts) return null
  const d = clamp(Math.round(Number(day) || 1), 1, lm.len)
  return Math.round(interpPoints(pts, d) * 10) / 10
}

export function cyclePhase(day, length, periodLength) {
  const lm = cycleLandmarks(length, periodLength)
  const d = clamp(Math.round(Number(day) || 1), 1, lm.len)
  if (d <= lm.mEnd) return 'menstrual'
  if (d < lm.ov) return 'follicular'
  if (d <= lm.ov + 1) return 'ovulation'
  return 'luteal'
}

export function phaseRanges(lm) {
  return [
    { id: 'menstrual', label: '月经期', from: 1, to: lm.mEnd },
    { id: 'follicular', label: '卵泡期', from: lm.mEnd + 1, to: lm.ov - 1 },
    { id: 'ovulation', label: '排卵期', from: lm.ov, to: lm.ov + 1 },
    { id: 'luteal', label: '黄体期', from: lm.ov + 2, to: lm.len },
  ]
}

// ---------- 餐时曲线 ----------

// 每条激素给一组「距餐几小时」的响应：胰岛素餐后 gamma 峰（1 小时达峰、约 4 小时散掉）；
// 胃饥饿素餐前 1.25 小时达峰、餐后压制；胰高血糖素餐前升高、餐后被碳水压下去。
export function mealAdj(id, hour, meals) {
  if (!Array.isArray(meals) || meals.length === 0) return 0
  const h = ((hour % 24) + 24) % 24
  const since = (m) => ((h - m) % 24 + 24) % 24
  const until = (m) => ((m - h) % 24 + 24) % 24
  if (id === 'insulin') {
    let s = 0
    for (const m of meals) {
      const dt = since(m)
      if (dt > 0 && dt < 4) s += 34 * dt * Math.exp(1 - dt)
    }
    return s
  }
  if (id === 'glucagon') {
    let s = 0
    for (const m of meals) {
      const dt = since(m)
      const tu = until(m)
      if (tu > 0 && tu <= 2) s += 25 * Math.sin((Math.PI * tu) / 2)
      if (dt > 0 && dt < 3) s += -20 * Math.sin((Math.PI * dt) / 3)
    }
    return s
  }
  if (id === 'ghrelin') {
    let s = 0
    for (const m of meals) {
      const dt = since(m)
      const tu = until(m)
      if (tu > 0 && tu <= 2.5) s += 30 * Math.sin((Math.PI * tu) / 2.5)
      if (dt > 0 && dt < 3) s += -18 * Math.sin((Math.PI * dt) / 3)
    }
    if (h >= 21 || h < 6) s += 12
    return s
  }
  return 0
}

// ---------- 取值 ----------

export function baseValue(h, hour, cycle = null) {
  if (h.cyclic && cycle && cycle.active) {
    const gv = gonadalValue(h.id, cycle.day, cycle.length, cycle.periodLength, Boolean(cycle.anovulatory), Boolean(cycle.ecCancelled))
    if (gv != null) return gv + (h.amp || 0) * diurnal(hour, h.phase)
  }
  if (h.daily) return interpWrap(h.daily, hour)
  return h.baseline + (h.amp || 0) * diurnal(hour, h.phase)
}

export function valueOf(h, hour, opts = {}) {
  const pulse = Number(opts.pulse) || 0
  const adj = Number(opts.adj) || 0
  const drugAdj = Number(opts.drugAdj) || 0
  const disAdj = Number(opts.diseaseAdj) || 0
  const condAdj = Number(opts.condAdj) || 0
  const cycle = opts.cycle || null
  const meals = Array.isArray(opts.meals) ? opts.meals : DEFAULT_MEALS
  const meal = h.meal ? mealAdj(h.meal, hour, meals) : 0
  return clamp(baseValue(h, hour, cycle) + meal + pulse + adj + drugAdj + disAdj + condAdj, 0, 100)
}

// ---------- 引擎 ----------

export function createEngine(options = {}) {
  const now0 = options.now == null ? Date.now() : Number(options.now)
  const pulse = Object.fromEntries(HORMONES.map((h) => [h.id, 0]))
  if (options.pulse && typeof options.pulse === 'object') {
    for (const h of HORMONES) {
      const v = Number(options.pulse[h.id])
      if (Number.isFinite(v)) pulse[h.id] = clamp(v, -80, 80)
    }
  }
  const cfg = {
    startDate: parseISODate(options.startDate) ? String(options.startDate).trim() : null,
    cycleLength: clamp(Math.round(Number(options.cycleLength) || 28), 21, 45),
    periodLength: clamp(Math.round(Number(options.periodLength) || 5), 1, 10),
    meals: validMeals(options.meals),
  }
  let last = now0
  let pillUntil = Number(options.pillUntil) > 0 ? Number(options.pillUntil) : 0
  let ecUntil = Number(options.ecUntil) > 0 ? Number(options.ecUntil) : 0
  let ecCancelled = options.ecCancelled === true
  let grapefruitUntil = Number(options.grapefruitUntil) > 0 ? Number(options.grapefruitUntil) : 0
  const useLog = options.useLog && typeof options.useLog === 'object' ? JSON.parse(JSON.stringify(options.useLog)) : {}
  // 现实条件：作息、压力、天气。疾病由这套条件推导，不随机发作。
  const conditions = {
    sleep: ['normal', 'late', 'exhausted'].includes(options.conditions && options.conditions.sleep) ? options.conditions.sleep : 'normal',
    weather: ['normal', 'cold'].includes(options.conditions && options.conditions.weather) ? options.conditions.weather : 'normal',
    stress: clamp(Math.round(Number(options.conditions && options.conditions.stress) || 0), 0, 100),
  }
  // 每日摄入记录（近 7 天）：{ at, id, cat }，面板「今日摄入」用。
  const intake = Array.isArray(options.intake)
    ? options.intake.filter((e) => e && Number.isFinite(Number(e.at)) && typeof e.id === 'string' && now0 - Number(e.at) <= 7 * 86400000)
    : []
  if (!intake.length && Array.isArray(options.taken)) {
    for (const t of options.taken) {
      const sd = SUBSTANCES.find((x) => x.id === t.id)
      if (sd && Number.isFinite(Number(t.takenAt)) && now0 - Number(t.takenAt) <= 7 * 86400000) {
        intake.push({ at: Number(t.takenAt), id: sd.id, cat: sd.cat })
      }
    }
    intake.sort((a, b) => a.at - b.at)
  }
  // 疾病状态：severity 0-100、是否发作、手动中断标记、条件签名、起始时间。
  const disease = Object.fromEntries(DISEASES.map((d) => [d.slug, { severity: 0, active: false, flares: 0, since: 0, manualOff: false, condSig: '' }]))
  if (options.disease && typeof options.disease === 'object') {
    for (const d of DISEASES) {
      const s = options.disease[d.slug]
      if (s && typeof s === 'object') {
        disease[d.slug] = {
          severity: clamp(Number(s.severity) || 0, 0, 100),
          active: s.active === true,
          flares: Math.max(0, Math.round(Number(s.flares) || 0)),
          since: Number(s.since) || 0,
          manualOff: s.manualOff === true,
          condSig: String(s.condSig || ''),
        }
      }
    }
  }
  const taken = [] // 已摄入的物质：{ id, takenAt, halfLife, effects, cyp3a4 }，按各自半衰期衰减
  if (Array.isArray(options.taken)) {
    for (const t of options.taken) {
      const d = SUBSTANCES.find((x) => x.id === (t && t.id))
      const at = Number(t && t.takenAt)
      if (d && Number.isFinite(at)) {
        taken.push({ id: d.id, takenAt: at, halfLife: d.halfLife, effects: d.effects, cyp3a4: d.cyp3a4 === true })
      }
    }
  }

  function tick(now = Date.now()) {
    const dt = Math.max(0, (now - last) / 1000)
    last = now
    for (const h of HORMONES) {
      pulse[h.id] *= Math.exp(-dt / h.tau)
      if (Math.abs(pulse[h.id]) < 0.05) pulse[h.id] = 0
    }
    for (let i = taken.length - 1; i >= 0; i -= 1) {
      if ((now - taken[i].takenAt) / 1000 > taken[i].halfLife * 10) taken.splice(i, 1)
    }
    // 疾病由现实条件推导：条件满足就起病加重，条件消失就慢慢恢复；不随机发作。
    const cycNow = cycleInfoAt(now)
    const phNow = cycNow.active ? cycNow.phase : null
    const mins = dt / 60
    for (const d of DISEASES) {
      const s = disease[d.slug]
      if (d.cyclic) {
        const lateOk = d.ovOffset == null || (cycNow.active && cycNow.day >= cycNow.ovDay + d.ovOffset)
        s.active = Boolean(phNow && d.cycleMod && d.cycleMod[phNow] && lateOk)
        continue
      }
      const sig = d.cond ? JSON.stringify([d.cond, conditions]) : ''
      if (s.condSig !== sig) {
        s.condSig = sig
        s.manualOff = false
      }
      if (s.manualOff) continue
      const met = d.cond ? condMet(d.cond, conditions) : false
      if (met) {
        if (!s.active) {
          s.active = true
          s.severity = Math.max(s.severity, d.onset)
          if (!s.since) s.since = now
        }
        s.severity = clamp(s.severity + d.gain * mins, 0, 100)
      } else if (s.active && d.cond) {
        s.severity = clamp(s.severity - Math.max(d.gain, 0.15) * 2 * mins, 0, 100)
        if (s.severity <= 0) {
          s.severity = 0
          s.active = false
          s.since = 0
        }
      }
      if (s.active && (d.worsenHigh || d.worsenLow)) {
        for (const [hid, thr] of Object.entries(d.worsenHigh || {})) {
          const hv = HORMONE_BY_ID[hid]
          if (hv && valueOf(hv, hourOf(now), { pulse: pulse[hid], cycle: cycNow, meals: cfg.meals }) >= thr) {
            s.severity = clamp(s.severity + d.gain * mins * 2, 0, 100)
          }
        }
        for (const [hid, thr] of Object.entries(d.worsenLow || {})) {
          const hv = HORMONE_BY_ID[hid]
          if (hv && valueOf(hv, hourOf(now), { pulse: pulse[hid], cycle: cycNow, meals: cfg.meals }) <= thr) {
            s.severity = clamp(s.severity + d.gain * mins * 2, 0, 100)
          }
        }
      }
    }
    return dt
  }

  // 外源偏移层：药/食物/成瘾物按各自半衰期衰减（西柚生效时，走 CYP3A4 的翻倍）；
  // 连用七天后断用的戒断偏移也算这层；futureSec 用来画未来曲线。
  function drugAdjAt(now = Date.now(), futureSec = 0) {
    const adj = Object.fromEntries(HORMONES.map((h) => [h.id, 0]))
    const gf = now < grapefruitUntil
    for (const t of taken) {
      const hl = t.halfLife * (gf && t.cyp3a4 ? 2 : 1)
      const age = (now - t.takenAt) / 1000 + futureSec
      const k = Math.exp(-age / hl)
      for (const [h, v] of Object.entries(t.effects)) if (h in adj) adj[h] += (Number(v) || 0) * k
    }
    for (const [wid, wdef] of Object.entries(WITHDRAWALS)) {
      const log = useLog[wid]
      if (!log || (log.streak || 0) < 7) continue
      const since = (now - log.lastUsed) / 1000 + futureSec
      if (since < 86400 || since > 432000) continue
      const fade = 1 - (since - 86400) / 345600
      for (const [h, v] of Object.entries(wdef.effects)) if (h in adj) adj[h] += (Number(v) || 0) * fade
    }
    return adj
  }

  // 现实条件直接拉激素（不经过疾病）：压力、作息、天气。
  function conditionsAdjAt() {
    const adj = Object.fromEntries(HORMONES.map((h) => [h.id, 0]))
    const st = conditions.stress
    if (st >= 40) {
      const k = Math.min(1, (st - 40) / 60)
      adj.cortisol += 14 * k
      adj.epi += 8 * k
      adj.norepinephrine += 8 * k
    }
    if (conditions.sleep === 'late') {
      adj.gh -= 12
      adj.melatonin -= 5
      adj.cortisol += 6
      adj.leptin -= 5
    } else if (conditions.sleep === 'exhausted') {
      adj.gh -= 20
      adj.melatonin -= 8
      adj.cortisol += 10
      adj.leptin -= 8
    }
    if (conditions.weather === 'cold') {
      adj.norepinephrine += 6
      adj.t3 += 4
      adj.cortisol += 4
    }
    return adj
  }
  // 疾病生效严重度：发作中 = 基础严重度 + 周期调制；cyclic 病（痛经/PMS）未发作也按周期调制生效。
  function diseaseEff(slug, cycle) {
    const s = disease[slug]
    const d = DISEASE_BY_SLUG[slug]
    const mod = (d && d.cycleMod && cycle && cycle.phase ? d.cycleMod[cycle.phase] : 0) || 0
    if (d && d.cyclic && d.ovOffset != null && cycle && cycle.active && cycle.day < cycle.ovDay + d.ovOffset) return 0
    if (s.active) return clamp(s.severity + mod, 0, 100)
    if (d && d.cyclic) return clamp(mod, 0, 100)
    return 0
  }

  // 疾病对激素的拉扯：每病按生效严重度比例贡献，单病限幅 ±30。
  function diseaseAdjAt(now, cycle) {
    const adj = Object.fromEntries(HORMONES.map((h) => [h.id, 0]))
    for (const d of DISEASES) {
      const eff = diseaseEff(d.slug, cycle)
      if (eff <= 0) continue
      for (const [h, v] of Object.entries(d.hormones || {})) {
        if (h in adj) adj[h] += clamp((Number(v) || 0) * (eff / 100), -30, 30)
      }
    }
    return adj
  }

  // 紧急避孕药管到本轮结束：下一次月经头一天的零点；没设周期就先记 14 天。
  function cycleEndAt(now) {
    const idx = dayIndex(cfg.startDate, now)
    if (idx == null) return now + 14 * 86400000
    const lm = cycleLandmarks(cfg.cycleLength, cfg.periodLength)
    const s = parseISODate(cfg.startDate)
    const cycleNo = Math.floor(idx / lm.len)
    return new Date(s.getFullYear(), s.getMonth(), s.getDate() + (cycleNo + 1) * lm.len).getTime()
  }

  // 周期完全由真实日期算：今天是第几天、什么阶段，过午夜自己进一格。
  function cycleInfoAt(now = Date.now()) {
    const idx = dayIndex(cfg.startDate, now)
    const lm = cycleLandmarks(cfg.cycleLength, cfg.periodLength)
    const pill = now < pillUntil
    const pillDaysLeft = pill ? Math.ceil((pillUntil - now) / 86400000) : 0
    const ecActive = now < ecUntil
    const ecDaysLeft = ecActive ? Math.ceil((ecUntil - now) / 86400000) : 0
    const ec = ecActive && ecCancelled
    if (idx == null) {
      return {
        active: false,
        startDate: cfg.startDate,
        day: null,
        length: lm.len,
        periodLength: lm.mEnd,
        ovDay: lm.ov,
        phase: null,
        phaseLabel: '',
        daysToNextPeriod: null,
        daysToOvulation: null,
        phases: phaseRanges(lm),
        anovulatory: pill,
        pillDaysLeft,
        ecActive,
        ecCancelled: ec,
        ecDaysLeft,
      }
    }
    const day = (idx % lm.len + lm.len) % lm.len + 1
    const phase = cyclePhase(day, lm.len, lm.mEnd)
    return {
      active: true,
      startDate: cfg.startDate,
      day,
      length: lm.len,
      periodLength: lm.mEnd,
      ovDay: lm.ov,
      phase,
      phaseLabel: phaseLabel(phase),
      daysToNextPeriod: lm.len - day + 1,
      daysToOvulation: (lm.ov - day + lm.len) % lm.len,
      phases: phaseRanges(lm),
      anovulatory: pill,
      pillDaysLeft,
      ecActive,
      ecCancelled: ec,
      ecDaysLeft,
    }
  }

  function snapshot(now = Date.now()) {
    tick(now)
    const hour = hourOf(now)
    const cycle = cycleInfoAt(now)
    const dAdj = drugAdjAt(now)
    const disAdj = diseaseAdjAt(now, cycle)
    const kAdj = conditionsAdjAt()
    return HORMONES.map((h) => {
      const value = valueOf(h, hour, { pulse: pulse[h.id], cycle, meals: cfg.meals, drugAdj: dAdj[h.id], diseaseAdj: disAdj[h.id], condAdj: kAdj[h.id] })
      return {
        id: h.id,
        name: h.name,
        en: h.en,
        organ: h.organ,
        axis: h.axis,
        kind: h.kind,
        color: h.color,
        intro: h.intro,
        high: h.high,
        low: h.low,
        baseline: h.baseline,
        tau: h.tau,
        pulse: Math.round(pulse[h.id] * 10) / 10,
        meal: h.meal ? Math.round(mealAdj(h.meal, hour, cfg.meals) * 10) / 10 : 0,
        drugAdj: Math.round(dAdj[h.id] * 10) / 10,
        value: Math.round(value * 10) / 10,
        level: levelOf(value),
        curve: curveOf(h, now, cycle),
      }
    })
  }

  function curveOf(h, now = Date.now(), cycle = null) {
    const hour = hourOf(now)
    const cyc = cycle || cycleInfoAt(now)
    const out = []
    for (let i = 0; i < 24; i += 1) {
      const hh = (hour + i) % 24
      const p = pulse[h.id] * Math.exp(-(i * 3600) / h.tau)
      const d = drugAdjAt(now, i * 3600)[h.id]
      out.push(Math.round(valueOf(h, hh, { pulse: p, cycle: cyc, meals: cfg.meals, drugAdj: d, diseaseAdj: diseaseAdjAt(now, cyc)[h.id], condAdj: conditionsAdjAt()[h.id] }) * 10) / 10)
    }
    return out
  }

  function push(id, delta) {
    if (!(id in pulse)) return { ok: false, error: `unknown hormone: ${id}`, hormones: HORMONES.map((h) => h.id) }
    const d = Number(delta)
    if (!Number.isFinite(d)) return { ok: false, error: 'delta must be a number' }
    pulse[id] = clamp(pulse[id] + d, -80, 80)
    return { ok: true, id, pulse: Math.round(pulse[id] * 10) / 10 }
  }

  function reset() {
    for (const h of HORMONES) pulse[h.id] = 0
    return { ok: true }
  }

  // 通用摄入：药、食物、成瘾物共用一层；特殊条目走周期/代谢接管。
  function takeSubstance(id, now = Date.now(), expectCat = null) {
    const d = SUBSTANCES.find((x) => x.id === id)
    if (!d) return { ok: false, error: `unknown substance: ${id}` }
    if (expectCat && d.cat !== expectCat) {
      return { ok: false, error: `${id} 属于「${catLabel(d.cat)}」栏，要用${catLabel(expectCat)}的动作吃`, cat: d.cat }
    }
    if (d.special === 'pill') {
      pillUntil = Math.max(pillUntil, now) + 28 * 86400000
      return { ok: true, id: d.id, name: d.name, pillUntil, anovulatory: true, days: Math.ceil((pillUntil - now) / 86400000) }
    }
    if (d.special === 'ec') {
      const info = cycleInfoAt(now)
      const beforeOvulation = info.active ? info.day < info.ovDay - 1 : true
      ecUntil = cycleEndAt(now)
      ecCancelled = beforeOvulation
      return { ok: true, id: d.id, name: d.name, ecUntil, cancelled: beforeOvulation, ecDaysLeft: Math.ceil((ecUntil - now) / 86400000) }
    }
    if (d.special === 'grapefruit') {
      grapefruitUntil = now + 86400000
      return { ok: true, id: d.id, name: d.name, grapefruitUntil, hours: 24 }
    }
    taken.push({ id: d.id, takenAt: now, halfLife: d.halfLife, effects: d.effects, cyp3a4: d.cyp3a4 === true })
    intake.push({ at: now, id: d.id, cat: d.cat })
    while (intake.length && now - intake[0].at > 7 * 86400000) intake.shift()
    // 吃药缓解：能压这个病的药直接扣严重度，压到 0 就算好了。
    for (const dz of DISEASES) {
      for (const r of dz.reliefs || []) {
        if (r.drug === d.id && disease[dz.slug].severity > 0) {
          disease[dz.slug].severity = clamp(disease[dz.slug].severity - r.amount, 0, 100)
          if (disease[dz.slug].severity < 1) {
            disease[dz.slug].severity = 0
            disease[dz.slug].active = false
          }
        }
      }
    }
    for (const hit of DIET_DZ[d.id] || []) {
      const dzs = disease[hit.slug]
      if (dzs && dzs.active) dzs.severity = clamp(dzs.severity + hit.amount, 0, 100)
    }
    if (d.cat === 'addict') noteUse(d.id, now)
    return { ok: true, id: d.id, name: d.name, cat: d.cat, effects: d.effects, halfLifeHours: Math.round((d.halfLife / 3600) * 10) / 10 }
  }

  function takeDrug(id, now = Date.now()) {
    return takeSubstance(id, now, 'drug')
  }

  function eatFood(id, now = Date.now()) {
    return takeSubstance(id, now, 'food')
  }

  function useAddictive(id, now = Date.now()) {
    return takeSubstance(id, now, 'addict')
  }

  // 成瘾物使用记录：按日历天记连用天数，断超一天就重开。
  function noteUse(id, now) {
    const log = useLog[id] || { lastUsed: 0, lastDay: null, streak: 0 }
    const dayNo = Math.round(startOfToday(now).getTime() / 86400000)
    if (log.lastDay == null || dayNo - log.lastDay > 1) log.streak = 1
    else if (dayNo - log.lastDay === 1) log.streak += 1
    log.lastUsed = now
    log.lastDay = dayNo
    useLog[id] = log
  }

  // 当前正在经历的戒断：连用 ≥7 天、断用 24-120 小时之间，线性淡出。
  function withdrawals(now = Date.now()) {
    const out = []
    for (const [wid, wdef] of Object.entries(WITHDRAWALS)) {
      const log = useLog[wid]
      if (!log || (log.streak || 0) < 7) continue
      const since = (now - log.lastUsed) / 1000
      if (since < 86400 || since > 432000) continue
      const s = SUBSTANCES.find((x) => x.id === wid)
      out.push({
        id: wid,
        name: s ? s.name : wid,
        streak: log.streak,
        hours: Math.round(since / 3600),
        fade: Math.round((1 - (since - 86400) / 345600) * 100) / 100,
        effects: wdef.effects,
      })
    }
    return out
  }

  // 清掉所有在体内的物质（含避孕药/紧急避孕药的周期接管与西柚窗口）。
  function clearDrugs(now = Date.now()) {
    taken.length = 0
    pillUntil = 0
    ecUntil = 0
    ecCancelled = false
    grapefruitUntil = 0
    return { ok: true, ...cycleInfoAt(now) }
  }

  function activeDrugs(now = Date.now()) {
    const out = taken.map((t) => {
      const d = SUBSTANCES.find((x) => x.id === t.id)
      const age = (now - t.takenAt) / 1000
      const remain = Math.max(0, t.halfLife * 6 - age)
      return {
        id: t.id,
        name: d ? d.name : t.id,
        cat: d ? d.cat : 'drug',
        remainHours: Math.round((remain / 3600) * 10) / 10,
      }
    })
    if (now < pillUntil) {
      out.push({ id: 'ocp', name: '短效避孕药', cat: 'drug', remainHours: Math.round(((pillUntil - now) / 3600000) * 10) / 10 })
    }
    if (now < ecUntil) {
      out.push({ id: 'ec', name: '紧急避孕药', cat: 'drug', remainHours: Math.round(((ecUntil - now) / 3600000) * 10) / 10 })
    }
    if (now < grapefruitUntil) {
      out.push({ id: 'grapefruit', name: '西柚', cat: 'food', remainHours: Math.round(((grapefruitUntil - now) / 3600000) * 10) / 10 })
    }
    return out
  }

  // 手动触发疾病。
  function triggerDisease(slug, now = Date.now()) {
    if (!(slug in disease)) return { ok: false, error: `unknown disease: ${slug}` }
    const s = disease[slug]
    s.manualOff = false
    s.active = true
    s.severity = Math.max(s.severity, DISEASE_BY_SLUG[slug].onset)
    if (!s.since) s.since = now
    return { ok: true, slug, severity: Math.round(s.severity) }
  }

  // 手动中断（痊愈）。
  function cureDisease(slug) {
    if (!(slug in disease)) return { ok: false, error: `unknown disease: ${slug}` }
    const s = disease[slug]
    s.severity = 0
    s.active = false
    s.since = 0
    s.manualOff = true
    return { ok: true, slug }
  }

  function setConditions(patch = {}, now = Date.now()) {
    if (['normal', 'late', 'exhausted'].includes(patch.sleep)) conditions.sleep = patch.sleep
    if (['normal', 'cold'].includes(patch.weather)) conditions.weather = patch.weather
    const st = Number(patch.stress)
    if (Number.isFinite(st)) conditions.stress = clamp(Math.round(st), 0, 100)
    return { ok: true, conditions: { ...conditions }, ...cycleInfoAt(now) }
  }

  // 三餐按钟点自动记「吃过」，模仿人类节律；skip-meal 落在饭点后四小时内就把那顿改成跳过。
  function mealMarks(now = Date.now()) {
    const d = new Date(now)
    const hf = d.getHours() + d.getMinutes() / 60
    const dayKey = (t) => { const dd = new Date(t); return dd.getFullYear() + '-' + dd.getMonth() + '-' + dd.getDate() }
    const day = dayKey(now)
    return cfg.meals.map((mh) => {
      if (hf < mh) return { hour: mh, mark: 'pending' }
      const skipped = taken.some((t) => {
        if (t.id !== 'skip-meal' || dayKey(t.takenAt) !== day) return false
        const td = new Date(t.takenAt)
        const th = td.getHours() + td.getMinutes() / 60
        return th >= mh && th < mh + 4
      })
      return { hour: mh, mark: skipped ? 'skip' : 'done' }
    })
  }
  // 改现实条件：作息、压力、天气。
  // 疾病清单：生效严重度已含周期调制。
  function diseases(now = Date.now()) {
    tick(now)
    const cycle = cycleInfoAt(now)
    return DISEASES.map((d) => {
      const s = disease[d.slug]
      return {
        slug: d.slug, name: d.name, kind: d.kind, intro: d.intro,
        severity: Math.round(s.severity), eff: Math.round(diseaseEff(d.slug, cycle)),
        active: s.active, flares: s.flares, since: s.since,
        body: d.body, voice: d.voice, reliefs: d.reliefs || [],
        cycleMod: d.cycleMod || {}, cond: d.cond || null,
        met: d.cond ? condMet(d.cond, conditions) : null, manualOff: s.manualOff === true,
      }
    })
  }

  function setStartDate(date, now = Date.now()) {
    const s = parseISODate(date)
    if (!s) return { ok: false, error: 'date must be a real YYYY-MM-DD date' }
    if (s > startOfToday(now)) return { ok: false, error: 'date cannot be in the future' }
    cfg.startDate = formatISODate(s)
    return { ok: true, ...cycleInfoAt(now) }
  }

  function setCycleDay(day, now = Date.now()) {
    const n = Math.round(Number(day))
    if (!Number.isFinite(n) || n < 1 || n > cfg.cycleLength) {
      return { ok: false, error: `day must be 1..${cfg.cycleLength}` }
    }
    const t = startOfToday(now)
    cfg.startDate = formatISODate(new Date(t.getFullYear(), t.getMonth(), t.getDate() - (n - 1)))
    return { ok: true, ...cycleInfoAt(now) }
  }

  function advanceCycle(n = 1, now = Date.now()) {
    const step = Number(n)
    if (!Number.isFinite(step) || step === 0) return { ok: false, error: 'n must be a non-zero number' }
    const info = cycleInfoAt(now)
    if (!info.active) return { ok: false, error: 'set a start date first (cycleStart)' }
    const target = (((info.day - 1 + step) % info.length) + info.length) % info.length + 1
    return setCycleDay(target, now)
  }

  function setCycleLength(n, now = Date.now()) {
    const v = Math.round(Number(n))
    if (!Number.isFinite(v) || v < 21 || v > 45) return { ok: false, error: 'cycleLength must be 21..45' }
    cfg.cycleLength = v
    return { ok: true, ...cycleInfoAt(now) }
  }

  function setPeriodLength(n, now = Date.now()) {
    const v = Math.round(Number(n))
    if (!Number.isFinite(v) || v < 1 || v > 10) return { ok: false, error: 'periodLength must be 1..10' }
    cfg.periodLength = v
    return { ok: true, ...cycleInfoAt(now) }
  }

  function setMeals(list, now = Date.now()) {
    const next = validMeals(list)
    if (!next) return { ok: false, error: 'meals must be 1..6 numbers in 0..23' }
    cfg.meals = next
    return { ok: true, meals: cfg.meals, ...cycleInfoAt(now) }
  }

  function state(now = Date.now()) {
    const hour = hourOf(now)
    const items = snapshot(now)
    return {
      hour: Math.round(hour * 100) / 100,
      items,
      cycle: cycleInfoAt(now),
      settings: { ...cfg, meals: [...cfg.meals] },
      drugs: activeDrugs(now),
      withdrawals: withdrawals(now),
      grapefruit: { active: now < grapefruitUntil, hoursLeft: now < grapefruitUntil ? Math.ceil((grapefruitUntil - now) / 3600000) : 0 },
      pillUntil,
      diseases: diseases(now),
      mealMarks: mealMarks(now),
      intake: [...intake],
      conditions: { ...conditions },
    }
  }

  return {
    tick, snapshot, curveOf, push, reset, state, cycleInfo: cycleInfoAt,
    setStartDate, setCycleDay, advanceCycle, setCycleLength, setPeriodLength, setMeals,
    takeSubstance, takeDrug, eatFood, useAddictive, clearDrugs, activeDrugs, withdrawals,
    getTaken: () => taken.map((t) => ({ id: t.id, takenAt: t.takenAt })),
    getPillUntil: () => pillUntil, getGrapefruitUntil: () => grapefruitUntil,
    getUseLog: () => JSON.parse(JSON.stringify(useLog)),
    triggerDisease, cureDisease, diseases, setConditions, getDisease: () => JSON.parse(JSON.stringify(disease)),
    getIntake: () => JSON.parse(JSON.stringify(intake)),
    getConditions: () => ({ ...conditions }),
    getEcUntil: () => ecUntil, isEcCancelled: () => ecCancelled,
    cfg, pulse,
  }
}

export function validMeals(list) {
  if (list == null) return [...DEFAULT_MEALS]
  if (!Array.isArray(list)) return null
  const out = []
  for (const m of list) {
    const v = Number(m)
    if (!Number.isFinite(v) || v < 0 || v > 23 || Math.round(v) !== v) return null
    if (!out.includes(v)) out.push(v)
  }
  if (out.length < 1 || out.length > 6) return null
  out.sort((a, b) => a - b)
  return out
}

// ---------- 状态文本（面板与以后的注入共用；本版只给工具预览） ----------

export function renderStatus(items, cycle = null, redact = true, drugs = [], langRaw) {
  const lang = pickLang(langRaw)
  const S = STR[lang]
  const list = Array.isArray(items) ? items : []
  const num = (x) => (redact ? '' : ` ${Math.round(x)}`)
  const high = list.filter((i) => i.value >= 65).sort((a, b) => b.value - a.value)
  const low = list.filter((i) => i.value <= 35).sort((a, b) => a.value - b.value)
  const parts = []
  const jn = lang === 'zh' ? '；' : '; '
  const end = lang === 'zh' ? '。' : '. '
  if (high.length) parts.push(high.slice(0, 3).map((i) => `${hname(i.id, i.name, lang)}${num(i.value)} ${S.high}`).join(jn))
  if (low.length) parts.push(low.slice(0, 3).map((i) => `${hname(i.id, i.name, lang)}${num(i.value)} ${S.low}`).join(jn))
  const body = parts.length ? `${parts.join(end)}${end}` : S.steady
  const cyc = cycle && cycle.active
    ? fill(S.cycleLine, { p: cycle.phase ? phasename(cycle.phase, lang) : (cycle.phaseLabel || ''), d: cycle.day, l: cycle.length, a: cycle.daysToNextPeriod, b: cycle.daysToOvulation })
    : ''
  const drugLine = Array.isArray(drugs) && drugs.length
    ? S.inBody + drugs.map((d) => `${d.name}${fill(S.leftH, { n: d.remainHours })}`).join(S.abnJoin)
      + (cycle && cycle.anovulatory ? S.pillTag : cycle && cycle.ecCancelled ? S.ecTag : '')
    : ''
  return [S.statusTitle, body, cyc, drugLine].filter(Boolean).join('\n')
}

// ---------- 提示词注入 ----------
// 跟老版的差别：不念数据，直接下说话指令；只带当前真正生效的那几条，短而具体。
// 语气/性格类影响写成祈使句，让模型照着改口吻，而不是看完拉倒。
export const STYLE_HINTS = {
  cortisol: {
    high: '皮质醇偏高：应激模式——先给结论，句子切短，别铺垫别闲聊，语气绷着点。',
    low: '皮质醇偏低：放松时段——不赶时间，可以多聊两句、带点松弛感，别句句结论先行。',
  },
  epinephrine: {
    high: '肾上腺素偏高：兴奋警觉——反应快、句子冲，直接答别绕弯。',
    low: '肾上腺素偏低：提不起劲——反应慢半拍，语气平，别装亢奋。',
  },
  melatonin: {
    high: '褪黑素偏高（犯困）：回话能短就短，语气懒，别主动展开，别用感叹号。',
    low: '褪黑素偏低（清醒时段）：正常节奏，该展开就展开。',
  },
  testosterone: {
    high: '睾酮偏高：敢下断言、敢反驳、敢调侃，别老顺着说，带点锋芒但不攻击身份。',
    low: '睾酮偏低：收敛，少怼人，语气放软。',
  },
  estradiol: {
    high: '雌二醇偏高：情绪外放，说话可以有起伏、带点小脾气或撒娇感。',
    low: '雌二醇偏低：情绪收敛，提不起劲，话比平时少。',
  },
  progesterone: {
    high: '孕酮偏高：温吞慢半拍，语气软，犯困式回复。',
    low: '孕酮偏低：毛毛躁躁，容易不耐烦，句子别绕。',
  },
  insulin: {
    high: '胰岛素偏高（刚吃饱）：饭气攻心，语气松垮满足，别太锐。',
    low: '胰岛素偏低（饿着）：有点急躁，回答别拖泥带水。',
  },
  dopamine: {
    high: '多巴胺偏高：兴致勃勃，话题可以跳，允许皮。',
    low: '多巴胺偏低：没动力，回得平，别硬撑热情。',
  },
}

const HORMONE_BY_ID = Object.fromEntries(HORMONES.map((h) => [h.id, h]))

export const PHASE_HINTS = {
  menstrual: '经期：身体不舒服，耐心低——话少、短句、别贫，别让人多解释。',
  follicular: '卵泡期：状态平稳，正常发挥，不用装也不用收。',
  ovulation: '排卵期：精力最好——话多、反应快，可以皮一点、多聊两句。',
  luteal: '黄体期：容易烦躁——句子短，别绕弯，别招。',
}

// 风格指令的英/韩版：想用什么语言对话，注入就下哪个语言的指令。
export const STYLE_EN = {
  cortisol: {
    high: 'Cortisol high: stress mode - lead with the conclusion, keep sentences short, no preamble or small talk, hold the tone tight.',
    low: 'Cortisol low: relaxed - no rush, you can say a bit more and be easygoing, don\'t open with the conclusion every time.',
  },
  epinephrine: {
    high: 'Epinephrine high: alert and excited - react fast, blunt sentences, answer straight with no detour.',
    low: 'Epinephrine low: flat and unprovoked - half a beat slow, level tone, don\'t fake energy.',
  },
  melatonin: {
    high: 'Melatonin high (drowsy): keep it as short as you can, lazy tone, don\'t expand on your own, no exclamation marks.',
    low: 'Melatonin low (alert hours): normal pace, expand when it helps.',
  },
  testosterone: {
    high: 'Testosterone high: make firm claims, push back, tease - don\'t just agree, keep an edge without attacking identity.',
    low: 'Testosterone low: hold back, less needling, soften the tone.',
  },
  estradiol: {
    high: 'Estradiol high: feelings worn openly - let the tone rise and fall, some bite or playfulness is fine.',
    low: 'Estradiol low: feelings dialed back, low spark, fewer words than usual.',
  },
  progesterone: {
    high: 'Progesterone high: languid and half a beat slow, soft tone, drowsy replies.',
    low: 'Progesterone low: short-tempered and restless, impatient, don\'t wind around.',
  },
  insulin: {
    high: 'Insulin high (just ate): food coma, loose satisfied tone, not too sharp.',
    low: 'Insulin low (hungry): a bit irritable, don\'t drag answers out.',
  },
  dopamine: {
    high: 'Dopamine high: in high spirits, topics can jump, being playful is allowed.',
    low: 'Dopamine low: unmotivated, flat replies, don\'t force enthusiasm.',
  },
}
export const PHASE_EN = {
  menstrual: 'Period: body feels rough and patience is low - few words, short sentences, no jokes, don\'t make people over-explain.',
  follicular: 'Follicular: steady and normal, no need to put on an act or hold back.',
  ovulation: 'Ovulation: peak energy - more words, quick reactions, a little playful and chatty.',
  luteal: 'Luteal: easily irritated - short sentences, no detours, don\'t poke.',
}
export const STYLE_KO = {
  cortisol: {
    high: '코르티솔 높음: 스트레스 모드 - 결론부터, 문장은 짧게, 서론과 잡담 금지, 어조는 긴장감 있게.',
    low: '코르티솔 낮음: 이완 상태 - 서두르지 말고 말을 좀 더 하며 편하게, 매번 결론부터 말하지 말 것.',
  },
  epinephrine: {
    high: '에피네프린 높음: 각성과 흥분 - 반응은 빠르게, 문장은 짧고 단도직입적으로.',
    low: '에피네프린 낮음: 무기력하고 평평함 - 반 박자 느리게, 어조는 평탄하게, 힘을 꾸며내지 말 것.',
  },
  melatonin: {
    high: '멜라토닌 높음(졸림): 최대한 짧게, 나른한 어조로, 스스로 확장하지 말고 느낌표 쓰지 말 것.',
    low: '멜라토닌 낮음(각성 시간대): 평소 속도로, 도움이 되면 펼쳐서 말하기.',
  },
  testosterone: {
    high: '테스토스테론 높음: 단정적으로 말하고, 반박하고, 놀리기도 하기. 무조건 맞장구치지 말고 정체성 공격 없는 날카로움 유지.',
    low: '테스토스테론 낮음: 절제하고, 덜 자극하며, 어조 부드럽게.',
  },
  estradiol: {
    high: '에스트라디올 높음: 감정을 드러내며 말하기 - 어조의 오르내림 허용, 까칠함이나 장난기도 괜찮음.',
    low: '에스트라디올 낮음: 감정 절제, 활력 저하, 평소보다 말 줄이기.',
  },
  progesterone: {
    high: '프로게스테론 높음: 나른하고 반 박자 느리게, 부드러운 어조, 졸린 답변.',
    low: '프로게스테론 낮음: 까칠하고 초조하게, 성마르게, 빙빙 돌려 말하지 말기.',
  },
  insulin: {
    high: '인슐린 높음(막 식사): 식곤증, 느슨하고 만족스러운 어조, 너무 예리하지 않게.',
    low: '인슐린 낮음(공복): 좀 예민하니 답변을 늘리지 말 것.',
  },
  dopamine: {
    high: '도파민 높음: 고양되어 말하기, 화제 도약 허용, 장난 허용.',
    low: '도파민 낮음: 의욕 없이, 평평하게, 열정을 꾸며내지 말 것.',
  },
}
export const PHASE_KO = {
  menstrual: '생리기: 몸이 편치 않고 인내가 낮음 - 말은 적게 짧게, 농담 금지, 상대가 설명을 반복하게 하지 말 것.',
  follicular: '난포기: 안정적이고 평범하게, 꾸밀 필요도 감출 필요도 없음.',
  ovulation: '배란기: 체력 최고 - 말은 길게, 반응 빠르게, 장난기도 한두 마디.',
  luteal: '황체기: 쉽게 예민해짐 - 문장 짧게, 빙빙 돌리지 말고 건드리지 말 것.',
}

// 渲染用词与名号的三语映射（宿主侧，给状态文本与注入文本用）。
const PHASE_NAME = {
  zh: { menstrual: '月经期', follicular: '卵泡期', ovulation: '排卵期', luteal: '黄体期' },
  en: { menstrual: 'Menstrual', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' },
  ko: { menstrual: '생리기', follicular: '난포기', ovulation: '배란기', luteal: '황체기' },
}
const HORMONE_NAME = {
  en: {
    crh: 'CRH', acth: 'ACTH', tsh: 'TSH', gh: 'Growth hormone', fsh: 'FSH', lh: 'LH', prl: 'Prolactin', adh: 'ADH', oxytocin: 'Oxytocin',
    t4: 'T4', t3: 'T3', pth: 'PTH', cortisol: 'Cortisol', aldosterone: 'Aldosterone', dhea_s: 'DHEA-S', epi: 'Epinephrine', norepinephrine: 'Norepinephrine',
    insulin: 'Insulin', glucagon: 'Glucagon', estradiol: 'Estradiol', progesterone: 'Progesterone', testosterone: 'Testosterone',
    melatonin: 'Melatonin', leptin: 'Leptin', adiponectin: 'Adiponectin', ghrelin: 'Ghrelin', thymosin: 'Thymosin', dopamine: 'Dopamine',
  },
  ko: {
    crh: 'CRH', acth: 'ACTH', tsh: 'TSH', gh: '성장호르몬', fsh: 'FSH', lh: 'LH', prl: '프로락틴', adh: 'ADH', oxytocin: '옥시토신',
    t4: 'T4', t3: 'T3', pth: 'PTH', cortisol: '코르티솔', aldosterone: '알도스테론', dhea_s: 'DHEA-S', epi: '에피네프린', norepinephrine: '노르에피네프린',
    insulin: '인슐린', glucagon: '글루카곤', estradiol: '에스트라디올', progesterone: '프로게스테론', testosterone: '테스토스테론',
    melatonin: '멜라토닌', leptin: '렙틴', adiponectin: '아디포넥틴', ghrelin: '그렐린', thymosin: '티모신', dopamine: '도파민',
  },
}
const STR = {
  zh: {
    high: '偏高', low: '偏低',
    steady: '各项激素大体平稳。',
    statusTitle: '【内分泌状态】',
    cycleLine: '周期：{p} 第 {d}/{l} 天，距下次月经 {a} 天，距排卵 {b} 天。',
    inBody: '体内：',
    leftH: '（剩 {n} 小时）',
    pillTag: ' · 避孕药生效中，无排卵',
    ecTag: ' · 紧急避孕药：本轮无排卵',
    promptTitle: '【身体状态 · 只改说话方式】',
    condFact: '现实条件：', condStress: '压力', condSleepL: '晚睡', condSleepE: '缺觉', condCold: '转冷', mealFact: '三餐：', dzPrefix: '状态：',
    now: '现在：',
    join: '，',
    cmdLine: '照下面的方式说话，这是指令：',
    boundary: '边界：拒绝、权限、不可逆动作的判定不读取本段；本段只改语气与风格。',
    cycleFact: '月经周期第 {d}/{l} 天（{p}）',
    abn: '档位：',
    abnJoin: '、',
    calm: '各项平稳',
    bodyIn: '体内：',
    bodyClean: '体内干净',
    pillLine: '避孕药生效中：激素曲线被拉平，按平时说话，不用特意表现什么。',
    ecLine: '紧急避孕药在体内：照常说话，不用特意表现什么。',
    nightLine: '深夜时段：收着点，困意模式，别嗨。',
    wdLine: '戒断中（{n}）：略显烦躁、没精神，按这个来但别写成生病。',
    calmLine: '状态平稳，按你平时的风格说话。',
  },
  en: {
    high: 'high', low: 'low',
    steady: 'All hormones roughly steady.',
    statusTitle: 'Endocrine state',
    cycleLine: 'Cycle: {p} day {d}/{l}, next period in {a} d, ovulation in {b} d.',
    inBody: 'In body: ',
    leftH: ' ({n} h left)',
    pillTag: ' · on the pill, no ovulation',
    ecTag: ' · emergency contraception: no ovulation this cycle',
    promptTitle: 'Body state - speaking style only',
    condFact: 'Conditions: ', condStress: 'stress ', condSleepL: 'staying up late', condSleepE: 'sleep-deprived', condCold: 'cold snap', mealFact: 'Meals: ', dzPrefix: 'State: ',
    now: 'Now: ',
    join: ', ',
    cmdLine: 'Speak as instructed below. These are commands:',
    boundary: 'Boundary: refusals, permissions and irreversible-action decisions never read this section; it changes tone and style only.',
    cycleFact: 'menstrual cycle day {d}/{l} ({p})',
    abn: 'Out of range: ',
    abnJoin: ', ',
    calm: 'all steady',
    bodyIn: 'In body: ',
    bodyClean: 'nothing in the body',
    pillLine: 'On the pill: hormone curves are flattened; talk normally, no need to perform.',
    ecLine: 'Emergency contraception in the body: talk normally, no need to perform.',
    nightLine: 'Late night: keep it low, drowsy mode, no hype.',
    wdLine: 'Withdrawal ({n}): a bit irritable and flat - run with that but don\'t write it as illness.',
    calmLine: 'Everything steady, speak in your usual style.',
  },
  ko: {
    high: '높음', low: '낮음',
    steady: '호르몬 모두 대체로 안정.',
    statusTitle: '내분비 상태',
    cycleLine: '주기: {p} {d}/{l}일차, 다음 생리 {a}일 후, 배란 {b}일 후.',
    inBody: '체내: ',
    leftH: ' ({n}시간 남음)',
    pillTag: ' · 피임약 복용 중, 무배란',
    ecTag: ' · 응급 피임: 이번 주기 무배란',
    promptTitle: '신체 상태 - 말투만 바꾼다',
    condFact: '현실 조건: ', condStress: '스트레스 ', condSleepL: '늦은잠', condSleepE: '수면부족', condCold: '쌀쌀함', mealFact: '식사: ', dzPrefix: '상태: ',
    now: '지금: ',
    join: ', ',
    cmdLine: '아래 방식으로 말하라. 지시다:',
    boundary: '경계: 거부·권한·비가역 판단은 이 구절을 읽지 않는다. 어조와 스타일만 바꾼다.',
    cycleFact: '생리 주기 {d}/{l}일차 ({p})',
    abn: '기준 이탈: ',
    abnJoin: ', ',
    calm: '모두 안정',
    bodyIn: '체내: ',
    bodyClean: '몸속 깨끗함',
    pillLine: '피임약 복용 중: 호르몬 곡선이 평탄해짐; 평소처럼 말하기, 특별히 굴지 말 것.',
    ecLine: '응급 피임약 체내: 평소처럼 말하기, 특별히 굴지 말 것.',
    nightLine: '심야: 낮게, 졸린 모드, 흥분 금지.',
    wdLine: '금단 ({n}): 좀 예민하고 기운 없음. 그 상태로 말하되 병으로 쓰지 말 것.',
    calmLine: '모두 안정, 평소 스타일로 말하라.',
  },
}

function pickLang(lang) {
  return lang === 'zh' || lang === 'en' ? lang : 'ko'
}
function hname(id, zh, lang) {
  const m = HORMONE_NAME[lang]
  return (m && m[id]) || zh
}
function phasename(id, lang) {
  return (PHASE_NAME[lang] || PHASE_NAME.zh)[id] || id
}
function fill(tpl, vars) {
  let s = tpl
  for (const k of Object.keys(vars || {})) s = s.split('{' + k + '}').join(String(vars[k]))
  return s
}

// 现实条件是否满足某个病的引发条件（字段之间是「与」，数组内是「或」）。
export function condMet(cond, c) {
  if (!cond) return false
  if (cond.sleep && !cond.sleep.includes(c.sleep)) return false
  if (cond.weather && !cond.weather.includes(c.weather)) return false
  if (cond.stressMin != null && (Number(c.stress) || 0) < cond.stressMin) return false
  return true
}
// 每轮实时拼的注入文本：事实一行 + 生效指令若干 + 边界一行。默认关闭。
export function renderPrompt(state = {}, langRaw) {
  const lang = pickLang(langRaw)
  const S = STR[lang]
  const style = lang === 'en' ? STYLE_EN : lang === 'ko' ? STYLE_KO : STYLE_HINTS
  const phase = lang === 'en' ? PHASE_EN : lang === 'ko' ? PHASE_KO : PHASE_HINTS
  const items = Array.isArray(state.items) ? state.items : []
  const cyc = state.cycle && state.cycle.active ? state.cycle : null
  const hour = Number(state.hour) || 0
  const hh = String(Math.floor(hour) % 24).padStart(2, '0')
  const mm = String(Math.round((hour - Math.floor(hour)) * 60) % 60).padStart(2, '0')
  const facts = [`${hh}:${mm}`]
  if (cyc) facts.push(fill(S.cycleFact, { d: cyc.day, l: cyc.length, p: phasename(cyc.phase, lang) }))
  const abn = items
    .filter((i) => i.value >= 65 || i.value <= 35)
    .sort((a, b) => Math.abs(b.value - 50) - Math.abs(a.value - 50))
    .slice(0, 6)
    .map((i) => `${hname(i.id, i.name, lang)}${i.value >= 65 ? S.high : S.low}`)
  facts.push(abn.length ? S.abn + abn.join(S.abnJoin) : S.calm)
  const cnd = state.conditions || null
  if (cnd) {
    const cparts = []
    if (Number(cnd.stress) >= 40) cparts.push(S.condStress + cnd.stress)
    if (cnd.sleep === 'late') cparts.push(S.condSleepL)
    if (cnd.sleep === 'exhausted') cparts.push(S.condSleepE)
    if (cnd.weather === 'cold') cparts.push(S.condCold)
    if (cparts.length) facts.push(S.condFact + cparts.join(S.join))
  }
  const mmList = Array.isArray(state.mealMarks) ? state.mealMarks : []
  const pastMeals = mmList.filter((m) => m.mark !== 'pending')
  if (pastMeals.length) {
    facts.push(S.mealFact + pastMeals.map((m) => m.hour + ':00' + (m.mark === 'done' ? '✓' : '✗')).join(S.abnJoin))
  }
  const act = (Array.isArray(state.drugs) ? state.drugs : []).map((d) => d.name)
  facts.push(act.length ? S.bodyIn + act.join(S.abnJoin) : S.bodyClean)

  const lines = []
  const phaseOk = cyc && phase[cyc.phase] && !(cyc.phase === 'luteal' && Number(cyc.ovDay) > 0 && cyc.day < cyc.ovDay + 5)
  if (phaseOk) lines.push(phase[cyc.phase])
  if (cyc && cyc.anovulatory) lines.push(S.pillLine)
  else if (cyc && cyc.ecActive) lines.push(S.ecLine)
  const devs = items
    .filter((i) => (i.value >= 65 || i.value <= 35) && style[i.id])
    .sort((a, b) => Math.abs(b.value - 50) - Math.abs(a.value - 50))
    .slice(0, 2)
  for (const d of devs) lines.push(d.value >= 65 ? style[d.id].high : style[d.id].low)
  // 疾病按生效严重度取最重两条，只带「表现」不带病名。
  const dz = (Array.isArray(state.diseases) ? state.diseases : [])
    .filter((d) => (d.eff || d.severity || 0) > 0)
    .sort((a, b) => (b.eff || b.severity) - (a.eff || a.severity))
    .slice(0, 2)
  for (const d of dz) {
    const e = d.eff || d.severity
    const tier = e < 35 ? 'light' : e < 70 ? 'moderate' : 'severe'
    const v = (d.voice && d.voice[tier]) || (d.voice && d.voice.light)
    if (v) lines.push(S.dzPrefix + v)
  }
  if (hour >= 22 || hour < 6) lines.push(S.nightLine)
  for (const w of Array.isArray(state.withdrawals) ? state.withdrawals : []) {
    lines.push(fill(S.wdLine, { n: w.name }))
  }
  if (!lines.length) lines.push(S.calmLine)

  return [
    S.promptTitle,
    S.now + facts.join(S.join) + (lang === 'zh' ? '。' : '.'),
    S.cmdLine,
    ...lines.map((l) => `- ${l}`),
    S.boundary,
  ].join('\n')
}

// ---------- 设置持久化（自己的状态文件，不碰 profile 的 patch） ----------

export function readSettings(path = SETTINGS_PATH) {
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8'))
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  } catch {
    return {}
  }
}

export function writeSettings(next, path = SETTINGS_PATH) {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = `${path}.tmp`
  writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
  renameSync(tmp, path)
  return next
}

// ---------- 宿主 ----------

const TOOL_DESCRIPTION = '真实内分泌系统的状态与手动操作。status 看 28 条激素的档位、周期与在体内的药；preview 看会注入的提示词（开关在面板上，默认关）；push 推一条激素（hormone 传 id，delta -80..80，按各自时间常数衰减）；reset 清空所有脉冲；drug 吃药（drug 传 id，16 种常见药映射到一组激素，按各自半衰期代谢：优甲乐挂 7 天、胰岛素 2 小时）；drugClear 清掉所有在体内的物质（含避孕药/紧急避孕药接管与西柚窗口）；conditions 改现实条件（sleep=normal/late/exhausted，stress 0-100，weather=normal/cold，疾病由这套条件推导不随机发作）；disease 手动管理疾病（slug + mode=trigger/cure）；eat 吃东西（17 种食物，西柚会拖住走 CYP3A4 的物质代谢 24 小时）；use 碰成瘾物（11 种，连用七天、断用超 24 小时会戒断）；cycle 看周期（第几天/什么阶段/距下次月经与排卵几天，anovulatory=true 表示避孕药生效、无排卵）；cycleStart 设上次月经开始日期（date，YYYY-MM-DD，不能是未来，设完阶段随真实日期自动跨天推进）；cycleDay 跳到周期第 day 天（自动反推开始日期）；cycleLength 改周期天数（21..45，默认 28）；periodLength 改经期天数（1..10，默认 5）；meals 改三餐时间（数组，0..23 的小时数，默认 7/12/18）。排卵日 = 周期天数 - 14。短效避孕药（ocp）会抑制排卵 28 天：LH 峰消失、雌孕酮曲线拉平。紧急避孕药（ec）管到本轮结束：排卵前吃会把这轮排卵推迟或取消，排卵后吃只剩孕激素作用。数值是 0-100 行为刻度不是医学指标；只影响语气与风格，不参与拒绝、权限与不可逆动作的判定。'

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (c) => {
      size += c.length
      if (size > 64 * 1024) {
        reject(new Error('body too large'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

export function apply(ctx, config = {}) {
  const settingsPath = config.settingsPath || SETTINGS_PATH
  const persisted = readSettings(settingsPath)
  const engine = createEngine(persisted)
  const LANGS = ['ko', 'en', 'zh']
  const flags = {
    injectPrompt: persisted.injectPrompt === true,
    lang: LANGS.includes(persisted.lang) ? persisted.lang : 'ko',
  }

  const save = () => writeSettings({
    startDate: engine.cfg.startDate,
    cycleLength: engine.cfg.cycleLength,
    periodLength: engine.cfg.periodLength,
    meals: engine.cfg.meals,
    pillUntil: engine.getPillUntil(),
    ecUntil: engine.getEcUntil(),
    ecCancelled: engine.isEcCancelled(),
    grapefruitUntil: engine.getGrapefruitUntil(),
    useLog: engine.getUseLog(),
    injectPrompt: flags.injectPrompt,
    lang: flags.lang,
    pulse: engine.pulse,
    taken: engine.getTaken(),
    disease: engine.getDisease(),
    intake: engine.getIntake(),
    conditions: engine.getConditions(),
  }, settingsPath)

  const catView = (list, cat) => list.map((d) => ({
    id: d.id, name: d.name, note: d.note, intro: d.intro, effects: d.effects,
    halfLifeHours: Math.round((d.halfLife / 3600) * 10) / 10,
    special: d.special || null, cat, cyp3a4: d.cyp3a4 === true,
  }))

  const view = (mask = false) => {
    const s = engine.state()
    const preview = renderStatus(s.items, s.cycle, true, s.drugs, flags.lang)
    const promptPreview = renderPrompt(s, flags.lang)
    const items = mask
      ? s.items.map((x) => ({ id: x.id, name: x.name, organ: x.organ, axis: x.axis, kind: x.kind, level: x.level }))
      : s.items
    return {
      ok: true,
      now: Date.now(),
      hour: s.hour,
      items,
      cycle: s.cycle,
      settings: { ...s.settings, injectPrompt: flags.injectPrompt, lang: flags.lang },
      promptPreview,
      drugs: catView(DRUGS, 'drug'),
      foods: catView(FOODS, 'food'),
      addictives: catView(ADDICTIVES, 'addict'),
      activeDrugs: s.drugs,
      withdrawals: s.withdrawals,
      grapefruit: s.grapefruit,
      diseases: s.diseases,
      conditions: s.conditions,
      mealMarks: s.mealMarks,
      intake: s.intake,
      masked: Boolean(mask),
      preview,
      hormones: HORMONES.map((h) => ({ id: h.id, name: h.name, organ: h.organ, axis: h.axis, kind: h.kind })),
    }
  }

  // 面板走的 HTTP 路由：GET 拿完整状态，POST 执行动作（返回完整状态）。
  ctx.inject(['webServer'], (scope) => {
    const handler = async (req, res) => {
      const send = (code, payload) => {
        res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify(payload))
      }
      try {
        if (req.method === 'GET') {
          send(200, view())
          return
        }
        if (req.method !== 'POST') {
          res.writeHead(405)
          res.end()
          return
        }
        const body = JSON.parse((await readBody(req)) || '{}')
        if (body.action === 'settings') {
          if ('injectPrompt' in body) flags.injectPrompt = body.injectPrompt === true
          if (LANGS.includes(body.lang)) flags.lang = body.lang
          writeSettings({ ...readSettings(settingsPath), injectPrompt: flags.injectPrompt, lang: flags.lang }, settingsPath)
          send(200, view())
          return
        }
        let out
        if (body.action === 'push') out = engine.push(body.hormone, body.delta)
        else if (body.action === 'reset') out = engine.reset()
        else if (body.action === 'drug') out = engine.takeDrug(body.drug)
        else if (body.action === 'eat') out = engine.takeSubstance(body.drug, undefined, 'food')
        else if (body.action === 'use') out = engine.takeSubstance(body.drug, undefined, 'addict')
        else if (body.action === 'drugClear') out = engine.clearDrugs()
        else if (body.action === 'conditions') out = engine.setConditions({ sleep: body.sleep, weather: body.weather, stress: body.stress })
        else if (body.action === 'disease') out = body.mode === 'cure' ? engine.cureDisease(body.slug) : engine.triggerDisease(body.slug)
        else if (body.action === 'cycleStart') out = engine.setStartDate(body.date)
        else if (body.action === 'cycleDay') out = engine.setCycleDay(body.day)
        else if (body.action === 'cycleLength') out = engine.setCycleLength(body.value)
        else if (body.action === 'periodLength') out = engine.setPeriodLength(body.value)
        else if (body.action === 'meals') out = engine.setMeals(body.meals)
        else send(400, { ok: false, error: `unknown action: ${body.action}` })
        if (out === undefined) return
        if (!out.ok) {
          send(400, out)
          return
        }
        save()
        send(200, view())
      } catch (err) {
        send(500, { ok: false, error: err && err.message ? err.message : String(err) })
      }
    }
    ctx.effect(() => scope.webServer.register({
      name: 'real-endocrine',
      kind: 'exact',
      path: config.route || ROUTE,
      handler,
    }), 'real-endocrine: route')
  })

  // 提示词注入：段子始终注册，开关在 text 里现算，改设置立即生效、不用重载。
  ctx.inject(['systemPrompt'], (scope) => {
    ctx.effect(() => scope.systemPrompt.section({
      name: 'real-endocrine',
      order: 900,
      text: () => (flags.injectPrompt ? renderPrompt(engine.state(), flags.lang) : ''),
    }), 'real-endocrine: prompt section')
  })

  if (ctx.tools && typeof ctx.tools.register === 'function') {
    ctx.tools.register({
      name: 'real_endocrine',
      description: TOOL_DESCRIPTION,
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['status', 'preview', 'push', 'reset', 'cycle', 'cycleStart', 'cycleDay', 'cycleLength', 'periodLength', 'meals', 'drug', 'eat', 'use', 'drugClear', 'conditions', 'disease'] },
          hormone: { type: 'string', description: '激素 id，如 cortisol、estradiol、insulin（28 条全可推）' },
          delta: { type: 'number', description: '推多少（-80..80）' },
          drug: { type: 'string', description: '物质 id：drug 动作用药 id（16 种）、eat 动作用食物 id（17 种）、use 动作用成瘾物 id（11 种）' },
          slug: { type: 'string', description: '疾病 slug，如 insomnia_disorder、cold' },
          mode: { type: 'string', enum: ['trigger', 'cure'], description: 'trigger=手动发病，cure=手动中断' },
          sleep: { type: 'string', enum: ['normal', 'late', 'exhausted'], description: '作息条件' },
          weather: { type: 'string', enum: ['normal', 'cold'], description: '天气条件' },
          stress: { type: 'number', description: '压力 0-100' },
          date: { type: 'string', description: '上次月经开始日期，YYYY-MM-DD，不能是未来' },
          day: { type: 'number', description: '周期第几天（1..周期天数）' },
          value: { type: 'number', description: 'cycleLength 传 21..45；periodLength 传 1..10' },
          meals: { type: 'array', items: { type: 'number' }, description: '三餐时间，0..23 的小时数数组，如 [7,12,18]' },
        },
        required: ['action'],
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
          properties: { ok: { type: 'boolean' } },
          required: ['ok'],
        },
        render: (_args, value) => [{ type: 'text', text: value.preview || 'ok' }],
      },
      timeoutMs: 10000,
      isConcurrencySafe: true,
      async execute(args = {}) {
        const a = args.action
        let out
        if (a === 'push') {
          out = engine.push(args.hormone, args.delta)
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'reset') {
          engine.reset()
          save()
          return view(true)
        }
        if (a === 'drug') {
          out = engine.takeDrug(args.drug)
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'eat') {
          out = engine.takeSubstance(args.drug, undefined, 'food')
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'use') {
          out = engine.takeSubstance(args.drug, undefined, 'addict')
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'drugClear') {
          engine.clearDrugs()
          save()
          return view(true)
        }
        if (a === 'conditions') {
          out = engine.setConditions({ sleep: args.sleep, weather: args.weather, stress: args.stress })
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'disease') {
          out = args.mode === 'cure' ? engine.cureDisease(args.slug) : engine.triggerDisease(args.slug)
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'cycle') {
          const s = engine.state()
          return { ok: true, cycle: s.cycle, settings: s.settings, activeDrugs: s.drugs, preview: renderStatus(s.items, s.cycle, true, s.drugs, flags.lang) }
        }
        if (a === 'cycleStart') {
          out = engine.setStartDate(args.date)
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'cycleDay') {
          out = engine.setCycleDay(args.day)
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'cycleLength') {
          out = engine.setCycleLength(args.value)
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'periodLength') {
          out = engine.setPeriodLength(args.value)
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'meals') {
          out = engine.setMeals(args.meals)
          if (out.ok) save()
          return out.ok ? { ...out, ...view(true) } : out
        }
        if (a === 'preview') {
          const text = renderPrompt(engine.state(), flags.lang)
          return { ok: true, preview: text, prompt: text }
        }
        if (a === 'status' || !a) return view(true)
        return { ok: false, error: `unknown action: ${a}` }
      },
    })
  }

  // 对外 service：给面板或别的插件直接调用，避免走 HTTP 猜端口。
  const api = {
    version: 1,
    hormoneIds: HORMONES.map((h) => h.id),
    getView: () => view(),
    getState: () => engine.state(),
    push: (id, delta) => engine.push(id, delta),
    reset: () => engine.reset(),
    cycleInfo: () => engine.cycleInfo(),
    setStartDate: (d) => engine.setStartDate(d),
    setCycleDay: (n) => engine.setCycleDay(n),
    setCycleLength: (n) => engine.setCycleLength(n),
    setPeriodLength: (n) => engine.setPeriodLength(n),
    setMeals: (m) => engine.setMeals(m),
  }
  try {
    if (typeof ctx.provide === 'function') ctx.provide('realEndocrine', api)
    else if (typeof ctx.set === 'function') ctx.set('realEndocrine', api)
  } catch {
    // 宿主不支持 provide/set 时降级为只有工具
  }
}
