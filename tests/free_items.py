import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for split in [False,True]:
  t=b.new_page(viewport=dict(width=360,height=780),is_mobile=True,has_touch=True)
  t.set_default_timeout(5000)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://localhost:%s/'%server.server_port)
  E=t.evaluate
  E("""reviewScan(geminiDraft({shop:'Contoh',category:'Belanja',date:today,amount:10000,items:[0,6000,500,3500].map((total,i)=>({name:'Item '+i,qty:'1',total}))}),'Gemini','')""")
  if split:t.check('#rsSeparate')
  price=t.locator('.rsItem input[data-rp]').first
  assert t.is_enabled('#rsSave')
  price.fill('')
  assert t.is_disabled('#rsSave')
  price.fill('0')
  boxes=t.locator('.rsItem input[type=checkbox]')
  for i in range(1,4):boxes.nth(i).uncheck()
  assert t.is_disabled('#rsSave')
  for i in range(1,4):boxes.nth(i).check()
  assert t.inner_text('#rsTotal')=='Rp 10.000'
  t.tap('#rsSave')
  t.reload()
  assert E('db.rows.length')==(3 if split else 1)
  assert E("validData(db)&&sum(db.rows)===10000&&db.rows.flatMap(r=>r.receipt.items).filter(x=>x.amount===0).length===1")
  E('transactionDetail(db.rows[0].id)')
  assert 'Rp 0' in t.inner_text('.txPaper')
  assert not errors,errors
  print('Split',split,'OK')
