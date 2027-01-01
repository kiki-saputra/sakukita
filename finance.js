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
 $('form').onsubmit=e=>{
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
function pocketPanel(){
 const history=rows('')
 return `<section><h2>Dompet <i>kamu.</i></h2><small>Saldo dicatat manual. Ketuk dompet untuk mengubah saldo awal.</small>
 ${pockets().map(w=>{
  const a=history.filter(r=>(r.pocket??0)===w.id)
  return `<button class=entry onclick="pocketEdit(${w.id})"><span>${esc(w.name)}<small>${a.length} transaksi</small></span>${money(w.opening+sum(a,1)-sum(a))} ›</button>`
 }).join('')}<button class="wide cta" onclick="pocketEdit()">＋ Tambah dompet</button></section>`
}
function pocketEdit(id){
 if(id===0)return wallet()
 const current=pockets().find(w=>w.id===id)
 pop(current?'Edit dompet':'Tambah dompet',`<form>
 <label>Nama dompet<input id=pName maxlength=40 required value="${esc(current?.name||'')}" placeholder="BCA, DANA, GoPay…"></label>
 <label>Saldo awal (Rp)<input id=pOpening type=number required min=0 max=999999999999 value="${current?.opening||0}"></label>
 <button class="cta wide">Simpan</button></form>`)
 $('form').onsubmit=e=>{
  e.preventDefault()
  const name=$('#pName').value.trim()
  if(!name||pockets().some(w=>w.id!==id&&w.name.toLowerCase()===name.toLowerCase()))return alert('Isi nama dompet yang unik.')
  const data={id:id||uid(),space,name,opening:+$('#pOpening').value}
  if(current)Object.assign(current,data)
  else (db.pockets??=[]).push(data)
  d.close();save()
 }
}
function validFinance(x){
 const hasWallet=(r,room)=>r.pocket===undefined||r.pocket===0||x.pockets?.some(w=>w.id===r.pocket&&w.space===room)
 return (x.accent===undefined||Object.hasOwn(accents,x.accent))&&
 (x.theme===undefined||['dark','light','system'].includes(x.theme))&&
 (x.pockets===undefined||collection(x.pockets,w=>spaceOK(w.space)&&typeof w.name==='string'&&Number.isSafeInteger(w.opening)&&w.opening>=0))&&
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
 <label>Nama atau keterangan<input required maxlength=80></label>
 <label>Nominal (Rp)<input type=number min=1 max=999999999999 required></label>
 <label>Jatuh tempo (opsional)<input type=date></label>
 <small>Buku terpisah. Pencatatan dan cicilan tidak mengubah dompet.</small>
 <button class="cta wide">Simpan</button></form>`)
 $('form').onsubmit=e=>{
  e.preventDefault()
  const f=e.target
  if(!f[1].value.trim())return
  ;(db.loans??=[]).push({space,id:uid(),type:f[0].selectedIndex,name:f[1].value.trim(),amount:+f[2].value,due:f[3].value,payments:[]})
  d.close();save()
 }
}
function loanDetails(id){
 const l=db.loans.find(x=>x.id===id&&x.space===space)
 const left=remaining(l)
 pop(l.type?'Piutang':'Utang',`<h3>${esc(l.name)}</h3><p>Sisa ${money(left)} dari ${money(l.amount)}</p>
 <progress max="${l.amount}" value="${l.amount-left}"></progress>
 ${l.payments.map(p=>`<p>${p.date} · ${money(p.amount)}</p>`).join('')}
 ${left?`<form><label>Catat pembayaran (Rp)<input type=number required min=1 max="${left}" value="${left}"></label>
 <small>Pembayaran ini tidak mengubah saldo dompet.</small><button class="wide cta">Simpan pembayaran</button></form>`:'<b>Lunas ✓</b>'}
 ${l.payments.length?'<button id=undoPayment class=wide>Batalkan pembayaran terakhir</button>':''}
 <button id=removeLoan class=link>Hapus catatan</button>`)
 if(left)$('form').onsubmit=e=>{
  e.preventDefault()
  l.payments.push({amount:+e.target[0].value,date:iso(new Date()).slice(0,10)})
  d.close();save()
 }
 if($('#undoPayment'))$('#undoPayment').onclick=()=>{if(confirm('Batalkan pembayaran terakhir?')){l.payments.pop();d.close();save()}}
 $('#removeLoan').onclick=()=>{if(confirm('Hapus catatan beserta riwayat pembayarannya?')){db.loans=db.loans.filter(x=>x.id!==id);d.close();save()}}
}
function dueBills(){
 const now=new Date(),start=iso(now).slice(0,10)
 now.setDate(now.getDate()+3)
 const limit=iso(now).slice(0,10)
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
function exportMenu(){
 pop('Ekspor laporan',`<h3>${label(month)} · ${space?'Keluarga':'Pribadi'}</h3>
 <label>Dompet<select id=reportPocket><option value="">Semua dompet</option>${pockets().map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select></label>
 <small>Semua transaksi bulan pilihan, termasuk jadwal berulang. Berkas disimpan di perangkat.</small>
 <button class="cta wide" onclick="makeReport('xlsx')">Unduh Excel</button>
 <button class="wide" onclick="makeReport('pdf')">Unduh PDF</button><small role=status></small>`)
}
async function makeReport(format){
 const status=$('dialog [role=status]')
 const id=$('#reportPocket').value
 const title=label(month)+' / '+(space?'Keluarga':'Pribadi')+' / '+$('#reportPocket').selectedOptions[0].text
 const name='SakuKita-'+month+'-'+(space?'keluarga':'pribadi')+'.'+format
 const data=rows().filter(r=>id===''||(r.pocket??0)===+id).reverse()
 const totals=[['Pemasukan',sum(data,1)],['Pengeluaran',sum(data)],['Selisih',sum(data,1)-sum(data)]]
 const header=['Tanggal','Dompet','Kategori','Catatan','Masuk (Rp)','Keluar (Rp)']
 const values=data.map(r=>[r.date.replace('T',' '),walletName(r),r.cat,r.note,r.kind?r.amount:0,r.kind?0:r.amount])
 status.textContent='Menyiapkan berkas…'
 try{
  let blob
  if(format==='xlsx'){
   const book=new ExcelJS.Workbook()
   const sheet=book.addWorksheet('Transaksi',{views:[{state:'frozen',ySplit:2}]})
   sheet.addRow(['SakuKita',title])
   sheet.mergeCells('B1:F1')
   sheet.addRow(header)
   sheet.addRows(values)
   sheet.autoFilter='A2:F2'
   sheet.addRow([])
   for(const [caption,amount] of totals)sheet.addRow(['','','',caption,amount])
   ;[22,20,23,42,20,20].forEach((width,i)=>{
    const col=sheet.getColumn(i+1)
    col.width=width
    if(i>=4)col.numFmt='#,##0'
    if(i===3)col.alignment={wrapText:true}
   })
   for(const index of [1,2])sheet.getRow(index).eachCell(cell=>{
    cell.font={bold:true,color:{argb:'FFFFFFFF'}}
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:index===1?'FF172B53':'FF386395'}}
   })
   blob=new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
  }else{
   const doc=new jspdf.jsPDF({orientation:'landscape',unit:'pt',format:'a4'})
   const col=[30,147,253,369,690,810],widths=[110,97,110,208,99,99]
   let y=0
   const text=(s,x,y,right=false)=>doc.text(String(s).replace(/[^\x20-\x7e\xa0-\xff]/g,' '),x,y,{align:right?'right':'left'})
   function pageHeader(){
    doc.setFillColor('#182d52').rect(0,0,842,72,'F')
    doc.setTextColor('#ffffff').setFontSize(16)
    text('SakuKita   /   '+title,30,28)
    doc.setFontSize(10);text(doc.getNumberOfPages(),810,28,true)
    header.forEach((v,i)=>text(v,col[i],57,i>=4))
    doc.setTextColor('#182d52');y=93
   }
   pageHeader()
   for(const row of values){
    const lines=row.map((value,i)=>doc.splitTextToSize(i>=4?value.toLocaleString('id-ID'):String(value),widths[i]))
    for(let j=0;j<Math.max(...lines.map(l=>l.length));j++){
     if(y>560){doc.addPage();pageHeader()}
     lines.forEach((l,i)=>text(l[j]||'',col[i],y,i>=4));y+=14
    }
    doc.setDrawColor('#dde4ed').line(30,y-6,810,y-6);y+=9
   }
   if(y>515){doc.addPage();pageHeader()}
   doc.setFontSize(12)
   for(const [caption,amount] of totals){text(caption,510,y);text(money(amount),810,y,true);y+=20}
   blob=doc.output('blob')
  }
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob);link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  status.textContent=data.length+' transaksi · '+name
 }catch{status.textContent='Ekspor gagal. Buka kembali aplikasi saat online untuk memperbarui cache.'}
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
