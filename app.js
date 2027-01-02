// Keep validation feedback next to the active form, including modal forms.
function feedback(message,success=false,action){
 document.getElementById('feedback')?.remove()
 if(appLock.locked)return
 const box=document.createElement('aside')
 box.id='feedback'
 box.className=success?'ok':'problem'
 box.setAttribute('role',success?'status':'alert')
 const label=document.createElement('span')
 label.textContent=message
 const close=document.createElement('button')
 close.innerHTML=actionIcon('close')
 close.setAttribute('aria-label','Tutup pesan')
 close.onclick=()=>box.remove()
 box.append(label)
 if(action){
  const editButton=document.createElement('button')
  editButton.textContent='Edit'
  editButton.onclick=()=>{box.remove();action()}
  box.append(editButton)
 }
 box.append(close)
 const parent=d.open?d:document.body
 parent.append(box)
 setTimeout(()=>box.remove(),success?4500:8500)
}
function emptyNotes(filtered=false){
 return `<section class=emptyJournal>
 <svg width="104" height="86" viewBox="0 0 104 86" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
 <rect x="31" y="10" width="51" height="65" rx="8" transform="rotate(12 56 43)" fill="var(--detail)" stroke="none" opacity=".4"/>
 <g transform="rotate(-8 49 43)" stroke="#584a30"><rect x="20" y="9" width="55" height="68" rx="7" fill="#ffedbd"/>
 <path d="M33 5v10M61 5v10M31 28h32M31 39h23M31 50h19M31 61h13"/></g>
 <circle cx="72" cy="57" r="16" fill="var(--blue)" stroke="#1d344f"/>
 <path stroke="#1d344f" d="${filtered?'M83 69l10 10M67 57h10':'M65 57h14M72 50v14'}"/></svg>
 <h3>${filtered?'Belum ketemu. Coba kata kunci lain, ya.':'Belum ada catatan'}</h3>
 <button class=link onclick="${filtered?'go(1)':'add()'}">${filtered?'Hapus filter dan pencarian':'Tambah catatan pertama'} ›</button></section>`
}
// Keep the last deletion reversible only while the account and snapshot are unchanged.
const polish=(()=>{
 let timer
 function buzz(ms=12){
  try{if(!document.hidden&&motionAllowed())navigator.vibrate?.(ms)}catch{}
 }
 function dismiss(){
  clearTimeout(timer)
  document.getElementById('undoNotice')?.remove()
 }
 function deleted(before,count){
  dismiss()
  const after=stored,account=localStorage.getItem('saku.active')
  const notice=document.createElement('aside')
  notice.id='undoNotice'
  notice.setAttribute('role','status')
  notice.innerHTML=count+' catatan dihapus <button>Urungkan</button>'
  document.body.append(notice)
  buzz([20,40,20])
  timer=setTimeout(dismiss,10000)
  notice.querySelector('button').onclick=()=>{
   if(appLock.locked||stored!==after||cloud.data()!==after||account!==localStorage.getItem('saku.active')){
    notice.textContent='Data sudah berubah. Urungkan dibatalkan.'
    return
   }
   dismiss()
   db=JSON.parse(before)
   if(persist()){render();feedback('Catatan dipulihkan',true)}
  }
 }
 function search(query){
  const raw=query.trim().toLowerCase()
  const pattern=/\b(hari ini|kemarin|minggu (?:ini|lalu)|bulan (?:ini|lalu))\b/
  const match=raw.match(pattern)
  if(!match)return {term:raw}
  const start=new Date(today+'T12:00'),end=new Date(start)
  if(match[0]==='kemarin'){
   start.setDate(start.getDate()-1);end.setTime(start.getTime())
  }else if(match[0].startsWith('minggu')){
   start.setDate(start.getDate()-(start.getDay()+6)%7-(match[0].endsWith('lalu')?7:0))
   end.setTime(start.getTime());end.setDate(start.getDate()+6)
  }else if(match[0].startsWith('bulan')){
   start.setDate(1)
   if(match[0].endsWith('lalu'))start.setMonth(start.getMonth()-1)
   end.setTime(start.getTime());end.setMonth(end.getMonth()+1,0)
  }
  return {term:raw.replace(pattern,'').trim(),first:iso(start).slice(0,10),last:iso(end).slice(0,10)}
 }
 function advice(entries=rows()){
  if(db.hide)return ''
  const past=[1,2,3].map(i=>rows(offset(-i)).filter(r=>!r.kind))
  const now=entries.filter(r=>!r.kind&&r.date.slice(0,10)<=today)
  const average=Math.round(past.reduce((n,a)=>n+sum(a),0)/3)
  const lines=[]
  if(past.every(a=>a.length)){
   lines.push('Usulan budget <b>'+money(average)+'</b> dari rata-rata pengeluaran tiga bulan sebelumnya.')
   if(sum(now)>average*1.3)lines.push('Pengeluaran sudah '+reportPercent((sum(now)/average-1)*100)+' di atas rata-rata bulanan.')
  }
  const key=r=>(r.note||'').trim().toLowerCase()
  const known=new Set([...now,...bills().map(b=>({note:b.name}))].map(key))
  for(const r of past[0]){
   if(!key(r)||known.has(key(r))||r.repeat||r.virtual||r.payment||r.occurrence)continue
   const repeated=past.slice(1).every(list=>list.some(x=>key(x)===key(r)&&Math.abs(x.amount-r.amount)<=r.amount*.1&&Math.abs(+x.date.slice(8,10)- +r.date.slice(8,10))<=3))
   if(repeated){
    known.add(key(r))
    lines.push('Kemungkinan tagihan sekitar tanggal '+dayOf(month,+r.date.slice(8,10))+' · '+esc(r.note.slice(0,48))+' · '+money(r.amount))
   }
   if(lines.length>=4)break
  }
  return lines.length?'<section class=signals><em>POLA TIGA BULAN</em>'+lines.map(line=>'<p>'+line+'</p>').join('')+'<button class=link onclick="budgetEdit()">Atur budget ›</button></section>':''
 }
 return {buzz,deleted,dismiss,search,advice}
})()

