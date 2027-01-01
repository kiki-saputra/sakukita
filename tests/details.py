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
  E("""month='2024-10';db.rows=[{id:123,space,kind:0,amount:37000,cat:'Minimarket',date:'2024-10-31T19:47',
   note:"UNGGUL MART ANTASARI · 1,00 × FINNA ULEG SAMBAL UDANG 10'SX15G/10 Rp 14.500, 1,00 × FINNA ULEG SAMBAL BAWANG Rp 14.500, 1,00 × WALL'S PADDLE POP Rp 3.000, 1,00 × COOKIES & CREAM Rp 5.000"}];save();go(1)""")
  assert t.inner_text('.txTitle')=='Unggul Mart Antasari'
  t.click('.noteItem')
  assert t.locator('.txPaper div').count()==5
  assert '19:47' in t.inner_text('#txDetail')
  assert E('d.scrollWidth<=d.clientWidth')
  if width==390:t.screenshot(path='/tmp/v37.png',animations='disabled')
  t.click('#shareTx')
  assert t.input_value('#total')=='37.000'
  E('transactionDetail(123)')
  t.click('#cloneTx')
  assert t.input_value('#amt')=='37.000' and E('db.rows.length===1')
  E('transactionDetail(123)')
  t.click('#editTx')
  assert t.input_value('#when')=='2024-10-31T19:47'
  t.fill('#note','Belanja bulanan')
  E("document.querySelector('#transaction').requestSubmit()")
  assert E("db.rows[0].receipt.items.length===4")
  E('transactionDetail(123)')
  assert 'Belanja bulanan' in t.inner_text('#txDetail')
  t.on('dialog',lambda dialog:dialog.accept())
  t.click('#deleteTx')
  assert E('!db.rows.length')
  print(width,errors)
  assert not errors
