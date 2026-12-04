const assert=require('node:assert/strict'),E=require('./equity-core.js');
const defaults={start:500,p:67,weeks:12,events:45,days:28,margin:50,leverage:10,move:1.1,rrr:1};
const near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const r=E.model(defaults);assert.deepEqual(r.rows.slice(0,5).map(x=>x.trades),[0,11,23,34,45]);near(r.loss,.055);near(r.win,.055);near(800*r.loss,44);near(Math.exp(E.logBalance({...defaults,start:800},1,1)),844);near(Math.exp(E.logBalance({...defaults,start:800},1,0)),756);
// Independent enumeration of all paths for four trades, sorted empirical quantiles.
for(const p of [0,.25,.5,.67,1]){const a=E.distribution(4,p);let sum=0;for(const v of a)sum+=v;near(sum,1);for(let k=0;k<=4;k++){const combos=[1,4,6,4,1];near(a[k],combos[k]*p**k*(1-p)**(4-k));}}
// Original validated simulator's independent exact binomial terminal quantiles at n=850.
const a=E.distribution(850,.67),ks=E.quantiles(a),expected=[54300039.64361552,163307698.34144527,1185163800.9715395,7704233683.473413,20754644906.24866];ks.forEach((k,i)=>near(Math.exp(E.logBalance(defaults,850,k)),expected[i],1e-10));
const fair={...defaults,start:100,p:50,events:1,days:7,weeks:1,margin:50,leverage:1,move:20};near(E.percentile(fair,1,90),25);near(E.percentile(fair,1,110),75);near(E.percentile(fair,1,100),50);near(E.percentile(fair,0,100),50);near(E.percentile(fair,1,0),0);
for(const p of [0,100]){const rr=E.model({...defaults,p});rr.rows.forEach(row=>assert.ok(row.logs.every(log=>Math.abs(log-row.logs[0])<1e-10)));}
for(const invalid of [{p:-1},{p:101},{days:0},{margin:101},{weeks:521},{move:100},{start:0},{events:1e9},{rrr:Infinity}])assert.throws(()=>E.model({...defaults,...invalid}));
const big=E.model({...defaults,weeks:520,events:90,days:7});assert.equal(big.rows.length,521);assert.ok(big.rows.every(row=>row.logs.every(Number.isFinite)));
console.log('PASS: confirmed ±44 sizing, half-up weekly pace, binomial PMF, validated n=850 reference quantiles, tied actual percentiles, 0/100% wins, invalid inputs and bounded 520-week log-space calculation.');
