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
| Risk distance (%) | 1 | Positive finite percentage of mid-price; planned loss after spread |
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

Example at defaults: M 105.915, S 0.81, D=R=1.05915. Long entry 106.32, SL 105.26085, TP 107.37915. Short entry 105.51, SL 106.56915, TP 104.45085. Both planned risk and reward after spread = 1.05915 per unit. Output is formatted to the selected decimal places; planned after-spread ratio is shown to three decimals.

### Compact and floating behavior

The calculator has a narrow layout, two-column inputs and a three-column Entry/SL/TP result row. Notes are collapsed. The original calculator was tested at 460×560 content pixels; added navigation occupies some extra vertical space in the ordinary page. The floating view moves only `main`, so app navigation remains in the opener and floating calculator retains its original compact layout.

`Floating window` uses the browser's Document Picture-in-Picture API when available (desktop Chrome/Edge supported versions). Existing DOM, event handlers, inputs and selected direction move into a 460×560 requested window, with copied styles. All calculator element lookups use `uiDocument`. `Return to tab`, closing the floating window or its pagehide restores the same main element, values and selection. The opener tab must stay open. Initial screen position is controlled by the browser, not forced top-left. Unsupported/failing browsers show instructions instead of pretending that a tab is a floating OS window. Native window behavior requires native-browser verification; embedded-browser rendering alone is insufficient evidence.

## 3. Equity Modeling

### Editable assumptions

| Input | Default | Units / constraints |
|---|---|---|
| Starting equity | 500 | Positive finite monetary/account units |
| Win probability | 67 | Percentage 0–100 inclusive; independent wins |
| Projected weeks | 12 | Whole modeled elapsed weeks, 1–520 |
| Recorded trade events | 45 | Positive whole event count between selected start and as-of dates; drives average pace |
| Start date | 6 Nov 2026 | Selected date corresponding to starting equity |
| Recorded events as of | 4 Dec 2026 | Selected fixed observation date, after start; does not advance automatically |
| Elapsed calendar days | 28 | Read-only difference of as-of minus start, including weekends |
| In X calendar days | 10 | Whole days 0–36,500 ahead of as-of date |
| Margin | 50 | Percentage of current equity, >0 and ≤100 |
| Position leverage | 10 | Positive finite multiple of margin |
| Risk per trade (% of position value) | 1.1 | Single title above input; positive finite percentage of position value, not equity; no separate helper below |
| Win / loss payoff ratio | 1 | Positive finite ratio; win move = loss move × payoff |

Assumptions regenerate automatically on initial load/restoration. After edits the old chart/table are hidden and a Regenerate action is required. No stale projection is presented as current. A running worker is terminated on new edits/generation. This model's payoff and position move are independent of the trade calculator's own risk/RRR inputs.

### Event sizing and timing

For current equity E, margin = E × margin%/100; position = margin × leverage; loss P&L = −position × lossMove%/100; win P&L = position × lossMove%/100 × payoff. Update E after every event and resize the next position. Let loss fraction L=marginFraction×leverage×positionMoveFraction and win fraction W=L×payoff; balances multiply by 1−L on loss or 1+W on win. Require 0<L<1 and W positive and finite. No intermediate rounding, costs, deposits or withdrawals.

Confirmed default example: E=800 → margin400 → position4000 → P&L ±44 → E844 or756. Equity changes ±5.5%, not ±1.1%. Defaults represent 67 independent wins per 100 opportunities in probability terms, not a guaranteed fixed number of wins in every block of 100.

Average events/week T=recordedEvents×7/elapsedCalendarDays. Week w endpoint n(w)=floor(w×T+0.5), including n(0)=0. Default T=11.25, 2.25 per weekday on average, endpoints 11,23,34,45. Calendar days include weekends; no weekend trades are scheduled. Selected dates label elapsed weekly endpoints; no dated daily trading calendar or actual historical week balances are inferred. More generally the user is specifying an average weekly event pace, not precise within-week order times.

The original Python horizon is 850 events, with a final capped weekly bucket; the app instead models the entered number of full elapsed weeks. At default pace 76 full weeks means 855 events, not the source's capped 850. Exact n=850 quantiles remain a validation reference. Default app horizon is 12 weeks, not an assumed historical week four or a fixed 850-event simulation.

