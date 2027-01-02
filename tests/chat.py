import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [320,390,430]:
  t=b.new_page(viewport=dict(width=w,height=800),is_mobile=True,has_touch=True,reduced_motion='reduce' if w==320 else 'no-preference')
  t.set_default_timeout(5000)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://localhost:%s/'%server.server_port)
  E=t.evaluate
  E("""window.requests=[];cloud.canScan=()=>true;cloud.scanKey=()=>'mock'
  cloud.scan=body=>{requests.push(body);return new Promise((r,j)=>{window.answer=r;window.fail=j})}
  plus.chat()""")
  def send(q):
   t.fill('#question',q)
   t.click('#consult')
   assert t.is_disabled('#consult')
   assert E("!!document.querySelector('#thread .typing')")
  def respond(a):
   E("a=>answer({tip:a})",a)
   t.wait_for_selector('#consult:enabled')
   assert E("""(()=>{const el=document.querySelector('#thread'),last=el.lastElementChild
    return last.getBoundingClientRect().top<el.getBoundingClientRect().bottom&&last.getBoundingClientRect().bottom>el.getBoundingClientRect().top})()""")
  t.locator('.suggestion').first.click()
  assert t.input_value('#question') and E('requests.length===0')
  send('Kalau punya 100 juta, diapain ya?')
  respond('Contoh simulasi dana darurat. '*30)
  send('Kalau untuk rumah?')
  assert E("requests[1].history[0].q.includes('100 juta')&&!('spent' in requests[1])")
  respond('Lanjutan')
  send('Kalau emas?')
  E("fail(Error('PROVIDER'))")
  assert t.input_value('#question')=='Kalau emas?'
  send('Kalau emas?')
  respond('Risiko harga')
  assert E("requests[3].history.length===2")
  t.click('#personal')
  send('Bagaimana budgetku?')
  assert E("requests[4].history.length===0&&requests[4].spent===0")
  respond('Periksa catatan')
  t.click('#general')
  assert 'Risiko harga' in t.inner_text('#thread')
  t.click('#clearChat')
  assert 'Risiko harga' not in t.inner_text('#thread')
  assert E('d.scrollWidth<=d.clientWidth+1')
  assert not errors,errors
  print(w,'OK')
