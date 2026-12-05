# Trade Calculator and Equity Modeling — functional specification

Maintained reference for the implementation in this repository. Canonical entry URL: **https://ceofounder.github.io/trade-calculator/**. Both tools remain under that same GitHub Pages app, on distinct navigation views. This specification describes implemented behavior, not trading recommendations.

## 1. Architecture, navigation and data

- Static HTML/CSS/JavaScript, served from `main` repository root by GitHub Pages. No server computation, AI API, tokens, account login, quote feed or broker connection. Nothing submits an order.
- Entry view `index.html` is the original Trade calculator. `equity.html` is the separate Equity Modeling view. App-view links appear on both. Navigation is ordinary same-origin page navigation with independent session state, not one shared input form.
- Trade state uses `sessionStorage.tradeCalculatorState`; modeling uses `sessionStorage.equityModelState`. Data stays in that browser tab's session, not durable cross-device storage. Storage failures are tolerated; values may reset when the session closes. Trade security is text only, not a security-search service. Actual balances are user-entered only.
- Before adding modeling, original `index.html`, `test.cjs`, `README.md` were retained in `baseline/`. `baseline/BASELINE.md` identifies commit `a9d0234140e1fb81ad979b82070d598c1be4714f`. The original calculation and validation logic remains unchanged; navigation/session restoration is an additional script. A focused floating-window lifecycle fix restores main to a marker at its original position, preserving navigation order. Baseline files are recovery references, not current runtime files.

## 2. Trade calculator

### Inputs and defaults

| Input | Default | Meaning / validation |
|---|---|---|
| Security (optional) | blank | Free text label, max 80 characters; no lookup |
| Price decimal places | 4 | Integer 0–10; display precision, not exchange tick size |
| SELL / bid | 105.51 | Positive finite closing-sell/open-short quote |
| BUY / ask | 106.32 | Positive finite opening-buy/closing-short quote; ask ≥ bid |
| Risk distance (%) | 2.24 | Positive finite percentage of mid-price; planned loss after spread |
| Reward / risk (RRR) | 1 | Positive finite reward divided by risk; 1 means 1:1 |

No direction is selected by default. Long and Short are exclusive controls. Inputs update calculations immediately; results appear only for the selected direction. Session restoration may restore a previous selection.

### Calculation and spread semantics

Let M = bid + (ask − bid)/2; spread S = ask − bid; risk D = M × entered percentage/100; reward R = D × RRR.

| Direction | Executable entry | SL closing quote | TP closing quote |
|---|---|---|---|
| Long | current ask | bid level = entry ask − D | bid level = entry ask + R |
| Short | current bid | ask level = entry bid + D | ask level = entry bid − R |

Actual quote-side distances are entry − SL = D and TP − entry = R for Long, and SL − entry = D and entry − TP = R for Short. These account for entry/exit spread once; do not add or subtract it again. Basis is mid-price, not percentage of entry, leverage, account equity or margin. Fees/slippage/funding/gaps and changing execution spreads are not predicted.

Reject crossed or nonpositive/non-finite quotes, invalid percentage/RRR, risk D ≤ current spread (stop could already trigger), nonpositive or non-finite SL/TP, and display rounding that collapses entry/SL/TP order. Invalid inputs clear midpoint, spread and all displayed prices and show an error; no stale valid prices remain. Rounded displayed levels can differ slightly from unrounded risk/reward. The app does not round to tick size or guarantee fills.

Example at 1% risk distance (other inputs at defaults): M 105.915, S 0.81, D=R=1.05915. Long entry 106.32, SL 105.26085, TP 107.37915. Short entry 105.51, SL 106.56915, TP 104.45085. Both planned risk and reward after spread = 1.05915 per unit. Output is formatted to the selected decimal places; planned after-spread ratio is shown to three decimals.

### Compact and floating behavior

The calculator has a narrow layout, two-column inputs and a three-column Entry/SL/TP result row. Notes are collapsed. The original calculator was tested at 460×560 content pixels; added navigation occupies some extra vertical space in the ordinary page. The floating view moves only `main`, so app navigation remains in the opener and floating calculator retains its original compact layout.

