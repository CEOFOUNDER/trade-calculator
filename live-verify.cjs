const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('node:assert/strict');
const base='https://ceofounder.github.io/trade-calculator/',expected=JSON.parse(fs.readFileSync(path.join(__dirname,'validation/current.json'),'utf8'));
const sourceCommit=process.argv[2];if(!/^[a-f0-9]{40}$/.test(sourceCommit||''))throw Error('Pass the exact deployed source commit SHA.');
const paths=['threshold.html','threshold-core.js','threshold-ui.js','threshold.css','index.html','equity.html','equity-core.js','equity-worker.js','equity-ui.js','equity.css'];
(async()=>{
 const checks=await Promise.all(paths.map(async file=>{const url=file==='index.html'?base:base+file,r=await fetch(url+'?verify='+sourceCommit),text=await r.text(),sha=crypto.createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');return {path:file,url,status:r.status,sha256:sha,matchesCommittedSource:sha===expected.sourceSha256[file]};}));
 assert.ok(checks.every(c=>c.status===200&&c.matchesCommittedSource),'Live source differs from verified source: '+JSON.stringify(checks));
 const evidence={checkedAt:new Date().toISOString(),canonicalUrl:base,verifiedAppSourceCommit:sourceCommit,httpAndSourceChecks:checks,allMatched:true,scope:'HTTP status and exact deployed source hashes; not visual browser or native floating-window verification.'};
 fs.writeFileSync(path.join(__dirname,'validation/live-http.json'),JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence,null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
