import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [320,390,430]:
  t=b.new_page(viewport=dict(width=width,height=800),is_mobile=True,has_touch=True)
  t.set_default_timeout(8000)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://localhost:%s/'%server.server_port)
  t.wait_for_function('!!navigator.serviceWorker.controller')
  t.context.set_offline(True)
  t.reload();t.context.set_offline(False)
  E=t.evaluate
  E("""db.homeLayout=[{id:'flow',show:true}];month='2024-02';db.rows=[[1,0,5000],[8,0,7500],[13,1,10000],[29,0,250]].map(([day,kind,amount])=>({space,id:day,date:month+'-'+String(day).padStart(2,'0')+'T12:00',kind,amount,cat:kind?'Gaji':'Belanja',note:'Contoh'}));save();go(0)""")
  def value():return t.inner_text('#flowRecord strong')
  def mode(i):t.locator('.flowTabs button').nth(i).click()
  chart=t.locator('#flowChart')
  chart.scroll_into_view_if_needed()
  assert value()=='Rp 12.750',value()
  assert E("document.body.scrollWidth<=innerWidth")
  if width==390:t.locator('#flow').screenshot(path='/tmp/flow39.png',animations='disabled')
  t.click('.flowDates button:first-child')
  assert value()=='Rp 12.500'
  mode(1)
  assert value()=='Rp 250'
  rect=chart.bounding_box()
  c=t.context.new_cdp_session(t)
  point=lambda x:dict(x=rect['x']+rect['width']*x,y=rect['y']+rect['height']/2)
  c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[point(.95)]))
  c.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[point(.15)]))
  c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
  assert value()=='Rp 5.000',value()
  c.detach();t.wait_for_timeout(150)
  mode(2)
  t.click('.flowDates button:first-child')
  assert value()=='Rp 0'
  mode(3)
  t.select_option('#flowType','2')
  assert value()=='−Rp 2.750',value()
  t.select_option('#flowType','1')
  assert value()=='Rp 10.000'
  t.click('#flowRecord')
  assert t.locator('#results .noteItem').count()==1
  assert 'Gaji' in t.inner_text('#results').title()
  E("db.hide=true;go(0)")
  assert not t.query_selector('#flow')
  E("db.hide=false;db.rows=[];month='2025-05';go(0)")
  assert not t.query_selector('#flow')
  E("main.innerHTML=cashTrend();mountFlow()")
  assert t.is_disabled('#flowRecord')
  E("today='2025-05-01';flowState.mode=0;mountFlow()")
  assert chart.get_attribute('aria-valuemax')=='1'
  assert not errors,errors
  print(width,'OK')
