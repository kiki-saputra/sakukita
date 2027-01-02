import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport=dict(width=360,height=780),has_touch=True,is_mobile=True)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on('dialog',lambda d:d.accept())
 t.set_default_timeout(7000)
 t.goto('http://localhost:%s/'%server.server_port)
 t.wait_for_function('!!navigator.serviceWorker.controller')
 t.context.set_offline(True)
 t.reload()
 E=t.evaluate
 assert E("typeof ExcelJS==='undefined'&&typeof jspdf==='undefined'")
 E("""const lastWeek=polish.search('makan minggu lalu').first
 db.rows=[{id:1,kind:0,cat:'Kafe & Resto',space,amount:35000,date:lastWeek+'T12:00',note:'Bakso'}]
 save();go(1)""")
 t.fill('#query','makan minggu lalu')
 assert t.locator('.noteItem').count()==1
 t.click('.noteItem');t.click('#deleteTx')
 assert E('!db.rows.length')
 t.click('#undoNotice button')
 assert E('db.rows.length===1')
 E("bulk.start()")
 for selector in ['#bulkAll','#bulkDelete','#bulkApply','#undoNotice button']:t.click(selector)
 assert E("db.rows.length===1&&validData(db)")
 E("""db.rows=[1,2,3].map(i=>({id:i,space,kind:0,cat:'Rumah',note:'Wifi',amount:150000,date:offset(-i)+'-05T11:30'}));save();go(0)""")
 E('studio.summary()')
 assert 'Wifi' in t.inner_text('.signals')
 E('d.close()')
 E("go(4);exportMenu()")
 for fmt in ['xlsx','pdf']:
  with t.expect_download() as dl:E("makeReport('%s')"%fmt)
  assert dl.value.suggested_filename.endswith(fmt)
 E('d.close()')
 with t.expect_download() as dl:E('openMonthlyReport(true)')
 assert dl.value.suggested_filename.endswith('pdf')
 E("go(1)")
 t.reload()
 assert E("page===1&&validData(db)")
 assert not errors,errors
 print('Undo, search, advice, offline exports OK')
