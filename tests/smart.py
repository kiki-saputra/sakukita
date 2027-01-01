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
  E("""window.originalScan=cloud.scan
  cloud.scan=async image=>{window.savedImage=image;throw Error('TIMEOUT')}
  scanReceipt()""")
  t.set_input_files('#gallery','icon-192.png')
  t.click('#agreeScan')
  t.wait_for_selector('#retryAI')
  assert 'Waktu tunggu' in t.inner_text('dialog') and not t.query_selector('#rsSave')
  E("cloud.scan=async image=>{window.same=image===savedImage;return originalScan()};true")
  t.click('#retryAI')
  t.wait_for_selector('#rsSeparate')
  assert E('same&&calls===3')
  E('cloud.canScan=()=>false;true')
  t.context.set_offline(True)
  E('scanReceipt()')
  assert 'internet' in t.inner_text('dialog') and not t.query_selector('#gallery')
  t.click('button:text("Isi manual")')
  assert t.query_selector('#amt')
  assert not errors,errors
