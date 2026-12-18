# dsh-real-endocrine

현실 생리학을 바탕으로 내분비계를 모델링하는 DeepSeek Harness 플러그인. 호르몬·주기·약물·음식·중독물질·질병·현실 조건을 서로 다른 층으로 나누고, 층 사이는 실제 의학 관계로 영향을 주고받습니다. 오른쪽 패널은 한·영·중 3개 언어(기본 한국어), 기본으로 꺼진 「말투」 프롬프트 주입이 함께 들어 있습니다.

![실내분비 패널 (한국어)](docs/screenshots/panel-ko.jpg)

## 특징

**호르몬 엔진 (28종)**
- 모든 호르몬에 주간 리듬: 코르티솔은 새벽 6-8시 정점, 멜라토닌은 해가 진 뒤 올라 새벽 2-4시 최고, TSH는 밤 최고·오후 최저, 성장호르몬은 수면 후 첫 번째 피크가 가장 크다…
- 월경 주기는 실제 날짜로 구동: 마지막 월경 시작일을 설정하면 단계가 날짜에 따라 자동 진행. 배란일 = 주기 길이 − 14(황체기는 약 14일 고정). 에스트라디올·프로게스테론·LH·FSH·테스토스테론 5종은 주기 곡선을 돈다
- 임의의 호르몬을 ±80까지 밀고 당기고, 각자 시간상수로 감쇠

**섭취층 (44종, 공용 반감기 대사)**
- 약물 16종·음식 17종·중독물질 11종을 각자 반감기로 감쇠, 중첩 가능
- 7일 연속 사용·24시간 이상 끊으면 금단, 금단이 다시 호르몬을 끌어당긴다
- 자몽은 24시간 동안 CYP3A4 경유 물질의 대사를 붙잡는다(반감기 2배)
- 경구 피임약은 28일간 주기를 대접(무배란), 긴급 피임약은 이번 주기만

**질병 시스템 (24종: 신체 14 + 심리 10)**
- 무작위 발병 없음, 현실 조건에서 유도: 수면(정상/늦잠/부족), 스트레스(0-100 슬라이더), 날씨(정상/한파)
- 조건이 갖춰져야 발병, 조건이 사라져야 서서히 호전. 만성병은 수동 관리, 수동 중단 후엔 조건이 안 변하면 재발하지 않는다
- 주기 변조: 생리통은 생리 기간 필유, 월경 전 증후군은 늦은 황체기에만, 우울·불안은 황체기에 악화
- 각 질병은 호르몬 끌어당김, 가·중·중 3단계 표현, 말투 영향, 완화 약물을 가진다
- 식사가 질병을 직접 악화: 소금→고혈압, 맥주→통풍과 역류. 호르몬이 더 이상할수록 병이 더 무겁다(갑상기능항진/저하·고혈압 피드백)

**패널 (오른쪽 열 「내분비계」)**
- 개요 통계, 주기 4칸 점프, 28개 호르몬은 펼쳐서 높낮은 현실 영향 확인
- 약물/음식/중독물질 3개 표, 눌러서 소개·반감기·호르몬 효과 확인
- 현실 조건 카드, 질병 카드(발병/중단/조건 설명), 밀고당기기 카드
- 삼시세끼는 시각이 되면 자동으로 ‘먹었다’ 기록, 안 먹었다고 말하면 건너뛰기로 바꾸고(공복 호르몬 효과 동반)
- 오늘 섭취 카드: 먹은 것을 하루 단위로 나열, 최근 7일 보관
- 한/영/중 원클릭 전환, 기본은 한국어, 바꾸면 즉시 반영

**프롬프트 주입 (기본 꺼짐, 패널에서 한 번에 켬)**
- 매 단계 현재 실제 상태로 한 문단 생성: 시각, 주기, 호르몬 단계, 현실 조건, 삼시세끼, 체내 물질
- 생기는 말투 지시는 가장 무거운 몇 개만: 호르몬은 높낮음, 질병은 표현 단계(‘상태:’ 접두, 질병명 미표기), 주기 단계, 심야와 금단
- 데이터 나열이 아니라 어조 지시이며, 거부·권한·비가역 판단은 이 구절을 읽지 않는다

## 설치

DSH 플러그인 관리에서 이 저장소를 설치하고 활성화하면 오른쪽 열에 「내분비계」 패널이 나타납니다. 도구 쪽에는 `real_endocrine`가 등록됩니다.

## 자체 점검

```bash
node --check index.js && node --check client.js && node --check diseases.js
node test/selfcheck.mjs
```

