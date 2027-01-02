let salaryTab=0
const planMax=999999999999
const validAmount=n=>Number.isInteger(n)&&n>=0&&n<=planMax
function validPlans(x){
 return !('plans' in x)||collection(x.plans,p=>spaceOK(p.space)&&typeof p.name==='string'&&validAmount(p.pay)&&
  Array.isArray(p.items)&&p.items.every(i=>object(i)&&cats.includes(i.cat)&&typeof i.name==='string'&&validAmount(i.amount)))
}
function showSalary(i){salaryTab=i;render()}
function salaryScreen(){
 const plans=(db.plans||[]).filter(p=>p.space===space)
 return `<h1>Simulasi <i>gaji.</i></h1>
 <small>Rencana ini tidak mengubah transaksi atau saldo.</small>
 <form id=salary onsubmit="event.preventDefault();storePlan()" oninput="forecast()">
 <label>Skenario<select id=planList onchange="loadPlan(this.value)">
 <option value="">Rencana baru</option>${plans.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
 <label>Gaji bulanan (Rp)<input id=pay type=text inputmode="numeric" data-rp data-min=1 data-max=${planMax} required placeholder="Contoh 4000000" name="sk-pay" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <section id=forecast aria-live=polite>Masukkan gaji untuk melihat pembagian.</section>
 <h2>Rencana pengeluaran</h2>
 <div id=expenses>${expenseField()}</div>
 <button type=button class=wide onclick="addExpense()">＋ Tambah pengeluaran</button>
 <label>Nama skenario<input id=scenarioLabel maxlength=60 placeholder="Misalnya Hemat" name="sk-scenarioLabel" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <button class="cta wide">Simpan skenario</button>
 <button type=button class=wide id=removePlan hidden onclick="removePlan()">Hapus skenario</button>
 <button type=button class=wide onclick="applyPlan()">Terapkan ke budget ${label(month)}</button>
 </form>`
}
function expenseField(i={name:'',amount:'',cat:'Rumah'}){
 return `<div class=expenseField><div class=row>
 <input aria-label="Kebutuhan" placeholder="Misalnya kos" maxlength=70 value="${esc(i.name)}" name="sk-simulation1" autocomplete="off" spellcheck="false" autocorrect="off">
 <button type=button aria-label="Hapus kebutuhan" onclick="this.closest('.expenseField').remove();forecast()">×</button></div>
 <div class=row><select aria-label="Kategori">${cats.map(c=>`<option ${c===i.cat?'selected':''}>${esc(c)}</option>`).join('')}</select>
 <input type=text inputmode="numeric" data-rp data-min=0 data-max=${planMax} aria-label="Biaya" placeholder="Rp" value="${i.amount}" name="sk-simulation2" autocomplete="off" spellcheck="false" autocorrect="off"></div></div>`
}
function addExpense(){
 $('#expenses').insertAdjacentHTML('beforeend',expenseField())
 $('#expenses').lastElementChild.querySelector('input').focus()
}
function loadPlan(id){
 const p=db.plans?.find(p=>p.space===space&&p.id===+id)
 setRupiah($('#pay'),p?.pay??'')
 $('#scenarioLabel').value=p?.name??''
 $('#removePlan').hidden=!p
 $('#expenses').innerHTML=p?p.items.map(expenseField).join(''):expenseField()
 initRupiah($('#expenses'))
 forecast()
}
function forecast(){
 const pay=rupiahValue($('#pay'))
 const items=Array.from(document.querySelectorAll('.expenseField'),el=>({
  name:el.querySelector('input').value.trim(),cat:el.querySelector('select').value,amount:rupiahValue(el.querySelector('[data-rp]'))
 }))
 const total=items.reduce((a,i)=>a+i.amount,0),left=pay-total
 const percent=n=>(100*n/pay).toLocaleString('id-ID',{maximumFractionDigits:1})+'%'
 const result=$('#forecast')
 if(!pay||!validAmount(pay)||!validAmount(total)||items.some(i=>!validAmount(i.amount))){
  result.textContent=!pay?'Isi gaji lebih besar dari Rp0 untuk melihat pembagian.':'Gunakan rupiah bulat hingga Rp999.999.999.999.'
  return
 }
 result.innerHTML=`<div class=row><div class=salaryRing style="--share:${Math.min(100,100*total/pay)}%;--spent:${left<0?'#e47070':'#af93ed'}"></div>
 <div><small>Pengeluaran · ${percent(total)}</small><strong>${money(total)}</strong>
 <small>${left<0?'Melebihi gaji':'Bisa ditabung'} · ${percent(Math.abs(left))}</small><h3>${money(Math.abs(left))}</h3></div></div>
 ${left<0?'<b>⚠ Pengeluaran melebihi gaji. Kurangi biaya dulu.</b>':'<small>Potensi tabungan setahun</small><strong>'+money(left*12)+'</strong>'}`
 return {pay,items,total}
}
function storePlan(){
 const data=forecast(),name=$('#scenarioLabel').value.trim()
 if(!data)return
 if(!name)return feedback('Isi nama skenario dulu.')
 const plans=db.plans??=[]
 const old=plans.find(p=>p.space===space&&p.name.toLowerCase()===name.toLowerCase())
 if(old&&!confirm('Perbarui skenario '+name+'?'))return
 const plan={id:old?.id||Date.now(),space,name,pay:data.pay,items:data.items}
 if(old)Object.assign(old,plan)
 else plans.push(plan)
 if(persist()){render();$('#planList').value=plan.id;loadPlan(plan.id)}
}
function removePlan(){
 const id=+$('#planList').value
 if(id&&confirm('Hapus skenario ini?')){db.plans=db.plans.filter(p=>p.id!==id||p.space!==space);save()}
}
function applyPlan(){
 if(!$('#salary').reportValidity())return
 const data=forecast()
 if(!data||!data.total||data.total>data.pay)return feedback('Isi pengeluaran lebih dari nol dan tidak melebihi gaji.')
 const totals=new Map()
 for(const i of data.items)if(i.amount)totals.set(i.cat,(totals.get(i.cat)||0)+i.amount)
 if(!confirm('Ganti budget '+label(month)+' menjadi '+money(data.total)+'?\n'+
  [...totals].map(([c,n])=>c+' · '+money(n)).join('\n')+
  '\nBatas kategori lainnya dinonaktifkan. Berlaku sampai ada perubahan berikutnya. Simpan skenario terpisah untuk memakainya lagi.'))return
 db.limits[key()]=data.total
 db.categories??={}
 for(const c of cats)if(totals.has(c)||db.categories[c])(db.categories[c]??={})[key()]=totals.get(c)||0
 if(persist())showSalary(0)
}

