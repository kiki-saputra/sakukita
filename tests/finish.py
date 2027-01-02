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
  E('go(1)')
  assert t.is_visible('.emptyJournal svg')
  E("""db.rows=[{id:1,space,kind:0,cat:'Belanja',note:'Susu',amount:15000,date:today+'T10:00'}];db.limits[key()]=14000;save();go(1)""")
  c=t.context.new_cdp_session(t)
  def swipe():
   t.wait_for_timeout(380)
   item=t.locator('.noteItem').first
   item.scroll_into_view_if_needed()
   r=item.bounding_box()
   x,y=r['x']+r['width']-24,r['y']+35
   for delta in [0,15,35,65,100,145]:
    c.send('Input.dispatchTouchEvent',dict(type='touchMove' if delta else 'touchStart',touchPoints=[dict(x=x-delta,y=y)]))
    t.wait_for_timeout(24)
   c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
   t.wait_for_selector('.swipeActions')
   t.wait_for_timeout(250)
   assert not E('d.open')
  swipe()
  t.screenshot(path='/tmp/swipe%d.png'%w)
  t.tap('.swipeActions button:first-child')
  assert t.input_value('#note')=='Susu'
  E("feedback('Periksa nominal')")
  assert t.is_visible('dialog #feedback')
  E('d.close();go(4)')
  t.locator('.groupRing').press('ArrowRight')
  assert '15.000' in t.inner_text('#sliceInfo')
  t.click('#sliceInfo')
  assert 'Susu' in t.inner_text('dialog')
  E("d.close();go(5)")
  assert 'Lebih Rp 1.000' in t.inner_text('.meter.over')
  E('go(1)')
  swipe()
  t.once('dialog',lambda dialog:dialog.dismiss())
  t.tap('.swipeActions button:last-child')
  assert E("db.rows.length===1")
  swipe()
  t.once('dialog',lambda dialog:dialog.accept())
  t.tap('.swipeActions button:last-child')
  assert E('!db.rows.length')
  t.click('#undoNotice button')
  assert E('db.rows.length===1')
  assert not errors,errors
  print(w,'OK')
