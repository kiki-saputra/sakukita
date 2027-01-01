import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [320,390,430]:
  t=b.new_page(viewport=dict(width=w,height=820),is_mobile=True,has_touch=True)
  t.set_default_timeout(4500)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://localhost:%s/'%server.server_port)
  E=t.evaluate
  E("""db.rows=cats.map((cat,i)=>({space,id:i+1,note:['Makan warteg','Bensin','Es krim'][i]||cat,cat:['Kafe & Resto','Bensin','Minimarket'][i]||cat,date:today+'T04:58',amount:[35000,20000,5000][i]||1000,kind:0}));save()""")
  def check():
   assert E('document.body.scrollWidth<=innerWidth&&[...document.querySelectorAll("nav button")].every(el=>el.scrollWidth<=el.clientWidth+1)'),w
  for page in ['Catatan','Statistik','Budgeting','Beranda']:
   t.tap('nav [aria-label="'+page+'"]')
   t.wait_for_timeout(300)
   assert t.get_attribute('nav [aria-current]','aria-label')==page
   check()
   if page=='Statistik':
    t.tap('.moreGroups summary')
    assert t.locator('.groupRow:visible').count()>4
   if page=='Budgeting':
    for selector in ['#walletFold','#loanFold','#goalFold']:
     t.click(selector+' summary')
     check()
    E('render()')
    assert t.locator('.fold[open]').count()==3
    t.click('button:text("Simulasi gaji")')
    check()
    t.click('button:text("Budget aktual")')
   if w==390:t.screenshot(path='/tmp/ui43'+page+'.png')
  for name in ['Tambah','Scan struk']:
   t.click('nav [aria-label="'+name+'"]')
   assert t.is_visible('dialog')
   E('d.close()')
  assert not errors,errors
  print(w,'OK')