`Floating window` uses the browser's Document Picture-in-Picture API when available (desktop Chrome/Edge supported versions). Existing DOM, event handlers, inputs and selected direction move into a 460×560 requested window, with copied styles. All calculator element lookups use `uiDocument`. `Return to tab`, closing the floating window or its pagehide restores the same main element, values and selection. The opener tab must stay open. Initial screen position is controlled by the browser, not forced top-left. Unsupported/failing browsers show instructions instead of pretending that a tab is a floating OS window. Native window behavior requires native-browser verification; embedded-browser rendering alone is insufficient evidence.

## 3. Equity Modeling

### Key dates, assumptions and defaults

The assumptions form groups four explicit steps in one Key dates fieldset. Start and starting equity belong together; Recorded events as of and count belong together; Today is separate and read-only; lookahead counts FROM TODAY. The browser local calendar supplies Today, not a stored or editable observation date.

| Input | Default | Units / constraints |
|---|---|---|
| Start date | 6 Nov 2026 | Calendar date corresponding to starting equity |
| Starting equity on this date | 500 | Positive finite monetary/account units |
| Recorded events as of | 4 Dec 2026 | After start and on/before Today |
| Events between start and recorded-as-of dates | 45 | Positive whole recorded count; does not advance automatically |
| Today’s date | Current browser local date | Read-only, refreshed on load/focus/visibility and once per minute |
| In X calendar days from Today | 10 | Whole days 0–36,500 |
| Target date | Today + X days | Read-only calendar date |
| Elapsed calendar days | As-of minus start (28 at defaults) | Read-only; includes weekends |
| Win probability | 67 | Percentage 0–100 inclusive; independent outcomes |
| Projected weeks from start | 12 | Whole elapsed weeks from Start, 1–520 |
| Margin | 50 | Percentage of CURRENT equity, >0 and ≤100 |
| Position leverage | 10 | Positive finite multiple of margin |
| Risk per trade (% of position value) | 1.1 | Positive finite position percentage; single clean title above input, no separate helper |
| Win / loss payoff ratio | 1 | Positive finite win/loss ratio |

Visible pace calculation explicitly states Start → Recorded-as-of = derived days, and recorded count ÷ those days = average events/calendar day and events/week. Today never replaces that calibration anchor or its count. Fresh comparison date defaults to Today, independently editable. Use Today restores a following-Today comparison. A restored custom date remains selected.

### Event sizing and calendar mapping

For current equity E, margin=E×margin%/100; position=margin×leverage; loss P&L=−position×riskPerTrade%/100; win P&L=position×riskPerTrade%/100×payoff. Resize after every event. Loss fraction L=marginFraction×leverage×positionRiskFraction; W=L×payoff. Require 0<L<1 and W positive/finite. Balances multiply by 1−L or 1+W. No costs, cashflows, intermediate rounding, funding or taxes.

Confirmed default: E800 → margin400 → position4000 → P&L±44 → E844 or756. Default equity change is ±5.5%, not ±1.1%. Probability67% means independent opportunities, not guaranteed fixed67 wins in each100.

Let D=calendarDay(asOf)−calendarDay(start), R=recordedEvents/D. Use UTC integer day ordinals for calendar arithmetic, avoiding DST/timezone subtraction errors. Dates must be valid ISO calendar dates; D>0. Rate is NOT rounded before use. Average per week=7R; per weekday=7R/5. Week w date=start+7w days, n(w)=floor(7wR+0.5), n(0)=0. Default endpoints11,23,34,45. Calendar-day averaging includes weekend elapsed time; it does not schedule weekend trades.

