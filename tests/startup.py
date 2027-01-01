import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for file in ['flow','app']:
  t=b.new_page(service_workers='block')
  t.route('**/'+file+'.js*',lambda r:r.abort())
  t.goto('http://localhost:%s/'%server.server_port)
  if file=='flow':
   assert t.is_visible('#flowSlot button') and t.is_visible('nav')
  else:
   t.wait_for_selector('#startup button')
   assert not t.is_visible('nav')
   t.unroute_all()
   t.click('#startup button')
   t.wait_for_selector('#flow')
  print(file,'OK')
