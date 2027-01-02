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
  E("""db.rows=[{id:1,space,kind:0,note:'Tes',amount:1000,cat:'Belanja',date:today+'T10:00'}]
  db.homeLayout=Object.keys(homeSections).map(id=>({id,show:true}));save();appearance()""")
  t.tap('[data-preset="4"]')
  t.tap('.arrangeHome')
  t.tap('[data-home=week] input')
  t.tap('[data-home=flow] button:first-of-type')
  assert E('d.scrollWidth<=d.clientWidth')
  t.tap('#saveHome')
  t.reload()
  assert E("validData(db)&&db.palette==='AMOLED'&&getComputedStyle(document.body).backgroundColor==='rgb(0, 0, 0)'")
  assert E("!document.querySelector('.weekChart')&&!!document.querySelector('#flowSlot + .simulateLink')")
  E('personalizeHome()')
  t.click('#resetHome');t.click('#saveHome')
  assert not t.query_selector('.weekChart') and not t.query_selector('#flow')
  E('personalizeHome()');t.tap('[data-home=week] input');t.click('#saveHome')
  assert t.is_visible('.weekChart')
  E('appearance()')
  t.click('[data-preset="1"]')
  assert E("db.light&&db.palette==='Latte'")
  assert not errors,errors
  print(w,'OK')
