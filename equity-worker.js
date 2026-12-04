importScripts('equity-core.js?v=20261204-dates-4');
self.onmessage=e=>{try{self.postMessage({id:e.data.id,result:EquityCore.model(e.data.options)});}catch(error){self.postMessage({id:e.data.id,error:error.message});}};