For ANY selected comparison date d on/after start, expected cumulative events=(calendarDay(d)−calendarDay(start))×R; modeled n=floor(expected+0.5). At the recorded-as-of date use EXACT entered recorded count, never a nearest-week alias. Target date=Today+X calendar days, so target n=floor((target−start)×R+0.5). Today count uses the same rule. All distributions are AFTER the cumulative event count. On Today4Dec2026, defaults give target14Dec, expected61.0714, n61. On Today8Dec with calibration unchanged, target18Dec n68, Today n51, recorded-as-of n45 and weekly pace11.25 unchanged. X=0 targets Today, not an old recorded date.

Projected weeks always means total elapsed weeks FROM START, not weeks ahead of Today. Its endpoint is shown explicitly. Target/date comparisons are independent of chart window and weekly horizon; there is no silent clamping. Each target/comparison endpoint is capped at50,000 events. Original Python850-event horizon is historical reference, not app horizon;76 full weeks at default pace means855 events. Start/as-of dates and source workbook are not modified by the app.

### Model, output and numeric limits

At n events, K~Binomial(n,p). logEquity(k)=log(startEquity)+k×log(1+W)+(n−k)×log(1−L). Mode-centered normalized PMF recurrence handles p0/100 deterministically. Exact discrete quantiles are first cumulative probabilities reaching .025,.10,.50,.90,.975 (tolerance1e−14); no interpolation or Monte Carlo sampling noise. Pointwise central80/95 prediction ranges are not whole-path coverage, confidence intervals, guaranteed returns or a verified win rate.

A Web Worker calculates weekly, recorded-as-of, Today and target quantiles. Valid horizons1–520 weeks, at most50,000 events. Log balances avoid intermediate overflow; nonrepresentable amounts display Beyond numeric range, never valid Infinity/NaN. Charts above1e18 or entirely below0.000001 monetary units show readable-range messages instead of invalid axes. Table retains explicit small-value/representability labels.

Results show Recorded-as-of, Today and Target roles with their dates. References with the same cumulative modeled event count share ONE currency-formatted median/central80%/95% block, labelled Shared modeled range; distinct dates remain visible. Different event counts retain separate blocks. Target expected-count rounding remains visible even when its range is shared. Grouping is based on exact event count, never rounded displayed amounts. These are MODELED references, never assumed achieved actual balances. Date chain states calibration period and total modeled horizon endpoint. Assumption edits immediately derive date/pace preview, terminate stale worker work, hide dependent outputs and clear old sizing/pace; Regenerate is required. Initial load restores inputs and generates automatically. Worker/error states do not show stale successful results. A local-day change refreshes Today/target and regenerates; fixed calibration values remain unchanged. Custom comparison date stays custom; following-Today mode follows Today.

### Chart, weekly table and exports

Chart windows first12/first26/all redraw immediately, bounded by computed Projected weeks. Visible endpoint/total/date note explains clamping and instructs increasing Projected weeks plus regeneration when necessary. Linear and logarithmic axes show actual monetary amounts, separators and Equity(currency/unit), never raw logs, powers of ten or unexplained scientific notation. Linear1/2/5 steps; log actual1/2/5 decade amounts. Large ticks may spell billion/trillion/quadrillion. Log spacing is explained as multiplication.

Default display GBP (£), alternatives USD($), EUR(€), account units. Labels only; no FX conversion or formula changes. All date/weekly/actual summaries rerender on display changes. Table values max2 decimal places; positive below0.01 display below that precision; calculation stays unrounded.

Bands and continuous median contain exact weekly, recorded, Today, target, selected-comparison and confirmed-actual-date endpoints inside the chosen chart window. They join between endpoints for visualization, not intraday probability interpolation. Decorative median/reference dots are absent; invisible weekly hover targets retain values. One dashed selected-model-date guide has a visible date header, distinct from yellow actual markers. Chart date key names Start/week0, Recorded-as-of, Today and Target explicitly. Up to6 actual markers have nearby date/value labels; larger sets use numbered markers and a matching visible date/value key. Zero actual cannot appear on log axis; explanation/table retain it.

Weekly table includes week0, calendar date, cumulative events, five quantiles, CONFIRMED DATED actual and percentile. Legacy undated notes never populate observed columns. CSV exports those weekly columns, ISO dates and unrounded representable numerical quantiles; off-week actuals are in the dated table, not weekly CSV. CSV is generated client-side, not uploaded. Weekly modeled reference keeps editable week and orange median/80/95 summary, independently of the dated observed-balance input.

