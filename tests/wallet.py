import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport=dict(width=360,height=790),is_mobile=True,has_touch=True)
 t.clock.set_fixed_time('2027-01-15T08:30:00Z')
 t.set_default_timeout(5000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on('dialog',lambda d:d.accept())
 t.goto('http://localhost:%s/'%server.server_port)
 E=t.evaluate
 E("""db.wallet[0]=3000000
 db.rows=['2026-12-12','2027-01-01'].map((day,i)=>({id:i+1,kind:0,space,date:day+'T00:00',note:'Belanja',amount:i?500000:1000000,cat:'Belanja'}))
 save();go(5)""")
 assert E('walletLedger().total===1500000')
 def opening(period,amount,wallet=0):
  t.click('#setMonthly')
  t.select_option('#openingWallet',str(wallet))
  t.fill('#openingMonth',period)
  t.fill('#openingValue',str(amount))
  assert E('d.scrollWidth<=d.clientWidth')
  t.click('#monthlyOpening .cta')
 opening('2027-01',3000000)
 t.reload()
 assert E("validData(db)&&walletLedger().total===2500000&&studio.metrics().balance===2500000")
 assert E("sum(rows('2026-12'))===1000000&&walletLedger('2026-12-31').total===2000000")
 assert '2.500.000' in t.inner_text('.walletTotal')
 E('walletHistory()')
 assert '2.500.000' in t.inner_text('dialog')
 E('d.close();purchasePlan()')
 assert '2.500.000' in t.inner_text('dialog')
 E("""d.close();db.pockets=[{id:3,space,name:'Bank',opening:1000000}]
 db.transfers=['2026-12-14','2027-01-01'].map((date,i)=>({id:4+i,space,date,from:0,to:3,amount:100000,note:''}))
 save()""")
 assert E("walletBalances().get(0)===2400000&&walletBalances().get(3)===1200000")
 E("transferForm(4)")
 assert '2.400.000' in t.inner_text('#movePreview')
 E('d.close()')
 opening('2027-01',0,3)
 assert E("walletBalances().get(3)===100000&&validData(db)")
 opening('2027-03',750000)
 assert E('walletLedger().total===2500000')
 E("today='2027-02-15'")
 assert E('walletLedger().total===2500000')
 E("today='2027-03-01'")
 assert E('walletLedger().total===850000')
 E("monthlyOpening(0,'2027-03')")
 t.click('#clearOpening')
 assert E("db.monthOpenings.length===2&&validData(db)&&db.rows.length===2")
 assert E("!validData({...db,monthOpenings:[...db.monthOpenings,db.monthOpenings[0]]})")
 assert E("!validData({...db,monthOpenings:[{space,pocket:9,month:'2027-01',amount:0}]})")
 assert not errors,errors
 print('Wallet OK')
