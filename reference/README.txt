WEEKLY EQUITY PROBABILITY — CONFIRMED POSITION SIZING

Open weekly_equity_probability.html in a modern browser; it works offline.
Default chart shows the first 12 weeks; select 26 or all 76 weeks and log or
linear scale. Expanded weekly table shows lower/median/upper values.
Actuals start empty. Enter week,balance rows, update overlay, query percentile.
Save actuals CSV to preserve entries; unsaved entries reset when reopening.
The static SVG shows near-term and full-horizon views side by side.

Run using existing Python with numpy and openpyxl:
  python simulate.py
  python simulate.py --actuals actuals.csv
  python simulate.py --week WEEK --balance BALANCE
Optional --paths and --seed control size and reproducibility.
Keep chart_template.html beside simulate.py. Default source is the workbook two
directories above; --source accepts an explicit path. No installation/network.
After rerunning, python render_svg.py refreshes the static chart using only the
standard library. Source .py files are executable Python source, not pseudocode.

POSITION SIZING — RECALCULATED EACH EVENT, ORIGINAL WORKBOOK RULES
V1!H26 = C7 = 500 starting equity
V1!I26 = H26*C$9: 50% current equity as maximum margin
V1!J26 = I26*$C$10: margin times 10 = position notional
V1!K26 = IF(G26=0,J26*(1-$C$11),J26*(1+$C$11)): position +/-1.1%
V1!L26 = K26-J26: P&L
V1!H27 = H26+L26: next equity
Confirmed example: 800 equity -> 400 margin -> 4000 position -> +/-44 P&L;
closing balance 844 on win, 756 on loss. Equivalent equity change is +/-5.5%.
No direct-equity 1.1% override is used. Source workbook remains unchanged.

OTHER RULES AND PROJECTED WEEKLY TIMING
C5=67: independent uniform integer draws 1..100 give 67% wins. C7=500.
850 event rows 26..875; symmetric payoff; no costs, cash flows or rounding.
D5=6 Nov 2026; D13=4 Dec 2026; C14=45 events over 28 elapsed calendar days.
These 28 days include weekends. The half-open interval [6 Nov,4 Dec) has 20
weekdays; (6 Nov,4 Dec] also has 20. No weekend trading is assumed.
Projected pace: 45/4=11.25 events per seven-day week, 45/20=2.25 per weekday.
Rounded C15=2 is NOT used. Cumulative endpoints round nearest-integer half-up:
weeks 1..4 = 11,23,34,45; week 75 = 844; week 76 caps at 850 (6 final events).
The final row is a weekly bucket, not an inferred exact day/intraday timestamp.
Weekly boundaries are derived projections, not source periods or observed
weekly balances. H is pre-trade capital; output includes completed endpoint trades.

INTERPRETATION
Median and central 80%/95% bands are pointwise prediction intervals conditional
on independent trades, fixed 67% win probability and the confirmed sizing.
Not confidence intervals, a verified win rate or guaranteed profit. A 95% band
at each week does not imply 95% chance of staying inside over all weeks;
whole-horizon coverage is separately recorded. Actuals require matching sizing,
event counts and cash flows. No actual balances are supplied or assumed.

VALIDATION
All event and probability-table formulas checked. All terminal paths reconcile
to an independent compounded win-count formula. Asserted 800 -> +/-44 sizing,
first four weekly endpoints, 20 weekdays and 2.25 events per weekday.
Exact binomial terminal quantiles accompany Monte Carlo estimates; discrete
quantiles may jump one win count with sampling variation.
validation.json records evidence and source SHA256 checked before/after.
weekly_bands.csv contains 77 displayed rows, including initial equity.
Chart JavaScript tests exercise bands, finite coordinates, tied percentile,
overlay, duplicate validation and linear zero. Static SVG XML and coordinates
validated; live-browser visual appearance has not been inspected.