1850개 이상의 단언으로 곡선 형태, 주기 모델, 약동학, 금단, 조건 유도 질병, 3개 언어 번역, 주입 텍스트를 커버합니다.

## 디렉터리 구조

```text
index.js            호스트: 엔진, 데이터 테이블, 도구, 주입
client.js           패널(글래스 스타일)과 3개 언어 사전
diseases.js         24종 질병 데이터 테이블
locale/             플러그인 이름과 소개의 한/영/중 번역
docs/DETAIL.md      상세 설계와 경계 설명
test/selfcheck.mjs  자체 점검 스위트
```

## 면책 조항

모든 수치는 0-100의 **행동 스케일**로, 어조와 패널 표현을 구동하기 위한 것이지 의학 검사 지표가 아닙니다. 이 플러그인은 어떤 의학적 조언도 제공하지 않습니다. 심리 관련 문구는 표현만 기술하며, 진단하지 않고 판단하지 않습니다.

## License

MIT © 2026 Valkyrie

---

# dsh-real-endocrine

**English:** A DeepSeek Harness plugin that models the human endocrine system on realistic physiology — 28 hormones with circadian rhythms and menstrual-cycle curves, 44 ingestible substances (16 drugs / 17 foods / 11 addictives) metabolized by their own half-lives, 24 diseases derived from sleep, stress and weather conditions instead of random rolls, automatic meal logging, a tri-language panel (Korean default, English, Chinese), and an optional style-hint prompt injection that is off by default.

![Real Endocrine panel (English)](docs/screenshots/panel-en.jpg)

Layers — hormones, cycle, drugs, foods, addictives, diseases, real-world conditions — influence each other the way real medicine says they do.

## Features

**Hormone engine (28)**
- Every hormone carries a circadian rhythm: cortisol climbs to a 6–8 am peak, melatonin rises after dark and peaks at 2–4 am, TSH is highest at night and lowest in the afternoon, growth hormone's first post-sleep spike is the largest…
- The menstrual cycle is driven by real dates: set the last period start date and phases advance with the calendar; ovulation day = cycle length − 14 (a fixed ~14-day luteal phase). Estradiol, progesterone, LH, FSH and testosterone follow cycle-keyed curves
- Push any hormone by ±80; each decays on its own time constant

**Intake layer (44 items, shared half-life metabolism)**
- 16 drugs, 17 foods, 11 addictives decay on their own half-lives and can stack
- Seven consecutive days of use, or a 24-hour break, triggers withdrawal — withdrawal itself pulls hormones
- Grapefruit holds CYP3A4 substrates for 24 hours (half-life doubles)
- The combined pill takes over the cycle for 28 days (anovulatory); emergency contraception only covers the current cycle

**Disease system (24: 14 physical + 10 mental)**
- No random rolls — diseases derive from real conditions: sleep (normal / late / exhausted), stress (0–100 slider), weather (normal / cold)
- Meet the conditions and it starts; clear them and it slowly recovers. Chronic diseases are manual-only; a manual cure holds while conditions stay unchanged
- Cycle modulation: dysmenorrhea always appears during the period, PMS only in the late luteal phase, depression and anxiety worsen in the luteal phase
- Each disease carries hormone tugs, three severity levels, speaking-style effects and relieving medication
- Food worsens disease directly: salt → hypertension, beer → gout and reflux; the more abnormal the hormones, the heavier the disease (hyper/hypothyroidism and hypertension feedback)

**Panel (right rail, "Endocrine")**
- Overview stats, click-to-jump cycle phases, 28 hormones expandable to realistic high/low effects
- Drug / food / addictive tables with summaries, half-lives and hormone effects
- Conditions card, disease card (trigger / cure / condition notes), push-and-pull card
- Meals auto-mark as eaten at their hours; say you skipped and it flips to skipped (with fasting hormone effects)
- Today's intake card lists everything consumed per day, kept for the last seven days
- One-click Korean / English / Chinese, Korean by default, applied live

**Prompt injection (off by default, one click in the panel)**
- Each step assembles one paragraph from the live state: clock, cycle, hormone levels, conditions, meals, substances in the body
- Only the heaviest style commands are included: hormone high/low, disease severity (prefixed "state:", disease names never shown), cycle phase, late night and withdrawal
- These are tone instructions, not data dumps; refusal, permission and irreversible-action judgments never read this section

## Install

Install this repository from the DSH plugin manager and enable it; the "Endocrine" panel appears in the right rail and the tool `real_endocrine` is registered.

## Self-check

```bash
node --check index.js && node --check client.js && node --check diseases.js
node test/selfcheck.mjs
```

1850+ assertions covering curve shapes, the cycle model, pharmacokinetics, withdrawal, condition-derived diseases, all three languages, and the injected text.

