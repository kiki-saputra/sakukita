const assert=require('node:assert')
let handler, calls=0, mock
global.Deno={env:{get:()=> 'abc'},serve:f=>handler=f}
global.fetch=async(url,opts)=>{
 if(url.endsWith('/user'))return Response.json({id:opts.headers.authorization})
 calls++
 assert.equal(JSON.parse(opts.body).contents[0].parts[1].inlineData.data,'/9g=')
 if(mock)return mock()
 return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"amount":15000,"shop":"abc","date":"","category":"","items":[]}'}]}}]})
}
eval(require('node:module').stripTypeScriptTypes(require('fs').readFileSync('supabase/functions/scan-receipt/index.ts','utf8')))
async function test(){
 for(const [authorization,status] of [['',401],['bad',403],['abc',200]]){
 const r=await handler(new Request('https://localhost',{method:'POST',headers:{authorization,'content-type':'image/jpeg','content-length':'2'},body:new Uint8Array([255,216])}))
 assert.equal(r.status,status)
 if(status===200)assert.equal((await r.json()).amount,15000)
 }
 assert.equal(calls,1)
 const warnings=[]
 console.warn=msg=>warnings.push(msg)
 for(const [status,reason,code] of [
  [400,'API_KEY_INVALID','KEY_INVALID'],[403,'','ACCESS'],[404,'','MODEL'],
  [429,'','QUOTA'],[400,'','PARAMETERS'],[503,'','PROVIDER'],[415,'','IMAGE'],
  [200,'','RESPONSE'],[200,'0','TOTAL'],[200,'blocked','BLOCKED']
 ]){
  mock=()=>status!==200?Response.json({error:{message:'PRIVATE',details:[{reason}]}},{status}):
   Response.json(reason==='blocked'?{promptFeedback:{blockReason:'SAFETY'}}:
    {candidates:[{finishReason:'STOP',content:{parts:[{text:reason==='0'?
     '{"amount":0,"shop":"PRIVATE","date":"","category":"","items":[]}':'PRIVATE'}]}}]})
  const r=await handler(new Request('https://localhost',{method:'POST',headers:{authorization:'abc','content-type':'image/jpeg','content-length':'2'},body:new Uint8Array([255,216])}))
  assert.deepEqual(await r.json(),{code})
  assert.equal(JSON.parse(warnings.at(-1)).code,code)
 }
 assert(!warnings.join('').includes('PRIVATE'))
 console.log('scan OK')
}
test()
