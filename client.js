window.__ModuleLoader__.load({
  id: 'dsh-real-endocrine',
  factory(require) {
    'use strict'

    var React = require('react')
    var module = { exports: {} }
    var exports = module.exports

    exports.inject = ['slots', 'sidebarRight', 'sidebarRightTabs']

    var API = '/real-endocrine'
    var TAB_ID = '@local/dsh-real-endocrine/panel'
    var TAB_KIND = 'realEndocrine'
    var PHASES = [
      { id: 'menstrual', label: '经期' },
      { id: 'follicular', label: '卵泡' },
      { id: 'ovulation', label: '排卵' },
      { id: 'luteal', label: '黄体' },
    ]
    // 列表按轴分组展示，顺序即面板顺序。
    var GROUPS = [
      ['下丘脑 · 垂体', ['crh', 'acth', 'tsh', 'gh', 'fsh', 'lh', 'prl', 'adh', 'oxytocin']],
      ['甲状腺 · 甲状旁腺', ['t4', 't3', 'pth']],
      ['肾上腺', ['cortisol', 'aldosterone', 'dhea_s', 'epi', 'norepinephrine']],
      ['胰岛', ['insulin', 'glucagon']],
      ['性腺周期', ['estradiol', 'progesterone', 'testosterone']],
      ['其余', ['melatonin', 'leptin', 'adiponectin', 'ghrelin', 'thymosin', 'dopamine']],
    ]

    // ---- 三语字典：界面文案、阶段、分组、器官、轴、激素与物质名字 ----
    // 中文的值跟界面现文一字不差；科普长文与注入文本在宿主侧，这版先不翻。
    var PHASE_LONG = {
      zh: { menstrual: '月经期', follicular: '卵泡期', ovulation: '排卵期', luteal: '黄体期' },
      en: { menstrual: 'Menstrual', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' },
      ko: { menstrual: '생리기', follicular: '난포기', ovulation: '배란기', luteal: '황체기' },
    }
    var PHASE_SHORT = {
      zh: { menstrual: '经期', follicular: '卵泡', ovulation: '排卵', luteal: '黄体' },
      en: { menstrual: 'Period', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal' },
      ko: { menstrual: '생리', follicular: '난포', ovulation: '배란', luteal: '황체' },
    }
    var I18N = {
      zh: {
        app: '真实内分泌', statAbn: '越界激素', statBody: '体内物质', statCycle: '周期', noCycle: '周期未设置',
        cycleCard: '月经周期', unset: '未设置',
        cycleMeta: '第 {d}/{l} 天 · 经期 {p} 天',
        cycleOffHint: '填开始日期后自动推算',
        cycleDist: '距下次月经 {a} 天 · 距排卵 {b} 天 · 排卵日第 {c} 天',
        pillAlert: '避孕药生效中：日历阶段照算，实际无排卵（剩 {n} 天）',
        ecHead: '紧急避孕药：', ecA: '这轮排卵被推迟/取消', ecB: '这轮已经排过，只剩孕激素作用', ecLeft: '（剩 {n} 天）',
        lastPeriod: '上次月经', apply: '应用', cycleWord: '周期', dayPeriod: '天 · 经期', dayUnit: '天',
        periodWord: '经期',
        todayPeriod: '今天=经期第1天', todayOv: '今天=排卵日',
        jumpHint: '点上面的阶段格子直接跳过去；阶段过午夜自己进一格', jumpTo: '点击跳到',
        mealsTitle: '三餐时间', mealsSub: '胰岛素 / 胃饥饿素 / 胰高血糖素跟着走',
        mealsHint: '小时数，逗号分隔，默认 7,12,18；到点自动记「吃过」，说没吃就改成跳过',
        intakeTitle: '今日摄入', intakeNone: '今天还没记', mealRow: '三餐',
        pushTitle: '推拉激素', clearPulse: '清空脉冲',
        pushHint: '脉冲按各自时间常数衰减，肾上腺素几秒、T4 几小时',
        tabDrug: '药', tabFood: '食物', tabAddict: '成瘾物',
        tabDrugL: '药物', tabFoodL: '食物', tabAddictL: '成瘾物',
        inBodyN: '体内 {n} 样', cleanBody: '当前体内干干净净',
        take: '吃', bite: '来一口', seeIntro: '看说明', hideIntro: '收起说明', clearAll: '全部代谢',
        wdHead: '戒断中：', wdItem: '{name}（断 {h} 小时，连用 {s} 天）', wdJoin: '、',
        gfAlert: '西柚生效中：走 CYP3A4 的物质半衰期翻倍（剩 {n} 小时）',
        halfLife: '半衰期', hlLine: '{n} 小时 · {eff}', cypTag: ' · CYP3A4（西柚会拖住）',
        effPill: '抑制排卵 28 天（LH 峰消失、雌孕酮拉平）',
        effEc: '管到本轮结束，排卵前吃才压得住',
        effGf: 'CYP3A4 的物质半衰期 ×2（24 小时）',
        injTitle: '提示词注入', injOn: '开 · 每轮实时注入', injOff: '关 · 只改语气不改规则',
        injBtnOn: '注入：开', injBtnOff: '注入：关',
        injHint: '开后按当前激素与周期改我的说话方式，面板上改完立即生效',
        neuro: ' ·神经', high: '偏高', low: '偏低',
        grp0: '下丘脑 · 垂体', grp1: '甲状腺 · 甲状旁腺', grp2: '肾上腺', grp3: '胰岛', grp4: '性腺周期', grp5: '其余',
        condTitle: '现实条件', condSub: '作息、压力、天气决定哪些病会来',
        sleepWord: '作息', weatherWord: '天气', stressWord: '压力',
        condHint: '条件满足病才起、条件恢复病就好；慢性病只能手动发病',
        sleepN: '正常', sleepL: '晚睡', sleepE: '缺觉', weatherN: '正常', weatherC: '转冷',
        dzTitle: '疾病', dzShowAll: '看全部', dzHideAll: '只看有症状', dzNone: '当前没有病症',
        kindPhys: '生理', kindMent: '心理', condNeed: '需要条件：',
        trigBtn: '发病', cureBtn: '中断', relief: '可缓解：', condStress: '压力≥', effWeak: '直接激素效应弱，靠别的机制起效',
        langName: '中文',
      },
      en: {
        app: 'Real Endocrine', statAbn: 'Out of range', statBody: 'In body', statCycle: 'Cycle', noCycle: 'No cycle',
        cycleCard: 'Menstrual cycle', unset: 'not set',
        cycleMeta: 'Day {d}/{l} · period {p} d',
        cycleOffHint: 'Set a start date to compute',
        cycleDist: 'Next period in {a} d · ovulation in {b} d · ov day {c}',
        pillAlert: 'On the pill: calendar phases still run, no actual ovulation ({n} d left)',
        ecHead: 'Emergency contraception: ', ecA: 'ovulation this cycle postponed/cancelled', ecB: 'already ovulated, only progestin effect left', ecLeft: ' ({n} d left)',
        lastPeriod: 'Last period', apply: 'Apply', cycleWord: 'Cycle', dayPeriod: 'd · period', dayUnit: 'd',
        periodWord: 'Period',
        todayPeriod: 'Today = period day 1', todayOv: 'Today = ovulation day',
        jumpHint: 'Tap a phase above to jump; phases roll over at midnight', jumpTo: 'Jump to ',
        mealsTitle: 'Meal times', mealsSub: 'Insulin / ghrelin / glucagon follow',
        mealsHint: 'Hours, comma-separated, default 7,12,18; meals auto-mark as eaten on time, say you skipped to change it',
        intakeTitle: 'Today intake', intakeNone: 'Nothing logged yet today', mealRow: 'Meals',
        pushTitle: 'Push hormones', clearPulse: 'Clear pulses',
        pushHint: 'Pulses decay at each time constant: epinephrine seconds, T4 hours',
        tabDrug: 'Drug', tabFood: 'Food', tabAddict: 'Addictive',
        tabDrugL: 'Drugs', tabFoodL: 'Foods', tabAddictL: 'Addictives',
        inBodyN: '{n} in body', cleanBody: 'Nothing in the body right now',
        take: 'Take', bite: 'Hit', seeIntro: 'Details', hideIntro: 'Hide', clearAll: 'Clear all',
        wdHead: 'Withdrawal: ', wdItem: '{name} ({h} h off, {s} d use)', wdJoin: ', ',
        gfAlert: 'Grapefruit active: CYP3A4 half-lives doubled ({n} h left)',
        halfLife: 'Half-life', hlLine: '{n} h · {eff}', cypTag: ' · CYP3A4 (grapefruit slows it)',
        effPill: 'Suppresses ovulation 28 d (no LH surge, flat E2/P4)',
        effEc: 'Covers this cycle; only works if taken before ovulation',
        effGf: 'CYP3A4 half-life ×2 (24 h)',
        injTitle: 'Prompt injection', injOn: 'On · live each step', injOff: 'Off · style only, never rules',
        injBtnOn: 'Injection: on', injBtnOff: 'Injection: off',
        injHint: 'When on, I speak per current hormones and cycle; applies immediately',
        neuro: ' ·neuro', high: 'High', low: 'Low',
        grp0: 'Hypothalamus · Pituitary', grp1: 'Thyroid · Parathyroid', grp2: 'Adrenal', grp3: 'Islets', grp4: 'Gonadal cycle', grp5: 'Others',
        condTitle: 'Conditions', condSub: 'sleep, stress and weather decide what comes',
        sleepWord: 'Sleep', weatherWord: 'Weather', stressWord: 'Stress',
        condHint: 'a disease starts only while its conditions hold and recovers when they clear; chronic ones are manual-only',
        sleepN: 'Normal', sleepL: 'Late', sleepE: 'Exhausted', weatherN: 'Normal', weatherC: 'Cold',
        dzTitle: 'Diseases', dzShowAll: 'Show all', dzHideAll: 'Symptomatic only', dzNone: 'No illness right now',
        kindPhys: 'Body', kindMent: 'Mind', condNeed: 'Needs: ',
        trigBtn: 'Trigger', cureBtn: 'Clear', relief: 'Relievable by: ', condStress: 'stress≥', effWeak: 'Weak direct hormone effect; works via other mechanisms',
        langName: 'English',
      },
      ko: {
        app: '실내분비', statAbn: '기준 이탈', statBody: '체내 물질', statCycle: '주기', noCycle: '주기 미설정',
        cycleCard: '생리 주기', unset: '미설정',
        cycleMeta: '{d}/{l}일차 · 생리 {p}일',
        cycleOffHint: '시작일을 입력하면 자동 계산',
        cycleDist: '다음 생리 {a}일 후 · 배란 {b}일 후 · 배란일 {c}일차',
        pillAlert: '피임약 복용 중: 달력 단계는 그대로, 실제 배란 없음 ({n}일 남음)',
        ecHead: '응급 피임약: ', ecA: '이번 주기 배란 지연/취소', ecB: '이미 배란됨, 프로게스틴 효과만', ecLeft: ' ({n}일 남음)',
        lastPeriod: '마지막 생리', apply: '적용', cycleWord: '주기', dayPeriod: '일 · 생리', dayUnit: '일',
        periodWord: '생리',
        todayPeriod: '오늘 = 생리 1일차', todayOv: '오늘 = 배란일',
        jumpHint: '위 단계를 탭하면 바로 이동, 자정이 지나면 자동 진행', jumpTo: '이동: ',
        mealsTitle: '식사 시간', mealsSub: '인슐린 · 그렐린 · 글루카곤이 따라 움직임',
        mealsHint: '시간, 쉼표 구분, 기본 7,12,18; 시간이 되면 자동으로 먹음 표시, 안 먹었다고 하면 건너뜀으로',
        intakeTitle: '오늘 섭취', intakeNone: '오늘 아직 기록 없음', mealRow: '식사',
        pushTitle: '호르몬 밀기', clearPulse: '펄스 초기화',
        pushHint: '펄스는 각 시간상수로 감쇠: 에피네프린은 초 단위, T4는 시간 단위',
        tabDrug: '약', tabFood: '음식', tabAddict: '중독물',
        tabDrugL: '약물', tabFoodL: '음식', tabAddictL: '중독물',
        inBodyN: '체내 {n}종', cleanBody: '몸속 깨끗함',
        take: '먹기', bite: '한 모금', seeIntro: '설명', hideIntro: '숨기기', clearAll: '전체 대사',
        wdHead: '금단: ', wdItem: '{name} ({h}시간 끊음, {s}일 사용)', wdJoin: ', ',
        gfAlert: '자몽 효과 중: CYP3A4 반감기 2배 ({n}시간 남음)',
        halfLife: '반감기', hlLine: '{n}시간 · {eff}', cypTag: ' · CYP3A4 (자몽이 느림)',
        effPill: '배란 억제 28일 (LH 피크 없음, E2/P4 평탄)',
        effEc: '이번 주기까지, 배란 전에 먹어야 효과',
        effGf: 'CYP3A4 반감기 ×2 (24시간)',
        injTitle: '프롬프트 주입', injOn: '켜짐 · 매 스텝 실시간', injOff: '꺼짐 · 어조만, 규칙 무관',
        injBtnOn: '주입: 켜짐', injBtnOff: '주입: 꺼짐',
        injHint: '켜면 현재 호르몬과 주기에 따라 말투가 바뀌고 즉시 적용됨',
        neuro: ' ·신경', high: '높음', low: '낮음',
        grp0: '시상하부 · 뇌하수체', grp1: '갑상선 · 부갑상선', grp2: '부신', grp3: '췌장', grp4: '생리 주기', grp5: '기타',
        condTitle: '현실 조건', condSub: '수면·스트레스·날씨가 어떤 병이 올지 결정',
        sleepWord: '수면', weatherWord: '날씨', stressWord: '스트레스',
        condHint: '조건이 충족되면 병이 시작되고 조건이 사라지면 회복; 만성병은 수동 발병만',
        sleepN: '정상', sleepL: '늦은잠', sleepE: '수면부족', weatherN: '정상', weatherC: '쌀쌀',
        dzTitle: '질병', dzShowAll: '전체 보기', dzHideAll: '증상만', dzNone: '지금은 증상 없음',
        kindPhys: '신체', kindMent: '심리', condNeed: '조건: ',
        trigBtn: '발병', cureBtn: '중단', relief: '완화: ', condStress: '스트레스≥', effWeak: '직접 호르몬 효과 약함, 다른 기전으로 작용',
        langName: '한국어',
      },
    }

    var NAME_EN = {
      crh: 'CRH', acth: 'ACTH', tsh: 'TSH', gh: 'Growth hormone', fsh: 'FSH', lh: 'LH', prl: 'Prolactin', adh: 'ADH', oxytocin: 'Oxytocin',
      t4: 'T4', t3: 'T3', pth: 'PTH', cortisol: 'Cortisol', aldosterone: 'Aldosterone', dhea_s: 'DHEA-S', epi: 'Epinephrine', norepinephrine: 'Norepinephrine',
      insulin: 'Insulin', glucagon: 'Glucagon', estradiol: 'Estradiol', progesterone: 'Progesterone', testosterone: 'Testosterone',
      melatonin: 'Melatonin', leptin: 'Leptin', adiponectin: 'Adiponectin', ghrelin: 'Ghrelin', thymosin: 'Thymosin', dopamine: 'Dopamine',
      melatonin_p: 'Melatonin pill', glucose: 'Glucose tablet', propranolol: 'Propranolol', levothyroxine: 'Levothyroxine', methimazole: 'Methimazole',
      prednisone: 'Prednisone', metformin: 'Metformin', insulin_i: 'Insulin injection', ocp: 'Combined oral pill', 'calcium-vd': 'Calcium + vitamin D',
      progesterone_c: 'Progesterone capsule', estradiol_e: 'Estradiol patch/tablet', ibuprofen: 'Ibuprofen', ors: 'Oral rehydration salts', zolpidem: 'Zolpidem',
      sweets: 'High sugar (cake/milk tea)', 'refined-carb': 'Refined carbs (rice/noodles)', 'protein-meal': 'High protein (chicken/beef)',
      'fatty-meal': 'High fat (hotpot/bbq)', fried: 'Fried trio (chicken/fries/chips)', salty: 'Salty meal', 'skip-meal': 'Skipped meal',
      water: 'Big glass of water', soy: 'Soy (phytoestrogen)', spicy: 'Spicy food', 'mint-tea': 'Mint tea', licorice: 'Licorice',
      milk: 'Milk (whey)', 'dark-chocolate': 'Dark chocolate 70%+', 'fish-oil': 'Fish oil', ginseng: 'American ginseng', grapefruit: 'Grapefruit',
      coffee: 'Coffee (americano)', tea: 'Strong green tea', energy: 'Energy drink', alcohol: 'Alcohol (beer)', nicotine: 'Cigarette (nicotine)',
      marijuana: 'Cannabis (THC)', cocaine: 'Cocaine', benzo: 'Benzodiazepine', methylphenidate: 'Methylphenidate', meth: 'Methamphetamine',
      opioid: 'Opioid painkiller',
    }

    var NAME_KO = {
      crh: 'CRH', acth: 'ACTH', tsh: 'TSH', gh: '성장호르몬', fsh: 'FSH', lh: 'LH', prl: '프로락틴', adh: 'ADH', oxytocin: '옥시토신',
      t4: 'T4', t3: 'T3', pth: 'PTH', cortisol: '코르티솔', aldosterone: '알도스테론', dhea_s: 'DHEA-S', epi: '에피네프린', norepinephrine: '노르에피네프린',
      insulin: '인슐린', glucagon: '글루카곤', estradiol: '에스트라디올', progesterone: '프로게스테론', testosterone: '테스토스테론',
      melatonin: '멜라토닌', leptin: '렙틴', adiponectin: '아디포넥틴', ghrelin: '그렐린', thymosin: '티모신', dopamine: '도파민',
      melatonin_p: '멜라토닌 정제', glucose: '포도당 정제', propranolol: '프로프라놀롤', levothyroxine: '레보티록신', methimazole: '메티마졸',
      prednisone: '프레드니손', metformin: '메트포르민', insulin_i: '인슐린 주사', ocp: '복합 경구 피임약', 'calcium-vd': '칼슘+비타민D',
      progesterone_c: '프로게스테론 캡슐', estradiol_e: '에스트라디올 패치/정제', ibuprofen: '이부프로펜', ors: '경구 수액', zolpidem: '졸피뎀',
      sweets: '고당(케이크/밀크티)', 'refined-carb': '정제 탄수화물(밥/면)', 'protein-meal': '고단백(닭고기/소고기)',
      'fatty-meal': '고지방(핫팟/바베큐)', fried: '튀김 세트(치킨/감자튀김/칩)', salty: '짠 음식', 'skip-meal': '식사 건너뜀',
      water: '물 한 잔', soy: '콩류(식물에스트로겐)', spicy: '매운 음식', 'mint-tea': '민트 티', licorice: '감초',
      milk: '우유(유청)', 'dark-chocolate': '다크초콜릿 70%+', 'fish-oil': '오메가3', ginseng: '양삼', grapefruit: '자몽',
      coffee: '커피(아메리카노)', tea: '진한 녹차', energy: '에너지 드링크', alcohol: '알코올(맥주)', nicotine: '담배(니코틴)',
      marijuana: '대마(THC)', cocaine: '코카인', benzo: '벤조디아제핀', methylphenidate: '메틸페니디드', meth: '필로폰',
      opioid: '아편류 진통제',
    }

    var ORGAN_EN = {
      '下丘脑': 'Hypothalamus', '垂体前叶': 'Anterior pituitary', '垂体后叶': 'Posterior pituitary', '甲状腺': 'Thyroid',
      '甲状旁腺': 'Parathyroid', '肾上腺皮质': 'Adrenal cortex', '肾上腺髓质': 'Adrenal medulla', '胰岛': 'Islets',
      '卵巢': 'Ovary', '卵巢/肾上腺': 'Ovary/adrenal', '松果体': 'Pineal', '脂肪组织': 'Adipose', '胃': 'Stomach',
      '胸腺': 'Thymus', '中脑·纹状体': 'Midbrain·striatum',
    }
    var ORGAN_KO = {
      '下丘脑': '시상하부', '垂体前叶': '뇌하수체 전엽', '垂体后叶': '뇌하수체 후엽', '甲状腺': '갑상선',
      '甲状旁腺': '부갑상선', '肾上腺皮质': '부신 피질', '肾上腺髓质': '부신 수질', '胰岛': '췌장',
      '卵巢': '난소', '卵巢/肾上腺': '난소/부신', '松果体': '송과체', '脂肪组织': '지방조직', '胃': '위',
      '胸腺': '흉선', '中脑·纹状体': '중뇌·선조체',
    }
    var AXIS_EN = {
      '垂体': 'Pituitary', '肾上腺皮质': 'Adrenal cortex', '肾上腺髓质': 'Adrenal medulla', '胰岛': 'Islet',
      '钙磷': 'Calcium', '松果体': 'Pineal', '脂肪因子': 'Adipokine', '胃肠': 'Gut', '免疫': 'Immune', '神经': 'Neuro',
    }
    var AXIS_KO = {
      '垂体': '뇌하수체', '肾上腺皮质': '부신 피질', '肾上腺髓质': '부신 수질', '胰岛': '췌장',
      '钙磷': '칼슘', '松果体': '송과체', '脂肪因子': '지방인자', '胃肠': '장', '免疫': '면역', '神经': '신경',
    }

    // 药和激素有四个同 id 的（褪黑素/胰岛素/孕酮/雌二醇），按用途分家。
    var SUB_CLASH_EN = {
      melatonin: 'Melatonin pill', insulin: 'Insulin injection',
      progesterone: 'Progesterone capsule', estradiol: 'Estradiol patch/tablet',
    }
    var SUB_CLASH_KO = {
      melatonin: '멜라토닌 정제', insulin: '인슐린 주사',
      progesterone: '프로게스테론 캡슐', estradiol: '에스트라디올 패치/정제',
    }
    var DZ_NAME_EN = {
      hyperthyroidism: 'Hyperthyroidism', hypothyroidism: 'Hypothyroidism', anemia: 'Anemia',
      gout: 'Gout', kidney_stone: 'Kidney stone', migraine: 'Migraine', gerd: 'GERD',
      ibs: 'IBS', hypertension: 'Hypertension', hypoglycemia: 'Hypoglycemia',
      pms: 'PMS', dysmenorrhea: 'Dysmenorrhea', pcos: 'PCOS', cold: 'Common cold',
      depressive: 'Depression', anxiety: 'Anxiety disorder', panic: 'Panic attack', ocd: 'OCD',
      insomnia_disorder: 'Insomnia disorder', bipolar_depressed: 'Bipolar depression', bipolar_manic: 'Bipolar mania',
      ptsd: 'PTSD', anorexia: 'Anorexia', bulimia: 'Bulimia',
    }
    var DZ_NAME_KO = {
      hyperthyroidism: '갑상선기능항진증', hypothyroidism: '갑상선기능저하증', anemia: '빈혈',
      gout: '통풍', kidney_stone: '신장결석', migraine: '편두통', gerd: '위식도역류질환',
      ibs: '과민성장증후군', hypertension: '고혈압', hypoglycemia: '저혈당',
      pms: '월경전증후군', dysmenorrhea: '생리통', pcos: '다낭성난소증후군', cold: '감기',
      depressive: '우울 삽화', anxiety: '불안', panic: '공황발작', ocd: '강박장애',
      insomnia_disorder: '불면증', bipolar_depressed: '쌍극성 우울', bipolar_manic: '쌍극성 조증',
      ptsd: '외상후스트레스장애', anorexia: '거식증', bulimia: '폭식증',
    }
    function dzName(d, lg) {
      if (lg === 'en') return DZ_NAME_EN[d.slug] || d.name
      if (lg === 'ko') return DZ_NAME_KO[d.slug] || d.name
      return d.name
    }
    // 物质字典统一走这个键：撞名的加后缀，其余原 id。
    function sid(id) {
      return (id === 'melatonin' || id === 'insulin' || id === 'progesterone' || id === 'estradiol') ? id + '_s' : id
    }
    var LVL_EN = { '偏高': 'High', '偏低': 'Low', '正常': 'Normal' }
    var LVL_KO = { '偏高': '높음', '偏低': '낮음', '正常': '정상' }
    // ---- 物质简介（英、韩），键走 sid() ----
    var SINTRO_EN = {
      melatonin_s: 'Exogenous melatonin, fills in the "it\'s dark now" signal; acts in about 30 minutes and clears within an hour. Adds the signal only - it does not fix the cause of insomnia.',
      glucose: 'Sugar goes straight into the blood, insulin surges to collect it and ghrelin is pressed down at the same time - the body reads it as "energy arriving".',
      propranolol: 'Beta blocker: epinephrine is still there but the receptors are blocked, so the racing heart and tremor settle. Recorded here as blocked effect, not as less hormone.',
      levothyroxine: 'Replacement therapy for hypothyroidism, supplying the T4 the body lacks. Half-life about 7 days, so one tablet lingers for days - take it at the same time daily.',
      methimazole: 'Blocks thyroid hormone synthesis, the standard drug for hyperthyroidism. The hormone pool turns over in days, so the effect is counted in days.',
      prednisone: 'Glucocorticoid, anti-inflammatory and anti-allergy. Once exogenous cortisol enters, the body presses down its own HPA axis and ACTH falls - never stop it suddenly.',
      metformin: 'First-line type 2 diabetes drug: improves insulin sensitivity and holds back liver sugar output, so both insulin and glucagon trend down.',
      insulin_s: 'Injects insulin straight into the blood to force sugar down; the body counter-regulates at once - glucagon and epinephrine rush up. That reflex is why overdosing causes tremor and cold sweat.',
      ocp: 'Exogenous estrogen and progestin hold down ovulation: the LH surge disappears and ovarian E2/P4 are flattened. Take it daily for 28 days to cover a cycle; a bleed follows when you stop.',
      ec: 'Levonorgestrel is a potent progestin - recorded on the progesterone line as progestin effect (not a real rise in progesterone). The real job is postponing or cancelling this cycle\'s ovulation; the earlier the better, and it has little effect after ovulation.',
      'calcium-vd': 'Once calcium is plentiful and vitamin D is in, the parathyroid releases less PTH - the cleanest negative feedback there is. Only stable with long-term use; a single dose lasts hours.',
      progesterone_s: 'Progesterone top-up: oral capsules metabolize within hours, so clinically one to two doses a day hold it up; it lifts basal temperature a bit more and makes you sleepier.',
      estradiol_s: 'Hormone replacement therapy, restoring the estradiol lost around menopause. Hot flashes, bone and mood all benefit; a patch releases continuously, dosed per day.',
      ibuprofen: 'With prostaglandins suppressed, water is harder to excrete and ADH action is amplified - mild sodium and water retention. Small effect, gone in hours.',
      ors: 'Water and electrolytes go in, plasma osmolality drops, ADH release is reined in and urine output returns - rehydrating itself suppresses ADH.',
      zolpidem: 'Z-drug that puts you to sleep but suppresses deep sleep; the growth hormone first peak lives in deep sleep, so it gets smaller, with grogginess the next day.',
      sweets: 'Sugar straight to the blood: insulin surges to clear it and glucagon is pressed down. Metabolized in about ninety minutes, then rebound hunger may follow.',
      'refined-carb': 'A slower glucose flood than sugar - insulin rises without the same spike, glucagon mildly suppressed.',
      'protein-meal': 'Protein pushes both insulin and glucagon: amino acids need insulin to enter cells while the liver is told "fuel is here, hold the sugar".',
      'fatty-meal': 'Fat empties slowly, so ghrelin is suppressed longer, leptin nudges up after the meal and insulin follows only lightly.',
      fried: 'Oil, salt and refined carbs in one go: carbs push insulin and suppress glucagon, salt suppresses aldosterone, energy density lifts leptin too.',
      salty: 'With sodium up, renin is suppressed and aldosterone follows; plasma osmolality rises so ADH is released - thirsty, low urine. The body is busy balancing sodium.',
      'skip-meal': 'The stomach releases ghrelin on schedule, and with no food it climbs higher; insulin has no carb stimulus and fasting levels fall.',
      water: 'Plasma is diluted and osmolality drops, ADH release is held back and urine output returns. Drinking too fast can also dilute electrolytes.',
      soy: 'Isoflavones are phytoestrogens, structurally like estradiol but far weaker. One glass does nothing noticeable - only heavy long-term intake shows on a lab panel.',
      spicy: 'Spiciness is pain the body reads as mild stress: sympathetic drive lifts epinephrine and cortisol follows slightly. Sweating and flushing are by-products.',
      'mint-tea': 'Mint tea lowering androgens has real clinical trials behind it, in PCOS cohorts. Small effect per cup; becomes clear after several days of drinking it like water.',
      licorice: 'Glycyrrhizin blocks cortisol breakdown, so cortisol rises; it also causes a mineralocorticoid-like effect - blood pressure up, potassium down - while your own aldosterone is suppressed. Too much genuinely causes harm.',
      milk: 'Milk, especially whey, does raise insulin - the glycemic index is not low. Same line as a protein meal, but the lactose brings it on faster.',
      'dark-chocolate': 'Cocoa polyphenols have some evidence for lowering cortisol and easing stress response, but the effect is small - a light option. High-sugar versions just become the high-sugar entry.',
      'fish-oil': 'Omega-3 has a very weak acute hormonal effect; long-term it lowers baseline inflammation. Two capsules once barely register.',
      ginseng: 'An adaptogen; some studies show it blunts cortisol a bit and eases fatigue, but evidence is mixed and it varies by person. Light tier.',
      grapefruit: 'Grapefruit inhibits intestinal CYP3A4: for the next 24 hours, substances metabolized through that route have doubled half-lives - effectively double the dose. It moves no hormones itself, only metabolism.',
      coffee: 'Caffeine blocks adenosine receptors, so the "sleepy" signal is held off; it also mildly drives cortisol and epinephrine - which is why a 2 p.m. cup is still in you at night.',
      tea: 'Caffeine plus theophylline, gentler lift than coffee, same path in quantity; theanine keeps it from feeling as jumpy.',
      energy: 'Caffeine plus a lot of sugar: the adrenal side gets lit up and the pancreas gets hit by the sugar at once. Heavier on both fronts than coffee alone.',
      alcohol: 'Alcohol suppresses ADH so urine output rises - that part is the hard evidence. Small amounts acutely raise cortisol; the deeper damage is at night: deep sleep is cut and the growth hormone first peak shrinks.',
      nicotine: 'Nicotine lights up the sympathetic chain within seconds, epinephrine and norepinephrine surging with cortisol trailing slightly; half-life about two hours, so the next one comes soon.',
      marijuana: 'THC pushes prolactin up (documented acutely), and once the endocannabinoid system opens the appetite gate, ghrelin rises with it - the notorious munchies. Heart rate is somewhat faster too.',
      cocaine: 'Blocks reuptake of dopamine and norepinephrine, so the sympathetic system detonates: catecholamines spike, cortisol follows, and trapped dopamine drives prolactin up. Metabolized within an hour, and the crash is just as steep.',
      benzo: 'GABA receptors held down, central tone relaxes and CRH is suppressed with ACTH and cortisol falling; it also drives growth hormone release and deep sleep. HPA rebounds once the drug wears off.',
      methylphenidate: 'Blocks dopamine and norepinephrine reuptake, lifting focus and drive with mild sympathetic activation; faster heart rate and poor appetite are common side effects.',
      meth: 'The extreme tier of stimulants: dopamine and adrenals detonate at once with cortisol surging behind; slow onset, slow offset, mortgaging the reward system for weeks ahead.',
      opioid: 'Opioid receptors once activated hold the HPA axis down - ACTH and cortisol both fall while prolactin rises; chronic use also suppresses GnRH, dropping LH and testosterone together. That is opioid-induced hypogonadism.',
    }
    var SINTRO_KO = {
      melatonin_s: '외인성 멜라토닌으로 "해가 졌다" 신호를 직접 보충합니다. 약 30분에 작용하고 한 시간 안에 대사됩니다. 신호만 보충할 뿐 불면의 원인을 해결하지는 않습니다.',
      glucose: '당이 바로 혈액으로 들어가 인슐린이 치솟아 회수하고 그렐린은 동시에 눌립니다 - 몸이 "에너지가 들어온다"로 읽습니다.',
      propranolol: '베타 차단제: 에피네프린은 여전히 있지만 수용체가 막혀 두근거림과 떨림이 가라앉습니다. 여기서는 호르몬이 줄어든 게 아니라 작용이 막힌 것으로 기록합니다.',
      levothyroxine: '갑상선기능저하증의 대체 요법으로 부족한 T4를 보충합니다. 반감기 약 7일이라 한 알이 며칠 갑니다 - 매일 같은 시간에 복용.',
      methimazole: '갑상선 호르몬 합성을 막아 갑상선기능항진증의 표준 약입니다. 호르몬 풀이 며칠에 걸쳐 대사되므로 효과는 일 단위로 계산됩니다.',
      prednisone: '글루코코르티코이드로 항염·항알레르기. 외인성 코르티솔이 들어오면 몸이 자기 HPA 축을 눌러 ACTH가 떨어집니다 - 갑작스럽게 끊지 마세요.',
      metformin: '2형 당뇨병 1차 약제: 인슐린 감수성을 높이고 간의 당 출력을 억제해 인슐린과 글루카곤이 함께 내려갑니다.',
      insulin_s: '인슐린을 혈액에 직접 넣어 혈당을 억지로 낮추면 몸이 즉시 반조절 - 글루카곤과 에피네프린이 치솟습니다. 과다 시 떨림과 식은땀이 나는 건 이 반사입니다.',
      ocp: '외인성 에스트로겐과 프로게스틴이 배란을 억제: LH 피크가 사라지고 난소의 E2/P4가 평탄해집니다. 28일 복용으로 한 주기를 커버하고 중단하면 출혈이 따릅니다.',
      ec: '레보노르게스트렐은 강력한 프로게스틴으로 프로게스테론 줄에 프로게스틴 작용으로 기록됩니다(프로게스테론 자체가 늘어나는 게 아님). 진짜 역할은 이번 주기 배란의 지연·취소로, 빨리 먹을수록 좋고 배란 후에는 효과가 거의 없습니다.',
      'calcium-vd': '칼슘이 충분하고 비타민 D가 채워지면 부갑상선은 PTH를 덜 방출합니다 - 가장 깔끔한 음성 피드백. 장기 복용해야 안정되고 한 번 복용은 몇 시간뿐입니다.',
      progesterone_s: '프로게스테론 보충: 경구 캡슐은 몇 시간이면 대사되므로 임상에서는 하루 1-2회 복용으로 유지합니다. 기초체온을 조금 더 올리고 졸림이 옵니다.',
      estradiol_s: '갱년기에 떨어진 에스트라디올을 보충하는 호르몬 대체 요법. 안면홍조·골밀도·기분이 모두 개선되며 패치는 지속 방출로 하루 단위 투여합니다.',
      ibuprofen: '프로스타글란딘이 억제되면 수분 배설이 어려워지고 ADH 작용이 증폭되어 경미한 나트륨·수분 저류가 생깁니다. 효과는 작고 몇 시간에 사라집니다.',
      ors: '수분과 전해질이 채워지면 혈장 삼투압이 내려가 ADH 방출이 억제되고 소변량이 회복됩니다 - 보수분 자체가 ADH를 낮춥니다.',
      zolpidem: 'Z계 수면제로 잠은 들지만 깊은 수면을 억제합니다. 성장호르몬 첫 피크가 깊은 수면에 있어 작아지며 다음 날 잔류 졸림이 남습니다.',
      sweets: '당이 바로 혈액으로: 인슐린이 치솟아 회수하고 글루카곤이 눌립니다. 약 90분에 대사되고 이후 반동 허기가 올 수 있습니다.',
      'refined-carb': '당보다 완만한 포도당 홍수 - 인슐린은 덜 급하게 오르고 글루카곤은 약하게 눌립니다.',
      'protein-meal': '단백질은 인슐린과 글루카곤을 동시에 밀어올립니다: 아미노산이 세포에 들어가려면 인슐린이 필요하고 간에는 "연료가 오니 당을 붙들라"는 신호가 갑니다.',
      'fatty-meal': '지방은 위에서 오래 비워져 그렐린이 더 길게 억제되고 식후 렙틴이 약간 오르며 인슐린은 가볍게만 움직입니다.',
      fried: '기름·짠맛·정제탄수가 한 번에: 탄수는 인슐린을 밀고 글루카곤을 눌리며 소금은 알도스테론을 억제하고 열량 밀도가 렙틴도 끌어올립니다.',
      salty: '나트륨이 많으면 레닌이 억제되고 알도스테론이 따라 내려갑니다. 혈장 삼투압이 올라 ADH가 방출되어 갈증과 소변 감소가 생깁니다.',
      'skip-meal': '위는 예정대로 그렐린을 내보내고 음식이 없으면 더 올라갑니다. 인슐린은 탄수화물 자극이 없어 공복 수준이 내려갑니다.',
      water: '혈장이 희석되고 삼투압이 내려가 ADH 방출이 억제되어 소변량이 회복됩니다. 너무 급하게 마시면 전해질이 희석될 수도 있습니다.',
      soy: '이소플라본은 식물성 에스트로겐으로 에스트라디올과 구조가 비슷하지만 훨씬 약합니다. 한 잔은 체감이 없고 대량 장기 섭취만 검사 수치에 나타납니다.',
      spicy: '매운맛은 통증이며 몸은 가벼운 스트레스로 읽습니다: 교감이 흥분해 에피네프린이 오르고 코르티솔이 약하게 따라옵니다. 땀과 홍조는 부산물입니다.',
      'mint-tea': '박하차의 안드로겐 감소에는 다낭난소증후군 코호트의 실제 임상시험이 있습니다. 한 잔 효과는 작고 물처럼 며칠 마셔야 뚜렷합니다.',
      licorice: '감초 성분이 코르티솔 분해를 막아 코르티솔이 올라가고, 동시에 무기질코르티코이드 유사 작용으로 혈압이 오르고 칼륨이 빠지며 자기 알도스테론은 억제됩니다. 과다하면 정말 해롭습니다.',
      milk: '우유, 특히 유청은 인슐린을 올립니다 - 혈당지수가 낮지 않습니다. 고단백 식사와 같은 경로지만 유당이 더 빨리 만듭니다.',
      'dark-chocolate': '카카오 폴리페놀이 코르티솔을 낮추고 스트레스 반응을 완화한다는 일부 근거가 있으나 효과는 작습니다. 당류가 많은 것은 고당 항목이 됩니다.',
      'fish-oil': '오메가3의 급성 호르몬 효과는 매우 약하고 장기적으로 기저 염증을 낮춥니다. 한 번 두 캡슐은 거의 체감되지 않습니다.',
      ginseng: '적응원으로 일부 연구에서 코르티솔을 약간 억제하고 피로를 줄인다고 하나 근거는 엇갈리고 개인차가 큽니다. 가벼운 등급.',
      grapefruit: '자몽은 장의 CYP3A4를 억제해 24시간 동안 그 경로로 대사되는 물질의 반감기가 2배 - 사실상 용량 2배입니다. 호르몬 자체는 건드리지 않고 대사만 늦춥니다.',
      coffee: '카페인이 아데노신 수용체를 막아 "졸리다" 신호를 차단하고 코르티솔과 에피네프린을 약하게 밀어올립니다 - 오후 2시 커피가 밤까지 남는 이유입니다.',
      tea: '카페인에 테오필린이 더해져 커피보다 부드럽고 다량이면 같은 경로입니다. 테아닌이 심한 떨림을 줄여줍니다.',
      energy: '카페인에 다량의 당: 부신 쪽이 점화되고 췌장 쪽은 당에 맞습니다. 커피보다 양쪽 다 무겁습니다.',
      alcohol: '알코올은 ADH를 억제해 소변량이 늘어납니다 - 가장 확실한 부분. 소량은 급성으로 코르티솔을 올리고 더 깊은 손상은 밤에: 깊은 수면이 잘리고 성장호르몬 첫 피크가 줄어듭니다.',
      nicotine: '니코틴은 수 초 만에 교감 사슬을 점화해 에피네프린·노르에피네프린이 치솟고 코르티솔이 약하게 따라옵니다. 반감기 약 2시간이라 다음 대가 금방 옵니다.',
      marijuana: 'THC는 프로락틴을 올리고(급성 상승 보고 있음), 내인성 카나비노이드계가 식욕 게이트를 열면 그렐린이 따라 올라갑니다 - 유명한 먹짱. 심박도 다소 빨라집니다.',
      cocaine: '도파민과 노르에피네프린의 재흡수를 막아 교감계가 폭발: 카테콜아민이 급등하고 코르티솔이 따라오며 갇힌 도파민이 프로락틴을 올립니다. 한 시간 안에 대사되고 낙폭도 마찬가지로 급합니다.',
      benzo: 'GABA 수용체가 눌려 중추 긴장이 풀리고 CRH와 함께 ACTH·코르티솔이 떨어집니다. 성장호르몬 분비와 깊은 수면도 늘어납니다. 약효가 빠지면 HPA 축이 반동합니다.',
      methylphenidate: '도파민·노르에피네프린 재흡수를 막아 집중과 추진력을 올리고 교감이 약하게 흥분합니다. 심박 증가와 식욕 저하가 흔한 부작용입니다.',
      meth: '흥분제의 극단 등급: 도파민과 부신계가 동시에 폭발하고 코르티솔이 뒤따릅니다. 작용과 해제가 모두 느리고 이후 몇 주간 보상계를 담보로 잡습니다.',
      opioid: '아편 수용체가 활성화되면 HPA 축을 눌러 ACTH·코르티솔이 함께 떨어지고 프로락틴이 올라갑니다. 만성 사용은 GnRH도 억제해 LH와 테스토스테론을 함께 떨어뜨립니다 - 아편성 성선기능저하입니다.',
    }

    // ---- 激素简介 / 偏高 / 偏低（英、韩）----
    var HINT_EN = {
      crh: 'CRH: first step of the stress chain; tells the pituitary to release ACTH. Pulsatile, most active from night into dawn; staying high drags the whole HPA axis with it.',
      acth: 'ACTH: from the anterior pituitary, drives the adrenal cortex to make cortisol. Pulses at night and clusters at dawn, so the cortisol morning peak follows it.',
      tsh: 'TSH: the pituitary ordering the thyroid to make T4/T3. Peaks from 22:00 to 03:00 and bottoms out in the afternoon; the whole curve lifts in hypothyroidism.',
      gh: 'Growth hormone: released in pulses during deep sleep, largest peak 1-2 h after falling asleep. Repairs tissue and distributes fat; exercise and fasting also trigger small peaks.',
      fsh: 'FSH: recruits a batch of follicles at the start of the period, small co-surge with LH before ovulation, pushed to its floor by progesterone in the luteal phase.',
      lh: 'LH: a sudden large surge 24-36 h before ovulation; that surge is the trigger for ovulation. Flat and low the rest of the time.',
      prl: 'Prolactin: highest during sleep, lowest by day, drives lactation; also rises briefly after meals and stress. High levels suppress the gonadotropins.',
      adh: 'Antidiuretic hormone: makes the kidneys reabsorb water. Rises at night and falls by day, so morning urine is most concentrated; released in volume when dehydrated or bleeding.',
      oxytocin: 'Oxytocin: released in bulk during labor and breastfeeding; hugging and other close contact also drive pulsatile release. No clear circadian rhythm.',
      t4: 'Thyroxine: the thyroid\'s main product, half-life about 7 days, very steady across the day with only small TSH-driven wobble. Sets whole-body metabolic rate.',
      t3: 'Triiodothyronine: the active form, made by deiodinating T4. Slightly higher in the morning and directly sets cell metabolism; rises first in hyperthyroidism.',
      pth: 'Parathyroid hormone: released when blood calcium drops, pulls calcium out of bone into blood. Minimal circadian variation; follows calcium and vitamin D instead.',
      cortisol: 'Cortisol: starts climbing 3-4 a.m., tops out 6-8 a.m., then falls all day to its floor at midnight. Raises blood sugar and dampens inflammation; chronically high damages metabolism.',
      aldosterone: 'Aldosterone: run by the renin-angiotensin system, peaks early morning; holds sodium, drops potassium and sets blood pressure, and rises briefly when you stand up.',
      dhea_s: 'DHEA-S: a weak androgen from the adrenal cortex, follows ACTH and peaks in the morning; a reservoir for sex hormones and declines with age.',
      epi: 'Epinephrine: the adrenal medulla fires within seconds of sympathetic activation, lifting heart rate, blood pressure and blood sugar together; half-life is only minutes.',
      norepinephrine: 'Norepinephrine: the main sympathetic transmitter, maintains alertness and blood pressure; rises early and stays high by day, surges with epinephrine under stress.',
      insulin: 'Insulin: released by beta cells after meals, the only hormone that lowers blood sugar; surges about 1 h after eating, back down in 3-4 h, lowest when fasting overnight.',
      glucagon: 'Glucagon: from alpha cells, the blood-sugar-raiser; rises before meals and is pressed down by carbohydrate intake. Runs opposite to insulin.',
      estradiol: 'Estradiol: from follicles and corpus luteum. Lowest just after the period, one big surge before ovulation, a second shorter peak in the luteal phase, falls back before bleeding.',
      progesterone: 'Progesterone: made by the corpus luteum after ovulation, peaks mid-luteal, drops sharply before the period. Also raises basal body temperature by 0.3-0.5 C.',
      testosterone: 'Testosterone: made in women too (ovary plus adrenal), slightly higher around ovulation and highest in the morning; drives libido, muscle and drive.',
      melatonin: 'Melatonin: turns on after dark, peaks 2-4 a.m., is shut off by morning light. The clock\'s time signal, so stray light at night scrambles it.',
      leptin: 'Leptin: the adipose satiety signal, highest at night and lower by day. Chronically high suggests leptin resistance.',
      adiponectin: 'Adiponectin: an insulin-sensitizing adipokine, fairly steady with a small nocturnal rise; higher is healthier.',
      ghrelin: 'Ghrelin: the stomach\'s "I\'m hungry" signal, surges 1-2 h before each meal and is pressed down after eating, plus a nocturnal floor surge.',
      thymosin: 'Thymosin: thymic hormone that matures T cells; falls year by year as the thymus shrinks after puberty, minimal daily variation.',
      dopamine: 'Dopamine: not a gland hormone but a neurotransmitter, drives motivation and what counts as salient. Shown here as a behavior scale of its own.',
    }
    var HHIGH_EN = {
      crh: 'Chronic elevation drags the HPA axis along; cortisol rises with it, and anxiety, shallow sleep and appetite disruption follow.',
      acth: 'Pushes the adrenal to make more cortisol; long-term elevation brings central obesity, muscle weakness and thinning bone.',
      tsh: 'The thyroid is being pushed hard: in hypothyroidism TSH rises first - cold intolerance, fatigue, constipation, weight gain.',
      gh: 'Gigantism before puberty, acromegaly (enlarged hands and jaw) after, with higher blood sugar.',
      fsh: 'Signals falling ovarian function (FSH climbs first in perimenopause); in men it affects sperm production too.',
      lh: 'The pre-ovulatory surge is normal and needed; persistently high LH is typical of PCOS or perimenopause.',
      prl: 'Suppresses gonadotropins: irregular periods, anovulation, breast discharge; lower libido and erectile function in men.',
      adh: 'Kidneys over-reabsorb water: low urine output, diluted sodium, and in severe cases nausea, headache or even seizures.',
      oxytocin: 'Stronger contractions and stronger let-down during feeding; psychologically more trusting toward those close to you.',
      t4: 'Metabolism speeds up: palpitations, heat intolerance, sweating, weight loss, tremor, lighter periods (hyperthyroidism).',
      t3: 'More sensitive than T4, so fluttering, weight loss and anxious insomnia show up first (hyperthyroidism).',
      pth: 'Calcium leaches out of bone: osteoporosis, kidney stones, nausea and constipation (hyperparathyroidism).',
      cortisol: 'Raises blood sugar and pressure, central obesity, thin skin with striae, easy infections, unstable mood.',
      aldosterone: 'Sodium and water held, potassium lost: high blood pressure, low potassium, weakness and arrhythmia.',
      dhea_s: 'Excess androgen in women: acne, hirsutism, irregular periods.',
      epi: 'Sky-high heart rate and blood pressure, palpitations, tremor, panic, raised blood sugar.',
      norepinephrine: 'Vasoconstriction and high blood pressure, tense anxious vigilance with attention held taut.',
      insulin: 'Blood sugar driven too low: palpitations, sweating, tremor, hunger; chronically high tracks obesity and insulin resistance.',
      glucagon: 'Liver dumps sugar and blood glucose climbs; not suppressed in diabetes.',
      estradiol: 'Breast tenderness, fluid retention, mood swings, heavy periods; long-term elevation raises endometrial risk.',
      progesterone: 'Sleepiness, body temperature up 0.3-0.5 C, breast tenderness, low mood.',
      testosterone: 'In women: acne, hirsutism, irregular periods; in men: agitated mood and higher red cell count.',
      melatonin: 'Daytime drowsiness, slow reactions, dizziness and poor energy next day.',
      leptin: 'Leptin resistance: still hungry despite plenty of energy, appetite hard to suppress.',
      adiponectin: 'Insulin sensitivity improves, vascular inflammation falls; higher is healthier.',
      ghrelin: 'Hungry often and eats more; rebounds after dieting and makes losing weight harder.',
      thymosin: 'Overactive immune response, rarely seen and mostly with thymic enlargement.',
      dopamine: 'Salience turned up: loose associations, suspicion; in mania, boundless drive.',
    }
    var HLOW_EN = {
      crh: 'Blunted stress response: blood pressure and heart rate barely lift under pressure, with fatigue and low drive.',
      acth: 'Cortisol follows it down: fatigue, low blood pressure, and real danger during stress.',
      tsh: 'Thyroid held back in hyperthyroidism - TSH is crushed low: palpitations, heat intolerance, weight loss, tremor.',
      gh: 'In adults mostly higher body fat and poor drive; in children, growth failure and short stature.',
      fsh: 'Anovulation, light or absent periods; in men, low libido and impaired sperm production.',
      lh: 'Anovulation and amenorrhea; with low gonadotropins, ovary and testis both idle.',
      prl: 'Usually no clear symptoms; only seen with pituitary failure.',
      adh: 'High urine output, thirst and dehydration; in severe cases diabetes insipidus - litres an hour.',
      oxytocin: 'Weak contractions in labor and poor let-down when breastfeeding; nothing obvious day to day.',
      t4: 'Metabolism slows: cold intolerance, fatigue, sleepiness, constipation, weight gain, heavier periods (hypothyroidism).',
      t3: 'Drops first in illness, fasting or recovery: fatigue, cold intolerance, slow healing.',
      pth: 'Low blood calcium: tingling in hands and feet, muscle cramps, and in severe cases laryngospasm.',
      cortisol: 'Fatigue, low blood pressure, weight loss, poor appetite; most dangerous under stress.',
      aldosterone: 'Sodium lost, potassium retained: low blood pressure and high potassium, arrhythmia in severe cases.',
      dhea_s: 'Often falls with cortisol: fatigue and poor stress tolerance; isolated drop is typical of early adrenal insufficiency.',
      epi: 'Blood pressure fails to hold under stress, easy fainting; few symptoms at rest.',
      norepinephrine: 'Low blood pressure, dizziness standing up, poor concentration.',
      insulin: 'Blood sugar cannot come down: frequent urination, thirst, weight loss (type 1 diabetes).',
      glucagon: 'Tendency to low blood sugar: fatigue, sweating, tremor, usually from excess insulin.',
      estradiol: 'Hot flashes, night sweats, vaginal dryness, bone loss, chaotic or absent periods.',
      progesterone: 'Luteal deficiency: spotting before the period, early periods, and difficulty implanting when trying to conceive.',
      testosterone: 'In women: low libido, fatigue, lower bone density; in men: poor erectile function, less muscle, low mood.',
      melatonin: 'Trouble falling asleep and a clock pushed later; most obvious after late nights and stray light.',
      leptin: 'Skyrocketing hunger, strong appetite and low temperature - common in extreme dieting and amenorrhea.',
      adiponectin: 'Low levels track obesity, insulin resistance, type 2 diabetes and cardiovascular risk.',
      ghrelin: 'Not hungry and eats little; clearly lower after gastrectomy, and weight drops easily.',
      thymosin: 'Falls naturally as the thymus shrinks after puberty; older adults recover from infection more slowly.',
      dopamine: 'Apathy, anhedonia, no drive; in Parkinsonism, slowed movement.',
    }
    var HINT_KO = {
      crh: 'CRH: 스트레스 사슬의 첫 단계로, 뇌하수체에 ACTH 분비를 지시합니다. 맥동성으로 밤부터 새벽까지 가장 활발하며, 만성적으로 높으면 HPA 축 전체를 끌고 갑니다.',
      acth: 'ACTH: 뇌하수체 전엽에서 나와 부신 피질의 코르티솔 생산을 촉진합니다. 밤에 맥동이 많고 새벽에 몰려, 코르티솔 아침 피크가 그 뒤에 나타납니다.',
      tsh: 'TSH: 뇌하수체가 갑상선에 T4/T3 생산을 지시하는 호르몬. 22시-03시에 최고, 오후에 최저이며 갑상선기능저하증이면 곡선 전체가 올라갑니다.',
      gh: '성장호르몬: 깊은 수면 중 맥동성으로 분비, 잠든 뒤 1-2시간에 최대 피크. 조직 수복과 지방 분배를 담당하며 운동과 공복도 작은 피크를 유발합니다.',
      fsh: 'FSH: 생리 시작 시 난포 한 무리를 모집하고, 배란 전에 LH와 함께 작은 피크가 있으며 황체기에는 프로게스테론에 눌립니다.',
      lh: 'LH: 배란 24-36시간 전에 갑작스러운 큰 피크, 그 피크가 배란의 방아쇠입니다. 그 외에는 낮고 평탄합니다.',
      prl: '프로락틴: 수면 중 최고, 낮에 최저, 수유를 담당하며 식사·스트레스 후에도 잠깐 오릅니다. 높으면 생식선자극호르몬을 억제합니다.',
      adh: '항이뇨호르몬: 신장이 물을 재흡수하게 합니다. 밤에 오르고 낮에 내려가 아침 소변이 가장 진하며, 탈수나 실혈 시 대량 방출됩니다.',
      oxytocin: '옥시토신: 분만과 수유 시 대량 방출, 포옹 등 친밀한 접촉도 맥동성 분비를 촉진합니다. 뚜렷한 일일 리듬은 없습니다.',
      t4: '티록신: 갑상선의 주요 산물, 반감기 약 7일로 하루 종일 매우 안정적이고 TSH에 의한 작은 변동만 있습니다. 전신 대사 속도를 결정합니다.',
      t3: '트리요도티로닌: T4가 탈요오드화된 활성형. 아침에 약간 높고 세포 대사를 직접 결정하며 갑상선기능항진증에서 먼저 오릅니다.',
      pth: '부갑상선호르몬: 혈중 칼슘이 떨어지면 분비되어 뼈에서 칼슘을 혈액으로 뺍니다. 일일 변화는 작고 칼슘과 비타민 D를 따릅니다.',
      cortisol: '코르티솔: 새벽 3-4시에 상승을 시작해 6-8시에 정점, 이후 하루 종일 내려가 한밤중 최저. 혈당을 올리고 염증을 억제하며 만성적으로 높으면 대사에 해롭습니다.',
      aldosterone: '알도스테론: 레닌-안지오텐신계가 관리하며 이른 아침 최고. 나트륨을 보유하고 칼륨을 배출하며 혈압을 정하며 서 있을 때 잠깐 오릅니다.',
      dhea_s: 'DHEA-S: 부신 피질의 약한 안드로겐, ACTH를 따라 아침에 최고이며 성호르몬의 원료 저장고로 나이가 들수록 감소합니다.',
      epi: '에피네프린: 교감 신경이 점화되면 수 초 만에 부신 수질에서 나와 심박·혈압·혈당을 동시에 끌어올립니다. 반감기가 수 분에 불과합니다.',
      norepinephrine: '노르에피네프린: 교감 신경의 주력 전달물질, 각성과 혈압을 유지하며 새벽에 상승해 낮 동안 높게 유지되고 스트레스 시 에피네프린과 함께 쏟아집니다.',
      insulin: '인슐린: 식사 후 베타세포에서 분비되는 유일한 혈당 강하 호르몬. 식후 약 1시간에 피크, 3-4시간에 돌아오며 야간 공복에 가장 낮습니다.',
      glucagon: '글루카곤: 알파세포에서 나오는 혈당 상승 호르몬. 식사 전에 오르고 탄수화물 섭취에 눌립니다. 인슐린과 반대로 움직입니다.',
      estradiol: '에스트라디올: 난포와 황체에서 분비. 생리 직후 최저, 배란 전 큰 피크, 황체기 두 번째 작은 피크, 출혈 전에 다시 내려갑니다.',
      progesterone: '프로게스테론: 배란 후 황체가 만들어 황체기 중간에 최고, 생리 전에 급락. 기초체온을 0.3-0.5도 올리기도 합니다.',
      testosterone: '테스토스테론: 여성도 만듭니다(난소+부신). 배란 무렵 약간 높고 아침에 최고이며 리비도·근육·추진력을 담당합니다.',
      melatonin: '멜라토닌: 해가 진 뒤 켜지고 새벽 2-4시에 최고, 아침 빛에 꺼집니다. 생체시계의 신호라 밤에 빛을 받으면 흐트러집니다.',
      leptin: '렙틴: 지방조직의 포만 신호로 밤에 최고, 낮에 낮습니다. 만성적으로 높으면 렙틴 저항을 시사합니다.',
      adiponectin: '아디포넥틴: 인슐린 감수성을 높이는 지방인자로 비교적 안정적이고 밤에 약간 오르며 높을수록 건강합니다.',
      ghrelin: '그렐린: 위의 "배고프다" 신호로 각 식사 전 1-2시간에 급등하고 식후에 눌리며 야간 바닥 상승이 있습니다.',
      thymosin: '티모신: T세포 성숙을 돕는 흉선 호르몬. 사춘기 후 흉선 위축과 함께 해마다 낮아지며 일일 변화는 작습니다.',
      dopamine: '도파민: 샘 호르몬이 아닌 신경조절물질로 동기와 현저성을 담당합니다. 여기서는 행동 척도로만 표시합니다.',
    }
    var HHIGH_KO = {
      crh: '만성적으로 높으면 HPA 축을 끌고 가 코르티솔도 오르고, 불안·얕은 수면·식욕 장애가 따라옵니다.',
      acth: '부신을 몰아 코르티솔을 더 만들게 합니다. 장기간 높으면 중심성 비만·근무력·골다공증이 나타납니다.',
      tsh: '갑상선이 몰아가는 상태. 갑상선기능저하증에서 TSH가 먼저 오릅니다 - 추위 못 견딤, 피로, 변비, 체중 증가.',
      gh: '사춘기 전 거인증, 이후 손·턱이 커지는 말단비대증, 혈당도 높아집니다.',
      fsh: '난소 기능 저하를 알립니다(주경기에서 FSH 먼저 상승). 남성에서는 정자 생성에도 영향을 줍니다.',
      lh: '배란 전 피크는 정상이고 필요합니다. 지속적으로 높은 LH는 다낭난소증후군이나 주경기의 특징입니다.',
      prl: '생식선자극호르몬을 눌러 생리 불순·무배란·유즙 분비, 남성은 리비도와 발기 기능 저하.',
      adh: '신장이 과도하게 물을 재흡수: 소변 감소, 나트륨 희석, 심하면 구역·두통·경련.',
      oxytocin: '수축이 강해지고 수유 시 젖 분비가 강해지며, 심리적으로 가까운 사람을 더 신뢰하게 됩니다.',
      t4: '대사가 빨라집니다: 두근거림, 더위 못 견딤, 다한, 체중 감소, 떨림, 생리량 감소(갑상선기능항진증).',
      t3: 'T4보다 예민해 두근거림·체중 감소·불안성 불면이 먼저 나타납니다.',
      pth: '뼈에서 칼슘이 빠져나갑니다: 골다공증, 신장결석, 구역, 변비(부갑상선기능항진증).',
      cortisol: '혈당·혈압 상승, 중심성 비만, 피부 얇아짐과 줄무늬, 감염 취약, 기분 불안정.',
      aldosterone: '나트륨 보유와 칼륨 손실: 고혈압, 저칼륨혈증, 근무력, 부정맥.',
      dhea_s: '남성호르몬 과다: 여드름, 다모증, 생리 불순.',
      epi: '심박·혈압 급등, 두근거림, 떨림, 공황, 혈당 상승.',
      norepinephrine: '혈관 수축과 고혈압, 긴장된 불안 경계와 한시도 풀리지 않는 집중.',
      insulin: '혈당을 지나치게 낮춤: 두근거림, 식은땀, 떨림, 허기. 만성적으로 높으면 비만·인슐린 저항과 연관.',
      glucagon: '간이 당을 내보내 혈당이 오르고, 당뇨병에서는 억제되지 않습니다.',
      estradiol: '유방 통증, 부종, 기복, 생리량 증가. 장기적으로 높으면 자궁내막 위험이 커집니다.',
      progesterone: '졸림, 체온 0.3-0.5도 상승, 유방 통증, 기분 저하.',
      testosterone: '여성: 여드름·다모증·생리 불순. 남성: 흥분성 기분과 적혈구 증가.',
      melatonin: '낮에 졸림, 반응 느림, 어지러움, 다음 날 컨디션 낮음.',
      leptin: '렙틴 저항: 에너지가 충분한데도 배고프고 식욕이 눌리지 않음.',
      adiponectin: '인슐린 감수성이 올라가고 혈관 염증이 줄어듭니다. 높을수록 건강합니다.',
      ghrelin: '자주 배고프고 식사량 증가. 다이어트 후 반등해 체중 감량이 어려워집니다.',
      thymosin: '면역 반응 과활성, 드물고 대개 흉선 비대와 함께 나타납니다.',
      dopamine: '현저성 증가: 연상 비약, 의심. 조증 상태에서는 막강한 추진력.',
    }
    var HLOW_KO = {
      crh: '둔화된 스트레스 반응: 자극에도 혈압·심박이 잘 오르지 않고 피로와 의욕 저하가 나타납니다.',
      acth: '코르티솔이 함께 낮아집니다: 피로, 저혈압, 스트레스 상황에서 위험.',
      tsh: '갑상선기능항진증에서 TSH가 억제되어 매우 낮음 - 두근거림, 더위 못 견딤, 체중 감소, 떨림.',
      gh: '성인은 대개 체지방 약간 증가와 의욕 저하. 아동은 성장 지연과 저신장.',
      fsh: '무배란, 생리량 감소 또는 무월경. 남성은 리비도 저하와 정자 생성 저하.',
      lh: '무배란과 무월경. 생식선자극호르몬이 낮으면 난소와 고환이 모두 쉬게 됩니다.',
      prl: '대개 뚜렷한 증상 없음. 뇌하수체 기능 저하에서만 나타납니다.',
      adh: '소변량 증가, 갈증, 탈수. 심하면 요붕증 - 한 시간에 리터 단위로 배출.',
      oxytocin: '분만 시 수축 약함과 수유 시 젖 분비 저하. 일상에 뚜렷한 변화는 없습니다.',
      t4: '대사가 느려집니다: 추위 못 견딤, 피로, 졸림, 변비, 체중 증가, 생리량 증가(갑상선기능저하증).',
      t3: '질병·단식·회복기에 먼저 떨어집니다: 피로, 추위 못 견딤, 회복 지연.',
      pth: '혈중 칼슘 저하: 손발 저림, 근육 경련, 심하면 후두경련.',
      cortisol: '피로, 저혈압, 체중 감소, 식욕 부진. 스트레스 상황에서 가장 위험.',
      aldosterone: '나트륨 손실과 칼륨 보유: 저혈압, 고칼륨혈증, 심하면 부정맥.',
      dhea_s: '코르티솔과 함께 떨어지기 쉬움: 피로와 스트레스 대응 저하. 단독 저하는 부신 기능 저하 초기의 특징.',
      epi: '스트레스 시 혈압을 지키지 못해 실신하기 쉬움. 안정 시에는 증상이 거의 없습니다.',
      norepinephrine: '저혈압, 서있을 때 어지러움, 집중력 저하.',
      insulin: '혈당이 내려가지 않음: 잦은 소변, 갈증, 체중 감소(1형 당뇨병).',
      glucagon: '저혈당 경향: 피로, 식은땀, 떨림. 대개 인슐린 과다에서 옵니다.',
      estradiol: '안면홍조, 야간 발한, 질 건조, 골량 감소, 생리 불순 또는 무월경.',
      progesterone: '황체 기능 부족: 생리 전 점상 출혈, 이른 생리, 임신 시 착상 어려움.',
      testosterone: '여성: 리비도 저하, 피로, 골밀도 감소. 남성: 발기 저하, 근육 감소, 기분 저하.',
      melatonin: '잠들기 어려움과 시계 뒤로 밀림. 야간·빛 노출 후 가장 뚜렷합니다.',
      leptin: '허기 폭증, 식욕 강함, 체온 저하 - 극단적 다이어트와 무월경에서 흔합니다.',
      adiponectin: '낮은 수치는 비만, 인슐린 저항, 2형 당뇨병, 심혈관 위험과 함께 올라갑니다.',
      ghrelin: '배고픔이 적고 식사량이 줄어듭니다. 위절제술 후 뚜렷하게 낮고 체중이 잘 빠집니다.',
      thymosin: '사춘기 후 흉선 위축으로 자연히 낮아집니다. 노인은 감염에서 회복이 느립니다.',
      dopamine: '무기력, 무쾌감증, 의욕 상실. 파킨슨병에서는 운동 지연.',
    }

    var NOTE_EN = {
      melatonin_s: '3 mg, 30 min before bed', glucose: 'one tablet when sugar is low', propranolol: 'one tablet, slows the heart',
      levothyroxine: 'one tablet, morning, empty stomach', methimazole: 'one tablet, for hyperthyroidism', prednisone: 'steroid, as prescribed',
      metformin: 'one tablet, with a meal', insulin_s: 'as prescribed', ocp: 'daily, one pack covers 28 days',
      ec: 'levonorgestrel, one dose after', 'calcium-vd': 'one tablet, with a meal', progesterone_s: '200 mg, at bedtime',
      estradiol_s: 'as prescribed, menopause', ibuprofen: 'one caplet, pain and fever', ors: 'one sachet in water', zolpidem: 'one tablet, only when needed',
      sweets: 'one cake or a full-sugar latte', 'refined-carb': 'one big bowl', 'protein-meal': 'a meaty meal', 'fatty-meal': 'a greasy meal',
      fried: 'fried, salty, refined carbs', salty: 'a salty meal', 'skip-meal': 'skipped this meal', water: 'a big glass at once',
      soy: 'soy milk or tofu in bulk', spicy: 'spicy enough to sweat', 'mint-tea': 'two cups', licorice: 'tea or candy', milk: 'a tall glass',
      'dark-chocolate': 'two squares', 'fish-oil': 'two capsules with food', ginseng: 'tea or lozenge', grapefruit: 'half or a glass of juice',
      coffee: 'afternoon cup counts', tea: 'a strong green tea', energy: 'one can', alcohol: 'a beer', nicotine: 'one cigarette',
      marijuana: 'once', cocaine: 'once', benzo: 'one tablet', methylphenidate: 'one tablet', meth: 'once', opioid: 'as prescribed',
    }
    var NOTE_KO = {
      melatonin_s: '3mg, 취침 30분 전', glucose: '저혈당 시 1정', propranolol: '1정, 심박수 억제',
      levothyroxine: '1정, 아침 공복', methimazole: '1정, 갑상선기능항진증용', prednisone: '스테로이드, 처방대로',
      metformin: '1정, 식사와 함께', insulin_s: '처방대로', ocp: '매일, 한 상자에 28일분',
      ec: '레보노르게스트렐, 사후 1회', 'calcium-vd': '1정, 식사와 함께', progesterone_s: '200mg, 취침 전',
      estradiol_s: '처방대로, 갱년기', ibuprofen: '1캡슐, 진통·해열', ors: '1포를 물에', zolpidem: '1정, 필요할 때만',
      sweets: '케이크 한 조각 또는 당류 라떼', 'refined-carb': '한 그릇', 'protein-meal': '고기 위주 식사', 'fatty-meal': '기름진 식사',
      fried: '튀김·짠맛·정제탄수', salty: '짠 식사', 'skip-meal': '이번 끼 굶음', water: '한 번에 물 한 잔',
      soy: '두유 또는 두부 다량', spicy: '땀 날 정도의 매운맛', 'mint-tea': '두 잔', licorice: '차 또는 사탕', milk: '한 컵',
      'dark-chocolate': '두 조각', 'fish-oil': '식사와 함께 2캡슐', ginseng: '차 또는 정제', grapefruit: '반 개 또는 주스 한 잔',
      coffee: '오후 커피 포함', tea: '진한 녹차', energy: '한 캔', alcohol: '맥주 한 잔', nicotine: '담배 한 대',
      marijuana: '한 번', cocaine: '한 번', benzo: '1정', methylphenidate: '1정', meth: '한 번', opioid: '처방대로',
    }

    var CSS = [
      // ---- 骨架：环境光打底（柔光玻璃要有东西可透）----
      '.re-root{display:flex;flex-direction:column;gap:12px;height:100%;min-height:0;padding:14px;box-sizing:border-box;color:var(--dsw-alias-label-primary,#e6edf6);font-family:MiSans,HarmonyOS Sans SC,PingFang SC,Microsoft YaHei,system-ui,sans-serif;font-size:12px;line-height:1.5;overflow:auto;scrollbar-width:thin;background:radial-gradient(130% 55% at 50% -12%,rgba(106,168,255,.14),transparent 62%),radial-gradient(90% 45% at 105% 0%,rgba(197,140,255,.1),transparent 58%),radial-gradient(80% 40% at -10% 32%,rgba(90,209,200,.07),transparent 55%),var(--dsw-alias-bg-base,#0f1726)}',
      // ---- 顶栏（吸顶柔光玻璃）----
      '.re-head{position:sticky;top:0;z-index:6;margin:0 -8px;padding:18px 14px;border-radius:18px;display:flex;align-items:center;justify-content:space-between;gap:8px;background:linear-gradient(155deg,rgba(255,255,255,.12),rgba(255,255,255,.03) 46%,rgba(255,255,255,.08));backdrop-filter:blur(40px) saturate(220%) brightness(1.08);-webkit-backdrop-filter:blur(40px) saturate(220%) brightness(1.08);border:1px solid rgba(255,255,255,.24);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.4),inset 0 -1.5px 0 rgba(255,255,255,.1),inset 0 0 24px rgba(255,255,255,.05),0 12px 32px rgba(0,0,0,.42),0 0 0 1px rgba(0,0,0,.2)}',
      '.re-head::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.05) 32%,transparent 52%)}',
      '.re-title{font-size:14px;font-weight:650;margin:0;display:flex;align-items:center;gap:7px;letter-spacing:.01em}',
      '.re-title::before{content:"";width:9px;height:9px;border-radius:50%;background:linear-gradient(135deg,#6aa8ff,#c58cff);box-shadow:0 0 8px color-mix(in srgb,#6aa8ff 65%,transparent)}',
      '.re-clock{font-size:11px;color:var(--dsw-alias-label-primary,#e6edf6);font-variant-numeric:tabular-nums;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.24);border-radius:999px;padding:2px 10px;box-shadow:inset 0 1px 0 rgba(255,255,255,.3)}',
      // ---- 概览三宫格（悬浮玻璃砖）----
      '.re-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;flex:0 0 auto}',
      '.re-stat{background:linear-gradient(160deg,rgba(255,255,255,.1),rgba(255,255,255,.03)),color-mix(in srgb,var(--dsw-alias-bg-layer-1,#18233a) 65%,transparent);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:8px 6px;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 4px 14px rgba(0,0,0,.22)}',
      '.re-stat b{display:block;font-size:15px;font-weight:650;font-variant-numeric:tabular-nums;line-height:1.25}',
      '.re-stat span{font-size:10px;color:var(--dsw-alias-label-secondary,#9aa8ba)}',
      '.re-stat.is-warn b{color:var(--dsw-alias-state-warn,#f0b35a)}',
      // ---- 卡片（柔光玻璃 + 悬浮层次）----
      '.re-card,.re-push{flex:0 0 auto;border:1px solid rgba(255,255,255,.13);border-radius:16px;background:linear-gradient(165deg,rgba(255,255,255,.075),rgba(255,255,255,.02) 42%,rgba(255,255,255,.05)),color-mix(in srgb,var(--dsw-alias-bg-layer-1,#18233a) 72%,transparent);padding:11px 12px;display:flex;flex-direction:column;gap:8px;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 6px 20px rgba(0,0,0,.26);transition:box-shadow .25s cubic-bezier(.3,.9,.4,1)}',
      '.re-card:hover,.re-push:hover{box-shadow:inset 0 1px 0 rgba(255,255,255,.26),0 8px 26px rgba(0,0,0,.32)}',
      '.re-dhead{display:flex;justify-content:space-between;gap:6px;align-items:baseline}',
      '.re-dhead b{font-weight:650;font-size:12px}',
      '.re-dval{font-size:10px;color:var(--dsw-alias-label-secondary,#9aa8ba);font-variant-numeric:tabular-nums}',
      // ---- 分段控件（按压光效）----
      '.re-segs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2,#22304a) 70%,transparent);padding:4px;border-radius:12px;border:1px solid rgba(255,255,255,.08)}',
      '.re-seg{height:23px;border-radius:9px;font-size:10.5px;color:var(--dsw-alias-label-secondary,#9aa8ba);display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;transition:background .2s cubic-bezier(.3,.9,.4,1),color .2s,transform .15s,box-shadow .25s}',
      '.re-seg:hover{background:rgba(106,168,255,.18);color:var(--dsw-alias-label-primary,#e6edf6)}',
      '.re-seg:active{transform:scale(.95)}',
      '.re-seg.is-on{background:linear-gradient(180deg,#63a4ff,#3d86f5);color:#fff;font-weight:600;box-shadow:0 0 14px rgba(76,154,255,.5),inset 0 1px 0 rgba(255,255,255,.45),0 2px 6px rgba(0,0,0,.3)}',
      '.re-seg-menstrual.is-on{background:linear-gradient(180deg,#ff8080,#f45b5b);box-shadow:0 0 14px rgba(255,107,107,.45),inset 0 1px 0 rgba(255,255,255,.4),0 2px 6px rgba(0,0,0,.3)}',
      '.re-seg-ovulation.is-on{background:linear-gradient(180deg,#5fd99a,#37bf7d);box-shadow:0 0 14px rgba(76,208,138,.45),inset 0 1px 0 rgba(255,255,255,.4),0 2px 6px rgba(0,0,0,.3)}',
      '.re-seg-luteal.is-on{background:linear-gradient(180deg,#f7c15e,#eaa72f);color:#1a1206;box-shadow:0 0 14px rgba(240,179,90,.45),inset 0 1px 0 rgba(255,255,255,.5),0 2px 6px rgba(0,0,0,.3)}',
      // ---- 周期进度条（发光）----
      '.re-prog{position:relative;height:9px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2,#22304a) 75%,transparent);overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,.3)}',
      '.re-prog i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#6aa8ff,#c58cff);transition:width .4s cubic-bezier(.3,1,.4,1);box-shadow:0 0 10px rgba(150,150,255,.55)}',
      '.re-prog u{position:absolute;top:-2px;bottom:-2px;width:2px;background:#fff;opacity:.85;border-radius:1px;box-shadow:0 0 6px rgba(255,255,255,.7)}',
      // ---- 提示条（悬浮玻璃）----
      '@keyframes re-pop{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}',
      '.re-alert{border:1px solid rgba(255,255,255,.14);background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.02)),color-mix(in srgb,var(--dsw-alias-state-warn,#f0b35a) 14%,transparent);border-radius:12px;padding:6px 10px 6px 13px;font-size:11px;line-height:1.55;box-shadow:inset 3px 0 0 var(--dsw-alias-state-warn,#f0b35a),inset 0 1px 0 rgba(255,255,255,.18),0 4px 14px rgba(0,0,0,.2)}',
      '.re-alert.is-error{background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.02)),color-mix(in srgb,var(--dsw-alias-state-error,#ff6b6b) 14%,transparent);box-shadow:inset 3px 0 0 var(--dsw-alias-state-error,#ff6b6b),inset 0 1px 0 rgba(255,255,255,.18),0 4px 14px rgba(0,0,0,.2)}',
      '.re-alert.is-info{background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.02)),rgba(106,168,255,.14);box-shadow:inset 3px 0 0 #6aa8ff,inset 0 1px 0 rgba(255,255,255,.18),0 4px 14px rgba(0,0,0,.2)}',
      // ---- 行内控件（胶囊 + 光效反馈）----
      '.re-rowline{display:flex;gap:6px;align-items:center;flex-wrap:wrap}',
      '.re-label{font-size:10.5px;color:var(--dsw-alias-label-secondary,#9aa8ba);flex:0 0 auto}',
      '.re-btn{cursor:pointer;border:1px solid rgba(255,255,255,.16);background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.03)),color-mix(in srgb,var(--dsw-alias-bg-layer-2,#22304a) 78%,transparent);color:var(--dsw-alias-label-primary,#e6edf6);border-radius:999px;padding:4px 12px;font-size:11.5px;line-height:1.45;font-family:inherit;font-weight:500;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 6px rgba(0,0,0,.2);transition:all .18s cubic-bezier(.3,1.1,.5,1)}',
      '.re-btn:hover{border-color:rgba(106,168,255,.65);color:#6aa8ff;box-shadow:inset 0 1px 0 rgba(255,255,255,.26),0 0 12px rgba(106,168,255,.3)}',
      '.re-btn.is-on{border-color:#4c9aff;color:#4c9aff;background:rgba(106,168,255,.16);font-weight:600;box-shadow:0 0 12px rgba(106,168,255,.32),inset 0 1px 0 rgba(255,255,255,.24)}',
      '.re-btn.primary{background:linear-gradient(180deg,#63a4ff,#3d7dfa);border-color:rgba(255,255,255,.35);color:#fff;font-weight:600;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 4px 14px rgba(61,125,250,.42)}',
      '.re-btn.primary:hover{filter:brightness(1.08);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 6px 18px rgba(61,125,250,.55)}',
      '.re-btn:active{transform:scale(.95)}',
      '.re-btn:disabled{opacity:.5;cursor:default;transform:none}',
      '.re-input{border:1px solid rgba(255,255,255,.14);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2,#22304a) 72%,transparent);color:var(--dsw-alias-label-primary,#e6edf6);border-radius:999px;padding:4px 10px;font-size:11.5px;font-family:inherit;min-width:0;box-shadow:inset 0 1px 2px rgba(0,0,0,.22);transition:border-color .18s,box-shadow .18s}',
      '.re-input:focus,.re-select:focus{outline:none;border-color:#6aa8ff;box-shadow:0 0 0 3px rgba(106,168,255,.22),inset 0 1px 2px rgba(0,0,0,.22)}',
      '.re-input[type=date]{color-scheme:dark;flex:1}',
      '.re-input.re-num{width:52px;text-align:right;font-variant-numeric:tabular-nums}',
      '.re-select{cursor:pointer;border:1px solid rgba(255,255,255,.14);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2,#22304a) 72%,transparent);color:var(--dsw-alias-label-primary,#e6edf6);border-radius:999px;padding:4px 10px;font-size:11.5px;font-family:inherit;max-width:180px;flex:1;box-shadow:inset 0 1px 2px rgba(0,0,0,.22);transition:border-color .18s,box-shadow .18s}',
      // ---- 自绘玻璃下拉（原生 select 的弹层 CSS 够不着）----
      '.re-dd{position:relative;flex:1;min-width:150px;max-width:250px}',
      '.re-dd-sm{min-width:92px;max-width:112px;flex:0 0 auto}',
      '.re-dz{display:flex;flex-direction:column;gap:3px;border-top:1px solid rgba(255,255,255,.08);padding-top:6px}',
      '.re-dz:first-child{border-top:0;padding-top:0}',
      '.re-dz-head{display:flex;align-items:center;gap:6px;cursor:pointer}',
      '.re-dz-name{font-size:11.5px;font-weight:600;min-width:76px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.re-dz-bar{flex:1}',
      '.re-dz-detail{font-size:11px;line-height:1.6;color:#7d8896;background:linear-gradient(160deg,rgba(255,255,255,.06),rgba(255,255,255,.015)),color-mix(in srgb,var(--dsw-alias-bg-base,#0f1726) 80%,transparent);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:6px 9px}',
      '.re-dz-detail .re-hi{font-weight:700}',
      '.re-tier-on{color:var(--dsw-alias-label-primary,#e6edf6);font-weight:700}',
      '.re-tier-off{opacity:.45}',
      '.re-slider{-webkit-appearance:none;appearance:none;flex:1;min-width:80px;height:6px;border-radius:999px;outline:none;cursor:pointer}',
      '.re-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);cursor:pointer}',
      '.re-slider::-moz-range-thumb{width:18px;height:18px;border:0;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);cursor:pointer}',
      '.re-dd-btn{width:100%;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid rgba(255,255,255,.14);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2,#22304a) 72%,transparent);color:var(--dsw-alias-label-primary,#e6edf6);border-radius:999px;padding:4px 10px;font-size:11.5px;font-family:inherit;box-shadow:inset 0 1px 2px rgba(0,0,0,.22);transition:border-color .18s,box-shadow .18s;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.re-dd-btn:hover{border-color:rgba(106,168,255,.65)}',
      '.re-dd-btn.is-open{border-color:#6aa8ff;box-shadow:0 0 0 3px rgba(106,168,255,.22),inset 0 1px 2px rgba(0,0,0,.22)}',
      '.re-dd-arrow{font-size:9px;color:var(--dsw-alias-label-secondary,#9aa8ba);flex:0 0 auto}',
      '.re-dd-pop{position:absolute;top:calc(100% + 6px);left:0;width:max-content;min-width:100%;max-height:260px;overflow:auto;z-index:31;padding:5px;border-radius:14px;background:linear-gradient(165deg,rgba(255,255,255,.14),rgba(255,255,255,.05)),color-mix(in srgb,var(--dsw-alias-bg-layer-1,#18233a) 88%,transparent);backdrop-filter:blur(24px) saturate(200%);-webkit-backdrop-filter:blur(24px) saturate(200%);border:1px solid rgba(255,255,255,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 12px 32px rgba(0,0,0,.45);animation:re-pop .16s cubic-bezier(.3,1,.4,1)}',
      '.re-dd-opt{padding:6px 10px;border-radius:9px;font-size:11.5px;cursor:pointer;color:var(--dsw-alias-label-primary,#e6edf6);white-space:nowrap;transition:background .15s}',
      '.re-dd-opt:hover{background:rgba(106,168,255,.18)}',
      '.re-dd-opt.is-on{background:rgba(106,168,255,.16);color:#6aa8ff;font-weight:600}',
      '.re-hint{font-size:10px;color:var(--dsw-alias-label-secondary,#9aa8ba);line-height:1.5}',
      '.re-h2{font-size:10px;color:var(--dsw-alias-label-secondary,#9aa8ba);letter-spacing:.08em;font-weight:600}',
      // ---- 分组列表（光标掠过微亮、选中悬浮）----
      '.re-group{display:flex;align-items:center;gap:8px;margin-top:4px;color:var(--dsw-alias-label-secondary,#9aa8ba);font-size:10px;letter-spacing:.06em;font-weight:600}',
      '.re-group::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(255,255,255,.18),transparent)}',
      '.re-list{display:flex;flex-direction:column;gap:3px;flex:0 0 auto}',
      '.re-item{display:grid;grid-template-columns:104px 1fr 74px;gap:8px;align-items:center;padding:5px 9px;border-radius:12px;cursor:pointer;transition:background .18s,transform .18s,box-shadow .18s}',
      '.re-item:hover{background:rgba(255,255,255,.07);transform:translateX(2px)}',
      '.re-item.is-sel{background:linear-gradient(90deg,rgba(106,168,255,.16),rgba(106,168,255,.05));box-shadow:inset 2px 0 0 #6aa8ff,inset 0 1px 0 rgba(255,255,255,.16)}',
      '.re-name{display:flex;flex-direction:column;min-width:0}',
      '.re-name b{font-weight:600;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.re-name span{font-size:9.5px;color:var(--dsw-alias-label-secondary,#9aa8ba);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.re-track{position:relative;height:8px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2,#22304a) 80%,transparent);overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,.3)}',
      '.re-fill{position:absolute;left:0;top:0;bottom:0;border-radius:6px;transition:width .4s cubic-bezier(.3,1,.4,1);box-shadow:0 0 8px rgba(255,255,255,.14)}',
      '.re-val{text-align:right;font-variant-numeric:tabular-nums;font-size:11.5px;display:flex;align-items:baseline;justify-content:flex-end;gap:2px}',
      '.re-badge{font-size:9px;line-height:1.6;padding:0 6px;border-radius:999px;font-weight:600}',
      '.re-badge.hi{color:var(--dsw-alias-state-error,#ff6b6b)}',
      '.re-badge.lo{color:var(--dsw-alias-state-warn,#f0b35a)}',
      // ---- 科普展开（全圆角玻璃 + 弹簧入场）----
      '.re-intro{font-size:11px;line-height:1.65;color:#7d8896;padding:7px 11px 7px 13px;margin:-2px 0 3px;background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.02)),color-mix(in srgb,var(--dsw-alias-bg-base,#0f1726) 76%,transparent);border:1px solid rgba(255,255,255,.13);border-radius:12px;box-shadow:inset 3px 0 0 #6aa8ff,inset 0 1px 0 rgba(255,255,255,.16),0 5px 16px rgba(0,0,0,.22);animation:re-pop .18s cubic-bezier(.3,1,.4,1)}',
      '.re-intro>div+div{margin-top:4px}',
      '.re-hl{display:flex;align-items:baseline;gap:0;flex-wrap:wrap}',
      '.re-hi,.re-lo{font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;margin-right:6px;flex:0 0 auto}',
      '.re-hi{background:color-mix(in srgb,var(--dsw-alias-state-error,#ff6b6b) 20%,transparent);color:var(--dsw-alias-state-error,#ff6b6b)}',
      '.re-lo{background:color-mix(in srgb,var(--dsw-alias-state-warn,#f0b35a) 20%,transparent);color:var(--dsw-alias-state-warn,#f0b35a)}',
      // ---- 体内物质 chips（玻璃药丸）----
      '.re-chips{display:flex;flex-wrap:wrap;gap:4px}',
      '.re-chip{display:inline-flex;align-items:center;gap:4px;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.03)),color-mix(in srgb,var(--dsw-alias-bg-layer-2,#22304a) 75%,transparent);border:1px solid rgba(255,255,255,.15);border-radius:999px;padding:1.5px 9px;font-size:10px;color:var(--dsw-alias-label-primary,#e6edf6);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}',
      '.re-chip i{width:5px;height:5px;border-radius:50%;background:#6aa8ff;flex:0 0 auto;box-shadow:0 0 6px #6aa8ff}',
      '.re-chip span{color:var(--dsw-alias-label-secondary,#9aa8ba);font-variant-numeric:tabular-nums}',
      // ---- 曲线 ----
      '.re-curve{flex:0 0 auto;border:1px solid rgba(255,255,255,.13);border-radius:16px;background:linear-gradient(165deg,rgba(255,255,255,.07),rgba(255,255,255,.02)),color-mix(in srgb,var(--dsw-alias-bg-layer-1,#18233a) 72%,transparent);padding:8px 10px 6px;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 6px 20px rgba(0,0,0,.26)}',
      '.re-curve svg{display:block;width:100%;height:72px;overflow:visible}',
      '.re-curve-head{display:flex;justify-content:space-between;font-size:10px;color:var(--dsw-alias-label-secondary,#9aa8ba);margin-bottom:3px}',
      '.re-axis{display:flex;justify-content:space-between;font-size:9px;color:var(--dsw-alias-label-secondary,#9aa8ba);margin-top:2px;font-variant-numeric:tabular-nums}',
      '.re-err{color:var(--dsw-alias-state-error,#ff6b6b);font-size:11px;flex:0 0 auto;background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.02)),color-mix(in srgb,var(--dsw-alias-state-error,#ff6b6b) 12%,transparent);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:6px 10px;box-shadow:0 4px 14px rgba(0,0,0,.2)}',
    ].join('')

    function ensureStyle() {
      var id = 'dsh-real-endocrine-css'
      var old = document.getElementById(id)
      if (old) old.remove()
      var el = document.createElement('style')
      el.id = id
      el.textContent = CSS
      document.head.appendChild(el)
    }

    function call(path, init) {
      var opts = init || {}
      var headers = Object.assign({}, opts.headers || {})
      if (opts.body && !headers['content-type']) headers['content-type'] = 'application/json'
      return fetch(path, Object.assign({}, opts, { headers: headers })).then(function (res) {
        return res.json().then(function (body) {
          if (!res.ok) throw new Error((body && body.error) || ('HTTP ' + res.status))
          return body
        })
      })
    }

    function post(payload) {
      return call(API, { method: 'POST', body: JSON.stringify(payload) })
    }

    function fmt(v) {
      return Math.round(Number(v) * 10) / 10
    }

    function mixRgb(a, b, t) {
      var r = Math.round(a[0] + (b[0] - a[0]) * t)
      var g = Math.round(a[1] + (b[1] - a[1]) * t)
      var bl = Math.round(a[2] + (b[2] - a[2]) * t)
      return 'rgb(' + r + ',' + g + ',' + bl + ')'
    }

    // 超出正常阈值（高于 65 / 低于 35）后，颜色随超出幅度线性加深。
    function levelColor(v) {
      var n = Number(v) || 0
      if (n >= 65) {
        var t = Math.min(1, (n - 65) / 35)
        return mixRgb([255, 170, 155], [255, 70, 70], t)
      }
      if (n <= 35) {
        var u = Math.min(1, (35 - n) / 35)
        return mixRgb([250, 210, 140], [240, 140, 40], u)
      }
      return null
    }

    function todayISO() {
      var d = new Date()
      var m = String(d.getMonth() + 1).padStart(2, '0')
      var day = String(d.getDate()).padStart(2, '0')
      return d.getFullYear() + '-' + m + '-' + day
    }

    function clockText(hour) {
      var d = new Date()
      if (typeof hour === 'number' && isFinite(hour)) {
        var hh = Math.floor(hour)
        var mm = Math.round((hour - hh) * 60)
        if (mm === 60) { hh += 1; mm = 0 }
        return String(hh % 24).padStart(2, '0') + ':' + String(mm).padStart(2, '0')
      }
      return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
    }

    // 自绘下拉：原生 select 的弹出层是系统画的，CSS 染不上色，只能自己做一个。
    function GlassSelect(props) {
      var openState = React.useState(false)
      var open = openState[0]
      var setOpen = openState[1]
      var rootNode = React.useState(null)
      var root = rootNode[0]
      var setRoot = rootNode[1]
      React.useEffect(function () {
        if (!open) return undefined
        function onDoc(e) {
          if (root && root.contains && !root.contains(e.target)) setOpen(false)
        }
        document.addEventListener('click', onDoc, true)
        return function () { document.removeEventListener('click', onDoc, true) }
      }, [open, root])
      var options = props.options || []
      var current = null
      for (var i = 0; i < options.length; i += 1) if (options[i].value === props.value) current = options[i]
      return React.createElement('div', { className: 're-dd' + (props.compact ? ' re-dd-sm' : ''), ref: setRoot },
        React.createElement('button', {
          className: 're-dd-btn' + (open ? ' is-open' : ''),
          onClick: function () { setOpen(!open) },
        },
          React.createElement('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, current ? current.label : '—'),
          React.createElement('span', { className: 're-dd-arrow' }, open ? '▴' : '▾')),
        open
          ? React.createElement(React.Fragment, null,
              React.createElement('div', { className: 're-dd-pop' },
                options.map(function (o) {
                  return React.createElement('div', {
                    key: o.value,
                    className: 're-dd-opt' + (o.value === props.value ? ' is-on' : ''),
                    onClick: function () { setOpen(false); props.onChange(o.value) },
                  }, o.label)
                })))
          : null)
    }

    function BigCurve(props) {
      var item = props.item
      if (!item) return null
      var curve = item.curve || []
      if (!curve.length) return null
      var w = 260
      var h = 64
      var pts = curve.map(function (v, i) {
        var x = (i / (curve.length - 1)) * w
        var y = h - (Math.max(0, Math.min(100, v)) / 100) * h
        return x.toFixed(1) + ',' + y.toFixed(1)
      })
      var line = pts.join(' ')
      var area = '0,' + h + ' ' + line + ' ' + w + ',' + h
      var gid = 're-grad-' + item.id
      return React.createElement('div', { className: 're-curve' },
        React.createElement('div', { className: 're-curve-head' },
          React.createElement('span', null, item.name + ' · ' + item.organ + ' · ' + item.axis),
          React.createElement('span', null, '现在往后 24 小时 · 当前 ' + fmt(item.value))),
        React.createElement('svg', { viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
          React.createElement('defs', null,
            React.createElement('linearGradient', { id: gid, x1: '0', y1: '0', x2: '0', y2: '1' },
              React.createElement('stop', { offset: '0%', stopColor: item.color || '#6aa8ff', stopOpacity: '0.35' }),
              React.createElement('stop', { offset: '100%', stopColor: item.color || '#6aa8ff', stopOpacity: '0.02' }))),
          React.createElement('polygon', { points: area, fill: 'url(#' + gid + ')' }),
          React.createElement('line', { x1: 0, y1: h * 0.35, x2: w, y2: h * 0.35, stroke: 'var(--dsw-alias-state-error,#ff6b6b)', strokeDasharray: '3 4', strokeWidth: 1, opacity: 0.55 }),
          React.createElement('line', { x1: 0, y1: h * 0.65, x2: w, y2: h * 0.65, stroke: 'var(--dsw-alias-state-warn,#f0b35a)', strokeDasharray: '3 4', strokeWidth: 1, opacity: 0.55 }),
          React.createElement('polyline', { points: line, fill: 'none', stroke: item.color || '#6aa8ff', strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' }),
          React.createElement('circle', { cx: 0, cy: h - (Math.max(0, Math.min(100, curve[0])) / 100) * h, r: 2.6, fill: item.color || '#6aa8ff' })),
        React.createElement('div', { className: 're-axis' },
          React.createElement('span', null, '现在'),
          React.createElement('span', null, '+6h'),
          React.createElement('span', null, '+12h'),
          React.createElement('span', null, '+18h'),
          React.createElement('span', null, '+24h')),
        React.createElement('div', { className: 're-axis' },
          React.createElement('span', null, '红线65 偏高 · 黄线 35 偏低')))
    }

    function Panel() {
      var dataState = React.useState(null)
      var data = dataState[0]
      var setData = dataState[1]
      var errState = React.useState('')
      var err = errState[0]
      var setErr = errState[1]
      var selState = React.useState('cortisol')
      var sel = selState[0]
      var setSel = selState[1]
      var openState = React.useState(null)
      var open = openState[0]
      var setOpen = openState[1]
      var dateState = React.useState('')
      var dateVal = dateState[0]
      var setDateVal = dateState[1]
      var lenState = React.useState('')
      var lenVal = lenState[0]
      var setLenVal = lenState[1]
      var perState = React.useState('')
      var perVal = perState[0]
      var setPerVal = perState[1]
      var mealState = React.useState('')
      var mealVal = mealState[0]
      var setMealVal = mealState[1]
      var busyState = React.useState(false)
      var busy = busyState[0]
      var setBusy = busyState[1]
      var catState = React.useState('drug')
      var cat = catState[0]
      var setCat = catState[1]
      var drugSelState = React.useState('')
      var drugSel = drugSelState[0]
      var setDrugSel = drugSelState[1]
      var drugOpenState = React.useState(false)
      var drugOpen = drugOpenState[0]
      var setDrugOpen = drugOpenState[1]
      var showAllDzState = React.useState(false)
      var showAllDz = showAllDzState[0]
      var setShowAllDz = showAllDzState[1]
      var openDzState = React.useState(null)
      var openDz = openDzState[0]
      var setOpenDz = openDzState[1]
      var sleepState = React.useState('')
      var sleepVal = sleepState[0]
      var setSleepVal = sleepState[1]
      var weatherState = React.useState('')
      var weatherVal = weatherState[0]
      var setWeatherVal = weatherState[1]
      var stressState = React.useState('')
      var stressVal = stressState[0]
      var setStressVal = stressState[1]

      React.useEffect(function () {
        var alive = true
        function load() {
          call(API).then(function (d) {
            if (!alive) return
            setData(d)
            setErr('')
          }).catch(function (e) {
            if (alive) setErr(e && e.message ? e.message : String(e))
          })
        }
        load()
        var t = setInterval(load, 5000)
        return function () {
          alive = false
          clearInterval(t)
        }
      }, [])

      function act(payload) {
        setBusy(true)
        post(payload).then(function (d) {
          setData(d)
          setErr('')
        }).catch(function (e) {
          setErr(e && e.message ? e.message : String(e))
        }).then(function () {
          setBusy(false)
        })
      }

      var items = (data && data.items) || []
      var cyc = data && data.cycle
      var settings = (data && data.settings) || {}

      var lang = settings.lang === 'zh' || settings.lang === 'en' ? settings.lang : 'ko'
      var T = I18N[lang] || I18N.zh
      function t(k, vars) {
        var s = T[k] != null ? T[k] : (I18N.zh[k] != null ? I18N.zh[k] : k)
        if (vars) for (var vk in vars) s = s.split('{' + vk + '}').join(String(vars[vk]))
        return s
      }
      function hnm(id, zh) {
        if (lang === 'en') return NAME_EN[id] || zh
        if (lang === 'ko') return NAME_KO[id] || zh
        return zh
      }
      function snm(id, zh) {
        if (lang === 'en') return SUB_CLASH_EN[id] || NAME_EN[id] || zh
        if (lang === 'ko') return SUB_CLASH_KO[id] || NAME_KO[id] || zh
        return zh
      }
      function orgn(zh) {
        var m = lang === 'en' ? ORGAN_EN : lang === 'ko' ? ORGAN_KO : null
        return (m && m[zh]) || zh
      }
      function axn(zh) {
        var m = lang === 'en' ? AXIS_EN : lang === 'ko' ? AXIS_KO : null
        return (m && m[zh]) || zh
      }
      function lvlT(zh) {
        var m = lang === 'en' ? LVL_EN : lang === 'ko' ? LVL_KO : null
        return (m && m[zh]) || zh
      }
      function noteT(id, zh) {
        if (lang === 'en') return NOTE_EN[sid(id)] || zh
        if (lang === 'ko') return NOTE_KO[sid(id)] || zh
        return zh
      }
      function hintT(id, zh) {
        if (lang === 'en') return HINT_EN[id] || zh
        if (lang === 'ko') return HINT_KO[id] || zh
        return zh
      }
      function highT(id, zh) {
        if (lang === 'en') return HHIGH_EN[id] || zh
        if (lang === 'ko') return HHIGH_KO[id] || zh
        return zh
      }
      function lowT(id, zh) {
        if (lang === 'en') return HLOW_EN[id] || zh
        if (lang === 'ko') return HLOW_KO[id] || zh
        return zh
      }
      function sintroT(id, zh) {
        if (lang === 'en') return SINTRO_EN[sid(id)] || zh
        if (lang === 'ko') return SINTRO_KO[sid(id)] || zh
        return zh
      }
      function phaseLong(id) { return (PHASE_LONG[lang] || PHASE_LONG.zh)[id] || id }
      function phaseShort(id) { return (PHASE_SHORT[lang] || PHASE_SHORT.zh)[id] || id }
      function condLabel(c) {
        if (!c) return ''
        var parts = []
        if (c.sleep) {
          parts.push(t('sleepWord') + ' ' + c.sleep.map(function (x) {
            return x === 'late' ? t('sleepL') : x === 'exhausted' ? t('sleepE') : t('sleepN')
          }).join('/'))
        }
        if (c.weather) {
          parts.push(t('weatherWord') + ' ' + c.weather.map(function (x) {
            return x === 'cold' ? t('weatherC') : t('weatherN')
          }).join('/'))
        }
        if (c.stressMin != null) parts.push(t('condStress') + c.stressMin)
        return parts.join(' · ')
      }
      function cycleModText(cm) {
        var ks = Object.keys(cm || {})
        if (!ks.length) return ''
        return ks.map(function (k) { return phaseLong(k) + (cm[k] > 0 ? '+' : '') + cm[k] }).join(' · ')
      }

      var current = null
      for (var i = 0; i < items.length; i += 1) if (items[i].id === sel) current = items[i]

      var dateShown = dateVal || (settings.startDate || '') || todayISO()
      var lenShown = lenVal || String(settings.cycleLength || 28)
      var perShown = perVal || String(settings.periodLength || 5)
      var mealShown = mealVal || (settings.meals || [7, 12, 18]).join(',')

      var subList = (data && (cat === 'drug' ? data.drugs : cat === 'food' ? data.foods : data.addictives)) || []
      var subId = drugSel || (subList[0] && subList[0].id) || ''
      var currentSub = null
      for (var g = 0; g < subList.length; g += 1) if (subList[g].id === subId) currentSub = subList[g]
      var effectText = ''
      if (currentSub) {
        var eff = currentSub.effects || {}
        var effKeys = Object.keys(eff)
        if (effKeys.length) {
          effectText = effKeys.map(function (k) {
            var nm = k
            for (var z = 0; z < items.length; z += 1) if (items[z].id === k) nm = hnm(k, items[z].name)
            return nm + (eff[k] > 0 ? '+' : '') + eff[k]
          }).join(' ')
        } else if (currentSub.special === 'pill') {
          effectText = t('effPill')
        } else if (currentSub.special === 'ec') {
          effectText = t('effEc')
        } else if (currentSub.special === 'grapefruit') {
          effectText = t('effGf')
        } else {
          effectText = t('effWeak')
        }
      }

      var abnormal = 0
      for (var a = 0; a < items.length; a += 1) if (items[a].value >= 65 || items[a].value <= 35) abnormal += 1
      var activeList = (data && data.activeDrugs) || []
      var dzAll = (data && data.diseases) || []
      var dzList = showAllDz ? dzAll : dzAll.filter(function (d) { return d.active || d.eff > 0 })
      var condNow = (data && data.conditions) || { sleep: 'normal', stress: 0, weather: 'normal' }
      var sleepShown = sleepVal || condNow.sleep
      var weatherShown = weatherVal || condNow.weather
      var stressShown = stressVal !== '' ? stressVal : String(condNow.stress)
      var intakeAll = (data && data.intake) || []
      var todayKey = (function () { var dd = new Date(); return dd.getFullYear() + '-' + dd.getMonth() + '-' + dd.getDate() })()
      var todayList = intakeAll.filter(function (e) {
        var dd = new Date(e.at)
        return (dd.getFullYear() + '-' + dd.getMonth() + '-' + dd.getDate()) === todayKey
      }).slice().reverse()
      var mealMarkText = ((data && data.mealMarks) || []).filter(function (m) { return m.mark !== 'pending' }).map(function (m) { return m.hour + ':00' + (m.mark === 'done' ? '✓' : '✗') }).join('、')
      function hhmm(ts) { var dd = new Date(ts); return String(dd.getHours()).padStart(2, '0') + ':' + String(dd.getMinutes()).padStart(2, '0') }
      function intakeName(e) {
        var pool = e.cat === 'drug' ? ((data && data.drugs) || []) : e.cat === 'food' ? ((data && data.foods) || []) : ((data && data.addictives) || [])
        var f = null
        for (var qi = 0; qi < pool.length; qi += 1) if (pool[qi].id === e.id) f = pool[qi]
        return snm(e.id, f ? f.name : e.id)
      }

      function badge(v) {
        var c = levelColor(v)
        if (!c) return null
        return React.createElement('span', {
          className: 're-badge ' + (v >= 65 ? 'hi' : 'lo'),
          style: { color: c },
        }, v >= 65 ? t('high') : t('low'))
      }

      var groupBlocks = GROUPS.map(function (grp, gi) {
        var rows = grp[1].map(function (id) {
          for (var q = 0; q < items.length; q += 1) if (items[q].id === id) return items[q]
          return null
        }).filter(Boolean)
        if (!rows.length) return null
        return React.createElement(React.Fragment, { key: grp[0] },
          React.createElement('div', { className: 're-group' }, t('grp' + gi) + ' · ' + rows.length),
          rows.map(function (item) {
            return React.createElement(React.Fragment, { key: item.id },
              React.createElement('div', {
                className: 're-item' + (item.id === sel ? ' is-sel' : ''),
                onClick: function () {
                  setSel(item.id)
                  setOpen(open === item.id ? null : item.id)
                },
              },
                React.createElement('div', { className: 're-name' },
                  React.createElement('b', null, hnm(item.id, item.name) + (item.kind === 'neuro' ? t('neuro') : '')),
                  React.createElement('span', null, orgn(item.organ) + ' · ' + axn(item.axis))),
                React.createElement('div', { className: 're-track' },
                  React.createElement('div', {
                    className: 're-fill',
                    style: {
                      width: fmt(item.value) + '%',
                      background: 'linear-gradient(90deg,' + item.color + 'e6,' + item.color + '59)',
                    },
                  })),
                React.createElement('div', { className: 're-val' },
                  React.createElement('span', { style: levelColor(item.value) ? { color: levelColor(item.value) } : null }, Math.round(item.value)),
                  badge(item.value))),
              open === item.id
                ? React.createElement('div', { className: 're-intro' },
                    React.createElement('div', null, hintT(item.id, item.intro) || '—'),
                    React.createElement('div', { className: 're-hl' },
                      React.createElement('span', { className: 're-hi' }, t('high')), highT(item.id, item.high) || '—'),
                    React.createElement('div', { className: 're-hl' },
                      React.createElement('span', { className: 're-lo' }, t('low')), lowT(item.id, item.low) || '—'))
                : null)
          }))
      })

      return React.createElement('div', { className: 're-root' },
        React.createElement('div', { className: 're-head' },
          React.createElement('h2', { className: 're-title' }, t('app')),
          React.createElement('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } },
            React.createElement(GlassSelect, {
              compact: true,
              value: lang,
              options: [
                { value: 'ko', label: '한국어' },
                { value: 'en', label: 'English' },
                { value: 'zh', label: '中文' },
              ],
              onChange: function (v) { act({ action: 'settings', lang: v }) },
            }),
            React.createElement('span', { className: 're-clock' }, data ? (clockText(data.hour) + ' · ' + todayISO()) : '—'))),
        React.createElement('div', { className: 're-stats' },
          React.createElement('div', { className: 're-stat' + (abnormal > 0 ? ' is-warn' : '') },
            React.createElement('b', null, String(abnormal)),
            React.createElement('span', null, t('statAbn'))),
          React.createElement('div', { className: 're-stat' },
            React.createElement('b', null, String(activeList.length)),
            React.createElement('span', null, t('statBody'))),
          React.createElement('div', { className: 're-stat' },
            React.createElement('b', null, cyc && cyc.active ? ('D' + cyc.day) : '—'),
            React.createElement('span', null, cyc && cyc.active ? (t('statCycle') + ' · ' + phaseLong(cyc.phase)) : t('noCycle')))),
        err ? React.createElement('div', { className: 're-err' }, err) : null,
        React.createElement('div', { className: 're-card' },
          React.createElement('div', { className: 're-dhead' },
            React.createElement('b', null, t('cycleCard') + ' · ' + (cyc && cyc.active ? phaseLong(cyc.phase) : t('unset'))),
            React.createElement('span', { className: 're-dval' },
              cyc && cyc.active
                ? t('cycleMeta', { d: cyc.day, l: cyc.length, p: cyc.periodLength })
                : t('cycleOffHint'))),
          React.createElement('div', { className: 're-segs' },
            PHASES.map(function (p) {
              var range = null
              if (cyc && cyc.phases) {
                for (var q = 0; q < cyc.phases.length; q += 1) if (cyc.phases[q].id === p.id) range = cyc.phases[q]
              }
              return React.createElement('div', {
                key: p.id,
                className: 're-seg re-seg-' + p.id + (cyc && cyc.phase === p.id ? ' is-on' : ''),
                title: t('jumpTo') + phaseShort(p.id),
                onClick: function () {
                  if (!range) return
                  act({ action: 'cycleDay', day: Math.floor((range.from + range.to) / 2) })
                },
              }, phaseShort(p.id))
            })),
          cyc && cyc.active
            ? React.createElement('div', { className: 're-prog' },
                React.createElement('i', { style: { width: ((cyc.day / cyc.length) * 100).toFixed(1) + '%' } }),
                React.createElement('u', { style: { left: ((cyc.ovDay / cyc.length) * 100).toFixed(1) + '%' } }))
            : null,
          cyc && cyc.active
            ? React.createElement('div', { className: 're-dval' },
                t('cycleDist', { a: cyc.daysToNextPeriod, b: cyc.daysToOvulation, c: cyc.ovDay }))
            : null,
          cyc && cyc.anovulatory
            ? React.createElement('div', { className: 're-alert' }, t('pillAlert', { n: cyc.pillDaysLeft }))
            : null,
          cyc && cyc.ecActive && !cyc.anovulatory
            ? React.createElement('div', { className: 're-alert' },
                t('ecHead') + (cyc.ecCancelled ? t('ecA') : t('ecB')) + t('ecLeft', { n: cyc.ecDaysLeft }))
            : null,
          React.createElement('div', { className: 're-rowline' },
            React.createElement('span', { className: 're-label' }, t('lastPeriod')),
            React.createElement('input', {
              className: 're-input',
              type: 'date',
              value: dateShown,
              max: todayISO(),
              onChange: function (e) { setDateVal(e.target.value) },
            }),
            React.createElement('button', {
              className: 're-btn primary', disabled: busy,
              onClick: function () { act({ action: 'cycleStart', date: dateShown }) },
            }, t('apply'))),
          React.createElement('div', { className: 're-rowline' },
            React.createElement('span', { className: 're-label' }, t('cycleWord')),
            React.createElement('input', {
              className: 're-input re-num', type: 'number', min: 21, max: 45, value: lenShown,
              onChange: function (e) { setLenVal(e.target.value) },
            }),
            React.createElement('span', { className: 're-label' }, t('dayPeriod')),
            React.createElement('input', {
              className: 're-input re-num', type: 'number', min: 1, max: 10, value: perShown,
              onChange: function (e) { setPerVal(e.target.value) },
            }),
            React.createElement('span', { className: 're-label' }, t('dayUnit')),
            React.createElement('button', {
              className: 're-btn primary', disabled: busy,
              onClick: function () {
                act({ action: 'cycleLength', value: Number(lenShown) })
                act({ action: 'periodLength', value: Number(perShown) })
              },
            }, t('apply'))),
          React.createElement('div', { className: 're-rowline' },
            React.createElement('button', {
              className: 're-btn', disabled: busy,
              onClick: function () { act({ action: 'cycleDay', day: 1 }) },
            }, t('todayPeriod')),
            React.createElement('button', {
              className: 're-btn', disabled: busy,
              onClick: function () { act({ action: 'cycleDay', day: (cyc && cyc.ovDay) || 14 }) },
            }, t('todayOv')),
            React.createElement('span', { className: 're-hint' }, t('jumpHint')))),
        React.createElement('div', { className: 're-card' },
          React.createElement('div', { className: 're-dhead' },
            React.createElement('b', null, t('mealsTitle')),
            React.createElement('span', { className: 're-dval' }, t('mealsSub'))),
          React.createElement('div', { className: 're-rowline' },
            React.createElement('input', {
              className: 're-input', style: { flex: '1' }, value: mealShown,
              onChange: function (e) { setMealVal(e.target.value) },
            }),
            React.createElement('button', {
              className: 're-btn primary', disabled: busy,
              onClick: function () {
                var list = String(mealShown).split(',').map(function (x) { return Number(x.trim()) })
                act({ action: 'meals', meals: list })
              },
            }, t('apply'))),
          React.createElement('div', { className: 're-hint' }, t('mealsHint'))),
        React.createElement('div', { className: 're-card' },
          React.createElement('div', { className: 're-dhead' },
            React.createElement('b', null, t('intakeTitle'))),
          React.createElement('div', { className: 're-rowline' },
            React.createElement('span', { className: 're-label' }, t('mealRow')),
            React.createElement('span', { className: 're-dval' }, mealMarkText || '—')),
          todayList.length === 0
            ? React.createElement('div', { className: 're-hint' }, t('intakeNone'))
            : todayList.map(function (e) {
                return React.createElement('div', { key: String(e.at) + '-' + e.id, className: 're-rowline' },
                  React.createElement('span', { className: 're-label' }, hhmm(e.at)),
                  React.createElement('span', { className: 're-dz-name', style: { flex: '1' } }, intakeName(e)),
                  React.createElement('span', { className: 're-badge' }, e.cat === 'drug' ? t('tabDrugL') : e.cat === 'food' ? t('tabFoodL') : t('tabAddictL')))
              })),
        React.createElement('div', { className: 're-card' },
          React.createElement('div', { className: 're-dhead' },
            React.createElement('b', null, t('condTitle')),
            React.createElement('span', { className: 're-dval' }, t('condSub'))),
          React.createElement('div', { className: 're-rowline' },
            React.createElement('span', { className: 're-label' }, t('sleepWord')),
            React.createElement(GlassSelect, {
              value: sleepShown,
              options: [
                { value: 'normal', label: t('sleepN') },
                { value: 'late', label: t('sleepL') },
                { value: 'exhausted', label: t('sleepE') },
              ],
              onChange: function (v) { setSleepVal(v) },
            }),
            React.createElement('span', { className: 're-label' }, t('weatherWord')),
            React.createElement(GlassSelect, {
              value: weatherShown,
              options: [
                { value: 'normal', label: t('weatherN') },
                { value: 'cold', label: t('weatherC') },
              ],
              onChange: function (v) { setWeatherVal(v) },
            })),
          React.createElement('div', { className: 're-rowline' },
            React.createElement('span', { className: 're-label' }, t('stressWord')),
            React.createElement('input', {
              className: 're-slider', type: 'range', min: 0, max: 100, value: Number(stressShown) || 0,
              style: {
                background: 'linear-gradient(90deg, #4f8cff ' + (Number(stressShown) || 0) + '%, rgba(255,255,255,.14) ' + (Number(stressShown) || 0) + '%)',
              },
              onChange: function (e) { setStressVal(e.target.value) },
            }),
            React.createElement('span', { className: 're-val' }, stressShown),
            React.createElement('button', {
              className: 're-btn primary', disabled: busy,
              onClick: function () { act({ action: 'conditions', sleep: sleepShown, weather: weatherShown, stress: Number(stressShown) }) },
            }, t('apply')),
            React.createElement('span', { className: 're-hint' }, t('condHint')))),
        React.createElement('div', { className: 're-push' },
          React.createElement('div', { className: 're-dhead' },
            React.createElement('b', null, t('dzTitle') + ' · ' + dzList.length),
            React.createElement('button', {
              className: 're-btn',
              onClick: function () { setShowAllDz(!showAllDz) },
            }, showAllDz ? t('dzHideAll') : t('dzShowAll'))),
          dzList.length === 0
            ? React.createElement('div', { className: 're-hint' }, t('dzNone'))
            : dzList.map(function (d) {
                var symptomatic = d.active || d.eff > 0
                var tier = d.eff < 35 ? 0 : d.eff < 70 ? 1 : 2
                var bodyTxt = tier === 0 ? d.body.light : tier === 1 ? d.body.moderate : d.body.severe
                var dzColor = d.kind === 'mental' ? '#b48cff' : '#ff8f6b'
                var drugCat = (data && data.drugs) || []
                return React.createElement('div', { key: d.slug, className: 're-dz' },
                  React.createElement('div', {
                    className: 're-dz-head',
                    onClick: function () { setOpenDz(openDz === d.slug ? null : d.slug) },
                  },
                    React.createElement('span', { className: 're-dz-name' }, dzName(d, lang)),
                    React.createElement('span', {
                      className: 're-badge',
                      style: { color: symptomatic ? levelColor(d.eff || 0) : undefined },
                    }, d.kind === 'mental' ? t('kindMent') : t('kindPhys')),
                    React.createElement('div', { className: 're-track re-dz-bar' },
                      React.createElement('div', {
                        className: 're-fill',
                        style: { width: (d.eff || 0) + '%', background: 'linear-gradient(90deg,' + dzColor + 'e6,' + dzColor + '59)' },
                      })),
                    React.createElement('span', { className: 're-val' }, d.eff),
                    React.createElement('button', {
                      className: 're-btn', disabled: busy,
                      onClick: function (e) { e.stopPropagation(); act({ action: 'disease', slug: d.slug, mode: symptomatic ? 'cure' : 'trigger' }) },
                    }, symptomatic ? t('cureBtn') : t('trigBtn'))),
                  openDz === d.slug
                    ? React.createElement('div', { className: 're-dz-detail' },
                        React.createElement('div', null, d.intro),
                        d.cond ? React.createElement('div', null, t('condNeed') + condLabel(d.cond)) : null,
                        React.createElement('div', null,
                          React.createElement('span', { className: 're-hi' }, t('curTier')), ' ', bodyTxt),
                        (d.reliefs || []).length
                          ? React.createElement('div', null, t('relief') + d.reliefs.map(function (r) {
                              var md = null
                              for (var mi = 0; mi < drugCat.length; mi += 1) if (drugCat[mi].id === r.drug) md = drugCat[mi]
                              return snm(r.drug, md ? md.name : r.drug)
                            }).join('、'))
                          : null,
                        cycleModText(d.cycleMod)
                          ? React.createElement('div', null, t('statCycle') + '调制：' + cycleModText(d.cycleMod))
                          : null)
                    : null)
              })),
        React.createElement('div', { className: 're-push' },
          React.createElement('div', { className: 're-dhead' },
            React.createElement('b', null, t('pushTitle')),
            React.createElement('span', { className: 're-dval' }, current ? (hnm(current.id, current.name) + ' · ' + lvlT(current.level)) : '—')),
          React.createElement('div', { className: 're-rowline' },
            React.createElement(GlassSelect, {
              value: sel,
              options: items.map(function (it) { return { value: it.id, label: hnm(it.id, it.name) + ' · ' + orgn(it.organ) } }),
              onChange: function (v) { setSel(v) },
            }),
            React.createElement('button', { className: 're-btn', disabled: busy, onClick: function () { act({ action: 'push', hormone: sel, delta: -20 }) } }, '−20'),
            React.createElement('button', { className: 're-btn', disabled: busy, onClick: function () { act({ action: 'push', hormone: sel, delta: -10 }) } }, '−10'),
            React.createElement('button', { className: 're-btn', disabled: busy, onClick: function () { act({ action: 'push', hormone: sel, delta: 10 }) } }, '+10'),
            React.createElement('button', { className: 're-btn', disabled: busy, onClick: function () { act({ action: 'push', hormone: sel, delta: 20 }) } }, '+20'),
            React.createElement('button', { className: 're-btn', disabled: busy, onClick: function () { act({ action: 'reset' }) } }, t('clearPulse'))),
          React.createElement('div', { className: 're-hint' }, t('pushHint'))),
        React.createElement('div', { className: 're-push' },
          React.createElement('div', { className: 're-dhead' },
            React.createElement('b', null, (cat === 'drug' ? t('tabDrugL') : cat === 'food' ? t('tabFoodL') : t('tabAddictL')) + ' · ' + subList.length),
            React.createElement('span', { className: 're-dval' },
              activeList.length ? t('inBodyN', { n: activeList.length }) : t('cleanBody'))),
          React.createElement('div', { className: 're-rowline' },
            ['drug', 'food', 'addict'].map(function (c) {
              return React.createElement('button', {
                key: c,
                className: 're-btn' + (cat === c ? ' is-on' : ''),
                onClick: function () { setCat(c); setDrugSel('') },
              }, c === 'drug' ? t('tabDrug') : c === 'food' ? t('tabFood') : t('tabAddict'))
            })),
          React.createElement('div', { className: 're-rowline' },
            React.createElement(GlassSelect, {
              value: subId,
              options: subList.map(function (d) { return { value: d.id, label: snm(d.id, d.name) + ' · ' + noteT(d.id, d.note) } }),
              onChange: function (v) { setDrugSel(v) },
            }),
            React.createElement('button', {
              className: 're-btn primary', disabled: busy,
              onClick: function () { act({ action: cat === 'drug' ? 'drug' : cat === 'food' ? 'eat' : 'use', drug: subId }) },
            }, cat === 'addict' ? t('bite') : t('take')),
            React.createElement('button', {
              className: 're-btn',
              onClick: function () { setDrugOpen(!drugOpen) },
            }, drugOpen ? t('hideIntro') : t('seeIntro')),
            React.createElement('button', {
              className: 're-btn', disabled: busy,
              onClick: function () { act({ action: 'drugClear' }) },
            }, t('clearAll'))),
          ((data && data.withdrawals) || []).length
            ? React.createElement('div', { className: 're-alert is-error' },
                t('wdHead') + data.withdrawals.map(function (w) { return t('wdItem', { name: snm(w.id, w.name), h: w.hours, s: w.streak }) }).join(t('wdJoin')))
            : null,
          data && data.grapefruit && data.grapefruit.active
            ? React.createElement('div', { className: 're-alert' },
                t('gfAlert', { n: data.grapefruit.hoursLeft }))
            : null,
          drugOpen
            ? React.createElement('div', { className: 're-intro' },
                React.createElement('div', null, (currentSub && sintroT(currentSub.id, currentSub.intro)) || '—'),
                React.createElement('div', { className: 're-hl' },
                  React.createElement('span', { className: 're-hi' }, t('halfLife')),
                  t('hlLine', { n: currentSub ? currentSub.halfLifeHours : '—', eff: effectText || '—' }) + (currentSub && currentSub.cyp3a4 ? t('cypTag') : '')))
            : null,
          activeList.length
            ? React.createElement('div', { className: 're-chips' },
                activeList.map(function (d) {
                  return React.createElement('span', { key: d.id, className: 're-chip' },
                    React.createElement('i', null),
                    snm(d.id, d.name),
                    React.createElement('span', null, d.remainHours + 'h'))
                }))
            : null),
        BigCurve({ item: current }),
        React.createElement('div', { className: 're-list' }, groupBlocks),
        React.createElement('div', { className: 're-card' },
          React.createElement('div', { className: 're-dhead' },
            React.createElement('b', null, t('injTitle')),
            React.createElement('span', { className: 're-dval' },
              settings.injectPrompt ? t('injOn') : t('injOff'))),
          React.createElement('div', { className: 're-rowline' },
            React.createElement('button', {
              className: 're-btn' + (settings.injectPrompt ? ' is-on' : ''), disabled: busy,
              onClick: function () { act({ action: 'settings', injectPrompt: !settings.injectPrompt }) },
            }, settings.injectPrompt ? t('injBtnOn') : t('injBtnOff')),
            React.createElement('span', { className: 're-hint' }, t('injHint'))),
          settings.injectPrompt
            ? React.createElement('div', { className: 're-intro' },
                React.createElement('div', { style: { whiteSpace: 'pre-wrap' } }, (data && data.promptPreview) || '…'))
            : null))
    }

    function TabTitle() {
      return React.createElement('span', null, '真实内分泌')
    }

    function HeaderButton(props) {
      return React.createElement('button', {
        type: 'button',
        className: 're-btn',
        title: '打开真实内分泌面板',
        onClick: props.open || props.onClick,
      }, '真实内分泌')
    }

    exports.apply = function (ctx) {
      ensureStyle()

      var rightBar = ctx.sidebarRight || (typeof ctx.get === 'function' ? ctx.get('sidebarRight') : null)
      var tabTypes = ctx.sidebarRightTabs || (typeof ctx.get === 'function' ? ctx.get('sidebarRightTabs') : null)

      function openPanel() {
        if (!rightBar || typeof rightBar.openTab !== 'function') throw new Error('right sidebar unavailable')
        rightBar.openTab(TAB_KIND, { params: {} })
      }

      ctx.slots.inject('conversation.session.header.actions', function () {
        return ctx.slots.register({
          name: 'conversation.session.header.actions',
          id: 'real-endocrine',
          order: 33,
          label: function () { return '真实内分泌' },
          inject: function () { return { open: openPanel } },
        }, HeaderButton)
      })

      if (tabTypes && typeof tabTypes.register === 'function') {
        ctx.effect(function () {
          return tabTypes.register({
            id: TAB_ID,
            kind: TAB_KIND,
            priority: 'builtin',
            title: function () { return '真实内分泌' },
          })
        }, 'real-endocrine: tab type')

        ctx.slots.inject('sidebar.right.pane.tab', function () {
          return ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, Panel)
        })

        ctx.slots.inject('sidebar.right.pane.tab.title', function () {
          return ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, TabTitle)
        })
      } else {
        console.warn('[dsh-real-endocrine] sidebar tab types unavailable: the panel stays closed')
      }
    }

    return module.exports
  },
})
