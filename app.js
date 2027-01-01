
const $=q=>document.querySelector(q),d=$('dialog'),main=$('main'),money=n=>'Rp '+Math.round(n).toLocaleString('id-ID'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),iso=t=>new Date(t-t.getTimezoneOffset()*60000).toISOString(),today=iso(new Date()).slice(0,10)
let db=JSON.parse(localStorage.sakukitaWebV1||'{"rows":[],"limits":{},"bills":[],"wallet":[0,0],"name":"Teman"}'),space=0,month=today.slice(0,7),page=0,mode=0,filter=0,kind=0,cat=0,term=''
const cats='Rumah|Langganan|Pulsa|Pendidikan|Kafe & Resto|Pesan Antar|Transport|Bensin|Parkir|Belanja|Minimarket|Laundry|Kesehatan|Perawatan Tubuh|Salon|Skincare|Hadiah|Bioskop|Staycation|Game|Anabul|Sedekah|Investasi|Olahraga|Cicilan|Fashion|Elektronik|Keluarga|Lainnya'.split('|'),icons=Array.from('🏠📺📡🎓🍜🛵🚙⛽🅿🛍🏪👔🏥🧴✂🧼🎁🎬🏨🎮🐱💚📈🏋💳👕📱👪••'),inc=['Gaji','Bonus','Usaha','Hadiah','Lainnya']
const key=()=>space+month,save=()=>{localStorage.sakukitaWebV1=JSON.stringify(db);render()},rows=(m=month)=>records(m).sort((a,b)=>b.date.localeCompare(a.date)),sum=(a,k=0)=>a.reduce((n,r)=>n+(r.kind===k?r.amount:0),0),offset=n=>{let t=new Date(month+'-01T12:00');t.setMonth(t.getMonth()+n);return iso(t).slice(0,7)},label=m=>new Date(m+'-01').toLocaleString('id-ID',{month:'short',year:'numeric'}),tabs=(a,v,f)=>'<div class="row tabs">'+a.map((x,i)=>'<button class="'+(v===i?'active':'')+'" onclick="'+f+'('+i+')">'+x+'</button>').join('')+'</div>',pop=(title,html)=>{d.innerHTML='<header><h2>'+title+'</h2><button onclick="d.close()">✕</button></header>'+html;if(!d.open)d.showModal();d.scrollTop=0}
function go(i){filters={};page=i;term='';filter=0;render();scrollTo(0,0)}
function change(i){space=i;go(page)}
function shift(n){month=offset(n);go(page)}
function periodPick(){pop('Pilih bulan','<input type=month value="'+month+'" onchange="if(this.value){month=this.value;d.close();go(page)}"><button class="wide cta" onclick="month=today.slice(0,7);d.close();go(page)">Bulan ini</button>')}
function list(a){return a.map(r=>`<button class=entry onclick="edit(${r.id},0,0,'','${r.virtual||""}')"><span>${esc(r.note||r.cat)}<small>${r.date.slice(0,10)} · ${esc(r.cat)}</small></span>${r.kind?'+':'−'} ${money(r.amount)}</button>`).join('')||'<section class=center><div class=receipt>•‿•</div><p>Belum ada catatan.</p><button class=link onclick="add()">Mulai sekarang →</button></section>'}
function render(){
document.body.classList.toggle('light',!!db.light)
$('#period').innerHTML=`<div style="display:flex;gap:5px;align-items:center"><div style="flex:1">${tabs(['Pribadi','Keluarga'],space,'change')}</div><button onclick="shift(-1)">‹</button><button onclick="periodPick()">${label(month)} ▾</button><button onclick="shift(1)">›</button></div>${space?'<small>Ruang keluarga lokal · hanya di perangkat ini</small>':''}`
$('nav').innerHTML=['Beranda','Catatan','','','Statistik','Budgeting'].map((x,i)=>`<button aria-label="${x|| (i===2?'Tambah':'Suara')}" class="${x?page===i?'on':'':'cta'}" onclick="${x?'go('+i+')':i===2?'add()':'voice()'}"><svg viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round><path d="${['M3 10L12 2 21 10V21H15V14H9V21H3Z','M5 3H19V22L15 19 12 22 9 19 5 22ZM9 8H15M9 12H13','M4 12H20M12 4V20','M9 6A3 3 0 0 1 15 6V12A3 3 0 0 1 9 12ZM5 11A7 7 0 0 0 19 11M12 18V22','M5 20V11M12 20V4M19 20V8','M2 5H22V19H2ZM2 6L12 14 22 6'][i]}"/></svg>${x}</button>`).join('')
let a=rows(),out=sum(a),income=sum(a,1),limit=inherited(db.limits),prev=sum(rows(offset(-1))),days=new Date(+month.slice(0,4),+month.slice(5),0).getDate(),daily=Array.from({length:days},(_,i)=>sum(a.filter(r=>+r.date.slice(8,10)===i+1))),values=mode===3?Array.from({length:6},(_,i)=>sum(rows(offset(i-5)))):mode===2?Array.from({length:5},(_,i)=>daily.slice(i*7,i*7+7).reduce((x,y)=>x+y,0)):mode?daily:daily.map((_,i)=>daily.slice(0,i+1).reduce((x,y)=>x+y,0))
let budget=budgetPanel(a,limit,out)
if(page===0)main.innerHTML=`<br><em>${new Date().toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</em><h1>Halo, <i>${esc(db.name)}.</i></h1><section class=center><em>Sudah keluar · ${label(month)}</em> <button class=link onclick="db.hide=!db.hide;save()">◉</button><div class=big onclick="distribution()">${db.hide?'••••':money(out)} <small>Rincian kategori ⌄</small></div><hr>${budget}</section><div class=row><button class="feature yellow" onclick="edit()">✎<b>Catat cepat</b>Isi manual &nbsp; →</button><button class="feature purple" onclick="split()">▤<b>Split bill</b>Bagi rata &nbsp; →</button></div><section><h2>Arus kas</h2><small>Pengeluaran · ${['akumulasi per hari','per hari','per 7 hari','6 bulan terakhir'][mode]}</small><br>${tabs(['Bulan ini','Harian','Mingguan','Bulanan'],mode,'trend')}${values.some(Boolean)?'<div class=bars>'+values.map(v=>'<div title="'+money(v)+'" style="height:'+100*v/Math.max(...values)+'%"></div>').join('')+'</div><small>Puncak '+money(Math.max(...values))+'</small>':'<p class=center>Belum ada data buat tren.</p>'}</section><em>${month===today.slice(0,7)?'Hari ini':'Bulan pilihan'}</em>${list(month===today.slice(0,7)?a.filter(r=>r.date.startsWith(today)):a)}`
if(page===1)notesPage()
if(page===4)main.innerHTML=tabs(['Semua','Pengeluaran','Pemasukan'],filter,'stats')+`<section class=paper><h1>Rapor ${label(month)}</h1><small>${a.length} catatan</small><hr><div class=center>${filter===2?'Pemasukan':'Pengeluaran'}<div class=big>${money(filter===2?income:out)}</div></div><hr>${filter?'':'Pemasukan '+money(income)+'<br>Selisih '+money(income-out)}</section>${breakdown(filter===2?1:0)}<section><h2>Bulan ini vs bulan lalu</h2>Pengeluaran bulan lalu · ${money(prev)}<p>Perubahan ${money(out-prev)}</p></section><section><h2>Perkiraan 3 bulan</h2><h2>${money(prev*3)}</h2><small>Jika tiap bulan sama dengan bulan lalu.</small></section>`
if(page===5)main.innerHTML=`<h1>Uang <i>kamu.</i></h1><div class=paper><em>Saldo dompet saat ini</em><div class=big>${money(db.wallet[space]+sum(rows(''),1)-sum(rows('')))}</div><button class=cta onclick="wallet()">Atur saldo awal</button></div><section><h2>Budget ${label(month)}</h2>${budget}</section>${goalsPanel()}<section><h2>Kalender tagihan</h2><div class=grid style="grid-template-columns:repeat(7,1fr)">${Array.from('SMTWRJK'.split('').map((_,i)=>['S','S','R','K','J','S','M'][i]),x=>'<small>'+x+'</small>').join('')}${'<span></span>'.repeat((new Date(month+'-01T12:00').getDay()+6)%7)}${daily.map((_,i)=>'<button style="padding:9px 0;font-size:14px" class="'+(bills().some(b=>b.day===i+1)?'yellow':'')+'" onclick="bill('+(i+1)+')">'+(i+1)+'</button>').join('')}</div><small>Ketuk tanggal untuk menambahkan tagihan.</small>${billList()}</section>`
}
function trend(i){mode=i;render()}
function stats(i){filter=i;render()}
function breakdown(k){let m=new Map;for(let r of rows())if(r.kind===k)m.set(r.cat,(m.get(r.cat)||0)+r.amount);return '<section><h2>Rincian '+(k?'pemasukan':'pengeluaran')+'</h2>'+([...m].sort((a,b)=>b[1]-a[1]).map(([c,n])=>esc(c)+' · '+money(n)+'<progress max="'+sum(rows(),k)+'" value="'+n+'"></progress>').join('')||'Belum ada data.')+'</section>'}
function distribution(){pop('Habisnya ke mana?',breakdown(0))}
function number(title,n,fn){pop(title,'<form><input type=number required min=0 value="'+n+'"><button class="cta wide">Simpan</button></form>');$('form').onsubmit=e=>{e.preventDefault();fn(+e.target[0].value);d.close();save()}}
function wallet(){number('Saldo awal',db.wallet[space],v=>db.wallet[space]=v)}
function split(){pop('Bagi tagihan','<label>Total tagihan<input id=total type=number min=1></label><label>Jumlah orang<input id=count type=number value=2 min=1></label><div id=share></div>');d.oninput=()=>{if(!$('#total'))return;let n=+$('#count').value,t=+$('#total').value;$('#share').textContent=n>0&&t>0&&Number.isInteger(n)&&Number.isInteger(t)?money(Math.floor(t/n))+' per orang. '+t%n+' orang pertama tambah Rp 1.':''}}
function add(){pop('Mau catat apa?','<button class="wide feature cta" onclick="edit()">− <b>Pengeluaran</b>Belanja, makan, transport</button><button class="wide feature" onclick="edit(0,1)">＋ <b>Pendapatan</b>Gaji, tips, bonus</button><button class=wide onclick="voice()">Catat lewat suara</button>')}
function choose(i){cat=i;$('#categories').innerHTML=(kind?inc:cats).map((x,j)=>`<button type=button class="${cat===j?'chosen':''}" onclick="choose(${j})"><b style="background:${['#c0dfce','#ffab93','#ffe095','#b9d6ef','#ddc3ef'][j%5]}">${kind?'＋':icons[j]}</b>${x}</button>`).join('')}
function edit(id=0,k=0,amount='',note='',virtual=''){
let r=virtual?records(virtual).find(x=>x.id===id):db.rows.find(x=>x.id===id);kind=r?.kind??k
pop(kind?'Berapa masuk?':'Berapa keluar?',`<form><label>Rupiah<input required type=number min=1 max=999999999999 id=amt style="font:36px Georgia;text-align:center" value="${r?.amount||amount}"></label><div class=row>${[10,25,50,100].map(n=>'<button type=button onclick="$(\'#amt\').value='+n*1000+'">'+n+'rb</button>').join('')}</div><br><label>Tanggal dan jam<input id=when type=datetime-local required value="${r?.date||(month===today.slice(0,7)?today:month+'-01')+iso(new Date()).slice(10,16)}"></label><label>Catatan<input id=note value="${esc(r?.note||note)}"></label>${r?.payment?'<small>Pembayaran tagihan</small>':virtual||r?.occurrence?'<small>Perubahan hanya untuk bulan ini.</small>':repeatBox(r)}<h3>Kategori</h3><div class=grid id=categories></div><br>${id?'<button type=button class=wide onclick="erase('+id+',&quot;'+virtual+'&quot;)">Hapus catatan</button>':''}<footer><button type=button onclick="d.close()">Batal</button><button class=cta>Simpan ✓</button></footer></form>`)
choose(r?(kind?inc:cats).indexOf(r.cat):0)
$('form').onsubmit=e=>{
 e.preventDefault()
 const date=$('#when').value
 if(!validDate(date))return alert('Periksa tanggal dan jam.')
 const value={id:virtual?uid():id||uid(),space,date,amount:+$('#amt').value,note:$('#note').value,kind,cat:(kind?inc:cats)[cat]}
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
 month=date.slice(0,7);d.close();save();if(page===0&&!date.startsWith(today))go(1)
}
}
function voice(){let R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return pop('Suara tidak tersedia','Gunakan input manual.');let rec=new R;rec.lang='id-ID';rec.onresult=e=>heard(e.results[0][0].transcript);rec.onerror=()=>pop('Suara belum dikenali','Cek izin mikrofon atau gunakan input manual.');rec.start()}
function profile(){pop('Profil','<input id=name maxlength=24 value="'+esc(db.name)+'"><button class="cta wide" onclick="rename()">Simpan nama</button>')}
function rename(){db.name=$('#name').value.trim()||'Teman';d.close();save()}
function settings(){pop('Preferensi','<button class=wide onclick="profile()">Nama pengguna</button><button class=wide onclick="db.light=!db.light;save()">Ganti tema terang / gelap</button><button class=wide onclick="csv()">Salin CSV bulan ini</button><button class=wide onclick="backup()">Unduh backup JSON</button><button class=wide onclick="restorePicker()">Pulihkan dari JSON</button><small>Catatan disimpan di perangkat ini. Menghapus data aplikasi juga menghapus catatan.</small>')}
function csv(){pop('CSV bulan ini','<textarea rows=10></textarea><button class="wide cta" onclick="copyCsv(this)">Salin</button>');$('textarea').value='Tanggal,Jenis,Kategori,Nominal,Catatan\n'+rows().map(r=>[r.date,r.kind?'Masuk':'Keluar',r.cat,r.amount,r.note].map(v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n')}
function copyCsv(b){$('textarea').select();b.textContent=document.execCommand('copy')?'Tersalin':'Salin teks secara manual'}
function parseVoice(text){
 const m=text.toLowerCase().match(/\d+(?:[.,]\d+)*(?:\s*(?:ribu|rb|juta|jt)\b)?/)
 const [,digits,unit]=m?m[0].match(/^([\d.,]+)\s*([a-z]*)$/):['','','']
 const number=/^\d{1,3}([.,]\d{3})+$/.test(digits)?digits.replace(/[.,]/g,''):digits.replace(',','.')
 const amount=Math.round(Number(number)*(unit.startsWith('j')?1000000:unit?1000:1))||''
 const rules=[
 ['Gaji',/gaji|salary/i],['Bonus',/bonus/i],['Usaha',/omzet|hasil jual/i],
 ['Parkir',/parkir/i],['Bensin',/bensin|pertalite|pertamax|spbu|bbm/i],
 ['Kafe & Resto',/makan|bakso|nasi|warung|kopi|resto|sarapan|minum|ayam|jajan/i],
 ['Transport',/ojek|grab|gojek|taksi|kereta|angkot/i],['Pulsa',/pulsa|paket data/i],
 ['Minimarket',/alfamart|indomaret/i],['Belanja',/belanja|pasar/i],
 ['Rumah',/listrik|kontrakan|sewa|kos\b/i],['Kesehatan',/obat|dokter|apotek/i],
 ['Pendidikan',/sekolah|kuliah|spp/i],['Langganan',/langganan|netflix/i]]
 const category=rules.find(([,pattern])=>pattern.test(text))?.[0]||'Lainnya'
 const income=+(inc.slice(0,3).includes(category)||/pemasukan|pendapatan|uang masuk|terima uang/i.test(text))
 return {amount,income,category}
}
function heard(text){
 const {amount,income,category}=parseVoice(text)
 edit(0,income,amount,text)
 const options=income?inc:cats
 choose(options.indexOf(options.includes(category)?category:'Lainnya'))
}
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const validMonth=m=>/^\d{4}-(0[1-9]|1[012])$/.test(m)
const validKey=k=>/^[01]/.test(k)&&validMonth(k.slice(1))
const validDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(s)&&!isNaN(Date.parse(s+'Z'))&&new Date(s+'Z').toISOString().slice(0,16)===s
const positive=n=>Number.isSafeInteger(n)&&n>0
const spaceOK=n=>n===0||n===1
const collection=(xs,test)=>Array.isArray(xs)&&xs.every(x=>object(x)&&positive(x.id)&&test(x))&&new Set(xs.map(x=>x.id)).size===xs.length
const limitsOK=x=>object(x)&&Object.entries(x).every(([k,v])=>validKey(k)&&Number.isSafeInteger(v)&&v>=0)
function validData(x){
 return object(x)&&(!("goals" in x)||collection(x.goals,g=>spaceOK(g.space)&&typeof g.name==="string"&&positive(g.target)&&Number.isSafeInteger(g.saved)&&g.saved>=0))&&(!('skips' in x)||Array.isArray(x.skips)&&x.skips.every(validRef))&&typeof x.name==='string'&&['hide','light'].every(k=>!(k in x)||typeof x[k]==='boolean')&&
 Array.isArray(x.wallet)&&x.wallet.length===2&&x.wallet.every(Number.isSafeInteger)&&limitsOK(x.limits)&&(!("categories" in x)||object(x.categories)&&Object.entries(x.categories).every(([c,v])=>cats.includes(c)&&limitsOK(v)))&&
 collection(x.rows,r=>repeatOK(r)&&['payment','occurrence'].every(k=>!(k in r)||validRef(r[k]))&&spaceOK(r.space)&&spaceOK(r.kind)&&positive(r.amount)&&validDate(r.date)&&typeof r.cat==='string'&&typeof r.note==='string')&&
 collection(x.bills,b=>repeatOK(b)&&typeof b.key==='string'&&validKey(b.key)&&positive(b.day)&&b.day<=31&&positive(b.amount)&&typeof b.name==='string')
}
function backup(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'sakukitaWebV1',data:db},null,2)],{type:'application/json'}))
 a.download='SakuKita-'+today+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function restorePicker(){
 pop('Pulihkan data','<p>Pilih backup JSON. Kedua ruang dan semua preferensi akan diganti.</p><input type=file accept=".json,application/json"><p role=alert></p>')
 $('dialog input').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  const msg=$('dialog [role=alert]')
  try{
   const payload=JSON.parse(await file.text())
   const x=payload.format==='sakukitaWebV1'?payload.data:payload
   if(!validData(x))throw Error()
   if(!msg.isConnected||!d.open||!confirm('Ganti semua data Pribadi dan Keluarga dengan '+x.rows.length+' transaksi dan '+x.bills.length+' tagihan dari backup?'))return
   localStorage.setItem('sakukitaWebV1',JSON.stringify(x))
   location.reload()
  }catch{msg.textContent='Backup tidak valid atau penyimpanan penuh. Data lama tetap aman.'}
  finally{e.target.value=''}
 }
}
const uid=()=>{let n=Date.now();while([...db.rows,...db.bills,...(db.goals||[])].some(x=>x.id===n))n++;return n}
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
 if(virtual||r.occurrence)(db.skips??=[]).push(virtual?id+'@'+virtual:r.occurrence)
 if(!virtual)db.rows=db.rows.filter(x=>x.id!==id)
 d.close();save()
}
function bills(){
 return db.bills.filter(b=>b.key===key()||b.repeat&&b.key[0]===String(space)&&b.key<key())
 .filter(b=>!db.skips?.includes(b.id+'@'+month))
 .map(b=>({...b,day:+dayOf(month,b.day),paid:db.rows.some(r=>r.payment===b.id+'@'+month)})).sort((a,b)=>a.day-b.day)
}
function bill(day){
 pop('Tagihan tanggal '+day,'<form><input required placeholder="Nama tagihan"><input required type=number min=1 max=999999999999 placeholder="Jumlah">'+repeatBox()+'<button class="wide cta">Simpan</button></form>')
 $('form').onsubmit=e=>{
  e.preventDefault()
  db.bills.push({day,key:key(),id:uid(),name:e.target[0].value,amount:+e.target[1].value,repeat:$('#repeat').checked})
  d.close();save()
 }
}
function billList(){
 return bills().map(b=>`<hr><b>${b.day} · ${esc(b.name)} ${b.repeat?'↻':''}</b><p>${money(b.amount)}</p>
 <button ${b.paid?'disabled':''} onclick="pay(${b.id})">${b.paid?'✓ Sudah dibayar':'Tandai sudah dibayar'}</button>
 <button class=link onclick="removeBill(${b.id})">Hapus</button>`).join('')
}
function pay(id){
 const b=bills().find(x=>x.id===id)
 if(!b||b.paid||!confirm('Catat pengeluaran '+money(b.amount)+' pada tanggal tagihan?'))return
 db.rows.push({id:uid(),payment:id+'@'+month,kind:0,space,date:month+'-'+dayOf(month,b.day)+'T12:00',amount:b.amount,note:b.name,cat:'Langganan'})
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
 const warning=ratio>=1?'Batas 100% tercapai':ratio>=.8?'Sudah mencapai 80%':''
 return `<div class="meter ${ratio>=1?'over':ratio>=.8?'near':''}">
 <b>${name}</b> · ${Math.floor(ratio*100)}%
 <progress max="${limit}" value="${total}"></progress>
 <small>${money(total)} dari ${money(limit)}</small>
 ${warning?'<strong>⚠ '+warning+'</strong>':''}</div>`
}
function budgetPanel(a,limit,out){
 let html=`<button class="wide entry" onclick="budgetEdit()"><span>Atur budget<small>${limit?'Sisa '+money(limit-out):'Total dan per kategori'}</small></span>›</button>`
 if(limit)html+=meter('Total',out,limit)
 for(const c of cats){
  const max=inherited(db.categories?.[c])
  if(!max)continue
  const spent=sum(a.filter(r=>r.cat===c))
  if(page===5||spent>=max*.8)html+=meter(c,spent,max)
 }
 return html
}
function budgetEdit(){
 pop('Budget '+label(month),`<form><label>Jenis anggaran<select id=category><option value="">Total bulanan</option>${cats.map(c=>'<option>'+c+'</option>').join('')}</select></label>
 <label>Batas rupiah<input type=number id=cap required min=0 max=999999999999></label>
 <small>Berlaku mulai bulan ini sampai ada perubahan berikutnya. Isi 0 untuk menonaktifkan.</small>
 <button class="wide cta">Simpan</button></form>`)
 const sel=$('#category')
 sel.onchange=()=>$('#cap').value=inherited(sel.value?db.categories?.[sel.value]:db.limits)
 sel.onchange()
 $('form').onsubmit=e=>{
  e.preventDefault()
  const table=sel.value?((db.categories??={})[sel.value]??={}):db.limits
  table[key()]=+$('#cap').value
  d.close();save()
 }
}
function goalsPanel(){
 return `<section><h2>Target tabungan</h2>
 <small>Progres dicatat manual dan tidak mengubah saldo dompet.</small>
 ${(db.goals||[]).filter(g=>g.space===space).map(g=>`
 <hr><b>${esc(g.name)}</b> · ${g.saved>=g.target?'Tercapai ✓':Math.floor(g.saved/g.target*100)+'%'}
 <progress max="${g.target}" value="${g.saved}"></progress>
 <small>${money(g.saved)} dari ${money(g.target)}</small>
 <button class=link onclick="goalEdit(${g.id})">Perbarui progres</button>`).join('')}
 <button class="wide cta" onclick="goalEdit()">＋ Tambah target</button></section>`
}
function goalEdit(id){
 const goal=db.goals?.find(g=>g.id===id)
 pop('Target tabungan',`<form>
 <label>Nama target<input required maxlength=80 pattern=".*[^ ].*" value="${esc(goal?.name||'')}"></label>
 <label>Target rupiah<input type=number required min=1 max=999999999999 value="${goal?.target||''}"></label>
 <label>Total terkumpul<input type=number required min=0 max=999999999999 value="${goal?.saved||0}"></label>
 <button class="wide cta">Simpan</button></form>
 ${goal?'<button class=wide id=delGoal>Hapus target</button>':''}`)
 if(goal)$('#delGoal').onclick=()=>{
  if(!confirm('Hapus target beserta progresnya?'))return
  db.goals=db.goals.filter(g=>g.id!==id);d.close();save()
 }
 $('form').onsubmit=e=>{
  e.preventDefault()
  const f=e.target
  const data={id:id||uid(),space,name:f[0].value.trim(),target:+f[1].value,saved:+f[2].value}
  if(goal)Object.assign(goal,data)
  else (db.goals??=[]).push(data)
  d.close();save()
 }
}
let filters={}
function notesPage(){
 const categories=new Set([...cats,...inc,...db.rows.filter(r=>r.space===space).map(r=>r.cat)])
 main.innerHTML=`<h1>Catatan</h1><section id=filters>
 <input id=query aria-label="Cari catatan" placeholder="Cari catatan atau kategori">
 <label>Kategori<select id=categoryFilter><option value="">Semua kategori</option>${[...categories].map(c=>'<option>'+esc(c)+'</option>').join('')}</select></label>
 <div class=row><label>Dari<input id=from type=date min="1000-01-01" max="9999-12-31"></label><label>Sampai<input id=until type=date min="1000-01-01" max="9999-12-31"></label></div>
 <button class=link onclick="go(1)">Reset ke bulan pilihan</button></section>
 <div id=results aria-live=polite></div>`
 for(const input of document.querySelectorAll('#filters input,#filters select')){
  input.value=filters[input.id]||''
  input.oninput=()=>{filters[input.id]=input.value;searchRows()}
 }
 searchRows()
}
function searchRows(){
 const {query='',categoryFilter='',from='',until=''}=filters
 let first=from||month+'-01',last=until||month+'-'+dayOf(month,31)
 if(from&&!until&&from>last)last=from.slice(0,7)+'-'+dayOf(from.slice(0,7),31)
 if(until&&!from&&until<first)first=until.slice(0,7)+'-01'
 const results=$('#results')
 if(first>last||!$('#from').validity.valid||!$('#until').validity.valid){
  results.textContent='Periksa tanggal. Tanggal akhir harus sama atau setelah tanggal awal.'
  return
 }
 const found=[]
 for(let m=first.slice(0,7);m<=last.slice(0,7);){
  found.push(...rows(m).filter(r=>r.date.slice(0,10)>=first&&r.date.slice(0,10)<=last&&
    (!categoryFilter||r.cat===categoryFilter)&&(r.note+' '+r.cat).toLowerCase().includes(query.trim().toLowerCase())))
  if(m===last.slice(0,7))break
  m=+m.slice(5)===12?(+m.slice(0,4)+1)+'-01':m.slice(0,5)+String(+m.slice(5)+1).padStart(2,'0')
 }
 found.sort((a,b)=>b.date.localeCompare(a.date))
 results.innerHTML='<small>'+first+' – '+last+' · '+found.length+' catatan</small>'+(found.length?list(found):'<p>Tidak ada catatan yang cocok.</p>')
}
render()
