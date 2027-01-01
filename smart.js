// Consent is scoped to a Supabase project/user and stays out of financial data.
function scanConsent(key,action){
 if(!key)return false
 try{
  if(action==='clear')localStorage.removeItem(key)
  if(action==='remember')localStorage.setItem(key,String(Date.now()))
  const age=Date.now()-Number(localStorage.getItem(key))
  return age>=0&&age<90*86400000
 }catch{return false}
}
function privacyScan(){
 const key=cloud.scanKey()
 pop('Privasi Smart Scan',`<p>Foto untuk Gemini dikirim lewat Supabase ke Google. OCR lokal tetap di perangkat.</p>
 <p>${scanConsent(key)?'Izin 90 hari aktif di perangkat ini.':'Tidak ada izin tersimpan untuk akun ini.'}</p>
 ${scanConsent(key)?'<button class=wide id=forgetAI>Cabut izin Gemini</button>':''}
 <button class="link wide" onclick="settings()">Kembali</button>`)
 if($('#forgetAI'))$('#forgetAI').onclick=()=>{scanConsent(key,'clear');privacyScan()}
}
function askScan(key,proceed){
 pop('Kirim foto ke Gemini?',`<div class=smart>
 <small>SMART SCAN · PRIVASI</small>
 <p>Google Gemini akan membaca toko, tanggal, barang dan harga dari foto yang dikirim melalui Supabase. Nomor rekening atau nama yang terlihat juga bisa terbaca.</p>
 <p>Foto tidak disimpan di SakuKita. Pemrosesan dapat berlangsung di luar Indonesia dan mengikuti kebijakan penyedia. Hanya catatan yang kamu simpan yang bisa ikut sinkronisasi.</p>
 <label><input type=checkbox id=rememberScan> Ingat selama 90 hari di perangkat ini</label>
 <small>Cabut izin kapan saja lewat Atur → Privasi Smart Scan.</small>
 <button class="wide cta" id=agreeScan>Setuju dan kirim</button>
 <button class=wide id=onlyLocal>Gunakan OCR lokal saja</button>
 <button class="wide link" onclick="scanReceipt()">Batal</button></div>`)
 $('#agreeScan').onclick=()=>{
  if(key!==cloud.scanKey())return scanReceipt()
  if($('#rememberScan').checked)scanConsent(key,'remember')
  proceed(true)
 }
 $('#onlyLocal').onclick=()=>proceed(false)
}
function scanProgress(){
 pop('Membaca struk…',`<div class="smart loadingScan">
 <div class=paperScan aria-hidden=true>SAKUKITA<br>﹍﹍﹍﹍<br>━━━━<br>━━━<br>━━━━━<br>━━<br>﹍﹍﹍﹍</div>
 <h3 id=scanStatus role=status>Menyiapkan foto…</h3>
 <small>Foto → Teks dan harga → Periksa hasil</small>
 <button class=wide onclick="scanReceipt()">Pilih ulang</button>
 <button class="wide link" onclick="edit()">Isi manual</button></div>`)
 return $('#scanStatus')
}
function reviewScan(draft,source,text,retry){
 const items=draft.items||[]
 const opts=list=>list.map(x=>`<option>${esc(x)}</option>`).join('')
 const plain='autocomplete=off spellcheck=false autocorrect=off'
 const rp='type=text inputmode=numeric data-rp '+plain
 pop('Periksa struk',`<form id=reviewScan class=smart>
 <small class=scanSource>${esc(source)}</small>
 ${retry?'<button type=button class=wide id=retryAI>Kirim ulang foto ini ke Gemini</button>':''}
 ${draft.derived?'<p>Total dihitung dari tunai dikurangi kembalian. Cocokkan dengan struk.</p>':''}
 ${!draft.amount?`<label>Total belum terbaca. Isi nominal (Rp)<input id=rsAmount ${rp} required data-min=1 placeholder="Masukkan total struk"></label>`:''}
 <div class=slip>
 <strong id=slipShop></strong><div id=slipDay></div>
 <div id=slipLines></div><div class=row><b>TOTAL</b><b id=slipTotal></b></div></div>
 <label>Toko<input id=rsShop maxlength=100 ${plain} value="${esc(draft.shop||'')}"></label>
 <label>Tanggal<input id=rsDay type=date required value="${draft.date}"></label>
 <small>Jika tanggal tidak terbaca, cek kembali tanggal hari ini.</small>
 <div class=row><label>Jenis<select id=rsKind><option>Pengeluaran</option><option>Pemasukan</option></select></label>${pocketPicker()}</div>
 <label>Kategori utama<select id=rsCat>${opts(cats)}</select></label>
 ${items.length?`<h3>Rincian <i id=rsCount></i></h3>
 <label><input type=checkbox id=rsSeparate> Pisah transaksi per barang</label>
 <small>Harga per baris sudah termasuk jumlah barang. Diskon negatif dibagi proporsional ke baris positif saat dipisah.</small>
 ${items.map((item,i)=>`<div class=rsItem>
 <input type=checkbox checked aria-label="Pilih baris ${i+1}">
 <div><input aria-label="Nama baris ${i+1}" ${plain} maxlength=100 value="${esc(item.name)}">
 <div class=row><small>${esc(item.qty)||'1'} ×</small><b>${item.total<0?'−':''}Rp</b><input aria-label="Harga baris ${i+1}" ${rp} value="${Math.abs(item.total)}"></div>
 <select hidden aria-label="Kategori baris ${i+1}"></select></div></div>`).join('')}
 <p id=rsDiff></p>
 <button class=wide type=button id=rsOnly>Total saja tanpa rincian</button>`:!draft.amount?'':`<label>Total (Rp)<input id=rsAmount ${rp} required data-min=1 value="${draft.amount||''}"></label>`}
 ${text?`<details><summary>Lihat hasil asli</summary><pre>${esc(text)}</pre></details>`:''}
 <label>Catatan tambahan<input id=rsNote maxlength=160 ${plain} placeholder="Opsional"></label>
 <details><summary>Bagi tagihan</summary><label>Jumlah orang<input type=number id=rsPeople value=2 min=1 step=1></label><p id=rsShare></p></details>
 <button type=button class="wide link" onclick="scanReceipt()">Scan ulang</button>
 <div class=rsBottom><div class=row><small>Total dipilih</small><strong id=rsTotal></strong></div>
 <button class="wide cta" id=rsSave></button></div></form>`)
 if(retry){
  const button=$('#retryAI')
  button.onclick=retry
  d.addEventListener('close',()=>{button.onclick=null},{once:true})
 }
 const form=$('#reviewScan'),category=$('#rsCat'),kindField=$('#rsKind')
 const blocks=[...form.querySelectorAll('.rsItem')]
 category.value=draft.category
 function categories(reset){
  if(reset)category.innerHTML=opts(kindField.selectedIndex?inc:cats)
  for(const block of blocks){
   const select=block.querySelector('select')
   select.innerHTML=category.innerHTML
   select.value=category.value
  }
 }
 if(items.length)$('#rsOnly').onclick=()=>{
  if(!confirm('Gunakan total asli dan abaikan perubahan per barang?'))return
  const keep=['#rsShop','#rsDay','#rsKind','#pocket','#rsCat','#rsNote'].map(id=>[id,$(id).value])
  reviewScan({...draft,items:[]},source,text)
  for(const [id,value] of keep){
   $(id).value=value
   $(id).dispatchEvent(new Event('input',{bubbles:true}))
  }
 }
 categories(false)
 function update(){
  const separate=$('#rsSeparate')?.checked
  const chosen=[]
  blocks.forEach((block,i)=>{
   const [check,name,price]=block.querySelectorAll('input')
   const select=block.querySelector('select')
   select.hidden=!separate||items[i].total<0
   name.disabled=price.disabled=select.disabled=!check.checked
   if(check.checked)chosen.push({name:name.value.trim(),qty:items[i].qty,
    amount:rupiahValue(price)*(items[i].total<0?-1:1),cat:select.value})
  })
  const total=items.length?chosen.reduce((n,x)=>n+x.amount,0):rupiahValue($('#rsAmount'))
  const shop=$('#rsShop').value.trim(),day=$('#rsDay').value
  $('#slipShop').textContent=shop||'SAKUKITA'
  $('#slipDay').textContent=day?dateLabel(day):'—'
  $('#slipLines').innerHTML=chosen.slice(0,3).map(x=>`<div class=row><span>${esc(x.name)}</span>${money(x.amount)}</div>`).join('')+(chosen.length>3?'+'+(chosen.length-3)+' lainnya':'')
  $('#slipTotal').textContent=$('#rsTotal').textContent=total?money(total):'—'
  if(items.length){
   $('#rsCount').textContent=chosen.length+' / '+items.length
   $('#rsDiff').textContent=total===draft.amount?'✓ Sesuai total struk':'Total struk '+money(draft.amount)+' · selisih '+money(total-draft.amount)
  }
  const n=+$('#rsPeople').value
  $('#rsShare').textContent=Number.isInteger(n)&&n>0&&total>0?money(Math.floor(total/n))+' per orang'+(total%n?' · '+total%n+' orang pertama tambah Rp 1':''):'Periksa jumlah orang dan total.'
  const positives=chosen.filter(x=>x.amount>0)
  const saveButton=$('#rsSave')
  saveButton.textContent=separate?'Simpan '+positives.length+' transaksi':'Simpan ke Catatan'
  saveButton.disabled=total<=0||total>maxRupiah||chosen.some(x=>!x.name||!x.amount)
  return {separate,chosen,total,shop,day,positives}
 }
 form.oninput=e=>{
  if(e.target===kindField||e.target===category)categories(e.target===kindField)
  update()
 }
 update()
 form.onsubmit=e=>{
  e.preventDefault()
  const {separate,chosen,total,shop,day,positives}=update()
  if($('#rsSave').disabled)return
  const date=day+iso(new Date()).slice(10,16)
  if(!validDate(date))return alert('Periksa tanggal.')
  const pocket=+$('#pocket').value
  if(!pockets().some(p=>p.id===pocket))return alert('Periksa dompet.')
  const note=$('#rsNote').value.trim()
  const row=(amount,cat,detail)=>({amount,cat,space,pocket,date,kind:kindField.selectedIndex,repeat:false,
   note:[shop,note,detail].filter(Boolean).join(' · ')})
  const label=x=>[x.qty&&x.qty+' ×',x.name].filter(Boolean).join(' ')
  let batch
  if(separate){
   // Cumulative allocation keeps the final rupiah exact, even with discounts.
   const gross=positives.reduce((sum,x)=>sum+x.amount,0)
   let cursor=0,allocated=0
   batch=positives.map(x=>{
    cursor+=x.amount
    const next=Math.round(cursor/gross*total)
    const value=row(next-allocated,x.cat,label(x))
    allocated=next
    return value
   })
   if(batch.some(x=>x.amount<=0))return alert('Diskon terlalu besar untuk dipisah. Simpan gabungan.')
  }else batch=[row(total,category.value,chosen.map(x=>label(x)+' '+money(x.amount)).join(', '))]
  if(chosen.length&&total!==draft.amount&&!confirm('Total pilihan berbeda dari struk. Simpan '+money(total)+'?'))return
  const existing=new Set(rows(day.slice(0,7)).map(matchKey))
  if(batch.some(x=>existing.has(matchKey(x)))&&!confirm('Catatan serupa sudah ada. Tetap simpan?'))return
  for(const x of batch)db.rows.push({...x,id:uid()})
  if(!persist())return
  form.onsubmit=null
  month=day.slice(0,7)
  d.close()
  go(1)
 }
}
