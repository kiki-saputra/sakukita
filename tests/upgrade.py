"""Exercise the previous deployed shell and the new shell on a single origin."""
import functools,http.server,subprocess,threading,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def end_headers(self):
  self.send_header('Cache-Control','no-store')
  super().end_headers()
with tempfile.TemporaryDirectory() as root,sync_playwright() as p:
 def extract():
  # Only files that are part of the v50 application are needed.
  for path in subprocess.check_output(['git','ls-tree','-r','--name-only','85b0078']).decode().splitlines():
   if '/' in path and not path.startswith('vendor/'):continue
   target=Path(root,path)
   target.parent.mkdir(parents=True,exist_ok=True)
   target.write_bytes(subprocess.check_output(['git','show','85b0078:'+path]))
 extract()
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=root))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport=dict(width=360,height=780),is_mobile=True)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto('http://localhost:%s/'%server.server_port)
 t.wait_for_function('!!navigator.serviceWorker.controller')
 E=t.evaluate
 original=E("""db.rows=[{space,id:42,amount:37000,cat:'Minimarket',kind:0,note:'Contoh',date:'2024-10-31T19:47'}];month='2024-10';save();go(5);cloud.data()""")
 for path in [*(p for p in Path().glob('*.js') if p.name!='sw.js'),Path('style.css'),Path('index.html'),Path('sw.js')]:
  Path(root,path).write_bytes(path.read_bytes())
 E("""async()=>{const reg=await navigator.serviceWorker.ready;const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener("controllerchange",()=>resolve(true),{once:true}));await reg.update();await changed}""")
 t.reload()
 assert E("page===5&&!!document.querySelector('#calendar')&&validData(db)") and E('cloud.data()')==original
 assert E("typeof studio==='object'&&!!document.querySelector('#walletFold')")
 assert E("async()=>!(await caches.keys()).includes('sakukita-shell-v50')")
 assert E("async()=> (await caches.keys()).includes('sakukita-shell-v51')")
 t.context.set_offline(True)
 t.reload()
 assert E("typeof studio==='object'&&!!document.querySelector('#walletFold')&&page===5") and E('cloud.data()')==original
 E("go(1)")
 t.on('dialog',lambda d:d.accept())
 E("erase(42);db.name='Terbaru';save()")
 assert E("!document.querySelector('#undoNotice')&&!db.rows.length")
 assert not errors,errors
 print('v50 → v51 online/offline OK')
