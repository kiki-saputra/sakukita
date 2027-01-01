import http.server,threading,sys,json
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [320,390,430]:
  t=b.new_page(viewport=dict(width=width,height=800),is_mobile=True,has_touch=True)
  t.set_default_timeout(10000)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://localhost:%s/'%server.server_port)
  t.wait_for_function('!!navigator.serviceWorker.controller')
  t.context.set_offline(True)
  t.reload();t.context.set_offline(False)
  E=t.evaluate
  E("""cloud.canScan=()=>true;cloud.scanKey=()=>'test';window.calls=0
  cloud.scan=async()=>{calls++;return {shop:'Unggul Mart',date:'2024-10-31',category:'Minimarket',amount:37000,items:[14500,14500,3000,5000].map((total,i)=>({name:'Barang '+i,qty:'1',total}))}}
  scanReceipt()""")
  t.set_input_files('#gallery','icon-192.png')
  assert E('!calls')
  t.check('#rememberScan');t.click('#agreeScan')
  t.wait_for_selector('#rsSave')
  assert E('calls===1&&db.rows.length===0')
  assert E('d.scrollWidth<=d.clientWidth'),E('[d.scrollWidth,d.clientWidth]')
  assert t.inner_text('#rsTotal')=='Rp 37.000'

  t.uncheck('.rsItem input[type=checkbox] >> nth=0')
  assert t.inner_text('#rsTotal')=='Rp 22.500'
  t.check('.rsItem input[type=checkbox] >> nth=0')
  if width!=320:
   t.check('#rsSeparate')
   t.select_option('.rsItem select >> nth=0',label='Rumah')
  t.click('#rsSave')
  print(width,E('db.rows.map(x=>[x.amount,x.cat])'),errors)
  assert E('db.rows.length')==(1 if width==320 else 4)
  assert E('sum(db.rows)===37000')
  E("reviewScan({shop:'A',category:'Belanja',date:today,amount:899,items:[500,500,-101].map(total=>({name:'A',qty:'1',total}))},'Gemini','')")
  t.check('#rsSeparate');t.click('#rsSave')
  assert E('sum(db.rows)===37899')
  E("scanReceipt()")
  t.set_input_files('#gallery','icon-192.png')
  t.wait_for_selector('#rsSave')
  assert E("calls===2")
  E("privacyScan()");t.click('#forgetAI')
  E("scanReceipt()");t.set_input_files('#gallery','icon-192.png')
  E("Tesseract.createWorker=async()=>({setParameters:async()=>{},recognize:async()=>({data:{text:'TOKO ABC\\nTOTAL Rp 15.000'}}),terminate(){}});true")
  t.click('#onlyLocal')
  t.wait_for_selector('#rsSave')
  assert E('calls===2') and t.input_value('#rsAmount')=='15.000'
  E("reviewScan({shop:'abc',category:'Belanja',date:today,amount:1000,items:[{name:'A',qty:'1',total:2000}]},'Gemini','')")
  t.on("dialog",lambda dialog:dialog.accept())
  t.fill(".rsItem input[data-rp]","12500");assert t.inner_text("#rsTotal")=="Rp 12.500"
  t.click("#rsOnly");assert t.input_value("#rsAmount")=="1.000"
  assert not errors,errors
  assert E("receiptDraft('UNG GUL\\nTUNAI 50.000\\nKEMBALI 13.000').amount===37000")
  assert not E("receiptDraft('DEBIT\\nTUNAI 50.000\\nKEMBALI 13.000').amount")
  E("""window.previous=cloud.scan;cloud.scan=async()=>{throw Error('TIMEOUT')}
  Tesseract.createWorker=async()=>({setParameters:async()=>{},recognize:async()=>({data:{text:'UNG GUL MART'}}),terminate(){}})
  scanReceipt()""")
  t.set_input_files('#gallery','icon-192.png')
  t.click('#agreeScan')
  t.wait_for_selector('#retryAI')
  assert t.inner_text('#rsTotal')=='—' and t.is_disabled('#rsSave')
  t.fill('#rsAmount','37000')
  assert t.is_enabled('#rsSave')
  E("cloud.scan=previous;true")
  t.click('#retryAI')
  t.wait_for_selector('#rsSeparate')
  assert t.inner_text('#rsTotal')=='Rp 37.000'
  if width==390:
   E("""cloud.scan=()=>new Promise(resolve=>window.late=resolve)
   Tesseract.createWorker=async()=>({setParameters:async()=>{},recognize:async()=>({data:{text:'TOKO ABC\\nTOTAL Rp 15.000'}}),terminate(){}})
   scanReceipt()""")
   t.set_input_files('#gallery','icon-192.png')
   t.click('#agreeScan')
   t.click('#earlyLocal')
   t.fill('#rsAmount','12345')
   E("late({amount:20000,items:[]})")
   assert t.input_value('#rsAmount')=='12.345'
  assert not errors,errors
  E("""window.trials=0;cloud.scan=async(img,signal,compare)=>{
   if(compare)trials++
   return {model:'gemini-test',direct:{ms:2200,error:'HTTP 429'},router:{ms:1260,draft:{amount:37000,items:[],shop:'ABC',date:today}}}}
   scanConsent('test','remember');scanReceipt()""")
  t.select_option('#reader','compare')
  t.set_input_files('#gallery','icon-192.png')
  assert E('trials===0')
  t.click('#runCompare')
  t.wait_for_selector('#compareResults')
  assert E('trials===1') and 'HTTP 429' in t.inner_text('#compareResults')
  t.click('#compareResults section button')
  assert t.input_value('#rsAmount')=='37.000'
  assert not errors,errors
