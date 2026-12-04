# Trade calculator

Live: https://ceofounder.github.io/trade-calculator/

Enter security label, price decimals, sell/bid, buy/ask, risk distance (% of mid-price), and reward/risk ratio. Select Long or Short. Security is a label, not a quote lookup.

Mid-price M = (bid + ask) / 2. Planned risk D = M * percentage / 100. Planned reward = D * RRR. Both are measured from executable entry to closing quote AFTER spread, before fees and slippage.

Long entry = ask, closing quotes = bid: SL = ask - D; TP = ask + D * RRR.
Short entry = bid, closing quotes = ask: SL = bid + D; TP = bid - D * RRR.

Do not add spread twice. A stop distance at or inside the current spread is rejected. At bid 105.51 / ask 106.32, 1% and RRR 1: long SL 105.26085 / TP 107.37915; short SL 106.56915 / TP 104.45085. Both risk and reward are 1.05915 per unit after spread.

Compact layout. Floating window uses Document Picture-in-Picture in supported desktop browsers. Keep the opener tab open; closing the floating window returns the calculator and inputs to the tab. Unsupported browsers display instructions.

One HTML file; no dependencies or broker connection. Run node test.cjs. Invalid inputs and ambiguous display rounding clear results. Display decimals do not set exchange tick size; displayed values are rounded. Fees, slippage, gaps and funding are excluded. No orders are submitted.


## Equity Modeling view

Open equity.html from the app navigation. Editable starting equity, win probability, projected weeks, recorded events with selected start/as-of dates and derived calendar days, current-equity margin fraction, leverage, position loss move and payoff. Defaults reproduce the confirmed strategy: 500 start, 67% wins, 50% current-equity margin, 10x position, +/-1.1% of position, 1:1. At equity 800, position 4000 gives +/-44, not +/-8.80.

Exact binomial weekly quantiles use the same independent multiplicative model as reference/simulate.py. No Monte Carlo noise or server is needed. Pace is 45/28*7=11.25 events/week, 2.25/weekday. Cumulative half-up endpoints: 11,23,34,45. Default projection is 12 full modeled weeks; horizon is editable. The Python source's 850-event horizon is retained as a validation reference, not a hardcoded app cap or a claim about elapsed historical weeks.

Median and central 80%/95% prediction ranges are pointwise, not whole-path coverage. Actuals begin blank, support midrank percentile comparison for the same week, and persist only in the browser tab session. Chart defaults to first 12 weeks, with longer views and log scale. No costs, cashflows, intermediate rounding or profit guarantee. Inputs and worker work are bounded to 520 weeks and 50,000 events; beyond-numeric-range balances are explicitly labelled.

Run node test.cjs and node equity-test.cjs. The latter checks source n=850 exact quantiles, sizing, weekly pace, percentile ties and bounds. Original Python simulator, its chart template and validation are in reference/. Source workbook is user-owned and not committed. Original pre-extension calculator files are in baseline/, with its source commit recorded there.

Reusable skill: skills/trade-calculator-guardrails/SKILL.md, also installed as $trade-calculator-guardrails in the user's personal Codex skills directory. Native floating-window behavior must be tested in a supported desktop browser; embedded-browser checks alone do not prove OS window movement.

Full maintained functional reference for both tools: [FUNCTIONAL_SPEC.md](FUNCTIONAL_SPEC.md). Current durable validation evidence: [validation/current.json](validation/current.json). Run `node ui-test.cjs` for chart/table/actuals and navigation/session logic checks; these are not visual browser tests.

Run `node verify.cjs` for the complete local check/evidence bundle. [Live HTTP/source verification](validation/live-http.json) records exact runtime asset hashes and HTTP 200 responses. Recheck after deployment with `node live-verify.cjs <app-source-commit>`. Native visual testing initially required the user to open the app in Chrome. The resumed visual pass and screenshots are recorded in validation/visual.json.

The chart y-axis shows Equity (GBP/USD/EUR/account units) and readable monetary tick labels on both linear and logarithmic scales. Currency selection changes display only, with no FX conversion. Floating-window close restores the calculator to its original position relative to navigation.

Linked date defaults: 6 Nov 2026 start at 500; 45 events as of 4 Dec 2026 → 28 elapsed calendar days. In 10 calendar days → 14 Dec 2026, 61 cumulative modeled events at unrounded 45/28 pace. Target median/80%/95% are after-event exact distributions independent of chart horizon. Weekly table, CSV, comparisons and chart carry dates. The historical Python remains unchanged.

Compare actual equity on any selected date, including dates between weekly endpoints. Same-date modeled median/80%/95%, actual range membership and midrank percentile use the exact event distribution. NOW/as-of and In X Days are modeled references, never assumed actuals. Dated points are placed at their exact elapsed-day position on the chart. Existing weekly comparison and balances are retained.
