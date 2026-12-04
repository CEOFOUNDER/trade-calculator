"""Workbook-derived Monte Carlo. Requires installed numpy and openpyxl; no network.
Run: python simulate.py [--paths 100000] [--seed 20261204]
     [--actuals actuals.csv] [--week WEEK --balance BALANCE]
Actuals CSV columns: week,balance. Week 0 is starting equity.
"""
from pathlib import Path
import argparse, csv, hashlib, json, math
from datetime import timedelta
import numpy as np
import openpyxl

HERE = Path(__file__).resolve().parent
DEFAULT_SOURCE = HERE.parent.parent / 'Simplest_Randomised_X%_Model.xlsx'

def read_model(source):
    w = openpyxl.load_workbook(source, data_only=False)
    assert w.sheetnames == ['V1'], 'Review changed workbook structure before running'
    s = w['V1']
    # Validate every event formula, rather than silently ignoring a later override.
    for r in range(26, 876):
        expected = {'E': 1 if r == 26 else f'=E{r-1}+1',
            'F': '=RANDBETWEEN(1,100)', 'G': f'=VLOOKUP(F{r},$B$26:$C$125,2,FALSE)',
            'H': '=C7' if r == 26 else f'=H{r-1}+L{r-1}',
            'I': f'=H{r}*C$9', 'J': f'=I{r}*$C$10',
            'K': f'=IF(G{r}=0,J{r}*(1-$C$11),J{r}*(1+$C$11))',
            'L': f'=K{r}-J{r}'}
        for col, value in expected.items():
            assert s[f'{col}{r}'].value == value, f'Review formula {col}{r}'
    for r in range(26,126):
        assert s[f'B{r}'].value == r-25
        assert s[f'C{r}'].value == f'=IF(B{r}<=$C$5,1,0)'
    assert s['C15'].value == '=ROUND(C14/C13,0)'
    assert s['C13'].value == '=D13-D5'
    elapsed=(s['D13'].value-s['D5'].value).days
    weekdays=sum((s['D5'].value+timedelta(days=i)).weekday()<5 for i in range(elapsed))
    weekly=s['C14'].value*7/elapsed
    assert weekly > 0
    return dict(start=s['C7'].value, p=sum(i<=s['C5'].value for i in range(1,101))/100,
        risk=s['C9'].value*s['C10'].value*s['C11'].value, events=850,
        per_week=weekly, elapsed_days=elapsed, elapsed_weekdays=weekdays,
        per_weekday=s['C14'].value/weekdays, start_date=s['D5'].value.date().isoformat(),
        margin=s['C9'].value, leverage=s['C10'].value, input_risk=s['C11'].value)

