(function(root){
'use strict';
function dateDay(iso){
 if(typeof iso!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(iso))throw Error('Enter valid calendar dates.');
 const ms=Date.parse(iso+'T00:00:00Z');if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==iso)throw Error('Enter valid calendar dates.');return ms/86400000;
}
function dateAdd(iso,days){const value=dateDay(iso)+days;if(!Number.isInteger(days)||!Number.isFinite(value))throw Error('Use whole calendar days.');const d=new Date(value*86400000);if(!Number.isFinite(d.getTime()))throw Error('Date is outside the supported range.');const result=d.toISOString().slice(0,10);dateDay(result);return result;}
function datePlan(o){const startDay=dateDay(o.startDate),asOfDay=dateDay(o.asOfDate),todayDate=o.today||o.asOfDate,todayDay=dateDay(todayDate),days=asOfDay-startDay;if(days<=0)throw Error('Recorded-events-as-of date must be after the start date.');if(todayDay<asOfDay)throw Error('Recorded-events-as-of date cannot be after Today.');if(!Number.isInteger(o.ahead)||o.ahead<0||o.ahead>36500)throw Error('In X calendar days must be a whole number from 0 to 36,500.');const targetDate=dateAdd(todayDate,o.ahead),expected=o.events*(dateDay(targetDate)-startDay)/days,trades=Math.floor(expected+.5),todayTrades=todayDate===o.asOfDate?o.events:Math.floor(o.events*(todayDay-startDay)/days+.5);if(!Number.isFinite(expected)||trades>50000)throw Error('Target date exceeds 50,000 events. Reduce days ahead or trading pace.');return {days,todayDate,todayTrades,targetAnchor:todayDate,targetDate,expected,trades,horizonDate:dateAdd(o.startDate,o.weeks*7)};}
function endpoint(o,trades){if(!Number.isInteger(trades)||trades<0||trades>50000)throw Error('Event endpoint must be 0–50,000.');const s=validate(o),ks=quantiles(distribution(trades,o.p/100));return {trades,ks,logs:ks.map(k=>Math.log(o.start)+k*Math.log1p(s.win)+(trades-k)*Math.log1p(-s.loss))};}
function validate(o){
 if(o.startDate!==undefined&&!Number.isInteger(o.events))throw Error('Recorded trade events must be a positive whole count.');
 if(o.startDate!==undefined&&datePlan(o).days!==o.days)throw Error('Elapsed days must match the selected dates.');
 const keys=['start','p','weeks','events','days','margin','leverage','move','rrr'];
 for(const k of keys)if(!Number.isFinite(o[k]))throw Error('Enter a number in every assumption field.');
 if(o.start<=0||o.p<0||o.p>100||!Number.isInteger(o.weeks)||o.weeks<1||o.weeks>520||o.events<=0||o.days<=0||o.margin<=0||o.margin>100||o.leverage<=0||o.move<=0||o.rrr<=0)throw Error('Use positive inputs, a 0–100% win rate, margin up to 100%, and 1–520 whole weeks.');
 const rate=o.events*7/o.days,loss=o.margin/100*o.leverage*o.move/100,win=loss*o.rrr;
 if(!Number.isFinite(rate)||!Number.isFinite(win)||loss>=1||win<=0)throw Error('Position sizing must lose less than 100% of equity on a loss.');
 if(Math.floor(o.weeks*rate+.5)>50000)throw Error('This horizon exceeds 50,000 events. Reduce weeks or trading pace.');
 return {rate,loss,win};
}
function distribution(n,p){
 const a=new Float64Array(n+1);
 if(p===0){a[0]=1;return a;}if(p===1){a[n]=1;return a;}
 const m=Math.floor((n+1)*p);a[m]=1;
 for(let k=m;k>0;k--)a[k-1]=a[k]*k/(n-k+1)*(1-p)/p;
 for(let k=m;k<n;k++)a[k+1]=a[k]*(n-k)/(k+1)*p/(1-p);
 let sum=0;for(const v of a)sum+=v;
 for(let k=0;k<=n;k++)a[k]/=sum;
 return a;
}
function quantiles(a){
 const qs=[.025,.1,.5,.9,.975],out=[];let c=0,j=0;
 for(let k=0;k<a.length;k++){c+=a[k];while(j<qs.length&&c+1e-14>=qs[j]){out.push(k);j++;}}
 while(out.length<5)out.push(a.length-1);return out;
}
function logBalance(o,n,k){const s=validate(o);return Math.log(o.start)+k*Math.log1p(s.win)+(n-k)*Math.log1p(-s.loss);}
function model(o){
 const s=validate(o),rows=[];
 for(let week=0;week<=o.weeks;week++){
  const trades=Math.floor(week*s.rate+.5),ks=quantiles(distribution(trades,o.p/100));
  const logs=ks.map(k=>Math.log(o.start)+k*Math.log1p(s.win)+(trades-k)*Math.log1p(-s.loss));
  rows.push({week,trades,ks,logs,...(o.startDate?{date:dateAdd(o.startDate,week*7)}:{})});
 }
 const plan=o.startDate?datePlan(o):null;return {options:o,rate:s.rate,loss:s.loss,win:s.win,rows,...(plan?{dates:plan,observed:{...endpoint(o,o.events),date:o.asOfDate},today:{...endpoint(o,plan.todayTrades),date:plan.todayDate},target:{...endpoint(o,plan.trades),date:plan.targetDate}}:{})};
}
function datePoint(o,date){validate(o);const elapsed=dateDay(date)-dateDay(o.startDate);if(elapsed<0)throw Error('Comparison date must be on or after the start date.');const expected=elapsed*o.events/o.days,trades=date===o.asOfDate?o.events:Math.floor(expected+.5);return {...endpoint(o,trades),date,elapsed,week:elapsed/7,expected,recordedEndpoint:date===o.asOfDate};}
function percentileAtEvents(o,n,balance){
 const s=validate(o);if(!Number.isInteger(n)||n<0||n>50000||!Number.isFinite(balance)||balance<0)throw Error('Use a non-negative finite actual balance and a valid event count.');
 if(balance===0)return 0;const a=distribution(n,o.p/100),logActual=Math.log(balance);let below=0,tie=0;
 for(let k=0;k<=n;k++){const logE=Math.log(o.start)+k*Math.log1p(s.win)+(n-k)*Math.log1p(-s.loss);if(Math.abs(logE-logActual)<=1e-10)tie+=a[k];else if(logE<logActual)below+=a[k];}return Math.min(100,Math.max(0,100*(below+.5*tie)));
}
function comparison(o,date,balance){const point=datePoint(o,date),pct=percentileAtEvents(o,point.trades,balance),log=balance===0?-Infinity:Math.log(balance),inside=(lo,hi)=>log>=point.logs[lo]-1e-10&&log<=point.logs[hi]+1e-10;return {...point,balance,percentile:pct,inside80:inside(1,3),inside95:inside(0,4)};}
function percentile(o,week,balance){
 const s=validate(o);if(!Number.isInteger(week)||week<0||week>o.weeks||!Number.isFinite(balance)||balance<0)throw Error('Actual balance needs a valid modeled week and a non-negative finite balance.');
 if(balance===0)return 0;
 return percentileAtEvents(o,Math.floor(week*s.rate+.5),balance);
}
const api={datePoint,comparison,percentileAtEvents,dateDay,dateAdd,datePlan,endpoint,validate,distribution,quantiles,logBalance,model,percentile};
if(typeof module!=='undefined')module.exports=api;else root.EquityCore=api;
})(typeof self!=='undefined'?self:globalThis);
