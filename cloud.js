// Local mode keeps the original storage key untouched. Cloud mode uses a separate
// envelope per project and user so its revision and pending edits are atomic.
const cloud = (() => {
 const configKey='saku.project', activeKey='saku.active'
 const config=JSON.parse(localStorage.getItem(configKey)||'null')
 const active=localStorage.getItem(activeKey)
 const account=config && active && active.startsWith(config.url+'#') ? active.split('#')[1] : null
 const key=account?'saku.copy.'+active:'sakukitaWebV1'
 const read=()=>JSON.parse(localStorage.getItem(key)||'null')
 const data=()=>account?JSON.stringify(read()?.payload):localStorage.sakukitaWebV1
 let client, user, busy=false, timer, conflict, status='', lastError=''
 const unchanged=()=>localStorage.getItem(activeKey)===active
 let issue=false
 function report(message){
  if(/gagal|konflik|dijeda|belum tersinkron|tidak ditemukan|belum terhubung|ruang tidak cukup|offline|periksa pengaturan/i.test(message))issue=true
  else if(message.startsWith('Tersinkron'))issue=false
  const badge=document.getElementById('profileBadge')
  if(badge){
   badge.classList.toggle('syncIssue',issue)
   badge.setAttribute('aria-label',issue?'Periksa sinkronisasi akun':'Profil')
  }
  status=message
  for(const el of document.querySelectorAll('[data-cloud-status],.cloudStatus'))el.textContent=message
 }
 function write(raw){
  if(!unchanged())throw Error('account changed')
  if(!account)return localStorage.setItem(key,raw)
  const previous=read()
  localStorage.setItem(key,JSON.stringify({...previous,payload:JSON.parse(raw),dirty:true}))
  report('Perubahan menunggu sinkronisasi')
  queue()
 }
 function queue(){
  clearTimeout(timer)
  timer=setTimeout(()=>sync(),900)
 }
 const redirect=()=>new URL('./',location.href).href
 async function init(){
  if(account)report('Salinan lokal akun · menunggu koneksi')
  if(!config)return
  try{
   client=window.supabase.createClient(config.url,config.key,{auth:{
    flowType:'pkce',storageKey:'saku.auth.'+new URL(config.url).hostname,
    detectSessionInUrl:true,persistSession:true
   }})
   const result=await client.auth.getSession()
   if(result.error)throw result.error
   user=result.data.session?.user
   client.auth.onAuthStateChange((event,session)=>{
    user=session?.user
    if(account&&user?.id!==account)report('Sinkronisasi dijeda · masuk kembali')
    if(event==='SIGNED_IN'&&account===user?.id)queue()
   })
   if(account){
    addEventListener('online',queue)
    addEventListener('offline',()=>report('Offline · data di perangkat'))
    addEventListener('focus',queue)
    addEventListener('pageshow',queue)
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue()})
    setInterval(()=>{if(!document.hidden&&navigator.onLine)sync()},30000)
    queue()
   }else if(user&&new URL(location.href).searchParams.has('cloud')){
    // A second modal must not take focus away from the PIN screen.
    if(appLock.locked)addEventListener('saku-unlocked',menu,{once:true})
    else menu()
   }
  }catch{lastError='Koneksi gagal. Periksa konfigurasi dan internet.';report(lastError)}
 }
 function menu(){
  if(!config){
   pop('Akun & Sinkronisasi',`<p>Mode lokal aktif. Gunakan proyek Supabase milikmu yang sudah disiapkan.</p>
   <form id=setupCloud><label>Project URL<input required type=url placeholder="https://….supabase.co"></label>
   <label>Publishable key<input required autocomplete=off placeholder="sb_publishable_…"></label>
   <small>Hanya kunci publik. Jangan masukkan secret key atau password database.</small>
   <button class="wide cta">Hubungkan proyek</button></form>
   <a class=link href="./CLOUD.md" target=_blank rel=noopener>Panduan konfigurasi</a>`)
   $('#setupCloud').onsubmit=e=>{
    e.preventDefault()
    const url=e.target[0].value.trim().replace(/\/$/,''),key=e.target[1].value.trim()
    if(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)||!/^sb_publishable_[\w-]{15,}$/.test(key))return feedback('Periksa Project URL dan publishable key.')
    localStorage.setItem(configKey,JSON.stringify({url,key}))
    location.reload()
   }
   return
  }
  const loggedIn=user&&(!account||account===user.id)
  pop('Akun & Sinkronisasi',`<small>${esc(config.url)}</small>
   <p>${account?'Salinan akun di perangkat':'Mode lokal'} · ${esc(user?.email||'Belum masuk')}</p>
   <p data-cloud-status role=status>${esc(status||lastError)}</p>
   ${!loggedIn?`<button class="wide cta" onclick="cloud.login()">Masuk dengan Google</button>
    <form id=emailLogin><label>Email<input required type=email autocomplete=email></label>
    <button class=wide>Kirim tautan masuk</button></form>`:!account?`
    <p>Aktifkan untuk sinkronisasi otomatis data dan preferensi. Data lokal lama tetap terpisah. Gunakan perangkat pribadi.</p>
    <button class="wide cta" onclick="cloud.connect()">Buka data akun</button>`:`
    <button class="wide cta" onclick="cloud.sync()">Sinkronkan sekarang</button>
    <small>Perubahan disimpan lokal lalu disinkronkan saat aplikasi terbuka. Perangkat ini menyimpan salinan offline.</small>`}
    ${conflict&&loggedIn?'<button class=wide onclick="cloud.resolve(true)">Pakai versi cloud</button><button class=wide onclick="cloud.resolve(false)">Pakai versi perangkat</button>':''}
    <details class=scanHint><summary>Hubungkan perangkat lain</summary>
    <p>Di perangkat kedua buka SakuKita → Atur → Cloud. Masukkan URL dan kunci publik berikut, lalu masuk dengan akun yang sama dan pilih Buka data akun.</p>
    <label>Project URL<input readonly onclick="this.select()" value="${esc(config.url)}"></label>
    <label>Publishable key<input readonly onclick="this.select()" value="${esc(config.key)}"></label>
    <small>Data lokal di perangkat kedua tetap terpisah. Perubahan diperiksa saat aplikasi aktif, maksimal setiap 30 detik jika online. Tunggu status tersinkron sebelum berpindah perangkat.</small></details>
    <button class=wide onclick="backup()">Unduh backup JSON</button>
    ${account&&localStorage.getItem('saku.conflict.'+active)?'<button class=wide onclick="cloud.archive(false)">Backup konflik terakhir · perangkat</button><button class=wide onclick="cloud.archive(true)">Backup konflik terakhir · cloud</button>':''}
    ${account||user?'<button class=wide onclick="cloud.leave()">Keluar ke mode lokal</button>':'<button class=link onclick="cloud.reset()">Ganti proyek</button>'}`)
  if($('#emailLogin'))$('#emailLogin').onsubmit=e=>{e.preventDefault();login(e.target[0].value)}
 }
 async function login(email){
  if(!client)return report('Muat ulang dan periksa pengaturan proyek.')
  try{
   const url=redirect()+'?cloud=1'
   const {error}=email?await client.auth.signInWithOtp({email,options:{emailRedirectTo:url}}):
    await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:url}})
   if(error)throw error
   if(email)report('Cek email. Buka tautan di browser yang sama.')
  }catch{report('Login gagal. Periksa koneksi dan pengaturan Auth.')}
 }
 const table=()=>client.from('sakukita_data')
 async function remote(id){
  const {data,error}=await table().select('payload,revision').eq('owner',id).maybeSingle()
  if(error)throw error
  if(data&&(!validData(data.payload)||!positive(data.revision)))throw Error('format')
  return data
 }
 async function connect(){
  if(!user||busy||account||!unchanged())return
  busy=true;document.body.classList.add('syncBusy')
  try{
   const id=user.id, target=config.url+'#'+id, copyKey='saku.copy.'+target
   const server=await remote(id)
   if(!unchanged()||user?.id!==id)return
   if(!localStorage.getItem(copyKey)){
    if(!server&&!confirm('Akun '+user.email+' masih kosong. Salin seluruh data lokal termasuk arsip lama dan preferensi ke akun ini? Batal untuk tetap lokal.'))return
    if(server&&!confirm('Buka data cloud '+user.email+'? Catatan lokal lama tetap tersedia saat kembali ke mode lokal.'))return
    const snapshot=server||{payload:JSON.parse(data()||initialData),revision:0,dirty:true}
    if(!validData(snapshot.payload))throw Error('invalid')
    localStorage.setItem(copyKey,JSON.stringify(snapshot))
   }
   localStorage.setItem(activeKey,target)
   location.replace(redirect())
  }catch{report('Belum terhubung. Periksa SQL, izin dan kapasitas penyimpanan.')}
  finally{busy=false;document.body.classList.remove('syncBusy')}
 }
 async function sync(){
  if(!account||busy||!unchanged())return
  if(!navigator.onLine)return report('Offline · data di perangkat')
  if(user?.id!==account)return report('Sinkronisasi dijeda · masuk kembali')
  busy=true;document.body.classList.add('syncBusy')
  try{
   const before=localStorage.getItem(key),local=JSON.parse(before)
   const same=()=>unchanged()&&user?.id===account&&before===localStorage.getItem(key)
   if(!local||!validData(local.payload))throw Error('invalid')
   let server=await remote(account)
   if(!same())return queue()
   if(local.dirty&&local.revision!==(server?.revision||0)){
    conflict=server
    report('Konflik perubahan · buka Cloud untuk memilih versi')
    if(d.open&&$('dialog [data-cloud-status]'))menu()
    return
   }
   conflict=null
   if(local.dirty){
    const query=local.revision===0?table().insert({owner:account,payload:local.payload}):
     table().update({payload:local.payload}).eq('owner',account).eq('revision',local.revision)
    const {data:result,error}=await query.select('revision').maybeSingle()
    if(error||!result)throw Error('stale')
    if(!unchanged()||user?.id!==account)return
    const latest=read()
    if(latest.revision!==local.revision)return queue()
    const pending=!same()
    localStorage.setItem(key,JSON.stringify({...latest,revision:result.revision,dirty:pending}))
    if(pending)return queue()
   }else if(!server||server.revision<local.revision){
    return report('Versi cloud tidak ditemukan. Salinan lokal dipertahankan.')
   }else if(server.revision>local.revision){
    if(d.open&&!$('dialog [data-cloud-status]'))return report('Tutup formulir untuk menerima perubahan cloud')
    localStorage.setItem(key,JSON.stringify(server))
    refresh(true)
   }
   report('Tersinkron · '+new Date().toLocaleTimeString('id-ID'))
  }catch{report('Belum tersinkron · coba lagi saat online atau cek konfigurasi')}
  finally{busy=false;document.body.classList.remove('syncBusy')}
 }
 function refresh(allowMenu=false){
  if(!unchanged()||(d.open&&!allowMenu))return
  const raw=data()
  if(raw&&raw!==stored){stored=raw;db=JSON.parse(raw);render()}
 }
 function resolve(useCloud){
  if(!conflict||!unchanged()||user?.id!==account||busy)return
  if(!confirm('Ganti seluruh versi '+(useCloud?'perangkat':'cloud')+' dengan versi '+(useCloud?'cloud':'perangkat')+'? Kedua versi akan dicadangkan di perangkat.'))return
  try{
   const local=read()
   const archive='saku.conflict.'+active
   localStorage.setItem(archive,JSON.stringify({device:local.payload,cloud:conflict.payload}))
   localStorage.setItem(key,JSON.stringify(useCloud?conflict:{...local,revision:conflict.revision,dirty:true}))
   conflict=null;d.close();refresh();queue()
  }catch{report('Ruang tidak cukup. Unduh backup terlebih dahulu.')}
 }
 function archive(server){
  const copy=JSON.parse(localStorage.getItem('saku.conflict.'+active))
  if(copy)backup(server?copy.cloud:copy.device,server?'cloud':'perangkat')
 }
 async function leave(){
  if(busy||!unchanged())return
  if(!confirm('Kembali ke data lokal lama? Salinan akun tetap di browser, termasuk perubahan yang belum terkirim.'))return
  try{
   const result=await client?.auth.signOut({scope:'local'})
   if(result?.error)throw result.error
   localStorage.removeItem(activeKey)
   location.replace(redirect())
  }catch{report('Belum berhasil keluar. Periksa internet dan ulangi.')}
 }
 function reset(){if(!account&&!user&&unchanged()){localStorage.removeItem(configKey);location.reload()}}
 addEventListener('storage',e=>{
  if(e.key===activeKey||e.key===configKey)location.reload()
  else if(e.key===key)refresh()
 })
 addEventListener('DOMContentLoaded',()=>{init();d.addEventListener('close',()=>{if(account){refresh();queue()}})})
 function canScan(){
  return !!user&&unchanged()&&(!account||user.id===account)&&navigator.onLine
 }
 async function scan(image,signal){
  if(!canScan())throw Error()
  const {data,error}=await client.functions.invoke('scan-receipt',{
   body:image,headers:{'Content-Type':image?.task?'application/json':'image/jpeg'},signal
  })
  if(error){
   const response=error.context
   const body=await response?.json?.().catch(()=>null)
   const fallback={401:'LOGIN',403:'OWNER',413:'IMAGE',415:'IMAGE',404:'FUNCTION',502:'LEGACY',504:'TIMEOUT'}
   throw Error(body?.code||fallback[response?.status]||'NETWORK')
  }
  if(!canScan())throw Error('LOGIN')
  return data
 }
 function scanKey(){
  return user&&unchanged()&&(!account||user.id===account)?'saku.scan.v1.'+config.url+'#'+user.id:null
 }
 return {scanKey,canScan,scan,status:()=>account?status:"Mode lokal",archive,data,write,menu,connect,login,sync,resolve,leave,reset}
})()
