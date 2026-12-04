---
name: trade-calculator-guardrails
description: Update and publish Gilles Bonelli's Trade Calculator and Equity Modeling app in CEOFOUNDER/trade-calculator, preserving its spread-aware calculations, position sizing, compact layout and floating window. Use for changes to this app, not general trading advice or unrelated repositories.
---

# Trade Calculator updates

Source of truth: [CEOFOUNDER/trade-calculator](https://github.com/CEOFOUNDER/trade-calculator). Live: https://ceofounder.github.io/trade-calculator/ . Static client-side GitHub Pages, main branch, repository root. No API keys, AI calls, backend, installs or dependencies are needed.

Read [FUNCTIONAL_SPEC.md](../../FUNCTIONAL_SPEC.md) from the repository before changing either tool; it is the full functional reference for both views. For the installed personal skill, fetch that file from the repository (the relative link applies to the repository skill copy). Maintain the spec alongside scoped behavior changes. Cross-check implemented inputs, formulas, validation, outputs, session/navigation behavior and limits against tests and this skill; resolve discrepancies rather than documenting known contradictions. Preserve the recoverable pre-modeling backup in `baseline/` and original source commit recorded there.

Inspect the current repository before edits; preserve unrelated changes. Stay within the user's requested app scope. Keep the separate Trade calculator and Equity Modeling views usable, with their own session inputs; no invented actual balances. This skill does not authorize unrelated cloud reads or publication beyond the user's request.

## Calculator invariants

`index.html` contains the original compact calculator. Mid-price M=(bid+ask)/2; risk D=M×entered percentage/100. Long enters at ask, exits at bid: SL=ask−D, TP=ask+D×RRR. Short enters at bid, exits at ask: SL=bid+D, TP=bid−D×RRR. These yield D risk and D×RRR reward AFTER spread, before fees/slippage. Never add/subtract spread again. Reject crossed/nonpositive quotes, invalid percentages, nonpositive levels, stops at/inside spread and ambiguous display rounding. Preserve explicit Long/Short choice and exclusive result panels.

Keep readable compact controls. Floating window uses Document Picture-in-Picture; it moves the existing main element and retains its handlers and values, then returns it on pagehide. Its controls must look up elements through `uiDocument`. Unsupported browsers need honest instructions, not a success message for a new tab. Websites cannot force the floating window's screen position. Navigation lives outside the moved calculator element.

## Equity Modeling invariants

`equity.html`, `equity-core.js`, `equity-worker.js`, `equity-ui.js`, `equity.css`. Preserve this as a separate view, not a replacement calculator.

Default model: start 500; independent 67% wins; each event uses 50% CURRENT equity as margin, 10× that as position, ±1.1% of POSITION at payoff 1:1. Thus equity change is ±5.5%, NOT ±1.1%. Confirmed example: 800 → margin 400 → notional 4000 → P&L ±44 → 844 / 756. Resize each event. No costs, cashflows or intermediate rounding.

Pace: 45 events over 28 elapsed CALENDAR days (including weekends), yielding 11.25 per seven-day week / 2.25 per weekday. No weekend trading assumed. Cumulative event endpoints use floor(week×pace+0.5): 11,23,34,45… Do not use the workbook's rounded 2 events/calendar day. Weeks are modeled intervals, not confirmed observed weekly balances. Editable week horizon; source's historical 850-event cap is a reference, not a fixed app horizon.

Exact binomial quantiles are equivalent to the source multiplicative independent model: log(E)=log(start)+wins×log(1+winReturn)+(events−wins)×log(1−lossReturn). Pointwise central 80% and 95% prediction ranges are NOT whole-path coverage or confidence intervals. Actual percentile uses midrank ties; actuals start blank. Fixed probability/pace and no profit guarantee must remain clear. Preserve input bounds, worker cancellation, 50,000-event cap, log-space arithmetic and explicit beyond-numeric-range labels. Never show Infinity/NaN as valid equity.

`reference/simulate.py`, `reference/chart_template.html`, `reference/README.txt` and `reference/validation.json` retain the original validated Python simulator. It depends on locally available numpy/openpyxl and a user-owned workbook, which is not committed. Do not run its default path if that would write cloud outputs outside approved scope. Use `--source` only with an approved locally available workbook and run a workspace copy for generated outputs. Do not download cloud placeholders or install packages without permission. The original source and derived evidence were supplied from the user's Trading folder; consult repository copies first.

## Verification and publishing

Run `node test.cjs` for calculator invariants, `node equity-test.cjs` for model checks and `node ui-test.cjs` for rendering/state logic. Preserve tests against the independently validated n=850 reference quantiles, half-up week counts, ±44 sizing, actual ties, degenerate win probabilities and bounds. Add proportionate tests for changed behavior and keep durable evidence in `validation/current.json`, clearly distinguishing in-memory DOM checks from visual/native-window verification.

Check both live views, editable assumptions, chart/table, actual percentile, navigation state, invalid inputs, and compact layout as affected. Do not claim native floating-window verification if only an embedded-browser tab was tested. Prefer one atomic source commit. Keep reference Python downloadable and skill copy in this repo. Publish through existing main/root Pages setup when the user requests a live update; verify terminal deployment success for the exact commit and inspect the live result. Report tests and any remaining browser limitation precisely.

Monetary chart display: preserve actual amount tick labels and an explicit equity currency/unit on BOTH linear and logarithmic axes. Default display GBP (£); USD, EUR and account units are label-only choices, not FX conversion or new model assumptions. Never replace amounts with raw log values, powers of ten or unexplained scientific shorthand. Keep readable-chart bounds explicit. Floating close must restore main at its original DOM marker so app navigation stays in place.

Comparison range summary must use the selected week’s exact chart/table quantiles (median, central 80% and 95%), currency-formatted on both scales, visible with blank actual balance. Week/currency changes and regenerated assumptions must update it without inventing actuals or retaining a stale percentile from another week.

Chart horizon is a display window bounded by Projected weeks, not a request for more model data. Keep the visible endpoint/total and clamping explanation; regression-check 12/26/all with at least 52 modeled weeks.

Linked dates: default start 2026-11-06 at 500, fixed recorded-events-as-of 2026-12-04 at 45 events. Derive elapsed calendar days by UTC day difference, not local/DST milliseconds. As-of must follow start; never auto-advance an anchored count. In X calendar days is explicitly FROM TODAY, separately from fixed recorded-as-of; target cumulative n=floor(events*(targetDate-startDate)/derivedDays+0.5): on Today2026-12-04 default10 → 2026-12-14, n61, never rounded2/day n65 or pre-event VLOOKUP. Target exact after-event quantiles are independent of weekly/chart horizon, separately bounded50,000; preserve weekly dates, total-weeks-from-start endpoint, session date state and stale-worker cancellation. Test leap/DST, invalid/inverted dates, target0, half-up count, independent horizon and date labels. Do not retry locked workbook access or alter historical Python provenance.

Use one clean title above the input: “Risk per trade (% of position value)”. Preserve Risk per trade; no separate basis/helper or duplicate percent line below the field. Do not rename it Loss move or change sizing formulas.

Keep recorded-as-of, Today and IN X DAYS FROM TODAY/target roles and dates visible. References with identical cumulative event counts must share one median/central80/95 block rather than repeat amounts; retain target expected-count rounding and all date roles. Different counts have separate ranges. Test same-date, different-date/same-count, target0, currency, regeneration and local-day transitions. Modeled NOW equity is not an invented actual balance.

Same-date actual comparison must accept any calendar date on/after start, independent of weekly horizon; n=floor(elapsedDays*recordedEvents/derivedDays+0.5), with EXACT whole recorded count at as-of. Use endpoint quantiles and midrank percentile at n, never nearest-week alias. Preserve inside/outside80/95 using unrounded inclusive bounds, no invented actuals; zero actual has percentile0. Keep dated actuals date-keyed, legacy actuals week-keyed, max100 dated entries, explicit unavailable/outside-chart messages. Chart exact reference points/bands and dated actual fractional-week markers must match same-date summary/table; currency/scale/assumption edits update ALL summaries. Test non-week as-of dates, arbitrary dates/balances, boundaries, session migration and chart precision limits.

Keep chart free of redundant decorative dots: continuous median with invisible hover targets, labelled dashed selected-date guide, exact date quantiles still inserted into bands. Actual markers alone remain visible and carry date/amount labels for small sets (up to6); larger sets have numbered markers with a visible matching date/value key. Label the guide Selected model date; never delete real actual data to clean the display. Clear only known disposable QA fixtures.

Key dates must group Start/equity, Recorded-as-of/event count, read-only local Today and lookahead clearly. Elapsed days and pace use START → RECORDED AS OF; Today must never advance the recorded anchor/count. Legacy week-keyed values lack observation dates: preserve them as unconfirmed notes, exclude from dated actual chart/table/percentiles, never infer their dates from a changed start. New actual entries require explicit calendar date on/before Today; retained future-dated values must be flagged and excluded, not deleted. Keep weekly modeled reference and date-based actual input distinct.

Today is browser-local, refreshed on load/focus/visibility and each minute. Target=Today+X; comparison defaults/follows Today unless explicitly custom (Use Today resets mode). Day changes regenerate dependent output without moving start/as-of/events or calibrated pace. Recorded-as-of cannot be future. Persist flags on older future-dated entries so passing time never auto-confirms them. All observed input is explicitly date-based; legacy weekly notes stay unconfirmed and unplotted. No public user-data screenshots after review rejection; save text proof and inspect locally.