### Exact distributions, quantiles and numeric bounds

At week endpoint n, K~Binomial(n,p). logBalance(k)=log(start)+k×log(1+W)+(n−k)×log(1−L). This is exactly the source's independent multiplicative model. The normalized PMF is computed by recurrences around the binomial mode; 0%/100% wins have deterministic distributions. Quantiles use the first win count whose cumulative probability reaches 0.025,0.10,0.50,0.90,0.975 (CDF numerical tolerance 1e−14). There is no quantile interpolation or Monte Carlo sampling noise.

Weekly median and central 80%/95% ranges are pointwise prediction ranges conditional on assumptions; discreteness means coverage may be at least the nominal percentage. They are not confidence intervals, verified win rates or whole-path coverage. The original simulation's empirical whole-horizon coverage is retained only in reference validation, not asserted for edited app models.

The calculation runs in a Web Worker. Horizon is capped at 520 weeks and final endpoint at 50,000 events. Each week's PMF is released rather than retained. Log balances prevent intermediate equity overflow. Balances outside finite numeric display range are labelled `Beyond numeric range`; no Infinity/NaN is presented as valid equity. A chart with amounts above 10^18 displays an explicit readable-monetary-range message asking for a shorter horizon; it does not show unreadable scientific ticks as money. Worker startup/errors and invalid assumptions show a status message and do not present a successful calculation.

### Chart, table and actual comparisons

- Chart defaults to first 12 weeks (capped by modeled horizon); alternatives first26/all. Linear and logarithmic scales. Shaded central 95%/80% bands, median line, actual markers. Hover titles include values; all data also appear in the table. Both chart scales display actual monetary amounts, never raw log values or powers of ten. Display currency defaults to GBP (£), with USD ($), EUR (€) or account units available; this changes labels only, not balances or exchange rates. The y-axis is labelled Equity plus its currency/unit. Linear ticks use sensible 1/2/5 step spacing; log ticks use actual 1/2/5 monetary amounts at appropriate decades. Large ticks may spell out billion/trillion/quadrillion. Log scale is explained as multiplication rather than equal cash steps. Zero actuals are omitted from log plots with a message, but remain in the table.
- Week-by-week table includes week0, calendar date, cumulative event count, five quantiles, entered actual and its percentile. Scrollable table supports the whole modeled horizon. Display balances have at most two decimals, currency symbols and thousands separators; positive balances below 0.01 are labelled below that display precision. Underlying calculation is unrounded.
- The comparison section shows an orange Equity value range summary for the selected week even with actual balance blank: week/event count, currency, median, central 80% lower–upper and central 95% lower–upper, taken directly from the same weekly quantile logs as chart/table. Changing week or display currency updates immediately, independently of chart scale/horizon; regenerating assumptions updates the summary and any recorded actual percentile. Invalid/blank comparison weeks show a bounded validation message. No actual is created by viewing a range.
- Actual week defaults1 and the selected comparison week is session-persisted; actual balance starts blank. Valid week is integer 0 through modeled horizon; balance finite and ≥0. Entering a week replaces that week's prior entry, not a fabricated new observation. Percentile=100×(probability below actual + half probability tied). Ties compare log balances within 1e−10. Week0 at start equity is 50th midrank percentile. Zero balance has percentile0 because supported model balances stay positive. Percentiles are comparisons, not next-trade forecasts.
- Changed assumptions recalculate entered actuals' percentiles. Actuals outside a shortened horizon remain in session but are omitted from that shorter chart/table; re-extending the horizon exposes them again. Clear removes all actual entries. Session actuals are not a permanent ledger or cross-device sync.
- CSV download includes week,ISO calendar date,event count, five unrounded representable quantiles, actual and midrank percentile for all modeled weeks. Out-of-range numeric values are explicitly labelled. Download is created client-side; no upload.

## 4. Provenance, maintainability and acceptance checks

