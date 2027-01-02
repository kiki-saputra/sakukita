const assert=require('node:assert/strict')
let handler,reply,prompt
global.Deno={env:{get:()=> 'abc'},serve:f=>handler=f}
global.fetch=async(url,opts)=>{
 if(url.endsWith('/user'))return Response.json({id:'abc'})
 const body=JSON.parse(opts.body)
 prompt=body.contents[0].parts[0].text
 assert.equal(body.contents[0].parts.length,1)
 assert.equal(body.generationConfig.responseSchema.type,'OBJECT')
 return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(reply)}]}}]})
}
eval(require('node:module').stripTypeScriptTypes(require('fs').readFileSync('supabase/functions/scan-receipt/index.ts','utf8')))
async function send(input){
 const body=JSON.stringify(input)
 return handler(new Request('https://localhost',{method:'POST',headers:{authorization:'abc','content-type':'application/json','content-length':String(Buffer.byteLength(body))},body}))
}
async function run(){
 reply={entries:[{note:'Bensin',amount:35000,kind:0,cat:'Bensin'}]}
 assert.deepEqual(await (await send({task:'input',text:'Bensin 35rb'})).json(),reply)
 reply={tip:'Periksa pengeluaran.'}
 assert.deepEqual(await (await send({task:'insight',income:100000,spent:35000,cap:0})).json(),reply)
 assert.deepEqual(await (await send({task:'question',text:'Cara hemat?',income:10,spent:2,cap:0})).json(),reply)
 assert.equal((await send({task:'question',text:'x'.repeat(321),income:10,spent:2,cap:0})).status,400)
 const history=[{q:'Kalau punya 100 juta?',a:'Untuk tujuan apa?'}]
 assert.deepEqual(await (await send({task:'question',text:'Untuk rumah',history})).json(),reply)
 assert.ok(prompt.includes('100 juta')&&prompt.includes('Untuk rumah')&&!prompt.includes('"summary":'))
 assert.equal((await send({task:'question',text:'Tes',history:Array(5).fill(history[0])})).status,400)
 assert.equal((await send({task:'question',text:'Tes',history:[{q:1,a:null}]})).status,400)
 for(const bad of [{task:'input',text:''},{task:'insight',income:'hello'},{task:'unknown'}])assert.equal((await send(bad)).status,400)
 console.log('AI OK')
}
run()
