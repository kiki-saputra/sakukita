import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for file in ['flow','studio','app']:
  t=b.new_page(service_workers='block')
  t.add_init_script("""localStorage.sakukitaWebV1=JSON.stringify({rows:[{space:0,id:1,date:'2024-10-31T19:47',amount:10,kind:0,cat:'Belanja',note:'Tes'}],wallet:[100,0],limits:{},bills:[],name:'Tes',homeLayout:[{id:'flow',show:true}]});localStorage.sakukitaView=JSON.stringify({space:0,month:'2024-10',page:0})""")
  t.route('**/'+file+'.js*',lambda r:r.abort())
  t.goto('http://localhost:%s/'%server.server_port)
  if file=='studio':
   assert t.is_visible('#studioHome button') and t.is_visible('#flow')
  elif file=='flow':
   assert t.is_visible('#flowSlot button') and t.is_visible('nav')
  else:
   t.wait_for_selector('#startup button')
   assert not t.is_visible('nav')
   t.unroute_all()
   t.click('#startup button')
   t.wait_for_selector('#flow')
  print(file,'OK')
 t=b.new_page(timezone_id='Asia/Jakarta',locale='id-ID')
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto('http://localhost:%s/'%server.server_port)
 t.evaluate("""db.rows=[{id:123,space,kind:0,amount:37000,cat:'Minimarket',date:'2024-10-31T19:47',note:'Contoh'}];save()""")
 original=t.evaluate('cloud.data()')
 for month,days in [('2024-10',31),('2024-02',29),('2025-02',28),('2026-04',30)]:
  for page in [1,4,5,0]:
   t.evaluate("view=>localStorage.sakukitaView=JSON.stringify(view)",dict(space=0,month=month,page=page))
   t.reload()
   assert not errors,errors
   assert t.is_visible('nav') and not t.query_selector('#startup')
   assert t.evaluate('[month,page]')==[month,page]
   assert t.evaluate('cloud.data()')==original
   if page==5:assert t.locator('#calendar + .grid button').count()==days
  print(month,'OK')
