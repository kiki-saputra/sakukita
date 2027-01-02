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
  t.on('dialog',lambda d:d.accept())
  E("""db.wallet[space]=1200000;db.rows=[0,-1].map((n,i)=>({space,id:42+i,amount:35000,cat:'Minimarket',kind:0,note:'Contoh',date:offset(n)+'-01T10:00'}));save();go(0)""")
  assert E('document.body.scrollWidth<=innerWidth')
  for i in range(10):
   E('plus.open()')
   if i==9:t.click('.explore .wide')
   else:
    t.locator('.explore .tabs button').nth([0,0,1,0,2,0,1,2,1][i]).click()
    t.click('[data-tool="'+str(i)+'"]')
   assert E("!!document.querySelector('.plusPanel')&&d.scrollWidth<=d.clientWidth+1"),(w,i,errors)
   if i==1:
    t.fill('#price','350000')
    t.fill('#needs','35000')
    assert 'Saldo setelah' in t.inner_text('#decision')
   if i==4:assert 'contoh' in t.inner_text('.plusPanel')
  t.click('#autoCopy')
  E("d.close();erase(42)")
  assert E("validData(db)&&db.rows.length===1&&db.bin.length===1")
  E('plus.security()')
  assert t.locator('#downloadCopy').count()==1
  E('plus.restore(0)')
  assert E("validData(db)&&db.rows.length===2&&!db.bin.length")
  E('goalEdit()')
  t.fill('[name=sk-app5]','Laptop')
  t.fill('[name=sk-app6]','2000000')
  t.select_option('#trackGoal','0')
  t.click('dialog form .cta')
  assert E("validData(db)&&db.goals[0].track===0&&goalsPanel().includes('1.130.000')")
  E('db.wallet[space]+=50000')
  assert E("goalsPanel().includes('1.180.000')")
  assert not E("plus.fresh({time:Date.now()-31*86400000})")
  E('d.close();plus.cover()')
  assert E("d.classList.contains('curtain')")
  t.click('dialog button.cta')
  E("""cloud.canScan=()=>true;cloud.scanKey=()=>'mock';cloud.scan=()=>new Promise(r=>window.finish=r);void readPhoto(null,'mock',new Blob(['test']))""")
  t.click('#minScan')
  E("go(1);finish({shop:'Toko',amount:10000,items:[{name:'Paket',total:10000}]})")
  t.click('#scanBadge')
  assert t.is_enabled('#rsSave')
  E('d.close();plus.chat()')
  t.fill('#question','Cara hemat?')
  E("void (cloud.scan=async body=>({tip:body.task==='question'?'Saran aman':'Salah'}))")
  t.click('#consult')
  assert 'Saran aman' in t.inner_text('#thread')
  assert not errors,errors
  print(w,'OK')