def percentile(samples, balance):
    # Midrank handles the discrete distribution and exact ties.
    ties=np.isclose(samples,balance,rtol=1e-10,atol=1e-10)
    return float(100*(np.sum((samples < balance)&~ties)+.5*np.sum(ties))/len(samples))

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--source',type=Path,default=DEFAULT_SOURCE)
    ap.add_argument('--paths',type=int,default=100000)
    ap.add_argument('--seed',type=int,default=20261204)
    ap.add_argument('--actuals',type=Path)
    ap.add_argument('--week',type=int); ap.add_argument('--balance',type=float)
    a=ap.parse_args(); assert a.paths>=1000
    before=hashlib.sha256(a.source.read_bytes()).hexdigest()
    m=read_model(a.source); assert 0<m['risk']<1
    ends=[0]; week=1
    while ends[-1]<m['events']:
        ends.append(min(m['events'],math.floor(week*m['per_week']+.5)))
        week+=1
    assert ends[:5]==[0,11,23,34,45]
    rng=np.random.default_rng(a.seed); equity=np.full(a.paths,float(m['start']))
    snapshots=[equity.copy()]; wins=np.zeros(a.paths,dtype=int)
    # Independent full paths; keep only week-end snapshots to limit memory.
    for event in range(1,m['events']+1):
        win=rng.integers(1,101,a.paths)<=m['p']*100
        wins+=win
        # Original workbook chain: current equity -> margin -> notional -> P&L.
        opened=equity*m['margin']*m['leverage']
        closed=opened*np.where(win,1+m['input_risk'],1-m['input_risk'])
        equity=equity+(closed-opened)
        if event in ends: snapshots.append(equity.copy())
    samples=np.array(snapshots)
    qs=np.quantile(samples,[.025,.1,.5,.9,.975],axis=1).T
    rows=[dict(week=i,trades=n,days=i*7,low95=float(q[0]),low80=float(q[1]),median=float(q[2]),high80=float(q[3]),high95=float(q[4])) for i,(n,q) in enumerate(zip(ends,qs))]
    actuals=[]
    if a.actuals:
        with a.actuals.open(newline='') as f:
            actuals=[dict(week=int(r['week']),balance=float(r['balance'])) for r in csv.DictReader(f)]
    for r in actuals:
        assert 0<=r['week']<len(rows) and math.isfinite(r['balance'])
        r['percentile']=percentile(samples[r['week']],r['balance'])
    if a.week is not None or a.balance is not None:
        assert a.week is not None and a.balance is not None and 0<=a.week<len(rows)
        print(f'Week {a.week}, balance {a.balance:g}: empirical midrank percentile {percentile(samples[a.week],a.balance):.2f}')
    # Independent closed-form check and exact binomial terminal quantiles.
    closed=m['start']*(1+m['risk'])**wins*(1-m['risk'])**(m['events']-wins)
    assert np.allclose(closed,equity,rtol=1e-11)
    n=m['events']; p=m['p']
    pmf=np.array([math.exp(math.lgamma(n+1)-math.lgamma(k+1)-math.lgamma(n-k+1)+k*math.log(p)+(n-k)*math.log1p(-p)) for k in range(n+1)])
    cdf=np.cumsum(pmf)
    exact=[m['start']*(1+m['risk'])**int(np.searchsorted(cdf,q))*(1-m['risk'])**(n-int(np.searchsorted(cdf,q))) for q in [.025,.1,.5,.9,.975]]
    coverage=float(np.mean(np.all((samples>=qs[:,0,None])&(samples<=qs[:,4,None]),axis=0)))
    assert math.isclose(800*m['margin']*m['leverage']*m['input_risk'],44)
    assert m['elapsed_weekdays']==20 and m['per_weekday']==2.25
    validation=dict(source_sha256=before,paths=a.paths,seed=a.seed,closed_form_check=True,confirmed_example=dict(equity=800,margin=400,position=4000,pnl=44,win_balance=844,loss_balance=756),weekly_first_endpoints=ends[:5],weekday_count=m['elapsed_weekdays'],risk_rule='50% of current equity as margin, 10x position, +/-1.1% of position',terminal_exact_quantiles=exact,terminal_simulated_quantiles=qs[-1].tolist(),empirical_whole_horizon_95_band_coverage=coverage)
    assert hashlib.sha256(a.source.read_bytes()).hexdigest()==before
    (HERE/'validation.json').write_text(json.dumps(validation,indent=2))
    with (HERE/'weekly_bands.csv').open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0]); writer.writeheader(); writer.writerows(rows)
    # Sorted samples support exact empirical percentile queries offline in browser.
    # Discrete win counts give a much smaller representation than 100k balances.
    distributions=[]
    for sample in samples:
        # Recover integer win counts from compounded balance; stable away from half integers.
        n=ends[len(distributions)]
        k=np.rint((np.log(sample/m['start'])-n*math.log1p(-m['risk']))/math.log((1+m['risk'])/(1-m['risk']))).astype(int)
        ks,counts=np.unique(k,return_counts=True)
        distributions.append([[float(m['start']*(1+m['risk'])**int(v)*(1-m['risk'])**(n-int(v))),int(c)] for v,c in zip(ks,counts)])
    payload=dict(model=m,rows=rows,distributions=distributions,paths=a.paths,actuals=actuals,coverage=coverage)
    template=(HERE/'chart_template.html').read_text(encoding='utf-8')
    (HERE/'weekly_equity_probability.html').write_text(template.replace('__DATA__',json.dumps(payload)),encoding='utf-8')
    print(json.dumps(dict(model=m,final_week=rows[-1],validation=validation),indent=2))

if __name__=='__main__': main()
