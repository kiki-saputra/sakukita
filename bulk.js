// Selection only lives for the currently rendered set of journal results.
const bulk=(()=>{
 let selected=new Map(),items=new Map(),bar,press,held,version
 const selector='#results .noteItem'
 const key=r=>r.id+'@'+(r.virtual||'')
 let swipe,opened,swallowed
 function closeSwipe(){
  if(swipe)swipe.button.style.removeProperty('translate')
  swipe=null
  if(opened){
   const {wrap,button}=opened
   wrap.replaceWith(button)
   opened=null
  }
 }
 function reveal(button){
  const r=items.get(button.dataset.record)
  if(!r||bar||!button.isConnected||appLock.locked||d.open)return
  const wrap=document.createElement('div')
  wrap.className='swipeRow'
  button.before(wrap)
  wrap.innerHTML='<div class=swipeActions><button>Edit</button><button>Hapus</button></div>'
  wrap.prepend(button)
  opened={button,wrap}
  const actions=wrap.querySelectorAll('.swipeActions button')
  function act(remove){
   closeSwipe()
   if(appLock.locked||stored!==cloud.data())return feedback('Data berubah. Buka ulang Catatan.')
   if(remove)erase(r.id,r.virtual)
   else edit(r.id,0,r.virtual)
  }
  actions.forEach((action,index)=>{
   action.onclick=()=>act(index===1)
   // Some mobile browsers suppress the first synthetic click after a drag.
   let tap
   action.ontouchstart=e=>{tap=e.touches.length===1?e.touches[0]:null}
   action.addEventListener('touchend',e=>{
    const end=e.changedTouches[0]
    if(!tap||!end||e.touches.length||!e.cancelable||!wrap.isConnected)return
    e.preventDefault()
    if(Math.hypot(end.clientX-tap.clientX,end.clientY-tap.clientY)<10&&
       action.contains(document.elementFromPoint(end.clientX,end.clientY)))act(index===1)
    tap=null
   },{passive:false})
  })
  polish.buzz()
 }
 document.addEventListener('pointerdown',e=>{
  swallowed=null
  if(opened?.wrap.contains(e.target)&&e.target.closest('.swipeActions'))return
  const button=e.target.closest(selector)
  const closing=button&&button===opened?.button
  closeSwipe()
  if(closing){swallowed=button;return}
  if(button&&!bar&&e.isPrimary&&e.button===0)swipe={button,id:e.pointerId,x:e.clientX,y:e.clientY}
 },true)
 document.addEventListener('pointermove',e=>{
  if(!swipe||e.pointerId!==swipe.id)return
  const dx=swipe.x-e.clientX,dy=Math.abs(e.clientY-swipe.y)
  if(!swipe.drag){
   if(dy>10||dx< -10||bar)return closeSwipe()
   if(dx<12||dx<dy*1.5)return
   cancelPress()
   swipe.drag=true
   swipe.button.setPointerCapture?.(e.pointerId)
  }
  swipe.button.style.translate=-Math.min(136,Math.max(0,dx))+'px'
 })
 document.addEventListener('pointerup',e=>{
  if(!swipe||swipe.id!==e.pointerId)return
  const {button,x,drag}=swipe
  closeSwipe()
  if(drag){
   swallowed=button
   if(x-e.clientX>=60)reveal(button)
  }
 })
 document.addEventListener('pointercancel',closeSwipe)
 document.addEventListener('visibilitychange',closeSwipe)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSwipe()})
 document.addEventListener('click',e=>{
  if(swallowed&&e.detail&&e.target.closest(selector)===swallowed){
   e.preventDefault();e.stopImmediatePropagation();swallowed=null
  }
 },true)
 function cancelPress(){
  clearTimeout(press?.timer)
  press=null
 }
 function reset(){
  closeSwipe()
  cancelPress()
  if(bar){
   bar.remove()
   bar=null
   for(const el of selected.keys())el.removeAttribute('aria-pressed')
   for(const el of document.querySelectorAll('[data-bulk-disabled]')){
    el.inert=false
    delete el.dataset.bulkDisabled
   }
  }
  selected.clear()
  items.clear()
 }
 function bind(found){
  items=new Map(found.map(r=>[key(r),r]))
 }
 function paint(){
  const n=selected.size
  $('#bulkCount').textContent=n+' dipilih'
  $('#bulkEdit').textContent=n?'Ubah '+n+' catatan':'Pilih catatan'
  $('#bulkEdit').disabled=$('#bulkDelete').disabled=!n
  $('#bulkAll').textContent=n===items.size?'Lepas semua':'Pilih semua'
 }
 function mark(button,on){
  if(on)selected.set(button,items.get(button.dataset.record))
  else selected.delete(button)
  button.setAttribute('aria-pressed',String(on))
  if(on&&selected.size<=1)polish.buzz()
 }
 function start(){
  closeSwipe()
  if(bar||!items.size||!document.querySelector(selector))return
  version=stored
  bar=document.createElement('div')
  bar.id='bulkMode'
  bar.innerHTML=`<div class=bulkHead><button aria-label="Batal memilih" id=bulkExit>✕</button>
   <strong aria-live=polite id=bulkCount></strong><button class=link id=bulkAll></button></div>
   <div class=bulkFoot><button id=bulkDelete aria-label="Hapus pilihan"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg></button><button class=cta id=bulkEdit></button></div>`
  document.body.append(bar)
  for(const el of document.querySelectorAll('body>header,#period,#filters,nav,.otherMonths')){
   if(!el.inert){el.inert=true;el.dataset.bulkDisabled=''}
  }
  $('#bulkExit').onclick=exit
  $('#bulkAll').onclick=()=>{
   const all=selected.size!==items.size
   for(const b of document.querySelectorAll(selector))mark(b,all)
   paint()
  }
  $('#bulkDelete').onclick=()=>open(true)
  $('#bulkEdit').onclick=()=>open(false)
  paint()
 }
 function exit(){
  const current=items
  reset()
  items=current
  document.querySelectorAll(selector).forEach(b=>b.removeAttribute('aria-pressed'))
 }
 function toggle(button){
  start()
  if(!bar)return
  mark(button,!selected.has(button))
  paint()
 }
 document.addEventListener('pointerdown',e=>{
  cancelPress()
  held=null
  const button=e.target.closest(selector)
  if(!button||button===swallowed||bar||!e.isPrimary||e.button!==0)return
  press={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   if(button.isConnected&&!document.hidden&&!d.open&&!appLock.locked){
    held=button
    toggle(button)
   }
   cancelPress()
  },450)}
 })
 document.addEventListener('pointermove',e=>{
  if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)cancelPress()
 })
 for(const event of ['pointerup','pointercancel','scroll','visibilitychange'])document.addEventListener(event,cancelPress,true)
 document.addEventListener('contextmenu',e=>{
  if(e.target.closest(selector))e.preventDefault()
 })
 document.addEventListener('click',e=>{
  const button=e.target.closest(selector)
  if(!button||!bar)return
  e.preventDefault()
  e.stopPropagation()
  if(held!==button||!e.detail)toggle(button)
  held=null
 },true)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&bar&&!d.open)exit()
 })
 function open(remove){
  const list=[...selected.values()]
  if(!list.length)return
  const size=list.length
  const bills=list.some(r=>r.payment)
  const recurring=list.some(r=>r.repeat&&!r.virtual)
  const options=arr=>arr.map(x=>`<option>${esc(x)}</option>`).join('')
  const categories=[0,1].filter(k=>list.some(r=>r.kind===k)).map(k=>
   `<label>Kategori ${k?'pemasukan':'pengeluaran'}<select name=cat${k}><option value="">Tetap per catatan</option>${options(k?inc:cats)}</select></label>`).join('')
  pop('<small>'+(remove?'HAPUS':'EDIT')+' MASSAL</small>'+(remove?'Hapus ':'Ubah ')+size+' catatan',`<form id=bulkForm>
   ${remove?`<p>Hapus ${size} catatan yang dipilih? Kamu bisa mengurungkan selama 10 detik sebelum perubahan berikutnya.</p>
   ${bills?'<p>Tagihan yang pembayarannya dihapus akan terbuka kembali.</p>':''}`:
   `<p>Kosongkan kolom yang ingin tetap sama.</p>
   ${categories}
   <label>Dompet<select name=wallet><option value="">Tetap per catatan</option>${pockets().map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select></label>
   <label>Tanggal<input type=date name=day min="1000-01-01" max="9999-12-31"></label>
   <label>Jam<input type=time name=clock></label>
   <details><summary>Kolom lain · Catatan dan nominal</summary>
   <label>Catatan<input type=text id=bulkMemo name=skbulk autocomplete=off spellcheck=false placeholder="Tetap per catatan"></label>
   <label>Nominal per catatan (Rp)<input id=bulkAmount type=text name=skbulkRp inputmode=numeric autocomplete=off spellcheck=false data-rp data-min=1 placeholder="Tetap per catatan"></label>
   ${list.some(r=>receiptInfo(r))?'<small>Rincian barang pada struk tetap tersimpan.</small>':''}</details>`}
   ${recurring?`<label class=check><input type=checkbox required id=bulkSeries>Saya paham transaksi awal yang dipilih beserta seluruh pengulangan otomatisnya akan ikut ${remove?'dihapus':'berubah'}.</label>`:''}
   <footer><button type=button onclick="d.close()">Batal</button>
   <button id=bulkApply class="${remove?'danger':'cta'}">${remove?'Hapus '+size:'Simpan perubahan'}</button></footer></form>`)
  const form=$('#bulkForm')
  const fields=form.elements
  const get=name=>fields.namedItem(name)?.value.trim()||''
  const ready=()=>$('#bulkApply').disabled=(!remove&&!['cat0','cat1','day','clock','wallet','skbulk','skbulkRp'].some(get))||!form.checkValidity()
  form.oninput=ready
  ready()
  form.onsubmit=e=>{
   e.preventDefault()
   if(!bar||version!==stored||stored!==cloud.data()){
    d.close();exit();render();feedback('Catatan berubah. Pilih ulang sebelum melanjutkan.');return
   }
   if($('#bulkApply').disabled)return
   const changes=new Map(),extra=[],skips=new Set(db.skips||[])
   const ids=new Set(db.rows.map(x=>x.id))
   let next=uid()
   for(const row of list){
    const ref=row.virtual?key(row):row.occurrence
    if(remove){
     if(ref)skips.add(ref)
     if(!row.virtual)changes.set(row.id,null)
     continue
    }
    const r={...row}
    r.date=(get('day')||r.date.slice(0,10))+'T'+(get('clock')||r.date.slice(11,16))
    if(!validDate(r.date))return feedback('Periksa tanggal dan jam.')
    if(get('cat'+r.kind))r.cat=get('cat'+r.kind)
    if(get('wallet'))r.pocket=Number(get('wallet'))
    if(get('skbulkRp'))r.amount=rupiahValue($('#bulkAmount'))
    if(get('skbulk')){
     const receipt=receiptInfo(row)
     r.note=get('skbulk')
     if(receipt){
      r.receipt={...receipt,memo:r.note}
      r.note=[receipt.shop,r.note,...receipt.items.map(x=>x.name+' '+money(x.amount))].filter(Boolean).join(' · ')
     }
    }
    if(row.virtual){
     while(ids.has(next))next++
     r.id=next++
     r.occurrence=ref
     delete r.virtual
     delete r.repeat
     extra.push(r)
    }else changes.set(row.id,r)
   }
   db.rows=db.rows.map(r=>changes.has(r.id)?changes.get(r.id):r).filter(Boolean).concat(extra)
   if(remove)db.skips=[...skips]
   const targetDay=get('day')
   const before=stored
   if(remove)plus.archive(before)
   const saved=persist()
   if(saved&&remove)polish.deleted(before,size)
   d.close()
   exit()
   if(saved&&!remove&&targetDay&&!filters.all&&!filters.from&&!filters.until)month=targetDay.slice(0,7)
   render()
  }
 }
 return {reset,bind,start}
})()
