# dsh-real-endocrine

[한국어](README.md) · **[English]**(README.en.md) · [中文](README.zh.md)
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
