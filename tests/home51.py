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
  home=t.inner_text('main')
  assert 'Isi saldo dulu' in home and 'Rp 0' not in home and 'Mode lokal' not in home
  assert not t.query_selector('#flowSlot')
  t.click('.firstSteps button:first-of-type')
  t.fill('#openingValue','0')
  t.click('#monthlyOpening .cta')
  assert E('walletReady()') and 'Saldo sudah diisi' in t.inner_text('main')
  t.click('.firstSteps button:last-of-type')
  t.fill('#cap','1500000')
  t.click('dialog form .cta')
  t.reload()
  t.wait_for_selector('.pulse')
  assert not t.query_selector('.firstSteps') and E('walletReady()')
  assert not errors,errors
  if w==320:
   failures=E("""()=>{
    const ctx=document.createElement('canvas').getContext('2d'),bad=[]
    function lum(...colors){
     for(const c of colors){ctx.fillStyle=c;ctx.fillRect(0,0,1,1)}
     const [r,g,b]=Array.from(ctx.getImageData(0,0,1,1).data,v=>v/255)
      .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
     return .05+.2126*r+.7152*g+.0722*b
    }
    const probe=document.createElement('div')
    document.body.append(probe)
    for(const [palette,light] of [['default',false],['default',true],['Midnight',false],['Latte',true],['Ocean',false],['Lavender',false],['AMOLED',false]]){
     for(const accent in accents){
      Object.assign(db,{theme:'custom',palette,light,accent})
      styleApp()
      for(const sel of ['.pulse small','.pulse .row span','.overviewTitle em','.homeBudget small','.welcome i']){
       const el=$(sel),fg=getComputedStyle(el).color
       probe.style.background=el.closest('.overview')?'color-mix(in srgb,var(--blue) 13%,var(--card))':el.closest('.pulse')?'color-mix(in srgb,var(--blue) 10%,var(--card))':'transparent'
       const bg=[getComputedStyle(document.body).backgroundColor,getComputedStyle(probe).backgroundColor]
       const ratio=lum(...bg,fg)/lum(...bg)
       if(Math.max(ratio,1/ratio)<4.5)bad.push([palette,accent,sel,ratio])
      }
     }
    }
    return bad
   }""")
   assert not failures,failures[:5]
  print(w,'OK')
  t.close()
