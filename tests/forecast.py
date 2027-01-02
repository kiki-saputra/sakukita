import http.server,threading
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(timezone_id='Asia/Jakarta')
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto('http://localhost:%s/'%server.server_port)
 E=t.evaluate
 E("""month='2027-01';today=month+'-01';db.wallet[0]=5000000
 window.spend=(day,amount,extra={})=>db.rows.push({
   space,id:db.rows.length+1,kind:0,amount,cat:'Belanja',note:'Makan',
   date:month+'-'+dayOf(month,day)+'T12:00',...extra})
 spend(1,1500000,{note:'Sewa rumah'})
 spend(1,500000,{cat:'Cicilan'})
 spend(1,100000,{payment:'101@2027-01'})
 spend(1,200000,{repeat:true})
 spend(1,50000,{occurrence:'123@2027-01'})
 db.bills=[{id:101,key:key(),amount:100000,day:1},{id:102,key:key(),amount:300000,day:20}]
 for(let i=0;i<10;i++)spend(1,1000)
 spend(23,75000)
 """)
 m=E('studio.metrics()')
 assert m['forecast'] is None and m['observed']==1
 assert m['balance']==2640000 and m['reserve']==375000
 assert m['safe']==(2640000-375000)//31
 assert 'Prediksi' not in E('studio.home()') and 'Insight' in E('studio.home()')
 E('studio.summary()')
 assert 'Data belum cukup' in t.inner_text('dialog')
 E("""d.close();today=month+'-07'
 for(let i=2;i<=6;i++)spend(i,10000)
 spend(7,20000,{kind:1})
 """)
 assert E('studio.metrics().forecast') is None
 E('spend(7,10000)')
 m=E('studio.metrics()')
 assert m['balance']==2600000
 assert m['forecast']==2600000-375000-24*10000,m
 E("spend(7,300000,{payment:'102@2027-01'})")
 assert E('studio.metrics().forecast')==m['forecast']
 E("today=month+'-31'")
 assert E('studio.metrics().forecast===studio.metrics().balance')
 E("""month='2027-02';today=month+'-07'
 for(let i=1;i<=7;i++)spend(i,10000)""")
 assert E('studio.metrics().balance-studio.metrics().forecast')==210000
 assert not errors,errors
 print('Forecast OK')
