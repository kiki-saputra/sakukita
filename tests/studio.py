import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [320,390,430]:
  t=b.new_page(viewport={'width':w,'height':820},is_mobile=True,has_touch=True)
  t.set_default_timeout(3500)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://localhost:%s/'%server.server_port)
  E=t.evaluate
  E("db.wallet[0]=1000000;save();studio.input()")
  t.fill('#phrase','Tadi beli bensin 35rb sama makan 20rb')
  t.click('#localDraft')
  assert E('!db.rows.length')
  t.click('#quickForm .cta')
  assert E('validData(db)&&sum(rows())===55000&&rows().length===2')
  E('go(0)')
  assert E('studio.metrics().balance===945000')
  t.locator('#studioHome').screenshot(path='/tmp/card%d.png'%w)
  t.click('.insight')
  t.select_option('#payday','25')
  E('cloud.canScan=()=>true;cloud.scanKey=()=>"fake";cloud.scan=async()=>({tip:"Test"})')
  t.click('#consult')
  assert t.inner_text('#advice')=='Test'
  E('d.close();go(4)')
  assert t.locator('.heat button').count()>=28
  t.click('.groupRing')
  E('d.close();studio.story(0)')
  for _ in range(4):t.click('.wrapped button:last-child')
  t.click('.heat button:first-of-type')
  assert E('page===1')
  for i in range(4):
   E('go(0);appearance()')
   t.click('[data-preset="%d"]'%i)
   assert E('validData(db)&&document.body.scrollWidth<=innerWidth')
  E('studio.input();cloud.scan=async()=>({entries:[{amount:900,cat:"Gaji",note:"Gaji",kind:1}]})')
  t.fill('#phrase','Gaji 900')
  t.click('#aiDraft')
  assert E('db.rows.length===2')
  t.click('#quickForm .cta')
  assert E('sum(rows(),1)===900')
  assert not errors,errors

  E("""reviewScan(geminiDraft({shop:'Transfer bank',kind:1,amount:900,date:today,items:[]}), 'Gemini','')""")
  assert E("document.querySelector('#rsKind').selectedIndex===1")
  E("""reviewScan(geminiDraft({shop:'Toko',amount:7500,date:today,items:[{name:'Obat',category:'Kesehatan',total:7500}]}), 'Gemini','')""")
  assert E("document.querySelector('.rsItem select').value==='Kesehatan'")
  E("""d.close();db.goals=[{id:1,space,name:'A',saved:50,target:100,deposits:[today]}];db.hide=true;go(0)""")
  assert E("validData(db)&&studio.metrics().streak===1&&!document.querySelector('.pulse')")
  assert not errors,errors
  print(w,'OK')
