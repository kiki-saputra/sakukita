const accents={Biru:'#81b6f1',Mint:'#75d9b3',Lavender:'#c3a6ff',Persik:'#ffb28b',Emas:'#ffd468'}
function styleApp(){
 const light=db.theme==='system'?matchMedia('(prefers-color-scheme: light)').matches:!!db.light
 document.body.classList.toggle('light',light)
 const color=accents[db.accent]||accents.Biru
 document.body.style.setProperty('--blue',color)
 document.body.style.setProperty('--detail',light?'color-mix(in srgb,'+color+' 48%, black)':color)
 document.querySelector('meta[name=theme-color]').content=light?'#faf8f4':'#050506'
}
matchMedia('(prefers-color-scheme: light)').addEventListener('change',()=>{if(db.theme==='system')styleApp()})
function appearance(){
 const current=db.theme==='system'?'system':db.light?'light':'dark'
 pop('Tema dan warna',`<form><label>Tampilan<select id=theme>
 ${[['dark','Gelap'],['light','Terang'],['system','Ikuti perangkat']].map(([k,n])=>`<option value="${k}" ${k===current?'selected':''}>${n}</option>`).join('')}</select></label>
 <h3>Warna aksen</h3><div class=swatches>${Object.entries(accents).map(([k,v])=>`<label><input type=radio name=tint value="${k}" style="background:${v}" ${k===(db.accent||'Biru')?'checked':''}>${k}</label>`).join('')}</div>
 <button class="wide cta">Terapkan</button></form>`)
 $('dialog form').onsubmit=e=>{
  e.preventDefault()
  db.theme=$('#theme').value
  db.light=db.theme==='light'
  db.accent=$('input[name=tint]:checked').value
  d.close();save()
 }
}
function pockets(){
 return [{id:0,name:'Tunai',opening:db.wallet[space]},...(db.pockets||[]).filter(w=>w.space===space)]
}
function walletName(r){return pockets().find(w=>w.id===(r.pocket??0))?.name||'Tunai'}
function pocketPicker(r){
 return `<label>Dompet<select id=pocket>${pockets().map(w=>`<option value="${w.id}" ${w.id===(r?.pocket??0)?'selected':''}>${esc(w.name)}</option>`).join('')}</select></label>`
}
function totalOpening(){return pockets().reduce((s,w)=>s+w.opening,0)}
// A transfer is stored once, outside rows. Only per-wallet balances use its two sides.
function walletBalances(excludeId){
 const balances=new Map(pockets().map(w=>[w.id,w.opening]))
 const change=(id,n)=>balances.set(id,balances.get(id)+n)
 for(const r of rows(''))change(r.pocket??0,r.kind?r.amount:-r.amount)
 for(const t of db.transfers||[]){
  if(t.id===excludeId||t.space!==space||t.date>today)continue
  change(t.from,-t.amount)
  change(t.to,t.amount)
 }
 return balances
}
function spaceTransfers(){
 return (db.transfers||[]).filter(t=>t.space===space)
}
function pocketPanel(){
 const balances=walletBalances(),counts=new Map()
 for(const r of rows(''))counts.set(r.pocket??0,(counts.get(r.pocket??0)||0)+1)
 const count=spaceTransfers().length
 return `<section><h2>Dompet <i>kamu.</i></h2><small>Ketuk dompet untuk mengubah saldo awal.</small>
 ${pockets().map(w=>`<button class="entry walletEntry" onclick="pocketEdit(${w.id})"><span>${esc(w.name)}<small>${counts.get(w.id)||0} transaksi</small></span><b>${money(balances.get(w.id))} ›</b></button>`).join('')}
 <div class="row walletActions"><button onclick="pocketEdit()">＋ Tambah dompet</button>
 <button class=cta onclick="transferForm()">⇄ Transfer</button></div>
 ${count?`<button class="entry transferHistory" onclick="transferHistory()"><span>Riwayat transfer</span>${count} ›</button>`:''}</section>`
}
function transferHistory(){
 const names=new Map(pockets().map(w=>[w.id,esc(w.name)]))
 const sorted=spaceTransfers().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id)
 pop('Riwayat transfer',`<small>Semua bulan · Pribadi. Ketuk untuk mengubah atau menghapus.</small>
 ${sorted.map(t=>`<button class="entry walletEntry" onclick="transferForm(${t.id})">
 <span>${names.get(t.from)} → ${names.get(t.to)}<small>${dateLabel(t.date)}${t.note?' · '+esc(t.note):''}</small></span>
 <b>${money(t.amount)} ›</b></button>`).join('')}`)
}
function transferForm(id){
 const wallets=pockets(),current=spaceTransfers().find(t=>t.id===id)
 if(wallets.length<2)return pop('Transfer antar dompet',`<p>Tambahkan dompet tujuan dulu, misalnya BCA atau DANA.</p>
 <button class="wide cta" onclick="pocketEdit()">＋ Tambah dompet</button>`)
 const options=selected=>wallets.map(w=>`<option value="${w.id}" ${selected===w.id?'selected':''}>${esc(w.name)}</option>`).join('')
 const balances=walletBalances(id)
 pop(current?'Edit transfer':'Transfer antar dompet',`<form id=transferForm>
 <small>Pribadi · Saldo total tetap. Transfer tidak dihitung sebagai pemasukan atau pengeluaran.</small>
 <label>Dari<select id=sourceWallet>${options(current?.from??0)}</select></label>
 <label>Ke<select id=targetWallet>${options(current?.to??wallets[1].id)}</select></label>
 <label>Nominal (Rp)<input id=moveAmount type=text inputmode="numeric" data-rp required data-min=1 data-max=999999999999 placeholder="0" value="${current?.amount??''}" name="sk-moveAmount" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <div id=movePreview aria-live=polite></div>
 <label>Tanggal<input id=moveDate required type=date min="1000-01-01" max="${today}" value="${current?.date||today}"></label>
 <label>Catatan (opsional)<textarea id=moveNote rows="1" wrap="off" enterkeyhint="done" data-memo maxlength=120 name="sk-moveNote" autocomplete="off" spellcheck="false" autocorrect="off">${esc(current?.note||'')}</textarea></label>
 ${current?'<button type=button id=deleteMove class=wide>Hapus transfer</button>':''}
 <footer><button type=button onclick="d.close()">Batal</button><button class=cta>Simpan transfer</button></footer>
 </form>`)
 const form=$('#transferForm'),source=$('#sourceWallet'),target=$('#targetWallet'),amount=$('#moveAmount')
 function preview(){
  for(const option of target.options)option.disabled=option.value===source.value
  if(target.value===source.value)target.value=wallets.find(w=>w.id!==+source.value).id
  const value=amount.validity.valid?rupiahValue(amount):0
  const after=balances.get(+source.value)-value
  $('#movePreview').innerHTML=`<small>Saldo hari ini setelah transfer</small>
  ${[[source,after],[target,balances.get(+target.value)+value]].map(([field,n])=>`<div><span>${esc(field.selectedOptions[0].text)}</span><b>${money(n)}</b></div>`).join('')}`
 }
 form.oninput=preview
 preview()
 if(current)$('#deleteMove').onclick=()=>{
  if(!confirm('Hapus transfer '+money(current.amount)+' dan kembalikan saldo kedua dompet?'))return
  db.transfers=db.transfers.filter(t=>t.id!==id)
  d.close();save()
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const from=+source.value,to=+target.value,value=rupiahValue(amount),date=$('#moveDate').value
  if(!positive(value)||from===to||!balances.has(from)||!balances.has(to)||!validDate(date+'T00:00')||date>today)return alert('Periksa dompet, nominal, dan tanggal.')
  if(spaceTransfers().some(t=>t.id!==id&&t.date===date&&t.amount===value&&t.from===from&&t.to===to)&&
   !confirm('Sudah ada transfer serupa pada tanggal ini. Simpan sebagai transfer terpisah?'))return
  if(value>balances.get(from)&&!confirm('Saldo dompet asal akan minus. Tetap catat transfer?'))return
  const data={id:id??uid(),space,from,to,date,amount:value,note:$('#moveNote').value.trim()}
  if(current)Object.assign(current,data)
  else (db.transfers??=[]).push(data)
  form.onsubmit=null
  d.close();save()
 }
}
function pocketEdit(id){
 if(id===0)return wallet()
 const current=pockets().find(w=>w.id===id)
 pop(current?'Edit dompet':'Tambah dompet',`<form>
 <label>Nama dompet<input id=pocketLabel maxlength=40 required value="${esc(current?.name||'')}" placeholder="BCA, DANA, GoPay…" name="sk-pocketLabel" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <label>Saldo awal (Rp)<input id=pOpening type=text inputmode="numeric" data-rp required data-min=0 data-max=999999999999 value="${current?.opening||0}" name="sk-pOpening" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <button class="cta wide">Simpan</button></form>`)
 $('dialog form').onsubmit=e=>{
  e.preventDefault()
  const name=$('#pocketLabel').value.trim()
  if(!name||pockets().some(w=>w.id!==id&&w.name.toLowerCase()===name.toLowerCase()))return alert('Isi nama dompet yang unik.')
  const data={id:id||uid(),space,name,opening:rupiahValue($('#pOpening'))}
  if(current)Object.assign(current,data)
  else (db.pockets??=[]).push(data)
  d.close();save()
 }
}
function validFinance(x){
 const walletExists=(id,room)=>id===0||x.pockets?.some(w=>w.id===id&&w.space===room)
 const hasWallet=(r,room)=>r.pocket===undefined||walletExists(r.pocket,room)
 return (x.accent===undefined||Object.hasOwn(accents,x.accent))&&
 (x.theme===undefined||['dark','light','system'].includes(x.theme))&&
 (x.pockets===undefined||collection(x.pockets,w=>spaceOK(w.space)&&typeof w.name==='string'&&Number.isSafeInteger(w.opening)&&w.opening>=0))&&
 (x.transfers===undefined||collection(x.transfers,t=>spaceOK(t.space)&&walletExists(t.from,t.space)&&walletExists(t.to,t.space)&&
 t.from!==t.to&&positive(t.amount)&&typeof t.note==='string'&&typeof t.date==='string'&&validDate(t.date+'T00:00')))&&
 x.rows.every(r=>hasWallet(r,r.space))&&x.bills.every(b=>hasWallet(b,+b.key[0]))&&
 (x.loans===undefined||collection(x.loans,l=>spaceOK(l.space)&&spaceOK(l.type)&&typeof l.name==='string'&&positive(l.amount)&&
 typeof l.due==='string'&&(!l.due||validDate(l.due+'T00:00'))&&Array.isArray(l.payments)&&
 l.payments.every(p=>object(p)&&positive(p.amount)&&typeof p.date==='string'&&validDate(p.date+'T00:00'))&&remaining(l)>=0))
}
function remaining(l){return l.amount-l.payments.reduce((s,p)=>s+p.amount,0)}
function loanPanel(){
 const all=(db.loans||[]).filter(l=>l.space===space)
 return `<section><h2>Utang & piutang</h2><div class=row>${['Utang','Piutang'].map((title,i)=>`<div><small>${title}</small><b>${money(all.filter(l=>l.type===i).reduce((s,l)=>s+remaining(l),0))}</b></div>`).join('')}</div>
 ${all.map(l=>`<button class=entry onclick="loanDetails(${l.id})"><span>${esc(l.name)}<small>${l.type?'Piutang':'Utang'} ${l.due?'· '+l.due:''}</small></span>${remaining(l)?money(remaining(l)):'Lunas ✓'}</button>`).join('')}
 <button class=wide onclick="addLoan()">＋ Catat utang / piutang</button></section>`
}
function addLoan(){
 pop('Utang & piutang',`<form><label>Jenis<select><option>Utang · aku meminjam</option><option>Piutang · aku meminjamkan</option></select></label>
 <label>Nama atau keterangan<input required maxlength=80 name="sk-finance1" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <label>Nominal (Rp)<input type=text inputmode="numeric" data-rp data-min=1 data-max=999999999999 required name="sk-finance2" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <label>Jatuh tempo (opsional)<input type=date></label>
 <small>Buku terpisah. Pencatatan dan cicilan tidak mengubah dompet.</small>
 <button class="cta wide">Simpan</button></form>`)
 $('dialog form').onsubmit=e=>{
  e.preventDefault()
  const f=e.target
  if(!f[1].value.trim())return
  ;(db.loans??=[]).push({space,id:uid(),type:f[0].selectedIndex,name:f[1].value.trim(),amount:rupiahValue(f[2]),due:f[3].value,payments:[]})
  d.close();save()
 }
}
function loanDetails(id){
 const l=db.loans.find(x=>x.id===id&&x.space===space)
 const left=remaining(l)
 pop(l.type?'Piutang':'Utang',`<h3>${esc(l.name)}</h3><p>Sisa ${money(left)} dari ${money(l.amount)}</p>
 <progress max="${l.amount}" value="${l.amount-left}"></progress>
 ${l.payments.map(p=>`<p>${p.date} · ${money(p.amount)}</p>`).join('')}
 ${left?`<form><label>Catat pembayaran (Rp)<input type=text inputmode="numeric" data-rp required data-min=1 data-max="${left}" value="${left}" name="sk-finance3" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <small>Pembayaran ini tidak mengubah saldo dompet.</small><button class="wide cta">Simpan pembayaran</button></form>`:'<b>Lunas ✓</b>'}
 ${l.payments.length?'<button id=undoPayment class=wide>Batalkan pembayaran terakhir</button>':''}
 <button id=removeLoan class=link>Hapus catatan</button>`)
 if(left)$('dialog form').onsubmit=e=>{
  e.preventDefault()
  l.payments.push({amount:rupiahValue(e.target[0]),date:iso(new Date()).slice(0,10)})
  d.close();save()
 }
 if($('#undoPayment'))$('#undoPayment').onclick=()=>{if(confirm('Batalkan pembayaran terakhir?')){l.payments.pop();d.close();save()}}
 $('#removeLoan').onclick=()=>{if(confirm('Hapus catatan beserta riwayat pembayarannya?')){db.loans=db.loans.filter(x=>x.id!==id);d.close();save()}}
}
function dueBills(until){
 const now=new Date(),start=iso(now).slice(0,10)
 now.setDate(now.getDate()+3)
 const limit=until||iso(now).slice(0,10)
 const due=[]
 const paid=new Set(db.rows.map(r=>r.payment))
 for(const b of db.bills.filter(b=>b.key[0]===String(space))){
  for(let m=b.key.slice(1);m<=limit.slice(0,7);){
   const date=m+'-'+dayOf(m,b.day)
   if(date<=limit&&!paid.has(b.id+'@'+m)&&!db.skips?.includes(b.id+'@'+m))due.push({...b,date})
   if(!b.repeat||m===limit.slice(0,7))break
   m=+m.slice(5)===12?(+m.slice(0,4)+1)+'-01':m.slice(0,5)+String(+m.slice(5)+1).padStart(2,'0')
  }
 }
 return due.sort((a,b)=>a.date.localeCompare(b.date)).map(b=>({...b,status:b.date<start?'Terlambat':b.date===start?'Hari ini':'Segera'}))
}
function reminders(){
 const due=dueBills()
 return due.length?`<button class="entry notice" onclick="dueList()"><span>${due.length} tagihan perlu dicek<small>${esc(due[0].name)} · ${due[0].status} · ${due[0].date}</small></span>›</button>`:''
}
function dueList(){
 pop('Pengingat tagihan','<small>Terlambat, hari ini, dan tiga hari ke depan. Ketuk untuk membuka jadwal.</small>'+dueBills().map(b=>`<button class=entry data-due="${b.date}"><span>${esc(b.name)}<small>${b.status} · ${b.date}</small></span>${money(b.amount)}</button>`).join(''))
 for(const el of d.querySelectorAll('[data-due]'))el.onclick=()=>{
  month=el.dataset.due.slice(0,7);d.close();go(5);$('#calendar').scrollIntoView({block:'center'})
 }
}
function receiptTotal(lines){
 let best=0,amount=''
 for(let i=0;i<lines.length;i++){
  const line=lines[i].toLowerCase().replace(/t[0o]ta[l1i]/g,'total')
  if(/sub\s*total|diskon|pajak|kembali|hemat|total\s*(item|qty|barang)|saldo|ppn|poin|cashback/.test(line))continue
  const score=/grand\s*total|total\s*(akhir|bayar|belanja|tagihan)|harus dibayar|jumlah tagihan|total due|amount due/.test(line)?4:
   /\btotal\b/.test(line)?3:/^jumlah\s*[:\d]|^jumlah bayar/.test(line)?2:0
  if(!score||score<best)continue
  const candidate=/\d/.test(line)?line:(lines[i+1]||'').toLowerCase()
  const m=candidate.match(/([0-9][0-9o.,]*(?: +[0-9o]{3})*)\s*(?:,-|rp|idr)?\s*$/)
  if(!m)continue
  const digits=m[1].replace(/o/g,'0').replace(/ /g,'').replace(/[.,]\d{2}$/,'')
  if(!/^\d+([.,]\d{3})*$/.test(digits))continue
  const n=Number(digits.replace(/[.,]/g,''))
  if(positive(n)&&n<1e12){amount=n;best=score}
 }
 return amount
}
function contrastReceipt(canvas){
 const ctx=canvas.getContext('2d')
 const img=ctx.getImageData(0,0,canvas.width,canvas.height)
 const px=img.data,hist=new Uint32Array(256)
 for(let i=0;i<px.length;i+=4){
  px[i]=Math.round((px[i]*3+px[i+1]*6+px[i+2])/10)
  hist[px[i]]++
 }
 let low=0,high=255,n=0
 while(low<254&&(n+=hist[low])<px.length*.005)low++
 n=0
 while(high>0&&(n+=hist[high])<px.length*.01)high--
 if(high<=low)return
 for(let i=0;i<px.length;i+=4)px[i+2]=px[i+1]=px[i]=(px[i]-low)*255/(high-low)
 ctx.putImageData(img,0,0)
}

