const assert=require('node:assert/strict')
let handler
const config={OPENROUTER_API_KEY:'or',GEMINI_API_KEY:'g',RECEIPT_USER_ID:'owner'}
global.Deno={env:{get:k=>config[k]},serve:f=>handler=f}
const calls=[]
global.fetch=async(url,opts)=>{
 if(url.endsWith('/user'))return Response.json({id:opts.headers.authorization})
 calls.push({url,headers:opts.headers,body:JSON.parse(opts.body)})
 if(url.startsWith('https://openrouter.ai/'))return Response.json({choices:[{message:{content:'{"amount":123,"items":[]}'}}]})
 return Response.json({},{status:429})
}
eval(require('node:module').stripTypeScriptTypes(require('fs').readFileSync('supabase/functions/compare-receipt/index.ts','utf8')))
const invoke=authorization=>handler(new Request('https://localhost',{method:'POST',headers:{authorization,'content-type':'image/jpeg','content-length':'2'},body:new Uint8Array([255,216])}))
async function test(){
 assert.equal((await invoke('other')).status,403)
 assert.equal(calls.length,0)
 const data=await (await invoke('owner')).json()
 assert.equal(data.router.draft.amount,123)
 assert.equal(data.direct.error,'HTTP 429')
 assert.equal(calls.length,2)
 const [google,or]=calls
 assert.equal(or.headers.get('authorization'),'Bearer or')
 assert.equal(or.headers.get('x-goog-api-key'),null)
 assert.equal(google.headers.get('authorization'),null)
 assert.equal(google.headers.get('x-goog-api-key'),'g')
 assert(google.url.includes(data.model))
 assert.equal(or.body.model,'google/'+data.model)
 assert.equal(or.body.messages[0].content[0].text,google.body.contents[0].parts[0].text)
 assert.equal(or.body.messages[0].content[1].image_url.url,'data:image/jpeg;base64,'+google.body.contents[0].parts[1].inlineData.data)
 console.log('compare OK')
}
test()