`reference/simulate.py`, `chart_template.html`, `README.txt`, `validation.json` are copies of the supplied validated simulator. Workbook is user-owned and not committed. Python requires locally available numpy/openpyxl and approved workbook access; no Python runs in the browser. The original cloud source was not modified. Validation includes the confirmed sizing example, half-up event endpoints, independent closed-form agreement, and exact terminal n=850 reference quantiles.

`node test.cjs`: trade calculations, selection, validation, precision, percentage edits, unsupported floating browser. `node equity-test.cjs`: PMF vs independent small-n formula, sizing example, weekly endpoints, original exact reference quantiles, tied percentiles, 0/100% wins, bounds and 520-week log-space calculation. `node ui-test.cjs`: in-memory DOM/worker checks for table, SVG coordinates, actuals, invalidation and session/navigation behavior; this is not a pixel or native-browser test. `validation/current.json` records current test evidence and explicit limitations. Changes require proportionate checks plus live visual inspection for affected views, chart/table, actuals and navigation/persistence. New UI testing must not overwrite real user actuals or imply native floating verification without observing it.

Publish an atomic Git tree/commit where feasible, fast-forward main with expected-head protection, and verify Pages success for that exact commit. Inspect canonical live URL and modeling navigation. Preserve backup/history and report any verification limit accurately. Keep this specification, current behavior, tests and `skills/trade-calculator-guardrails/SKILL.md` aligned on scoped updates. Installed personal skill invocation: **$trade-calculator-guardrails**.

`node verify.cjs` runs all three regression suites, checks the original calculation/validation script and skill frontmatter/spec linkage, and writes `validation/current.json` with source hashes. After Pages succeeds, `node live-verify.cjs <app-source-commit>` checks HTTP 200 and exact hashes at the canonical URL and all five other runtime asset URLs, saving `validation/live-http.json`. That record identifies the tested app-source commit; later evidence-only commits can have a different head while serving identical runtime assets. HTTP/source agreement is not visual QA.

Native desktop Chrome verification and inspected screenshots are recorded in validation/visual.json after the user opened the app. Earlier URL-discovery blockage is historical, not a continuing claim of failure. The visual pass found and corrected original-position restoration after floating close and monetary y-axis units. Screenshots exclude Chrome tabs/address/bookmark chrome; an external voice overlay, when present, is not part of the app. Test-only actual balance fixtures are cleared before handover.
Modeling stylesheet/scripts and worker imports use a release query parameter so a normal load does not combine new HTML with cached old chart scripts. Update that token on scoped asset releases.

Chart display horizon changes redraw immediately without regeneration; they cannot extend the computed model. A visible note states the displayed endpoint and modeled total, and instructs increasing Projected weeks and regenerating if a requested display window exceeds that total.

### Linked dates and independent target endpoint

Date inputs use ISO calendar dates. UTC integer day arithmetic avoids DST/timezone shifts; invalid dates and as-of dates equal to or before start are rejected. Starting equity belongs to start date. Recorded events belong to the fixed selected as-of date. Elapsed days are derived, never an independent editable assumption. Date/ahead edits follow the same invalidate/terminate/regenerate flow as other assumptions and are session-restored. Older saved states without dates use the documented defaults and derived days.

Expected cumulative target events = recordedEvents × (elapsedDays + daysAhead) / elapsedDays; modeled target count = floor(expected + 0.5). Default 45 events / 28 days and 10 days ahead gives 61.0714 expected, 61 modeled after-event events on 14 Dec 2026, not the workbook rounded-pace 65. At daysAhead=0, the recorded 45-event endpoint is retained. The target uses the same binomial quantile engine and position sizing, independently of Projected weeks/chart window; no lookup clamping to weekly rows or single random path. Target count separately capped at 50,000; invalid target inputs invalidate the displayed projection, rather than showing stale output.

Key dates panel states start/equity, as-of/events, derived days, unrounded average pace (display rounded only), target date and cumulative expected/modeled events, target median and central 80%/95% in selected display currency. Total Projected weeks remains weeks FROM START, with endpoint date shown explicitly (12 weeks from 6 Nov ends 29 Jan 2027). Weekly table/CSV, chart ticks/tooltips and comparison summary carry dates start + 7×week. Chart scale/window/currency changes retain date/target semantics. Legacy weekly actuals remain week-keyed; new dated actuals retain their calendar dates when start date changes. No weekend scheduling or automatic moving as-of date is implied.