### Actual comparison and provenance

Enter an explicit comparison date and optional actual balance. Date may be future for modeled reference viewing, but observed actual submission requires date on/before local Today, finite balance≥0 and model date on/after Start. At most100 dated entries per session. Submit replaces that date’s balance; no actual is invented. Same-date quantiles and percentile use exact cumulative n at that date, not a rounded week. Percentile=100×(probability below actual + half tied mass), log tie tolerance1e−10. Range membership compares unrounded log values inclusively within tolerance; zero actual is outside positive bands, percentile0; starting balance at event0 is50th midrank percentile. Summary states actual date/value, percentile, inside/outside80/95, and modeled-reference meaning. Selected date beyond plotted horizon remains independently calculated with an explicit outside-chart note.

Dated table shows date, event count, entered amount, five quantiles, membership and percentile. Changed assumptions recalculate those references. Entries before a changed start or otherwise invalid stay saved with Unavailable, not silently deleted. Future/unconfirmed previously saved dated values remain flagged and excluded from actual markers, observed tables/percentiles, even after their date passes. An explicit valid observed submission is required to confirm them. Clear dated actuals is an explicit user action affecting that store only.

Older week-keyed entries have NO confirmed observation date or reliable provenance. Preserve raw week/value data in session and a separate dates-unconfirmed review table. Never infer an observation date from current Start, label them genuine actuals, or plot them as future observations. They are excluded from dated percentiles/actual chart markers/weekly observed columns until the user supplies an explicit real date and amount. The old weekly actual-entry form is replaced by a weekly modeled reference, reducing duplicate input paths. No automatic legacy deletion occurs.

SessionStorage.equityModelState schema2 stores assumption strings, fixed start/as-of/ahead, display choices, selected week, compareDate, comparisonMode(today/custom), legacy actuals, datedActuals and persistent unconfirmedDated flags. Today is read afresh, not restored as a stale date. Legacy sessions without dates use anchored defaults and derive days, ignoring old independently edited day counts. Existing selected comparison dates remain custom; fresh sessions default to Today. Storage failures are tolerated. Session data is not a durable ledger or cross-device synchronization.

## CSV exit test — separate third view

`threshold.html` is the separate third App views button. Calculator/model calculations and state are unchanged. Local CSV input (10 MB maximum), starting equity, margin, leverage, threshold (default 2.24%), Compute results. On load and Use Equity Modeling inputs, READ ONLY sessionStorage.equityModelState.values start/margin/leverage; absent values use model defaults 500/50/10. Local edits affect replay only, never write model state. No server/uploads, user-data persistence or dependencies. Editing any input clears results; stale file reads cannot render over changed inputs.

`threshold-core.js` parses quoted CSV/BOM/CRLF; require Trade number, Type, Date and time, Return %. Require positive integer IDs, one entry and at most one exit, matching direction and repeated Return %. Open entries counted/excluded; exported partial closes remain separate events. Invalid input fails explicitly. Starting equity positive finite, margin >0 and <=100, leverage positive finite; threshold positive finite and implied equity loss <100%. Numeric overflow/underflow fails with trade ID, never displays invalid equity.

For each completed record in ascending trade-number order, appliedPct=max(-threshold,min(threshold,exported Return %)). Keep outcomes inside inclusive bounds, cap profits/losses outside. Equity before -> margin=equity×marginPct/100 -> position=margin×leverage -> P&L=position×appliedPct/100 -> equity after=before+P&L. Recalculate size each event without intermediate rounding. Use recorded outcomes, NOT an assumed win probability or calendar pace. Defaults: 500 -> position2500; capped2.24% gives +/-56. Default position1.1% at equity800 gives +/-44, matching Equity Modeling. Show starting/ending equity, net P&L, total return and retained/profit-cap/loss-cap/open counts. Show every completed trade's source row, sequence, date, original/applied percentages, before equity, margin, position, P&L and closing equity. Separate every-source-row counting audit marks entries excluded. Download unrounded trade replay CSV; text rendering and formula-leading string neutralization preserved.

