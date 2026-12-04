importScripts('equity-core.js');
self.onmessage=e=>{try{self.postMessage({id:e.data.id,result:EquityCore.model(e.data.options)});}catch(error){self.postMessage({id:e.data.id,error:error.message});}};