Historical Python reference retains original source provenance; the browser's linked dates use the user's confirmed unrounded empirical pace and exact after-event distributions, replacing historical rounded/day and pre-event single-path lookup behavior.

Assumption edits clear the displayed sizing/pace as well as hiding all derived chart/table/target/comparison output, until successful regeneration. Arbitrary starting equity, valid date pairs and recorded counts drive the same formulas; defaults are not fixed constraints. Date regression covers year transitions, leap days, DST boundaries and UTC/London/New York runtimes.

The key dates panel also shows NOW / as of the selected observation date: exact entered cumulative recorded-event endpoint, modeled median and central 80%/95% after those events. This is a modeled distribution, not an assumed actual balance. Both observation and target summaries always carry date, cumulative modeled events, currency and all five quantiles. Recorded events must be a positive whole count; the observed endpoint is never approximated by a weekly alias.

### Actual equity on any selected calendar date

A separate dated comparison complements the preserved weekly comparison. Comparison date defaults to selected as-of date on first generation, then stays explicitly selected and session-restored. For date d on/after start: elapsed = UTC day(d)−UTC day(start), expected cumulative events = elapsed×recordedEvents/derivedElapsedDays, modeled n=floor(expected+0.5). At the selected observation date, use the exact entered recorded count. Date distributions use the same endpoint/binomial engine and all current strategy assumptions. No interpolation of weekly quantiles, pre-event offset or rounded-week alias is used. Date endpoint has its own 50,000-event bound and may lie outside the weekly horizon; a visible note explains when it is outside the displayed chart. Invalid comparison date clears its status rather than showing an unrelated percentile.

Optional actual equity is finite and non-negative. Submit records/replaces that date’s actual, limited to 100 dated entries per session. Actuals are blank by default; no modeled median is recorded as achieved equity. Same-date percentile uses the existing midrank formula at that exact event count. Inside/outside central 80% and 95% compares log(actual) with unrounded quantile boundaries, inclusive within log tolerance 1e−10. Zero actual is outside both positive ranges and percentile0. The readable summary shows comparison date, elapsed days, recorded vs estimated event count, currency, all five quantiles, actual/membership/percentile if entered. A separate table retains dated entries with those same outputs. Changed assumptions recalculate all dated comparisons; dates before a changed start or beyond event limits show Unavailable, retained rather than silently removed. Clear dated actuals only clears this dated store, while Clear entered actuals clears legacy weekly entries.

Dated actuals use sessionStorage.equityModelState.datedActuals keyed by ISO date; compareDate is saved separately. Legacy sessions without this field retain original weekly actuals and acquire anchored date defaults. Both old and dated actuals stay independent of the calculator. For a weekly endpoint matching a dated actual, the weekly table/CSV uses the date-specific balance in preference to a legacy weekly balance; both stores otherwise persist. Weekly CSV includes matching dated actuals but does not export off-week dated entries; the dated comparison table contains those.

Chart bands/median include exact observed, target, selected-comparison and dated-actual endpoints inside the selected chart window, inserted in elapsed-date order alongside weekly endpoints. The median is a continuous line with invisible weekly hover targets, not decorative dots. The selected comparison date has a labelled dashed vertical guide; date-reference quantiles remain in bands/line without extra dots. Actual markers use exact fractional elapsed-week positions, not rounded weeks. Up to six actual markers have visible date/amount labels; larger sets use numbered markers with a visible matching date/value key below the chart. Every plotted actual is identified in that key. When dated and legacy actuals share a date, the dated entry takes precedence in chart/table; the legacy entry remains stored. The dashed guide is labelled Selected model date, clearly distinguished from Actual. All amounts affect chart scaling. Tooltips expose exact date/event/range values. Shading joins endpoints visually; it does not calculate intraday probabilities. Both log/linear scales and display-currency changes rerender all weekly/date/observed/target summaries. Zero actuals are excluded from log plots with explanation but kept in tables. A chart with all balances below 0.000001 monetary units reports precision limits rather than constructing zero-step axes; representability labels remain explicit in tables.