const $=q=>document.querySelector(q),d=$('dialog'),main=$('main'),money=n=>(Math.round(n)<0?'−Rp ':'Rp ')+Math.abs(Math.round(n)).toLocaleString('id-ID'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),iso=t=>new Date(t-t.getTimezoneOffset()*60000).toISOString()
const dateLabel=date=>new Date(date+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
let today=iso(new Date()).slice(0,10)
const initialData='{"rows":[],"limits":{},"bills":[],"wallet":[0,0],"name":"Teman"}'
const space=0 // Personal only. Keep legacy records separate in storage.
let db=JSON.parse(cloud.data()||initialData),month=today.slice(0,7),page=0,filter=0,kind=0,cat=0,term=''
const cats='Rumah|Langganan|Pulsa|Pendidikan|Kafe & Resto|Pesan Antar|Transport|Bensin|Parkir|Belanja|Minimarket|Laundry|Kesehatan|Perawatan Tubuh|Salon|Skincare|Hadiah|Bioskop|Staycation|Game|Anabul|Sedekah|Investasi|Olahraga|Cicilan|Fashion|Elektronik|Keluarga|Lainnya'.split('|'),icons=Array.from('🏠📺📡🎓🍜🛵🚙⛽🅿🛍🏪👔🏥🧴✂🧼🎁🎬🏨🎮🐱💚📈🏋💳👕📱👪••'),inc=['Gaji','Bonus','Usaha','Hadiah','Lainnya']
const key=()=>space+month,save=()=>{if(persist())render()},rows=(m=month)=>records(m).sort((a,b)=>b.date.localeCompare(a.date)),sum=(a,k=0)=>a.reduce((n,r)=>n+(r.kind===k?r.amount:0),0),offset=n=>{let t=new Date(month+'-01T12:00');t.setMonth(t.getMonth()+n);return iso(t).slice(0,7)},label=m=>new Date(m+'-01').toLocaleString('id-ID',{month:'short',year:'numeric'}),tabs=(a,v,f)=>'<div class="row tabs">'+a.map((x,i)=>'<button class="'+(v===i?'active':'')+'" onclick="'+f+'('+i+')">'+x+'</button>').join('')+'</div>',pop=(title,html)=>{document.getElementById("feedback")?.remove();d.innerHTML='<header><h2 id="sheetTitle">'+title+'</h2><button aria-label="Tutup" onclick="d.close()">'+actionIcon('close')+'</button></header>'+html;initRupiah(d);if(!d.open)d.showModal();d.scrollTop=0}
function go(i){
 const previous=page
 document.getElementById("feedback")?.remove();salaryTab=0;filters={};page=i;term='';filter=0;render();scrollTo(0,0)
 if(previous!==i&&matchMedia('(prefers-reduced-motion:no-preference)').matches){
  const main=$('#content')
  main.getAnimations().filter(a=>a.id==='pageChange').forEach(a=>a.cancel())
  main.animate([{opacity:.6,translate:(i>previous?10:-10)+'px 0'},{opacity:1,translate:'0 0'}],
   {id:'pageChange',duration:190,easing:'cubic-bezier(.2,.75,.25,1)'})
 }
}
function shift(n){month=offset(n);go(page)}
function periodPick(){pop('Pilih bulan','<input type=month value="'+month+'" onchange="if(this.value){month=this.value;d.close();go(page)}"><button class="wide cta" onclick="month=today.slice(0,7);d.close();go(page)">Bulan ini</button>')}
let stored=cloud.data()
function persist(){
 if(cloud.data()!==stored){
  db=JSON.parse(cloud.data()||initialData)
  stored=cloud.data()
  render()
  feedback('Data berubah di jendela lain. Periksa catatan sebelum mencoba lagi.')
  return false
 }
 try{
  if(db.bin)db.bin=db.bin.filter(plus.fresh)
  const next=JSON.stringify(db)
  cloud.write(next)
  if(typeof plus!=='undefined')plus.snapshot(stored)
  stored=next
  polish.dismiss();polish.buzz()
  return true
 }catch{
  db=JSON.parse(stored||initialData)
  feedback('Belum tersimpan. Periksa ruang penyimpanan perangkat.')
  return false
 }
}
function matchKey(r){
 const name=r.note.toLowerCase().replace(/[^a-z0-9]/g,'')
 return [r.space,r.kind,r.date.slice(0,10),r.amount,name||r.cat].join('|')
}
function list(a){
 const counts=new Map()
 for(const r of a)counts.set(matchKey(r),(counts.get(matchKey(r))||0)+1)
 return a.map(r=>`<button class=entry onclick="transactionDetail(${r.id},'${r.virtual||""}')"><span><span class=txTitle>${esc(transactionTitle(r))}</span><small>${r.date.replace('T',' ')} · ${esc(r.cat)} · ${esc(walletName(r))}</small>${counts.get(matchKey(r))>1?'<small class="similar">Periksa · catatan serupa</small>':''}</span>${r.kind?'+':'−'} ${money(r.amount)}</button>`).join('')||emptyNotes()}
const motionAllowed=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches && !!Element.prototype.animate
const easing='cubic-bezier(.2,.75,.25,1)'
let lastPage
function refreshDay(){
 if(document.hidden||d.open||salaryTab||today===iso(new Date()).slice(0,10))return
 render()
}
document.addEventListener('visibilitychange',refreshDay)
setInterval(refreshDay,60000)
function render(){
 bulk.reset()
 if(appLock.deferRender())return
 today=iso(new Date()).slice(0,10)
 const oldTab=$('nav .on')?.getBoundingClientRect().left
 const expanded=new Set([...main.querySelectorAll('.fold[open]')].map(el=>el.id))
 const oldAmount=$('main .big')?.textContent
 const oldBalance=$('#liveBalance')?.textContent

 try{localStorage.sakukitaView=JSON.stringify({space,month,page})}catch{}
styleApp()
$('#profileBadge').textContent=Array.from(db.name.trim())[0]?.toLocaleUpperCase('id-ID')||'S'
$('#period').innerHTML=`<div class="monthSelector"><button aria-label="Bulan sebelumnya" onclick="shift(-1)">‹</button><button onclick="periodPick()">${monthTitle(month)} ${month.slice(0,4)} ▾</button><button aria-label="Bulan berikutnya" onclick="shift(1)">›</button></div>`
const navigation=[
 [0,'Beranda','M3 10Q3 9 4 8L11 3Q12 2 13 3L20 8Q21 9 21 10V19Q21 21 19 21H15V14H9V21H5Q3 21 3 19Z'],
 [1,'Catatan','M5 3H19V22L15 19 12 22 9 19 5 22ZM9 8H15M9 12H13'],
 [null,'Tambah','M4 12H20M12 4V20'],
 [null,'Scan struk','M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13'],
 [4,'Statistik','M3 20V12H7V20ZM10 20V4H14V20ZM17 20V9H21V20Z'],
 [5,'Budgeting','M5 5H19Q22 5 22 8V17Q22 20 19 20H5Q2 20 2 17V8Q2 5 5 5ZM3 7L12 13 21 7']
]
$('nav').innerHTML=navigation.map(([id,title,path])=>`
 <button aria-label="${title}" ${page===id?'aria-current="page"':''} class="${id===null?'cta':page===id?'on':''}" onclick="${id===null?(title==='Tambah'?'add()':'scanReceipt()'):'go('+id+')'}">
 <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>${id===null?'':title}</button>`).join('')
let a=rows(),out=sum(a),limit=inherited(db.limits)
let budget=page===5&&!salaryTab?budgetPanel(a,limit,out):''
if(page===0){
 main.innerHTML=homePage(a,out,limit)
 const panel=$('#studioHome')
 try{
  const metrics=panel&&!db.hide?studio.metrics(a):null
  $('#exploreHome').innerHTML=plus.home(metrics)
  if(panel){
   panel.innerHTML=studio.home(metrics)

  }
 }catch(error){
  console.error(error)
  if(panel&&!panel.childElementCount)panel.innerHTML='<button class="wide" onclick="location.reload()">Muat ulang Catat cepat</button>'
 }
 const slot=$('#flowSlot')
 if(slot){
  try{
   slot.innerHTML=cashTrend()
   mountFlow()
  }catch(error){
   console.error('Arus kas gagal dimuat',error)
   slot.innerHTML='<section>Grafik arus kas belum tersedia.<button class="link">Muat ulang</button></section>'
   slot.querySelector('button').onclick=()=>location.reload()
  }
 }
}
if(page===1)notesPage()
if(page===4){
 const report=monthlyReport(a)
 main.innerHTML=statisticsPage(a,report)
 bindCategoryRing(report)
 try{main.insertAdjacentHTML('beforeend',studio.heat(a))}catch(error){console.error(error)}
}
if(page===5&&!salaryTab){
 const ledger=walletLedger(budgetCutoff())
 const dueDays=new Set(bills().map(b=>b.day))
 const fold=(id,title,summary,html)=>`<details class=fold id="${id}" ${expanded.has(id)?'open':''}><summary><span>${title}<small>${summary}</small></span></summary>${html}</details>`
 const loans=(db.loans||[]).filter(l=>l.space===space)
 const goals=(db.goals||[]).filter(g=>g.space===space)
 main.innerHTML=tabs(["Budget aktual","Simulasi gaji"],salaryTab,"showSalary")+`<h1>Uang <i>kamu.</i></h1><div class=paper><em class=asOf>Saldo sampai ${dateLabel(ledger.until)}</em><div class="big walletTotal">${money(ledger.total)}</div><small>${ledger.wallets.some(w=>w.start)?'Mengikuti saldo awal terbaru tiap dompet.':'Saldo dasar dan seluruh transaksi sampai tanggal di atas.'}</small>
 <button class="wide" id=setMonthly onclick="monthlyOpening()">Saldo awal · ${label(month)}</button><button class="wide" onclick="walletHistory()">Rincian saldo</button></div><section><h2>Budget ${label(month)}</h2>${budget}</section>
 ${fold('walletFold','Dompet',pockets().length+' dompet · transfer dan saldo awal',pocketPanel(ledger))}
 ${fold('loanFold','Utang & piutang',loans.length?loans.length+' catatan':'Catat pinjaman atau pembayaran',loanPanel())}
 ${fold('goalFold','Target tabungan',goals.length?goals.length+' target':'Buat target pertama',goalsPanel())}
 <section><h2 id=calendar>Kalender tagihan</h2><div class=grid style="grid-template-columns:repeat(7,1fr)">${Array.from('SSRKJSM',x=>'<small>'+x+'</small>').join('')}${'<span></span>'.repeat((new Date(month+'-01T12:00').getDay()+6)%7)}${Array.from({length:Number(dayOf(month,31))},(_,i)=>'<button style="padding:9px 0;font-size:14px" class="'+(dueDays.has(i+1)?'yellow':'')+'" onclick="bill('+(i+1)+')">'+(i+1)+'</button>').join('')}</div><small>Ketuk tanggal untuk menambahkan tagihan.</small>${billList()}</section>`
}
if(page===5&&salaryTab)main.innerHTML=tabs(["Budget aktual","Simulasi gaji"],salaryTab,"showSalary")+salaryScreen()
 if(page===0||page===5&&!salaryTab)main.insertAdjacentHTML('afterbegin','<div id="reminders">'+reminders()+'</div>')
 if(page===4)main.insertAdjacentHTML('beforeend','<button class="wide cta" onclick="exportMenu()">Ekspor tabel Excel / PDF</button>')
 const current=$('nav .on')
 const amount=$('main .big')
 if(motionAllowed()){
  const balance=$('#liveBalance')
  if(balance&&oldBalance&&oldBalance!==balance.textContent){
   balance.animate([{opacity:.2,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing})
  }
  if(lastPage!==page){
   main.getAnimations().forEach(a=>a.cancel())
   const direction=lastPage==null?0:Math.sign(page-lastPage)
   main.animate([{opacity:.6,transform:'translateX('+direction*14+'px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.16,1,.3,1)'})
   if(oldTab!=null){
    const delta=oldTab-current.getBoundingClientRect().left
    current.style.setProperty('--start',delta+'px')
    current.classList.add('moving')
   }
  }else if(amount&&amount.textContent!==oldAmount){
   amount.animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:240,easing})
  }
 }
 lastPage=page
}

function stats(i){filter=i;render()}
function breakdown(k){let m=new Map;for(let r of rows())if(r.kind===k)m.set(r.cat,(m.get(r.cat)||0)+r.amount);return '<section><h2>Rincian '+(k?'pemasukan':'pengeluaran')+'</h2>'+([...m].sort((a,b)=>b[1]-a[1]).map(([c,n])=>esc(c)+' · '+money(n)+'<progress max="'+sum(rows(),k)+'" value="'+n+'"></progress>').join('')||'Belum ada data.')+'</section>'}
function distribution(){pop('Habisnya ke mana?',breakdown(0))}
function number(title,n,fn){pop(title,'<form><input type=text inputmode="numeric" data-rp required data-min=0 value="'+n+'" name="sk-app1" autocomplete="off" spellcheck="false" autocorrect="off"><button class="cta wide">Simpan</button></form>');$('dialog form').onsubmit=e=>{e.preventDefault();fn(rupiahValue(e.target[0]));d.close();save()}}
function wallet(){number('Saldo dasar Tunai sebelum patokan bulanan',db.wallet[space],v=>{db.wallet[space]=v;(db.cashReady??=[false,false])[space]=true})}
function split(){pop('Bagi tagihan','<label>Total tagihan<input id=total type=text inputmode="numeric" data-rp data-min=1 name="sk-total" autocomplete="off" spellcheck="false" autocorrect="off"></label><label>Jumlah orang<input id=count type=number value=2 min=1 name="sk-count" autocomplete="off" spellcheck="false" autocorrect="off"></label><div id=share></div>');d.oninput=()=>{if(!$('#total'))return;let n=+$('#count').value,t=rupiahValue($('#total'));$('#share').textContent=n>0&&t>0&&Number.isInteger(n)&&Number.isInteger(t)?money(Math.floor(t/n))+' per orang. '+t%n+' orang pertama tambah Rp 1.':''}}
function actionIcon(name){
 const paths={
  close:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',
  quick:'M14 2L4 14h7l-1 8 10-12h-7z',
  expense:'M5 19L19 5M7 5h12v12',income:'M19 5L5 19M17 19H5V7',
  transfer:'M3 7h18l-4-4M21 17H3l4 4'
 }
 return `<svg class="actionIcon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
function add(){
 const choices=[
  ['quick','Catat cepat','Ketik atau gunakan suara','studio.input()'],
  ['expense','Pengeluaran','Belanja, makan, transport','edit()'],
  ['income','Pendapatan','Gaji, tips, bonus','edit(0,1)'],
  ['transfer','Transfer antar dompet','Pindahkan saldo','transferForm()']
 ]
 pop('Mau catat apa?',choices.map(([icon,title,hint,action])=>
  `<button class="wide recordChoice" onclick="${action}">${actionIcon(icon)}<span><b>${title}</b><small>${hint}</small></span></button>`).join(''))
}
function choose(i,expanded=false){
 cat=i
 const options=kind?inc:cats
 const visible=options.map((_,j)=>j)
 if(!kind&&!expanded){
  visible.length=9
  if(i>=9)visible[8]=i
 }
 const palette=['#c0dfce','#ffab93','#ffe095','#b9d6ef','#ddc3ef']
 $('#categories').innerHTML=visible.map(j=>`<button type=button class="${cat===j?'chosen':''}" onclick="choose(${j})"><b style="background:${palette[j%5]}">${kind?'＋':icons[j]}</b>${options[j]}</button>`).join('')+
  (kind?'':`<button type=button onclick="choose(cat,${!expanded})"><b style="background:var(--line);color:var(--ink)">${expanded?'−':'···'}</b>${expanded?'Ringkas':'Semua'}</button>`)
}
function edit(id=0,k=0,virtual=''){
let r=virtual?records(virtual).find(x=>x.id===id):db.rows.find(x=>x.id===id);kind=r?.kind??k
pop(kind?'Berapa masuk?':'Berapa keluar?',transactionFields(r,virtual))
const scan=r&&receiptInfo(r)
if(scan){
 $('#note').value=scan.memo
 $('#note').insertAdjacentHTML('beforebegin',`<input id=txShop aria-label="Toko" placeholder="Toko" autocomplete="off" spellcheck="false" value="${esc(scan.shop)}">`)
}
if(motionAllowed())document.querySelector('dialog form').animate([{opacity:.5,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:170,easing})
setKind(kind,r?(kind?inc:cats).indexOf(r.cat):0)
showTemplates()
$('dialog form').onsubmit=e=>{
 e.preventDefault()
 const date=$('#when').value
 if(!validDate(date))return feedback('Periksa tanggal dan jam.')
 const value={pocket:+$('#pocket').value,id:virtual?uid():id||uid(),space,date,amount:rupiahValue($('#amt')),note:$('#note').value,kind,cat:(kind?inc:cats)[cat]}
 value.recordedAt=(!virtual&&r?.recordedAt)||(!r||virtual?iso(new Date()).slice(0,16):undefined)
 if(scan){
  const shop=$('#txShop').value.trim(),memo=value.note.trim()
  value.receipt={...scan,shop,memo}
  value.note=shop===scan.shop&&memo===scan.memo?r.note:
   [shop,memo,scan.items.map(i=>[i.qty&&i.qty+' ×',i.name,!scan.separate&&money(i.amount)].filter(Boolean).join(' ')).join(', ')].filter(Boolean).join(' · ')
 }
 if(!id){
  const matches=rows(date.slice(0,7)).filter(x=>matchKey(x)===matchKey(value))
  if(matches.length&&!confirm('Sudah ada '+matches.length+' catatan serupa pada '+date.slice(0,10)+' sebesar '+money(value.amount)+'. Pilih Batal untuk kembali tanpa menyimpan, atau OK jika ini transaksi berbeda.'))return
 }
 if(r?.payment)value.payment=r.payment
 else if(virtual||r?.occurrence)value.occurrence=virtual?id+'@'+virtual:r.occurrence
 else {
  value.repeat=$('#repeat').checked
  if(r?.repeat&&!value.repeat){
   if(!confirm('Hentikan pengulangan? Catatan otomatis setelah transaksi awal akan dihapus.'))return
  }
 }
 db.rows=db.rows.filter(x=>x.id!==value.id)
 db.rows.push(value)
 if(!persist())return
 e.target.onsubmit=null
 month=date.slice(0,7)
 d.close()
 go(1)
 feedback('Tersimpan · '+money(value.amount),true,()=>edit(value.id))

}
}
function profile(renameOnly=false){if(!renameOnly&&$('#profileBadge').classList.contains('syncIssue'))return cloud.menu();pop('Profil','<input id=aliasLabel maxlength=24 value="'+esc(db.name)+'" name="sk-aliasLabel" autocomplete="off" spellcheck="false" autocorrect="off"><button class="cta wide" onclick="rename()">Simpan nama</button>')}
function rename(){db.name=$('#aliasLabel').value.trim()||'Teman';d.close();save()}
function settings(){pop('Preferensi',`<button class=wide onclick="plus.open()">Jelajah Saku</button><button class=wide onclick="personalizeHome()">Atur Beranda<small>Pilih dan urutkan bagian</small></button><button class=wide onclick="privacyScan()">Privasi Smart Scan<small>Izin Gemini di perangkat ini</small></button><button class="wide" onclick="appLock.settings()">Kunci aplikasi<small>${appLock.enabled?'Aktif':'Nonaktif'} · Perangkat ini</small></button><button class="wide" onclick="cloud.menu()">Akun & Sinkronisasi<small class="cloudStatus" role="status">${esc(cloud.status())}</small></button><button class=wide onclick="notifications()">Notifikasi tagihan · ${localStorage.sakuNotify==='yes'?'Aktif':'Nonaktif'}</button><small>Saat aplikasi terbuka · ruang aktif · pengingat H−3</small>`+'<button class=wide onclick="profile(true)">Nama pengguna</button><button class=wide onclick="appearance()">Tema dan warna</button><button class=wide onclick="exportMenu()">Ekspor Excel / PDF</button><button class=wide onclick="csv()">Salin CSV bulan ini</button><button class=wide onclick="backup()">Unduh backup JSON</button><button class=wide onclick="restorePicker()">Pulihkan dari JSON</button><small>Unduh backup sebelum menghapus data perangkat.</small>')}
function csv(){pop('CSV bulan ini','<textarea rows=10></textarea><button class="wide cta" onclick="copyCsv(this)">Salin</button>');$('textarea').value='Tanggal,Jenis,Kategori,Nominal,Catatan\n'+rows().map(r=>[r.date,r.kind?'Masuk':'Keluar',r.cat,r.amount,r.note].map(v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n')}
function copyCsv(b){$('textarea').select();b.textContent=document.execCommand('copy')?'Tersalin':'Salin teks secara manual'}
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const validMonth=m=>/^\d{4}-(0[1-9]|1[012])$/.test(m)
const validKey=k=>/^[01]/.test(k)&&validMonth(k.slice(1))
const validDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(s)&&!isNaN(Date.parse(s+'Z'))&&new Date(s+'Z').toISOString().slice(0,16)===s
const positive=n=>Number.isSafeInteger(n)&&n>0
const spaceOK=n=>n===0||n===1
const collection=(xs,test)=>Array.isArray(xs)&&xs.every(x=>object(x)&&positive(x.id)&&test(x))&&new Set(xs.map(x=>x.id)).size===xs.length
const limitsOK=x=>object(x)&&Object.entries(x).every(([k,v])=>validKey(k)&&Number.isSafeInteger(v)&&v>=0)
function validData(x){
 return object(x)&&(!('cashReady' in x)||Array.isArray(x.cashReady)&&x.cashReady.length===2&&x.cashReady.every(v=>typeof v==='boolean'))&&(!('bin' in x)||Array.isArray(x.bin)&&x.bin.every(b=>object(b)&&spaceOK(b.space)&&Number.isSafeInteger(b.time)&&Array.isArray(b.rows)&&b.rows.every(r=>object(r)&&r.space===b.space)&&Array.isArray(b.refs)&&b.refs.every(validRef)))&&(!('payday' in x)||positive(x.payday)&&x.payday<=31)&&validPlans(x)&&(!("goals" in x)||collection(x.goals,g=>spaceOK(g.space)&&typeof g.name==="string"&&positive(g.target)&&(g.track==null||Number.isSafeInteger(g.track)&&g.track>=0)&&Number.isSafeInteger(g.saved)&&g.saved>=0&&(!g.deposits||Array.isArray(g.deposits)&&g.deposits.every(s=>validDate(s+'T12:00')))))&&(!('skips' in x)||Array.isArray(x.skips)&&x.skips.every(validRef))&&typeof x.name==='string'&&['hide','light'].every(k=>!(k in x)||typeof x[k]==='boolean')&&
 Array.isArray(x.wallet)&&x.wallet.length===2&&x.wallet.every(Number.isSafeInteger)&&limitsOK(x.limits)&&(!("categories" in x)||object(x.categories)&&Object.entries(x.categories).every(([c,v])=>cats.includes(c)&&limitsOK(v)))&&
 collection(x.rows,r=>repeatOK(r)&&['payment','occurrence'].every(k=>!(k in r)||validRef(r[k]))&&spaceOK(r.space)&&spaceOK(r.kind)&&positive(r.amount)&&validDate(r.date)&&typeof r.cat==='string'&&typeof r.note==='string')&&
 collection(x.bills,b=>(!('cat' in b)||cats.includes(b.cat))&&repeatOK(b)&&typeof b.key==='string'&&validKey(b.key)&&positive(b.day)&&b.day<=31&&positive(b.amount)&&typeof b.name==='string')&&validFinance(x)&&validTemplates(x)
}
function backup(snapshot=db,suffix=''){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'sakukitaWebV1',data:snapshot},null,2)],{type:'application/json'}))
 a.download='SakuKita-'+today+(suffix?'-'+suffix:'')+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function restorePicker(){
 pop('Pulihkan data','<p>Pilih backup JSON. Semua data, termasuk arsip lama dan preferensi, akan diganti.</p><input type=file accept=".json,application/json"><p role=alert></p>')
 $('dialog input').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  const msg=$('dialog [role=alert]')
  try{
   const payload=JSON.parse(await file.text())
   const x=payload.format==='sakukitaWebV1'?payload.data:payload
   if(!validData(x))throw Error()
   if(!msg.isConnected||!d.open||!confirm('Ganti semua data termasuk arsip lama dengan '+x.rows.length+' transaksi dan '+x.bills.length+' tagihan dari backup?'))return
   cloud.write(JSON.stringify(x))
   location.reload()
  }catch{msg.textContent='Backup tidak valid atau penyimpanan penuh. Data lama tetap aman.'}
  finally{e.target.value=''}
 }
}
const uid=()=>{let n=Date.now();while([...db.rows,...db.bills,...(db.goals||[]),...(db.pockets||[]),...(db.loans||[]),...(db.transfers||[]),...(db.templates||[])].some(x=>x.id===n))n++;return n}
const validRef=s=>typeof s==='string'&&/^\d+@\d{4}-\d\d$/.test(s)&&validMonth(s.split('@')[1])
const repeatOK=x=>!('repeat' in x)||typeof x.repeat==='boolean'
const repeatBox=x=>`<label class="check"><input id=repeat type=checkbox ${x?.repeat?'checked':''}> Ulangi setiap bulan</label>`
const dayOf=(m,n)=>String(Math.min(n,new Date(+m.slice(0,4),+m.slice(5),0).getDate())).padStart(2,'0')
function records(m){
 const a=db.rows.filter(r=>r.space===space)
 const output=a.filter(r=>m?r.date.startsWith(m):r.date.slice(0,10)<=today)
 const blocked=new Set([...(db.skips||[]),...a.map(r=>r.occurrence)])
 for(const r of a.filter(x=>x.repeat)){
  const start=r.date.slice(0,7)
  const last=m||today.slice(0,7)
  const serial=s=>+s.slice(0,4)*12+Number(s.slice(5))-1
  for(let i=m?serial(m):serial(start)+1;i<=serial(last);i++){
   const period=Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0')
   if(period<=start||blocked.has(r.id+'@'+period))continue
   const date=period+'-'+dayOf(period,+r.date.slice(8,10))+r.date.slice(10)
   if(m||date.slice(0,10)<=today)output.push({...r,date,virtual:period})
  }
 }
 return output
}
function erase(id,virtual){
 const r=db.rows.find(x=>x.id===id)
 if(!confirm(!virtual&&r.repeat?'Hapus transaksi awal dan seluruh pengulangan otomatisnya?':r.payment?'Hapus pengeluaran dan buka kembali tagihan?':'Hapus catatan bulan ini?'))return
 const before=stored
 if(virtual||r.occurrence)(db.skips??=[]).push(virtual?id+'@'+virtual:r.occurrence)
 if(!virtual)db.rows=db.rows.filter(x=>x.id!==id)
 d.close()
 plus.archive(before)
 if(persist()){render();polish.deleted(before,1)}
}
function bills(){
 return db.bills.filter(b=>b.key===key()||b.repeat&&b.key[0]===String(space)&&b.key<key())
 .filter(b=>!db.skips?.includes(b.id+'@'+month))
 .map(b=>({...b,cat:b.cat??'Langganan',day:+dayOf(month,b.day),paid:db.rows.some(r=>r.payment===b.id+'@'+month)})).sort((a,b)=>a.day-b.day)
}
function bill(day){
 pop('Tagihan tanggal '+day,'<form><input required placeholder="Nama tagihan" name="sk-app3" autocomplete="off" spellcheck="false" autocorrect="off"><input required type=text inputmode="numeric" data-rp data-min=1 data-max=999999999999 placeholder="Jumlah" name="sk-app4" autocomplete="off" spellcheck="false" autocorrect="off"><label>Kategori<select id="billCategory">'+cats.map(c=>'<option'+(c==='Langganan'?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label>'+pocketPicker() +repeatBox()+'<button class="wide cta">Simpan</button></form>')
 $('dialog form').onsubmit=e=>{
  e.preventDefault()
  db.bills.push({day,pocket:+$('#pocket').value,cat:$('#billCategory').value,key:key(),id:uid(),name:e.target[0].value,amount:rupiahValue(e.target[1]),repeat:$('#repeat').checked})
  d.close();save()
 }
}
function billList(){
 return bills().map(b=>`<hr><b>${b.day} · ${esc(b.name)} ${b.repeat?'↻':''}</b><p>${money(b.amount)} · ${esc(b.cat)} · ${esc(walletName(b))}</p>
 <button ${b.paid?'disabled':''} onclick="pay(${b.id})">${b.paid?'✓ Sudah dibayar':'Tandai sudah dibayar'}</button>
 <button class=link onclick="removeBill(${b.id})">Hapus</button>`).join('')
}
function pay(id){
 const b=bills().find(x=>x.id===id)
 if(!b||b.paid||!confirm('Catat pengeluaran '+money(b.amount)+' pada tanggal tagihan?'))return
 db.rows.push({id:uid(),payment:id+'@'+month,kind:0,space,date:month+'-'+dayOf(month,b.day)+'T12:00',amount:b.amount,note:b.name,cat:b.cat,pocket:b.pocket??0})
 save()
}
function removeBill(id){
 const b=db.bills.find(x=>x.id===id)
 if(!confirm(b.repeat?'Hapus jadwal bulanan ini untuk semua bulan? Pengeluaran tetap tersimpan.':'Hapus tagihan? Pengeluaran tetap tersimpan.'))return
 db.bills=db.bills.filter(x=>x.id!==id);save()
}
function inherited(table={}){
 const period=Object.keys(table).filter(k=>k[0]===String(space)&&k<=key()).sort().pop()
 return table[period]||0
}
function meter(name,total,limit){
 const ratio=total/limit
 const warning=total>limit?'Lebih '+money(total-limit):total===limit?'Budget habis':'Sisa '+money(limit-total)
 return `<div class="meter ${ratio>=1?'over':ratio>=.8?'near':''}">
 <b>${name}</b> · ${Math.floor(ratio*100)}%
 <progress aria-label="${name}" max="${limit}" value="${total}"></progress>
 <small>${money(total)} dari ${money(limit)}</small>
 <strong>${warning}</strong></div>`
}
function budgetPanel(a,limit,out,alertsOnly=false){
 let html=`<button class="wide entry" onclick="budgetEdit()"><span>Atur budget<small>${limit?(out>limit?'Lebih ':'Sisa ')+money(Math.abs(limit-out)):'Total dan per kategori'}</small></span>›</button>`
 if(alertsOnly)html=''
 else if(limit)html+=meter('Total',out,limit)
 const totals=new Map()
 for(const r of a)if(r.kind===0)totals.set(r.cat,(totals.get(r.cat)||0)+r.amount)
 for(const c of cats){
  const max=inherited(db.categories?.[c])
  if(!max)continue
  const spent=totals.get(c)||0
  if(!alertsOnly||spent>=max*.8)html+=meter(c,spent,max)
 }
 return html
}
function budgetEdit(){
 pop('Budget '+label(month),`<form><label>Jenis anggaran<select id=category><option value="">Total bulanan</option>${cats.map(c=>'<option>'+c+'</option>').join('')}</select></label>
 <label>Batas rupiah<input type=text inputmode="numeric" data-rp id=cap required data-min=0 data-max=999999999999 name="sk-cap" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <small>Berlaku mulai bulan ini sampai ada perubahan berikutnya. Isi 0 untuk menonaktifkan.</small>
 <button class="wide cta">Simpan</button></form>`)
 const sel=$('#category')
 sel.onchange=()=>setRupiah($('#cap'),inherited(sel.value?db.categories?.[sel.value]:db.limits))
 sel.onchange()
 $('dialog form').onsubmit=e=>{
  e.preventDefault()
  const table=sel.value?((db.categories??={})[sel.value]??={}):db.limits
  table[key()]=rupiahValue($('#cap'))
  d.close();save()
 }
}
function goalsPanel(){
 const balances=walletLedger().accounts
 const goals=(db.goals||[]).filter(g=>g.space===space).map(g=>g.track==null?g:{
  ...g,saved:Math.max(0,balances.get(g.track)?.balance||0)
 })
 return `<section><h2>Target tabungan</h2>
 <small>Catat manual atau ikuti saldo satu dompet khusus. Target tidak mengunci dana.</small>
 ${goals.map(g=>`
 <hr><b>${esc(g.name)}</b> · ${g.saved>=g.target?'Tercapai ✓':Math.floor(g.saved/g.target*100)+'%'}
 <progress max="${g.target}" value="${g.saved}"></progress>
 <small>${money(g.saved)} dari ${money(g.target)}${g.track==null?'':' · '+esc(balances.get(g.track)?.name||'Dompet tidak tersedia')}</small>
 <button class=link onclick="goalEdit(${g.id})">Perbarui progres</button>`).join('')}
 <button class="wide cta" onclick="goalEdit()">＋ Tambah target</button></section>`
}
function goalEdit(id){
 const goal=db.goals?.find(g=>g.id===id)
 pop('Target tabungan',`<form>
 <label>Nama target<input required maxlength=80 pattern=".*[^ ].*" value="${esc(goal?.name||'')}" name="sk-app5" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <label>Target rupiah<input type=text inputmode="numeric" data-rp required data-min=1 data-max=999999999999 value="${goal?.target||''}" name="sk-app6" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <label>Progres<select id=trackGoal><option value="">Manual</option>${pockets().map(w=>`<option value="${w.id}" ${goal?.track===w.id?'selected':''}>Saldo · ${esc(w.name)}</option>`).join('')}</select></label>
 <label id=manualGoal>Total terkumpul<input type=text inputmode="numeric" data-rp required data-min=0 data-max=999999999999 value="${goal?.saved||0}" name="sk-app7" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <button class="wide cta">Simpan</button></form>
 ${goal?'<button class=wide id=delGoal>Hapus target</button>':''}`)
 const track=$('#trackGoal')
 track.onchange=()=>{$('#manualGoal').hidden=track.value!==''}
 track.onchange()
 if(goal)$('#delGoal').onclick=()=>{
  if(!confirm('Hapus target beserta progresnya?'))return
  db.goals=db.goals.filter(g=>g.id!==id);d.close();save()
 }
 $('dialog form').onsubmit=e=>{
  e.preventDefault()
  const f=e.target
  const data={id:id||uid(),space,name:f[0].value.trim(),target:rupiahValue(f[1]),track:track.value===''?null:+track.value,saved:rupiahValue(f[3])}
  if(data.track===null&&data.saved>(goal?.saved||0))data.deposits=[...new Set([...(goal?.deposits||[]),today])]
  if(goal)Object.assign(goal,data)
  else (db.goals??=[]).push(data)
  d.close();save()
 }
}
function walletHistory(){
 const {wallets,history,total,until}=walletLedger(budgetCutoff())
 const moved=wallets.reduce((s,w)=>s+w.netTransfers,0)
 pop('Rincian saldo',`<small>Sampai ${dateLabel(until)}</small>
 ${wallets.map(w=>`<p>${esc(w.name)} · ${money(w.balance)}<small>Saldo awal ${w.start?label(w.start):'dasar'} · ${money(w.opening)}</small></p>`).join('')}
 <hr><p>Pemasukan · ${money(sum(history,1))}</p>
 <p>Pengeluaran · ${money(sum(history))}</p>
 ${moved?'<p>Transfer bersih · '+money(moved)+'</p><small>Tanggal saldo awal tiap dompet bisa berbeda.</small>':''}
 <strong>Saldo · ${money(total)}</strong>
 <hr><small>${history.length} catatan yang memengaruhi saldo</small>
 ${history.length?list(history):'<p>Belum ada transaksi.</p>'}`)
}
let filters={}
function allMonths(){
 filters={flowKind:filters.flowKind,query:filters.query,categoryFilter:filters.categoryFilter,grid:filters.grid,all:true}
 notesPage()
}

function notesPage(expanded=false){
 const categories=new Set([...cats,...inc,...db.rows.filter(r=>r.space===space).map(r=>r.cat)])
 main.innerHTML=`<div id=filters>${journalTools(expanded)}
 <section id=advanced ${expanded?'':'hidden'}>
 <div class="row tabs periodScope">
 <button class="${filters.all?'':'active'}" onclick="go(1)">${label(month)}</button>
 <button id=allMonths class="${filters.all?'active':''}" onclick="allMonths()">Semua bulan</button></div>
 <label>Jenis<select id=flowKind><option value="">Semua</option><option value="0">Pengeluaran</option><option value="1">Pemasukan</option></select></label>
 <label>Kategori<select id=categoryFilter><option value="">Semua kategori</option>${[...categories].map(c=>'<option>'+esc(c)+'</option>').join('')}</select></label>
 <div class=row><label>Dari<input id=from type=date min="1000-01-01" max="9999-12-31"></label><label>Sampai<input id=until type=date min="1000-01-01" max="9999-12-31"></label></div>
 <button class=link onclick="go(1)">Reset filter</button><button class=cta onclick="togglePanel()">Selesai</button></section></div>
 <div id=results aria-live=polite></div>`
 for(const input of document.querySelectorAll('#filters input,#filters select')){
  input.value=filters[input.id]||''
  input.oninput=()=>{filters[input.id]=input.value
   if(filters.all&&input.type==='date'){filters.all=false;notesPage(true);return}
   searchRows()}
 }
 searchRows()
}
function togglePanel(){
 const panel=$('#advanced')
 const button=$('#toggleFilters')
 const opening=button.getAttribute('aria-expanded')!=='true'
 button.setAttribute('aria-expanded',String(opening))
 if(!motionAllowed()){panel.hidden=!opening;return}
 const start=panel.getBoundingClientRect().height
 panel.getAnimations().forEach(a=>a.cancel())
 panel.hidden=false
 const height=panel.getBoundingClientRect().height
 const effect=panel.animate([
  {height:start+'px',opacity:start/height,overflow:'hidden'},
  {height:(opening?height:0)+'px',opacity:opening?1:0,overflow:'hidden'}
 ],{duration:240,easing})
 effect.onfinish=()=>{if(button.getAttribute('aria-expanded')==='false')panel.hidden=true}
}
function searchRows(){
 bulk.reset()
 const {flowKind='',query='',categoryFilter='',from='',until=''}=filters
 const count=Number(!!flowKind)+Number(!!categoryFilter)+Number(!!(from||until))
 $('#filterCount').textContent=count?' '+count:''
 $('#toggleFilters').classList.toggle('active',count>0)
 let first=from||month+'-01',last=until||month+'-'+dayOf(month,31)
 if(from&&!until&&from>last)last=from.slice(0,7)+'-'+dayOf(from.slice(0,7),31)
 if(until&&!from&&until<first)first=until.slice(0,7)+'-01'
 const results=$('#results')
 if(first>last||!$('#from').validity.valid||!$('#until').validity.valid){
  results.textContent='Periksa tanggal. Tanggal akhir harus sama atau setelah tanggal awal.'
  return
 }
 const smart=polish.search(query)
 const term=smart.term
 if(smart.first){
  first=from&&from>smart.first?from:smart.first
  last=until&&until<smart.last?until:smart.last
 }
 const all=filters.all&&!smart.first
 const nominal=/^(?:rp\s*)?[\d.,\s]+$/.test(term)?Number(term.replace(/\D/g,'')):null
 const food=term==='makan'
 const matches=r=>(!flowKind||r.kind===Number(flowKind))&&(!categoryFilter||r.cat===categoryFilter)&&
  (!term||r.amount===nominal||food&&['Kafe & Resto','Pesan Antar'].includes(r.cat)||(r.note+' '+r.cat).toLowerCase().includes(term))
 const history=()=>records('').concat(db.rows.filter(r=>r.space===space&&r.date.slice(0,10)>today))
 const found=all?history().filter(matches):[]
 if(!all){
  for(let m=first.slice(0,7);m<=last.slice(0,7);){
   found.push(...records(m).filter(r=>r.date.slice(0,10)>=first&&r.date.slice(0,10)<=last&&matches(r)))
   if(m===last.slice(0,7))break
   m=+m.slice(5)===12?(+m.slice(0,4)+1)+'-01':m.slice(0,5)+String(+m.slice(5)+1).padStart(2,'0')
  }
 }
 found.sort((a,b)=>b.date.localeCompare(a.date))
 if(!filters.grid)bulk.bind(found)
 const other=all||smart.first?0:history().filter(r=>matches(r)&&(r.date.slice(0,10)<first||r.date.slice(0,10)>last)).length
 const scope=all?'Semua bulan':first+' – '+last
 const scopeInfo=all||count||query?`<small class=scopeInfo>${flowKind?(flowKind==='0'?'Pengeluaran':'Pemasukan')+' · ':''}${scope} · ${found.length} catatan</small>`:''
 const outside=other?`<button class="link otherMonths" onclick="allMonths()">${other} catatan di luar periode · Lihat semua →</button>`:''
 results.innerHTML=scopeInfo+(!found.length||count||term?outside:'')+
  (found.length?journalDays(found,filters.grid):emptyNotes(!!(count||query||all)))+
  (found.length&&!count&&!term?outside:'')
}
try{
 const view=JSON.parse(localStorage.sakukitaView||'null')
 if(view&&spaceOK(view.space)&&validMonth(view.month)&&[0,1,4,5].includes(view.page)){
  month=view.month;page=view.page
 }
}catch{}
appLock.start()
$('#startup')?.remove()

function scanProblem(error){
 const messages={
  KEY_INVALID:'Kunci Gemini tidak valid atau kedaluwarsa. Perbarui GEMINI_API_KEY.',
  KEY_MISSING:'GEMINI_API_KEY belum diisi di Supabase.',
  CONFIG:'Periksa secret RECEIPT_USER_ID di Supabase.',
  ACCESS:'Google menolak akses. Periksa izin kunci dan akses Gemini API.',
  QUOTA:'Kuota atau batas permintaan Gemini tercapai. Cek penggunaan di AI Studio.',
  MODEL:'Model tidak tersedia. Periksa GEMINI_MODEL di Supabase.',
  IMAGE:'Foto gagal diproses. Coba foto ulang atau perkecil gambar.',
  RESPONSE:'Format hasil Gemini tidak sesuai.',
  PARAMETERS:'Google menolak format permintaan. Periksa konfigurasi scan-receipt.',
  PROVIDER:'Gemini sedang bermasalah. Coba lagi sebentar, ya.',
  BLOCKED:'Gemini menolak memproses foto ini.',
  INCOMPLETE:'Jawaban Gemini tidak lengkap.',
  TOTAL:'Gemini tidak menemukan total. Pastikan bagian bawah struk terlihat.',
  AUTH_SERVICE:'Layanan autentikasi Supabase bermasalah.',
  LOGIN:'Sesi tidak valid. Masuk kembali ke SakuKita.',
  OWNER:'Akun ini tidak cocok dengan RECEIPT_USER_ID.',
  FUNCTION:'Fungsi scan-receipt tidak ditemukan di Supabase.',
  LEGACY:'Server mengembalikan 502 tanpa rincian. Pastikan scan-receipt sudah diperbarui ke v32.',
  NETWORK:'Tidak dapat terhubung ke layanan scan.',
  TIMEOUT:'Waktu tunggu scan habis. Coba lagi.'
 }
 const code=error?.message
 return Object.hasOwn(messages,code)?messages[code]:'Scan Gemini gagal.'
}
function geminiDraft(data){
 const clean=v=>typeof v==='string'?v.trim().slice(0,80):''
 const valid=v=>Number.isSafeInteger(v)&&Math.abs(v)<=maxRupiah
 if(!valid(data?.amount)||data.amount<0||!Array.isArray(data.items))throw Error('RESPONSE')
 if(!data.amount)throw Error('TOTAL')
 const items=data.items.slice(0,150).filter(i=>clean(i?.name)&&valid(i.total))
  .map(i=>({...i,name:clean(i.name).replace(/\s+/g,' '),qty:clean(i.qty).replace(/^([0-9]+)[.,]0+$/,'$1')}))
 const day=clean(data.date)
 return {amount:data.amount,shop:clean(data.shop),category:cats.includes(data.category)?data.category:'Belanja',
  date:validDate(day+'T12:00')?day:today,
  kind:data.kind===1?1:0,items:items.map(i=>({cat:clean(i.category),name:clean(i.name),qty:clean(i.qty),total:i.total})),
  lines:items.map(i=>[clean(i.qty),clean(i.name)].filter(Boolean).join(' × ')+' · '+money(i.total)).join('\n'),
  mismatch:items.reduce((n,i)=>n+i.total,0)!==data.amount}
}
function scanReceipt(){
 if($('#scanBadge'))return $('#scanBadge').click()
 const online=cloud.canScan()
 pop('Scan struk',`<div class=smart>
 <small>SMART SCAN · GOOGLE GEMINI</small>
 ${online?`<p>Pilih struk, bukti transfer atau tangkapan layar transaksi. Pastikan detail terlihat dan tutupi informasi pribadi. Foto dikirim lewat Supabase ke Google Gemini.</p>
 <button class="wide cta" id=shoot>Foto langsung</button>
 <input hidden type=file accept="image/*" capture="environment" id=camera>
 <button class=wide id=browse>Pilih dari galeri</button>
 <input hidden type=file accept="image/*" id=gallery>`:
 navigator.onLine?'<p>Masuk ke akun cloud untuk menggunakan Gemini.</p><button class="wide cta" onclick="cloud.menu()">Buka Cloud</button>':
 '<p>Scan Gemini perlu internet. Kamu tetap bisa mencatat secara manual.</p><button class=wide onclick="scanReceipt()">Cek koneksi lagi</button>'}
 <button class="wide link" onclick="edit()">Isi manual</button></div>`)
 if(!online)return
 const key=cloud.scanKey()
 for(const [button,input] of [['#shoot','#camera'],['#browse','#gallery']]){
  const field=$(input)
  $(button).onclick=()=>field.click()
  field.onchange=()=>{
   const file=field.files[0]
   if(!file)return
   field.value=''
   if(!key||key!==cloud.scanKey()||!cloud.canScan())return scanReceipt()
   const proceed=()=>readPhoto(file,key)
   if(scanConsent(key))proceed()
   else askScan(key,proceed)
  }
 }
}

async function prepareReceipt(file){
 const photo=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const longest=Math.max(photo.width,photo.height)
 const ratio=longest/Math.min(photo.width,photo.height)
 // Keep extra vertical resolution for long receipts. Never upscale small photos.
 const scale=Math.min(1,(ratio>2?2048:1536)/longest)
 canvas.width=Math.round(photo.width*scale)
 canvas.height=Math.round(photo.height*scale)
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(photo,0,0,canvas.width,canvas.height)
 photo.close()
 const encode=quality=>new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality))
 let image=await encode(scale===1?0.89:0.83)
 if(image?.size>900000)image=await encode(0.72)
 if(!image||image.size>4000000)throw Error('IMAGE')
 return image
}

async function readPhoto(file,key,prepared){
 const status=scanProgress()
 const controller=new AbortController()
 const owner=space
 let badge
 const active=()=>!appLock.locked&&key===cloud.scanKey()&&(badge?.isConnected||d.open&&status.isConnected)
 const later=(message,action)=>{
  badge.textContent=message
  badge.onclick=()=>{
   if(appLock.locked)return
   if(key!==cloud.scanKey())return badge.remove()
   if(space!==owner)return feedback('Kembali ke ruang saat scan dimulai.')
   badge.remove()
   action()
  }
 }
 $('#minScan').onclick=()=>{
  badge=document.createElement('button')
  badge.id='scanBadge';badge.className='cta'
  document.body.append(badge)
  later('Membaca struk · Batalkan',()=>stop())
  d.close()
 }
 const start=Date.now()
 let image=prepared
 const timer=setInterval(()=>{
  if(!active())return stop()
  if(image)status.textContent='Menunggu Gemini · '+Math.floor((Date.now()-start)/1000)+' detik'
 },500)
 function stop(){
  if(!active())badge?.remove()
  clearInterval(timer)
  clearTimeout(deadline)
  controller.abort()
 }
 function failed(error){
  if(!active())return
  if(badge?.isConnected)return later('Scan gagal · Lihat',()=>{
   badge=null
   pop('Scan belum berhasil','<p>'+esc(scanProblem(error))+'</p><button class=wide onclick="scanReceipt()">Pilih ulang</button>')
  })
  pop('Scan belum berhasil',`<div class=smart><p role=alert>${esc(scanProblem(error))}</p>
   ${image?'<button class="wide cta" id=retryAI>Kirim ulang ke Gemini</button>':''}
   <button class=wide onclick="scanReceipt()">Pilih foto lain</button>
   <button class="wide link" onclick="edit()">Isi manual</button></div>`)
  const button=$('#retryAI')
  if(button){
   button.onclick=()=>key===cloud.scanKey()&&cloud.canScan()?readPhoto(null,key,image):scanReceipt()
   d.addEventListener('close',()=>{button.onclick=null},{once:true})
  }
 }
 const deadline=setTimeout(()=>{stop();failed(Error('TIMEOUT'))},40000)
 try{
  if(!image)image=await prepareReceipt(file)
  if(!active()||controller.signal.aborted)return
  if(key!==cloud.scanKey()||!cloud.canScan())return scanReceipt()
  status.textContent='Gemini sedang membaca struk…'
  const draft=geminiDraft(await cloud.scan(image,controller.signal))
  if(!active()||controller.signal.aborted)return
  if(key!==cloud.scanKey())return scanReceipt()
  const review=()=>reviewScan(draft,'Gemini',draft.lines)
  if(badge)later('Struk siap · Periksa',review)
  else review()
 }catch(error){
  failed(image?error:Error('IMAGE'))
 }finally{stop()}
}
