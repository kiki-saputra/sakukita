// This is a local screen lock. Never put device credentials in db, backups or cloud.
const appLock=(()=>{
 const key='sakukita.deviceLock.v1',attemptKey=key+'.attempts'
 const root=document.documentElement
 const encoder=new TextEncoder()
 const random=n=>crypto.getRandomValues(new Uint8Array(n))
 const encode=buffer=>btoa(String.fromCharCode(...new Uint8Array(buffer))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const pinAvailable=()=>window.isSecureContext&&!!window.crypto?.subtle
 const read=()=>localStorage.getItem(key)
 let raw,config,gate,away,timer,version=0,pending=false
 let locked=true,dirty=true
 const cover=on=>root.toggleAttribute('data-shield',on)
 const field=(id,label)=>`<button type=button class=pinSlot id="${id}">${label}<span></span></button>`
 let autoBio,request
 function cancelBio(){
  if(!request)return
  request.abort()
  request=null
  version++
  pending=false
 }
 function keypad(panel){
  const form=panel.querySelector('form')
  const slots=[...form.querySelectorAll('.pinSlot')]
  const values=slots.map(()=>'')
  const pad=document.createElement('div')
  pad.className='pinPad'
  pad.innerHTML=[...'123456789','C','0','⌫'].map(k=>`<button type=button ${k==='C'?'aria-label="Hapus semua"':k==='⌫'?'aria-label="Hapus satu digit"':''}>${k}</button>`).join('')
  form.lastElementChild.before(pad)
  let current=0
  function paint(){
   slots.forEach((slot,i)=>{
    const n=values[i].length
    slot.setAttribute('aria-pressed',i===current)
    slot.querySelector('span').textContent='●'.repeat(n)+'○'.repeat(6-n)
   })
   form.lastElementChild.disabled=values.some(v=>v.length!==6)
  }
  function press(k){
   if(screenIsGate()){
    autoBio=null
    cancelBio()
   }
   if(pending)return
   panel.querySelector('[role=status]').textContent=''
   if(k==='C')values[current]=''
   else if(k==='⌫')values[current]=values[current].slice(0,-1)
   else if(values[current].length<6){
    values[current]+=k
    if(values[current].length===6&&current+1<slots.length)current++
   }
   paint()
   if(screenIsGate()&&values[0].length===6)form.requestSubmit()
  }
  function screenIsGate(){return panel===gate}
  slots.forEach((slot,i)=>slot.onclick=()=>{current=i;paint()})
  pad.onclick=e=>{if(e.target.tagName==='BUTTON')press(e.target.textContent)}
  panel.onkeydown=e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return
   if(/^[0-9]$/.test(e.key)||e.key==='Backspace'){
    e.preventDefault()
    press(e.key==='Backspace'?'⌫':e.key)
   }
  }
  paint()
  return ()=>{const result=values.slice();values.fill('');current=0;paint();return result}
 }
 function tryBio(){
  if(!autoBio||gate?.querySelector('#bioUnlock')?.hidden||document.hidden||!document.hasFocus()||away)return
  const start=autoBio
  autoBio=null
  start()
 }
 const warning='<p class=lockInfo>Ini kunci tampilan, bukan enkripsi. Data tetap tersimpan di browser. Kunci hanya berlaku di profil browser ini dan tidak ikut backup atau sinkronisasi SakuKita.</p>'
 const pinError='PIN harus terdiri dari 6 angka.'
 const unavailable='PIN memerlukan HTTPS dan dukungan Web Crypto. Buka SakuKita di browser terbaru melalui HTTPS.'

 async function derive(pin,salt){
  const secret=await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveBits'])
  const hash=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},secret,256)
  return new Uint8Array(hash)
 }
 async function pinConfig(pin){
  const salt=random(16)
  return {salt:encode(salt),hash:encode(await derive(pin,salt))}
 }
 async function verifyPin(pin){
  const attempts=JSON.parse(localStorage.getItem(attemptKey)||'{}')
  const delay=Math.ceil((attempts.until-Date.now())/1000)
  if(delay>0)throw new Error('Tunggu '+delay+' detik sebelum mencoba PIN lagi.')
  const saved=config,expected=decode(saved.hash)
  const actual=await derive(pin,decode(saved.salt))
  if(saved!==config||raw!==read())return false
  let diff=expected.length^actual.length
  for(let i=0;i<actual.length;i++)diff|=expected[i]^actual[i]
  if(diff){
   const count=(attempts.count||0)+1
   localStorage.setItem(attemptKey,JSON.stringify(count>=5?{count:0,until:Date.now()+30000}:{count}))
   throw new Error(count>=5?'PIN salah 5 kali. Coba lagi dalam 30 detik.':'PIN salah. Coba lagi.')
  }
  localStorage.removeItem(attemptKey)
  return true
 }
 async function supportsPlatform(){
  try{
   return !!(pinAvailable()&&navigator.credentials?.get&&navigator.credentials?.create&&
    window.PublicKeyCredential&&window.AuthenticatorAttestationResponse?.prototype.getPublicKey&&
    await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
  }catch{return false}
 }
 const algorithms={
  '-7':{name:'ECDSA',namedCurve:'P-256',hash:'SHA-256'},
  '-257':{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'}
 }
 function requireValid(ok){
  if(!ok)throw new Error('Verifikasi perangkat tidak valid. Gunakan PIN SakuKita.')
 }
 async function checkResponse(credential,challenge,type,authData){
  const client=JSON.parse(new TextDecoder().decode(credential.response.clientDataJSON))
  requireValid(credential.type==='public-key'&&credential.authenticatorAttachment!=='cross-platform'&&
   client.type===type&&client.origin===location.origin&&!client.crossOrigin&&client.challenge===encode(challenge))
  const digest=await crypto.subtle.digest('SHA-256',encoder.encode(location.hostname))
  // The first 32 bytes bind the response to this RP. Require both UP and UV flags.
  requireValid(authData.length>=37&&encode(authData.slice(0,32))===encode(digest)&&(authData[32]&5)===5)
 }
 async function register(){
  const challenge=random(32)
  const credential=await navigator.credentials.create({publicKey:{
   rp:{id:location.hostname,name:'SakuKita'},
   user:{id:random(32),name:'Kunci SakuKita',displayName:'Kunci SakuKita'},
   pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
   authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},
   challenge,timeout:60000,attestation:'none'
  }})
  const response=credential.response
  await checkResponse(credential,challenge,'webauthn.create',new Uint8Array(response.getAuthenticatorData()))
  const alg=response.getPublicKeyAlgorithm(),spki=response.getPublicKey()
  requireValid(algorithms[alg]&&spki)
  await crypto.subtle.importKey('spki',spki,algorithms[alg],false,['verify'])
  return {id:encode(credential.rawId),alg,publicKey:encode(spki)}
 }
 // WebAuthn ES256 signatures use ASN.1 DER. Web Crypto expects fixed-width r || s.
 function p256Signature(signature){
  const bytes=new Uint8Array(signature),out=new Uint8Array(64)
  requireValid(bytes[0]===48&&bytes[1]===bytes.length-2)
  let pos=2
  for(const end of [32,64]){
   requireValid(bytes[pos++]===2)
   const size=bytes[pos++]
   requireValid(size>0&&size<=33&&pos+size<=bytes.length&&bytes[pos]<128)
   const pad=bytes[pos]===0&&size>1?1:0
   requireValid(size-pad<=32&&(!pad||bytes[pos+1]>=128))
   out.set(bytes.slice(pos+pad,pos+size),end-size+pad)
   pos+=size
  }
  requireValid(pos===bytes.length)
  return out
 }
 async function authenticate(saved,signal){
  const challenge=random(32)
  const credential=await navigator.credentials.get({signal,publicKey:{
   rpId:location.hostname,challenge,timeout:60000,userVerification:'required',
   allowCredentials:[{id:decode(saved.id),type:'public-key',transports:['internal']}]
  }})
  requireValid(encode(credential.rawId)===saved.id)
  const response=credential.response,authData=new Uint8Array(response.authenticatorData)
  await checkResponse(credential,challenge,'webauthn.get',authData)
  const signed=new Uint8Array(authData.length+32)
  signed.set(authData)
  signed.set(new Uint8Array(await crypto.subtle.digest('SHA-256',response.clientDataJSON)),authData.length)
  const algorithm=algorithms[saved.alg]
  const publicKey=await crypto.subtle.importKey('spki',decode(saved.publicKey),algorithm,false,['verify'])
  const signature=saved.alg===-7?p256Signature(response.signature):response.signature
  requireValid(await crypto.subtle.verify(algorithm,publicKey,signature,signed))
 }

 function write(next){
  if(raw!==read())throw new Error('Pengaturan berubah. Buka kembali menu keamanan.')
  const value=next?JSON.stringify(next):null
  if(value)localStorage.setItem(key,value)
  else localStorage.removeItem(key)
  raw=value
  config=next
 }
 function reloadSettings(){
  raw=read()
  try{config=raw===null?null:JSON.parse(raw)}catch{config=null}
  if(raw!==null&&(!config?.hash||!config.salt))config={invalid:true}
 }
 function errorText(error){
  if(error.name==='Error')return error.message
  if(error.name==='QuotaExceededError')return 'Penyimpanan penuh. Pengaturan tidak berubah.'
  return 'Verifikasi dibatalkan atau tidak didukung. Gunakan PIN SakuKita.'
 }
 // Ignore completions belonging to a closed dialog or a previous lock cycle.
 async function run(panel,task){
  if(pending)return
  const current=version
  const active=()=>version===current&&panel.isConnected&&panel.closest('dialog')?.open&&raw===read()
  const status=panel.querySelector('[role=status]')
  status.textContent='Memeriksa…'
  pending=true
  try{await task(active)}
  catch(error){if(active())status.textContent=errorText(error)}
  finally{if(version===current)pending=false}
 }
 function unlock(){
  autoBio=null
  cancelBio()
  locked=false
  version++
  pending=false
  if(gate){gate.close();gate.remove();gate=null}
  if(dirty){
   dirty=false
   try{render()}catch(error){
    console.error(error)
    page=0;month=today.slice(0,7);filters={}
    render()
   }
  }
  cover(!!config&&document.hidden)
  dispatchEvent(new Event('saku-unlocked'))
 }
 const grace=120000,sessionKey=key+'.lastOpen'
 function forgetSession(){
  try{sessionStorage.removeItem(sessionKey)}catch{}
 }
 function resumeTime(){
  try{
   const last=JSON.parse(sessionStorage.getItem(sessionKey))
   const elapsed=Date.now()-last?.at
   if(performance.getEntriesByType('navigation')[0]?.type==='reload'&&
      config&&!config.invalid&&last?.salt===config.salt&&elapsed>=0&&elapsed<grace)return last.at
  }catch{}finally{forgetSession()}
  return null
 }
 function lock(){
  document.getElementById("feedback")?.remove()
  forgetSession()
  autoBio=null
  cancelBio()
  if(!config)return
  cover(true)
  locked=true
  version++
  pending=false
  if(d.open&&d.querySelector('#securityPanel'))d.close()
  if(gate){gate.close();gate.remove()}
  const screen=document.createElement('dialog')
  gate=screen
  screen.id='deviceGate'
  screen.setAttribute('aria-labelledby','gateTitle')
  screen.oncancel=e=>e.preventDefault()
  screen.setAttribute('closedby','none')
  screen.innerHTML=`<img src="./icon-b-192.png" width="52" height="52" alt="">
   <h2 id=gateTitle autofocus tabindex="-1">SakuKita terkunci</h2>
   ${config.invalid?'<p>Pengaturan kunci tidak terbaca. Periksa penyimpanan browser.</p>':!pinAvailable()?'<p>'+unavailable+'</p>':`
   <form><button type=button hidden class="wide" id=bioUnlock>Buka dengan biometrik</button>
   ${field('unlockPin','PIN SakuKita')}<button class="wide cta">Buka dengan PIN</button></form>
   <small role=status aria-live=polite></small>`}`
  document.body.append(screen)
  screen.showModal()
  if(!screen.querySelector('form'))return
  const take=keypad(screen)
  screen.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   const [pin]=take()
   run(screen,async active=>{if(await verifyPin(pin)&&active())unlock()})
  }
  if(config.credential){
   const bio=screen.querySelector('#bioUnlock')
   supportsPlatform().then(supported=>{
    if(gate!==screen)return
    if(supported){bio.hidden=false;tryBio()}
    else {autoBio=null;screen.querySelector('[role=status]').textContent='Biometrik tidak tersedia. Masukkan PIN.'}
   })
   bio.onclick=()=>run(screen,async active=>{
    autoBio=null
    const controller=new AbortController()
    request=controller
    try{
     await authenticate(config.credential,controller.signal)
     if(active())unlock()
    }finally{if(request===controller)request=null}
   })
   autoBio=()=>bio.click()
  }
 }

 function settings(message=''){
  if(locked)return
  const enabled=!!config
  pop('Kunci aplikasi',`<div id=securityPanel>
   <h3>${enabled?'Aktif · PIN'+(config.credential?' dan biometrik':''):'Nonaktif'}</h3>
   <small>Sesi baru selalu terkunci. Refresh atau kembali dalam waktu kurang dari 2 menit tidak perlu verifikasi ulang. Isi langsung disembunyikan saat berpindah aplikasi.</small>
   ${warning}
   ${!pinAvailable()?'<p>'+unavailable+'</p>':enabled?`
    <button class="wide cta" id=lockNow>Kunci sekarang</button>
    <form>${field('currentPin','PIN saat ini untuk mengubah pengaturan')}
    <button class=wide>Kelola PIN dan biometrik</button></form>`:pinForm()}
   <small role=status aria-live=polite></small></div>`)
  const panel=$('#securityPanel')
  panel.querySelector('[role=status]').textContent=message
  if(!pinAvailable())return
  if(!enabled)return bindPin(panel)
  const take=keypad(panel)
  $('#lockNow').onclick=lock
  panel.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   const [pin]=take()
   run(panel,async active=>{if(await verifyPin(pin)&&active())manage()})
  }
 }
 function pinForm(){
  return `<form><small>Buat PIN 6 digit dan simpan di tempat aman. PIN wajib untuk cadangan jika biometrik gagal. Tidak ada pemulihan PIN lewat email.</small>
   ${field('newPin','PIN baru')}${field('confirmPin','Ulangi PIN baru')}
   <button class="wide cta">${config?'Simpan PIN baru':'Aktifkan PIN'}</button></form>`
 }
 function bindPin(panel){
  const take=keypad(panel)
  panel.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   const [pin,confirmation]=take()
   const status=panel.querySelector('[role=status]')
   if(!/^\d{6}$/.test(pin))return status.textContent=pinError
   if(pin!==confirmation)return status.textContent='Kedua PIN belum sama.'
   const wasEnabled=!!config
   run(panel,async active=>{
    const next=await pinConfig(pin)
    if(!active())return
    write({...config,...next})
    if(wasEnabled)settings('PIN baru tersimpan.')
    else manage('PIN aktif. Kamu bisa menambahkan biometrik di bawah.')
   })
  }
 }
 function manage(message=''){
  const hasBio=!!config.credential
  pop('Keamanan',`<div id=securityPanel>
   <small role=status aria-live=polite></small>
   <h3>Biometrik · ${hasBio?'Aktif':'Nonaktif'}</h3>
   <small>Gunakan sidik jari, wajah, atau metode verifikasi layar yang dipilih perangkat. PIN SakuKita tetap bisa digunakan.</small>
   <button class=wide id=toggleBio disabled>Memeriksa dukungan…</button>
   <button class=wide id=changePin>Ubah PIN</button>
   <button class=wide id=disableLock>Nonaktifkan kunci</button>
   <button class="wide cta" id=finishLock>Selesai</button>
   ${warning}</div>`)
  const panel=$('#securityPanel'),toggle=$('#toggleBio')
  panel.querySelector('[role=status]').textContent=message
  supportsPlatform().then(ok=>{
   toggle.disabled=!ok&&!hasBio
   toggle.textContent=hasBio?'Hapus biometrik dari aplikasi':ok?'Aktifkan biometrik':'Biometrik tidak tersedia · PIN tetap aktif'
  })
  toggle.onclick=()=>run(panel,async active=>{
   const next={...config}
   if(hasBio)delete next.credential
   else next.credential=await register()
   if(!active())return
   write(next)
   settings(hasBio?'Biometrik dilepas dari SakuKita. PIN tetap aktif.':'Biometrik aktif. PIN tetap tersedia.')
  })
  $('#changePin').onclick=()=>{
   pop('Ubah PIN',`<div id=securityPanel>${pinForm()}<small role=status></small></div>`)
   bindPin($('#securityPanel'))
  }
  $('#disableLock').onclick=()=>{
   if(!confirm('Nonaktifkan PIN dan biometrik SakuKita di browser ini?'))return
   run(panel,async()=>{
    write(null)
    settings('Kunci dinonaktifkan.')
   })
  }
  $('#finishLock').onclick=()=>settings()
 }
 function background(at=Date.now()){
  if(!config||away)return
  cover(true)
  away={wall:at,mono:performance.now()}
  if(locked)return forgetSession()
  try{sessionStorage.setItem(sessionKey,JSON.stringify({at,salt:config.salt}))}catch{}
  timer=setTimeout(()=>{if(away)lock()},Math.max(0,grace-(Date.now()-at)))
 }
 function foreground(){
  if(document.hidden)return
  forgetSession()
  clearTimeout(timer)
  const start=away
  away=null
  if(read()!==raw){
   reloadSettings()
   if(config)lock()
   else unlock()
   return
  }
  if(!config)return cover(false)
  // Background tabs may be frozen. Check elapsed time before revealing the page.
  if(start&&!locked&&(Date.now()-start.wall>=grace||performance.now()-start.mono>=grace||Date.now()<start.wall))lock()
  else cover(locked)
  tryBio()
 }
 function start(){
  d.addEventListener('close',()=>{
   if(!d.open)d.querySelector('#securityPanel')?.remove()
  })
  reloadSettings()
  const last=resumeTime()
  if(config&&last===null)lock()
  else unlock()
  if(document.hidden)background(last??Date.now())
  document.addEventListener('visibilitychange',()=>document.hidden?background():foreground())
  addEventListener('pagehide',()=>background())
  addEventListener('pageshow',foreground)
  addEventListener('focus',tryBio)
  addEventListener('storage',e=>{
   if(e.key!==key&&e.key!==null)return
   if(raw===read())return
   reloadSettings()
   if(d.open&&d.querySelector('#securityPanel'))d.close()
   if(config)lock()
   else unlock()
  })
 }
 return {start,settings,get enabled(){return !!config},get locked(){return locked},
  deferRender(){if(locked)dirty=true;return locked}}
})()
