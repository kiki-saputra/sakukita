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
  E('add()')
  assert E('d.scrollWidth<=d.clientWidth && d.querySelectorAll(".recordChoice").length===4')
  for i in range(4):
   E('add()')
   t.locator('.recordChoice').nth(i).click()
   assert E('d.open && !d.querySelector(".recordChoice")')
   E('d.close()')
  assert not errors,errors
  print(w,'OK')
  assert E("""()=>{
   go(1)
   return document.querySelector('main').getAnimations().some(a=>a.id==='pageChange')
  }""")== (w!=320)
  t.close()
