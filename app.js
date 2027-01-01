
const $=q=>document.querySelector(q),d=$('dialog'),main=$('main'),money=n=>'Rp '+Math.round(n).toLocaleString('id-ID'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),iso=t=>new Date(t-t.getTimezoneOffset()*60000).toISOString(),today=iso(new Date()).slice(0,10)
let db=JSON.parse(localStorage.sakukitaWebV1||'{"rows":[],"limits":{},"bills":[],"wallet":[0,0],"name":"Teman"}'),space=0,month=today.slice(0,7),page=0,mode=0,filter=0,kind=0,cat=0,term=''
const cats='Rumah|Langganan|Pulsa|Pendidikan|Kafe & Resto|Pesan Antar|Transport|Bensin|Parkir|Belanja|Minimarket|Laundry|Kesehatan|Perawatan Tubuh|Salon|Skincare|Hadiah|Bioskop|Staycation|Game|Anabul|Sedekah|Investasi|Olahraga|Cicilan|Fashion|Elektronik|Keluarga|Lainnya'.split('|'),icons=Array.from('🏠📺📡🎓🍜🛵🚙⛽🅿🛍🏪👔🏥🧴✂🧼🎁🎬🏨🎮🐱💚📈🏋💳👕📱👪••'),inc=['Gaji','Bonus','Usaha','Hadiah','Lainnya']
const key=()=>space+month,save=()=>{localStorage.sakukitaWebV1=JSON.stringify(db);render()},rows=(m=month)=>db.rows.filter(r=>r.space===space&&r.date.startsWith(m)).sort((a,b)=>b.date.localeCompare(a.date)),sum=(a,k=0)=>a.reduce((n,r)=>n+(r.kind===k?r.amount:0),0),offset=n=>{let t=new Date(month+'-01T12:00');t.setMonth(t.getMonth()+n);return iso(t).slice(0,7)},label=m=>new Date(m+'-01').toLocaleString('id-ID',{month:'short',year:'numeric'}),tabs=(a,v,f)=>'<div class="row tabs">'+a.map((x,i)=>'<button class="'+(v===i?'active':'')+'" onclick="'+f+'('+i+')">'+x+'</button>').join('')+'</div>',pop=(title,html)=>{d.innerHTML='<header><h2>'+title+'</h2><button onclick="d.close()">✕</button></header>'+html;if(!d.open)d.showModal();d.scrollTop=0}
function go(i){page=i;term='';filter=0;render();scrollTo(0,0)}
function change(i){space=i;go(page)}
function shift(n){month=offset(n);go(page)}
function periodPick(){pop('Pilih bulan','<input type=month value="'+month+'" onchange="if(this.value){month=this.value;d.close();go(page)}"><button class="wide cta" onclick="month=today.slice(0,7);d.close();go(page)">Bulan ini</button>')}
function list(a){return a.map(r=>`<button class=entry onclick="edit(${r.id})"><span>${esc(r.note||r.cat)}<small>${r.date.slice(0,10)} · ${esc(r.cat)}</small></span>${r.kind?'+':'−'} ${money(r.amount)}</button>`).join('')||'<section class=center><div class=receipt>•‿•</div><p>Belum ada catatan.</p><button class=link onclick="add()">Mulai sekarang →</button></section>'}
function render(){
document.body.classList.toggle('light',!!db.light)
$('#period').innerHTML=`<div style="display:flex;gap:5px;align-items:center"><div style="flex:1">${tabs(['Pribadi','Keluarga'],space,'change')}</div><button onclick="shift(-1)">‹</button><button onclick="periodPick()">${label(month)} ▾</button><button onclick="shift(1)">›</button></div>${space?'<small>Ruang keluarga lokal · hanya di perangkat ini</small>':''}`
$('nav').innerHTML=['Beranda','Catatan','','','Statistik','Budgeting'].map((x,i)=>`<button aria-label="${x|| (i===2?'Tambah':'Suara')}" class="${x?page===i?'on':'':'cta'}" onclick="${x?'go('+i+')':i===2?'add()':'voice()'}"><svg viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round><path d="${['M3 10L12 2 21 10V21H15V14H9V21H3Z','M5 3H19V22L15 19 12 22 9 19 5 22ZM9 8H15M9 12H13','M4 12H20M12 4V20','M9 6A3 3 0 0 1 15 6V12A3 3 0 0 1 9 12ZM5 11A7 7 0 0 0 19 11M12 18V22','M5 20V11M12 20V4M19 20V8','M2 5H22V19H2ZM2 6L12 14 22 6'][i]}"/></svg>${x}</button>`).join('')
let a=rows(),out=sum(a),income=sum(a,1),limit=db.limits[key()]||0,prev=sum(rows(offset(-1))),days=new Date(+month.slice(0,4),+month.slice(5),0).getDate(),daily=Array.from({length:days},(_,i)=>sum(a.filter(r=>+r.date.slice(8,10)===i+1))),values=mode===3?Array.from({length:6},(_,i)=>sum(rows(offset(i-5)))):mode===2?Array.from({length:5},(_,i)=>daily.slice(i*7,i*7+7).reduce((x,y)=>x+y,0)):mode?daily:daily.map((_,i)=>daily.slice(0,i+1).reduce((x,y)=>x+y,0))
let budget=`<button class="wide entry" onclick="budgetEdit()"><span>${limit?'Sisa anggaran':'Atur budget'}<small>${limit?money(limit-out):'Belum diatur'}</small></span>›</button>${limit?'<progress value="'+out+'" max="'+limit+'"></progress>':''}`
if(page===0)main.innerHTML=`<br><em>${new Date().toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</em><h1>Halo, <i>${esc(db.name)}.</i></h1><section class=center><em>Sudah keluar · ${label(month)}</em> <button class=link onclick="db.hide=!db.hide;save()">◉</button><div class=big onclick="distribution()">${db.hide?'••••':money(out)} <small>Rincian kategori ⌄</small></div><hr>${budget}</section><div class=row><button class="feature yellow" onclick="edit()">✎<b>Catat cepat</b>Isi manual &nbsp; →</button><button class="feature purple" onclick="split()">▤<b>Split bill</b>Bagi rata &nbsp; →</button></div><section><h2>Arus kas</h2><small>Pengeluaran · ${['akumulasi per hari','per hari','per 7 hari','6 bulan terakhir'][mode]}</small><br>${tabs(['Bulan ini','Harian','Mingguan','Bulanan'],mode,'trend')}${values.some(Boolean)?'<div class=bars>'+values.map(v=>'<div title="'+money(v)+'" style="height:'+100*v/Math.max(...values)+'%"></div>').join('')+'</div><small>Puncak '+money(Math.max(...values))+'</small>':'<p class=center>Belum ada data buat tren.</p>'}</section><em>${month===today.slice(0,7)?'Hari ini':'Bulan pilihan'}</em>${list(month===today.slice(0,7)?a.filter(r=>r.date.startsWith(today)):a)}`
if(page===1){main.innerHTML='<h1>Catatan</h1><input placeholder="Cari catatan atau kategori" oninput="searchRows(this.value)"><div id=results></div>';searchRows('')}
if(page===4)main.innerHTML=tabs(['Semua','Pengeluaran','Pemasukan'],filter,'stats')+`<section class=paper><h1>Rapor ${label(month)}</h1><small>${a.length} catatan</small><hr><div class=center>${filter===2?'Pemasukan':'Pengeluaran'}<div class=big>${money(filter===2?income:out)}</div></div><hr>${filter?'':'Pemasukan '+money(income)+'<br>Selisih '+money(income-out)}</section>${breakdown(filter===2?1:0)}<section><h2>Bulan ini vs bulan lalu</h2>Pengeluaran bulan lalu · ${money(prev)}<p>Perubahan ${money(out-prev)}</p></section><section><h2>Perkiraan 3 bulan</h2><h2>${money(prev*3)}</h2><small>Jika tiap bulan sama dengan bulan lalu.</small></section>`
if(page===5)main.innerHTML=`<h1>Uang <i>kamu.</i></h1><div class=paper><em>Saldo dompet saat ini</em><div class=big>${money(db.wallet[space]+sum(rows(''),1)-sum(rows('')))}</div><button class=cta onclick="wallet()">Atur saldo awal</button></div><section><h2>Budget ${label(month)}</h2>${budget}</section><section><h2>Kalender tagihan</h2><div class=grid style="grid-template-columns:repeat(7,1fr)">${Array.from('SMTWRJK'.split('').map((_,i)=>['S','S','R','K','J','S','M'][i]),x=>'<small>'+x+'</small>').join('')}${'<span></span>'.repeat((new Date(month+'-01T12:00').getDay()+6)%7)}${daily.map((_,i)=>'<button style="padding:9px 0;font-size:14px" class="'+(bills().some(b=>b.day===i+1)?'yellow':'')+'" onclick="bill('+(i+1)+')">'+(i+1)+'</button>').join('')}</div><small>Ketuk tanggal untuk menambahkan tagihan.</small>${bills().map(b=>'<button class="wide" onclick="removeBill('+b.id+')">'+b.day+' · '+esc(b.name)+' · '+money(b.amount)+' ×</button>').join('')}</section>`
}
function bills(){return db.bills.filter(b=>b.key===key()).sort((a,b)=>a.day-b.day)}
function removeBill(id){if(confirm('Hapus tagihan?')){db.bills=db.bills.filter(b=>b.id!==id);save()}}
function bill(day){pop('Tagihan tanggal '+day,'<form><input required placeholder="Nama tagihan"><input required type=number min=1 placeholder="Jumlah"><button class="wide cta">Simpan</button></form>');$('form').onsubmit=e=>{e.preventDefault();db.bills.push({day,key:key(),id:Date.now(),name:e.target[0].value,amount:+e.target[1].value});d.close();save()}}
function searchRows(q){$('#results').innerHTML=list(rows().filter(r=>(r.note+r.cat).toLowerCase().includes(q.toLowerCase())))}
function trend(i){mode=i;render()}
function stats(i){filter=i;render()}
function breakdown(k){let m=new Map;for(let r of rows())if(r.kind===k)m.set(r.cat,(m.get(r.cat)||0)+r.amount);return '<section><h2>Rincian '+(k?'pemasukan':'pengeluaran')+'</h2>'+([...m].sort((a,b)=>b[1]-a[1]).map(([c,n])=>esc(c)+' · '+money(n)+'<progress max="'+sum(rows(),k)+'" value="'+n+'"></progress>').join('')||'Belum ada data.')+'</section>'}
function distribution(){pop('Habisnya ke mana?',breakdown(0))}
function number(title,n,fn){pop(title,'<form><input type=number required min=0 value="'+n+'"><button class="cta wide">Simpan</button></form>');$('form').onsubmit=e=>{e.preventDefault();fn(+e.target[0].value);d.close();save()}}
function wallet(){number('Saldo awal',db.wallet[space],v=>db.wallet[space]=v)}
function budgetEdit(){number('Anggaran bulanan',db.limits[key()]||0,v=>db.limits[key()]=v)}
function split(){pop('Bagi tagihan','<label>Total tagihan<input id=total type=number min=1></label><label>Jumlah orang<input id=count type=number value=2 min=1></label><div id=share></div>');d.oninput=()=>{if(!$('#total'))return;let n=+$('#count').value,t=+$('#total').value;$('#share').textContent=n>0&&t>0&&Number.isInteger(n)&&Number.isInteger(t)?money(Math.floor(t/n))+' per orang. '+t%n+' orang pertama tambah Rp 1.':''}}
function add(){pop('Mau catat apa?','<button class="wide feature cta" onclick="edit()">− <b>Pengeluaran</b>Belanja, makan, transport</button><button class="wide feature" onclick="edit(0,1)">＋ <b>Pendapatan</b>Gaji, tips, bonus</button><button class=wide onclick="voice()">Catat lewat suara</button>')}
function choose(i){cat=i;$('#categories').innerHTML=(kind?inc:cats).map((x,j)=>`<button type=button class="${cat===j?'chosen':''}" onclick="choose(${j})"><b style="background:${['#c0dfce','#ffab93','#ffe095','#b9d6ef','#ddc3ef'][j%5]}">${kind?'＋':icons[j]}</b>${x}</button>`).join('')}
function edit(id=0,k=0,amount='',note=''){
let r=db.rows.find(x=>x.id===id);kind=r?.kind??k
pop(kind?'Berapa masuk?':'Berapa keluar?',`<form><label>Rupiah<input required type=number min=1 max=999999999999 id=amt style="font:36px Georgia;text-align:center" value="${r?.amount||amount}"></label><div class=row>${[10,25,50,100].map(n=>'<button type=button onclick="$(\'#amt\').value='+n*1000+'">'+n+'rb</button>').join('')}</div><br><label>Tanggal dan jam<input id=when type=datetime-local required value="${r?.date||(month===today.slice(0,7)?today:month+'-01')+iso(new Date()).slice(10,16)}"></label><label>Catatan<input id=note value="${esc(r?.note||note)}"></label><h3>Kategori</h3><div class=grid id=categories></div><br>${id?'<button type=button class=wide onclick="erase('+id+')">Hapus catatan</button>':''}<footer><button type=button onclick="d.close()">Batal</button><button class=cta>Simpan ✓</button></footer></form>`)
choose(r?(kind?inc:cats).indexOf(r.cat):0)
$('form').onsubmit=e=>{e.preventDefault();let date=$('#when').value;db.rows=db.rows.filter(x=>x.id!==id);db.rows.push({id:id||Date.now(),space,date,amount:+$('#amt').value,note:$('#note').value,kind,cat:(kind?inc:cats)[cat]});month=date.slice(0,7);d.close();save();if(page===0&&!date.startsWith(today))go(1)}
}
function erase(id){if(confirm('Hapus catatan?')){db.rows=db.rows.filter(r=>r.id!==id);d.close();save()}}
function voice(){let R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return pop('Suara tidak tersedia','Gunakan input manual.');let rec=new R;rec.lang='id-ID';rec.onresult=e=>heard(e.results[0][0].transcript);rec.onerror=()=>pop('Suara belum dikenali','Cek izin mikrofon atau gunakan input manual.');rec.start()}
function profile(){pop('Profil','<input id=name maxlength=24 value="'+esc(db.name)+'"><button class="cta wide" onclick="rename()">Simpan nama</button>')}
function rename(){db.name=$('#name').value.trim()||'Teman';d.close();save()}
function settings(){pop('Preferensi','<button class=wide onclick="profile()">Nama pengguna</button><button class=wide onclick="db.light=!db.light;save()">Ganti tema terang / gelap</button><button class=wide onclick="csv()">Salin CSV bulan ini</button><button class=wide onclick="backup()">Unduh backup JSON</button><button class=wide onclick="restorePicker()">Pulihkan dari JSON</button><small>Catatan disimpan di perangkat ini. Menghapus data aplikasi juga menghapus catatan.</small>')}
function csv(){pop('CSV bulan ini','<textarea rows=10></textarea><button class="wide cta" onclick="copyCsv(this)">Salin</button>');$('textarea').value='Tanggal,Jenis,Kategori,Nominal,Catatan\n'+rows().map(r=>[r.date,r.kind?'Masuk':'Keluar',r.cat,r.amount,r.note].map(v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n')}
function copyCsv(b){$('textarea').select();b.textContent=document.execCommand('copy')?'Tersalin':'Salin teks secara manual'}
render()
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
 return object(x)&&typeof x.name==='string'&&['hide','light'].every(k=>!(k in x)||typeof x[k]==='boolean')&&
 Array.isArray(x.wallet)&&x.wallet.length===2&&x.wallet.every(Number.isSafeInteger)&&limitsOK(x.limits)&&
 collection(x.rows,r=>spaceOK(r.space)&&spaceOK(r.kind)&&positive(r.amount)&&validDate(r.date)&&typeof r.cat==='string'&&typeof r.note==='string')&&
 collection(x.bills,b=>typeof b.key==='string'&&validKey(b.key)&&positive(b.day)&&b.day<=31&&positive(b.amount)&&typeof b.name==='string')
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
