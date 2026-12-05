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

Key dates group Start/equity, fixed Recorded-events-as-of/count, read-only local Today, and In X calendar days FROM TODAY → target. Elapsed days and unrounded pace use only Start → Recorded-as-of. Today never advances the recorded count. Defaults start6Nov2026 at500,45 events as of4Dec2026; on Today4Dec,10 days ahead means14Dec and61 modeled events. Later Today dates recalculate Today/target at the same calibrated pace.

Strategy defaults67% independent wins,50% CURRENT-equity margin,10x leverage,Risk per trade1.1% of POSITION,1:1 payoff. Equity800 gives position4000,P&L±44. Exact binomial after-event median and central80/95 ranges are pointwise, not whole-path guarantees. No costs/cashflows/rounding or server/AI calls.

Compare actual equity on any explicit date; modeled future dates are viewable, but observed balances must be dated on/before Today. Same-date percentile and range membership use exact cumulative event count. Future/unconfirmed saved values and legacy week-keyed notes are preserved but cannot masquerade as dated observations. Weekly model reference, dated table, currency labels, linear/log chart and12/26/all views remain available. Total Projected weeks starts at Start, independently of Today lookahead.

Full specification: [FUNCTIONAL_SPEC.md](FUNCTIONAL_SPEC.md). Historical Python reference: [reference/simulate.py](reference/simulate.py). Run node verify.cjs; after Pages deployment run node live-verify.cjs <source commit>. Test evidence lives in validation/. Reusable skill: [skills/trade-calculator-guardrails/SKILL.md](skills/trade-calculator-guardrails/SKILL.md), installed as $trade-calculator-guardrails. No public user-data screenshots after approval-review rejection; text evidence remains in GitHub.

## CSV exit test

The third button opens threshold.html. Upload a trade CSV and cap each recorded final Return % at +/- the threshold (default 2.24%). Starting equity, margin and leverage import read-only from Equity Modeling in this tab, defaulting to 500/50%/10x. Resize each event and show closing equity, net P&L, every trade calculation and a downloadable audit. No excursions or intratrade first-hit assumptions. Existing calculator/model state and calculations are unchanged. Run node threshold-test.cjs. See FUNCTIONAL_SPEC.md for exact rules.