This replaces the earlier excursion/first-hit module. Use exported realized Return % at its supplied precision; no MFE/MAE or first-hit inference. It is a capped-final-return equity replay, not an executable stop-order backtest or reconstruction of overlapping positions. No extra fees/cash flows; source returns retain their export semantics. Amounts are starting-equity units; no FX conversion needed. No probability estimates, guarantees or recommendations. `threshold-test.cjs` checks independent compounding, proportional starting-equity scaling, +/-44 model equivalence, inclusive cap boundaries, ordering, quoted CSV, pair validation, open records, every-source-row audit, read-only model input import, UI and stale-read cancellation. User CSVs/screenshots are not committed.

## 4. Provenance, verification and publication

Repository baseline/ retains the pre-modeling calculator and source commit a9d0234140e1fb81ad979b82070d598c1be4714f. reference/simulate.py, chart_template.html, README.txt and validation.json retain original supplied Python source/evidence. Workbook stays user-owned, unchanged and uncommitted; locked workbook access is not retried. Python requires existing numpy/openpyxl and approved workbook access; browser uses no Python. Historical Python retains original horizon/provenance while app uses clarified calendar pace and exact after-event distributions.

node test.cjs checks calculator directions, spread/SL/TP/RRR, precision, invalid input and unsupported floating fallback. node equity-test.cjs checks independent small-n binomial agreement, n850 source quantiles, confirmed±44 sizing, half-up endpoints, probabilities0/100, bounds, UTC calendar/leap/DST/year mapping, exact non-week date comparisons, inclusive memberships, Today vs calibration anchoring. node ui-test.cjs checks worker invalidation, currency/scale/windows, table/CSV contents, session/migration, legacy preservation and exclusion, actual validation, local-day refresh/custom date state and calculator navigation/floating restore in memory. These are not visual/native-browser proof.

node verify.cjs runs suites, checks original calculator math/validation and skill frontmatter/spec linkage, writes validation/current.json/source hashes. After Pages success, node live-verify.cjs <source commit> verifies HTTP200 and exact six runtime hashes, saving validation/live-http.json. Native visual evidence is separately recorded; charts require actual screenshot inspection, floating behavior requires supported desktop browser. Full date-flow checks include arbitrary equity/date/count combinations, invalid/reversed/future-recorded intervals, new-day updates without moving calibration, both scales and horizon choices, no test actuals remaining, preserved unknown entries. Never claim visual verification from DOM-only tests.

Publish on existing main/root Pages at https://ceofounder.github.io/trade-calculator/ with expected-head protection. Verify final terminal deployment status and live source/rendered behavior. Keep this specification, code, tests, README and skills/trade-calculator-guardrails/SKILL.md aligned. Installed invocation $trade-calculator-guardrails; personal source must match repository source. Runtime release query tokens prevent mixed cached assets.

No screenshots of user data are published to public GitHub after automatic approval review rejected that action; local captures may be inspected, text validation may be saved. Earlier visual/evidence records remain historical; latest scoped evidence identifies its tested source and precise limits. No packages/runtimes are installed by this app workflow.

## Appendix A — Learning questions and why they matter

Purpose: understand how the program calculates a range of possible future account balances.

| Question | Why it matters |
|---|---|
| 1. What can happen after three draws? | We need the complete set of possibilities before calculating their probabilities. |
| 2. How many sequences contain a chosen number of wins? | We must count every way to reach that win total so we don't understate its probability. |
| 3. How likely is each possible win total? | These probabilities let us distinguish common results from unlikely ones. |
| 4. How does the number of draws affect deviation from the assumed win rate? | This explains how the spread of observed win percentages changes with sample size. |
| 5. What range of account balances could the strategy produce at a chosen endpoint? | Converting win totals into compounded balances gives the model's median and probability ranges. |