function purchasePlan(){
 const history=rows(''),balance=walletLedger().total
 const now=new Date(today+'T12:00'),end=new Date(now.getFullYear(),now.getMonth()+1,1,12)
 const days=new Date(end-86400000).getDate()-now.getDate()
 const daily=history.filter(r=>r.date.startsWith(today.slice(0,7))&&studio.dailyExpense(r))
 const enough=new Set(daily.map(r=>r.date.slice(0,10))).size>=7
 const average=sum(daily)/now.getDate()
 const m=month===today.slice(0,7)?studio.metrics():null
 const field=(id,title,value='')=>`<label>${title}<input id="${id}" type=text inputmode="numeric" data-rp data-min=0 data-max=${planMax} placeholder="Rp" value="${value}" name="sk-${id}" autocomplete="off" spellcheck="false" autocorrect="off"></label>`
 pop('Mampu beli nggak?',`<div class=plusPanel><button class=link onclick="plus.open()">‹ Jelajah Saku</button><small>Saldo hari ini · ${money(balance)}. Simulasi saja, saldo tetap.</small>
 <form id=purchase onsubmit="return false">
 ${field('price','Harga barang')}
 <input type=range aria-label="Geser harga" id=slider min=0 max="${Math.min(planMax,Math.max(balance,1000000))}" value=0 step=1000>
 <div id=decision aria-live=polite></div>
 <label>Gajian berikutnya<input id=payday required type=date min="${iso(new Date(now.getTime()+86400000)).slice(0,10)}" max="${iso(new Date(now.getTime()+365*86400000)).slice(0,10)}" value="${m?.next||iso(end).slice(0,10)}"></label>
 ${field('needs','Kebutuhan minimum per hari',enough?Math.ceil(average):'')}
 ${field('reserve','Target uang yang disisihkan')}
 <section id=projection></section>
 <h3>Kalau mengurangi jajan</h3>${field('cut','Hemat per hari',15000)}<p id=savingResult></p>
 <h3>Menabung untuk barang ini</h3>${field('deposit','Setoran per bulan')}<p id=duration></p>
 </form><button class=wide onclick="plus.wish()">Buka Wishlist</button></div>`)
 const endBills=plus.reserveThrough(iso(new Date(end-86400000)).slice(0,10))
 $('#purchase').oninput=e=>{
  if(e?.target.id==='slider')setRupiah($('#price'),$('#slider').value)
  else $('#slider').value=rupiahValue($('#price'))
  if(!$('#purchase').checkValidity()){
   for(const id of ['decision','projection','savingResult','duration'])$('#'+id).textContent='Periksa tanggal dan nominal.'
   return
  }
  const price=rupiahValue($('#price')),cut=rupiahValue($('#cut')),deposit=rupiahValue($('#deposit'))
  const until=$('#payday').value,count=(Date.parse(until)-Date.parse(today))/86400000
  const bills=plus.beforePayday(until),need=rupiahValue($('#needs'))
  const free=Math.min(balance,m?.cap?m.cap-m.spent:Infinity)-price-bills-rupiahValue($('#reserve'))
  $('#decision').innerHTML=`<section><small>Saldo setelah beli · ${money(balance-price)}</small>
  <small>Tagihan, utang dan jadwal sebelum gajian · ${money(bills)}</small>
  <small>Memakai saldo atau sisa budget yang lebih kecil. Cek kewajiban ganda.</small>
  <h3>${free<0?'Kurang':'Uang bebas'} ${money(Math.abs(free))}</h3>
  <strong>${money(Math.max(0,Math.floor(free/count)))}/hari · ${count} hari</strong>
  <small>${free<0?'Dana belum cukup':!need?'Isi kebutuhan minimum harian':free<count*need?'Tunda dulu, sisa di bawah kebutuhan harian':'Cukup sesuai rencana'}</small></section>`
  $('#projection').innerHTML=!enough?'Data belum cukup · perlu 7 hari belanja harian':`<h3>Prediksi saldo akhir bulan</h3>
  <small>Setelah beli dan tagihan, tanpa pemasukan baru. Rata-rata belanja harian · ${money(average)}/hari.</small>
  <p>Prediksi biaya ${days} hari berikutnya termasuk tagihan · ${money(average*days+endBills)}</p>`+
   [['Hemat −20%',.8],['Normal',1],['Boros +20%',1.2]].map(([title,f])=>`<p class=row>${title}<b>${money(balance-price-endBills-average*days*f)}</b></p>`).join('')
  $('#savingResult').textContent=money(cut*7)+' / minggu · '+money(cut*30)+' / 30 hari · '+money(cut*365)+' / tahun'
  const months=Math.ceil(price/deposit)
  $('#duration').textContent=price&&deposit?months+' bulan'+(months<1200?' · '+label(iso(new Date(now.getFullYear(),now.getMonth()+months,1,12)).slice(0,7)):''):'Isi harga dan setoran untuk melihat estimasi.'
 }
 $('#purchase').oninput()
}