## Directory layout

```text
index.js            host: engine, data tables, tool, injection
client.js           panel (glass style) and the three language dictionaries
diseases.js         24-disease data table
locale/             plugin name and description in Korean / English / Chinese
docs/DETAIL.md      detailed design and boundaries
test/selfcheck.mjs  self-check suite
```

## Disclaimer

All values are 0–100 **behavior scales** driving tone and panel display — not medical lab figures. This plugin gives no medical advice. Psychological copy only describes presentation; it never diagnoses and never judges.

## License

MIT © 2026 Valkyrie

---

# dsh-real-endocrine

按现实生理建模的内分泌系统 DSH 插件：激素、周期、药物、食物、成瘾物、疾病、现实条件分层建模，层与层按真实医学互相影响，右侧面板韩/英/中三语（默认韩语），附带默认关闭的「说话方式」提示词注入。

![真实内分泌面板（中文）](docs/screenshots/panel-zh.jpg)

## 特性

**激素引擎（28 条）**
- 每条激素都有昼夜节律：皮质醇凌晨爬升 6-8 点到顶、褪黑素天黑后升起凌晨 2-4 点最高、TSH 夜里最高下午最低、生长激素入睡后第一峰最大……
- 月经周期由真实日期驱动：设定上次月经开始日期，阶段随日期自动推进；排卵日 = 周期天数 - 14（黄体期固定约 14 天），雌二醇、孕酮、LH、FSH、睾酮五条按周期关键点曲线走
- 手动推拉任意一条激素（±80），按各自时间常数衰减

**摄入层（44 种，共用半衰期代谢）**
- 药物 16 种、食物 17 种、成瘾物 11 种，按各自半衰期衰减，可叠加
- 连用七天、断用超 24 小时会戒断，戒断本身拉动激素
- 西柚 24 小时内拖住走 CYP3A4 的物质代谢（半衰期翻倍）
- 短效避孕药接管周期 28 天（无排卵）、紧急避孕药只管本轮

**疾病系统（24 种：生理 14 + 心理 10）**
- 不随机发病，由现实条件推导：作息（正常/晚睡/缺觉）、压力（0-100 拖动条）、天气（正常/转冷）
- 条件满足病才起、条件撤了慢慢好；慢性病手动管理；手动中断后条件不变不复发
- 周期调制：痛经经期必然出现、经前综合征只在晚黄体期、抑郁焦虑黄体期加重
- 每个病带激素拉扯、轻中重三档表现、说话影响、可缓解药物
- 饮食直接加重疾病：盐→高血压、啤酒→痛风与反流；激素越离谱病越重（甲亢/甲减/高血压反馈）

**面板（右栏「真实内分泌」）**
- 概览统计、周期四格点跳、28 条激素可展开看偏高偏低的现实影响
- 药物/食物/成瘾物三张表，点开看简介、半衰期、激素效应
- 现实条件卡、疾病卡（触发/中断/条件说明）、推拉卡
- 三餐到点自动记「吃过」，没吃说一声改成跳过（带空腹激素效应）
- 今日摄入卡：按天列出吃进去的每样东西，存盘保留最近七天
- 韩/英/中 一键切换，默认韩语，跟随语言即时生效

**提示词注入（默认关，面板一键开）**
- 每轮按当前真实状态拼一段：时刻、周期、激素档位、现实条件、三餐、体内物质
- 生效的说话指令只给最重的几条：激素风格按偏高偏低、疾病按表现档位（带「状态：」前缀、不点病名）、周期阶段、深夜与戒断
- 是语气指令不是数据罗列，拒绝权限等判定不读取该段

## 安装

在 DSH 插件管理中安装本仓库并启用，右栏即可看到「真实内分泌」面板；工具侧会注册 `real_endocrine`。

## 自检

```bash
node --check index.js && node --check client.js && node --check diseases.js
node test/selfcheck.mjs
```

1850+ 条断言，覆盖曲线形状、周期模型、药代、戒断、疾病条件推导、三语翻译与注入文本。

## 目录结构

```text
index.js            宿主：引擎、数据表、工具、注入
client.js           面板（澎湃柔光玻璃风）与三语字典
diseases.js         24 种疾病数据表
locale/             插件名与简介的韩/英/中翻译
docs/DETAIL.md      详细设计与边界说明
test/selfcheck.mjs  自检套件
```

## 免责声明

所有数值是 0-100 的**行为刻度**，用于驱动语气与面板表现，不是医学化验指标；本插件不构成任何医疗建议。心理相关文案只描述表现、不下诊断、不带评判。

## License

MIT © 2026 Valkyrie