function refreshReminders(){
 const panel=$('#reminders')
 if(panel)panel.innerHTML=reminders()
 if(localStorage.sakuNotify!=='yes'||!('Notification' in window)||Notification.permission!=='granted'||!navigator.serviceWorker?.controller)return
 const due=dueBills()
 const signature=iso(new Date()).slice(0,10)+':'+space+':'+due.map(b=>b.id+'-'+b.date).join()
 if(!due.length||localStorage.sakuLastNotice===signature)return
 localStorage.sakuLastNotice=signature
 navigator.serviceWorker.ready.then(reg=>reg.showNotification('SakuKita · Pengingat tagihan',{
  body:'Ada tagihan yang perlu diperiksa. Buka Budgeting untuk melihat jadwal.',
  tag:'saku-bills',icon:'./icon-b-192.png'
 })).catch(()=>localStorage.removeItem('sakuLastNotice'))
}
async function notifications(){
 if(localStorage.sakuNotify==='yes')localStorage.removeItem('sakuNotify')
 else{
  if(!('Notification' in window)||!('serviceWorker' in navigator))return alert('Browser ini mendukung pengingat di aplikasi saja.')
  if(await Notification.requestPermission()!=='granted')return alert('Notifikasi belum diizinkan. Pengingat tetap tampil di aplikasi.')
  localStorage.sakuNotify='yes'
 }
 settings();refreshReminders()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshReminders()})
addEventListener('load',refreshReminders)
setInterval(()=>{if(!document.hidden)refreshReminders()},60000)

// Accept only a single, explicit cash/change pair without mixed payment.
function cashDifference(lines){
 if(lines.some(s=>/qris|debit|kredit|voucher|transfer|e-wallet/i.test(s)))return ''
 const values=pattern=>lines.filter(s=>pattern.test(s)).map(s=>{
  const value=s.replace(pattern,'').replace(/^\s*[:=]?\s*(?:rp\.?\s*)?/i,'')
  if(!/^(?:\d+|\d{1,3}(?:[., ]\d{3})+)(?:[.,]00)?(?:,-)?$/.test(value))return NaN
  return Number(value.replace(/[.,]00$/,'').replace(/\D/g,''))
 })
 const cash=values(/^(?:bayar\s+)?(?:tunai|cash)\b/i)
 const change=values(/^(?:kembali(?:an)?|change)\b/i)
 if(cash.length===1&&change.length===1&&cash[0]<=maxRupiah&&cash[0]>change[0])return cash[0]-change[0]
 return ''
}
