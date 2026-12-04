(function(root){
'use strict';
function validate(o){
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
  rows.push({week,trades,ks,logs});
 }
 return {options:o,rate:s.rate,loss:s.loss,win:s.win,rows};
}
function percentile(o,week,balance){
 const s=validate(o);if(!Number.isInteger(week)||week<0||week>o.weeks||!Number.isFinite(balance)||balance<0)throw Error('Actual balance needs a valid modeled week and a non-negative finite balance.');
 if(balance===0)return 0;
 const n=Math.floor(week*s.rate+.5),a=distribution(n,o.p/100),logActual=Math.log(balance);
 let below=0,tie=0;
 for(let k=0;k<=n;k++){const logE=Math.log(o.start)+k*Math.log1p(s.win)+(n-k)*Math.log1p(-s.loss);if(Math.abs(logE-logActual)<=1e-10)tie+=a[k];else if(logE<logActual)below+=a[k];}
 return Math.min(100,Math.max(0,100*(below+.5*tie)));
}
const api={validate,distribution,quantiles,logBalance,model,percentile};
if(typeof module!=='undefined')module.exports=api;else root.EquityCore=api;
})(typeof self!=='undefined'?self:globalThis);
