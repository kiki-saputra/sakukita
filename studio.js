// Financial summaries stay local unless a user requests a Gemini explanation.
const studio=(()=>{
 const calendar=s=>new Date(s+'T12:00')
 const stamp=d=>iso(d).slice(0,10)
 const current=()=>today.slice(0,7)
 const fixedExpense=/\b(?:sewa|kontrakan|kos|kost|kosan|cicilan|angsuran|kpr|tagihan|langganan|premi|iuran|investasi|sekali bayar)\b/i
 function dailyExpense(r){
  return r.kind===0&&!r.payment&&!r.repeat&&!r.virtual&&!r.occurrence&&
   !fixedExpense.test(r.cat)&&!fixedExpense.test(r.note)
 }
 function forecastLabel(value){
  return value===null?'Data belum cukup':money(value)
 }
 function metrics(){
  const entries=rows()
  const data=entries.filter(r=>r.date.slice(0,10)<=today)
  const income=sum(data,1),spent=sum(data),cap=inherited(db.limits)
  const balance=walletLedger().total
  const unpaid=bills().filter(b=>!b.paid).reduce((n,b)=>n+b.amount,0)
  const day=+today.slice(-2),left=Number(dayOf(month,31))-day
  const future=sum(entries.filter(r=>r.date.slice(0,10)>today))
  const reserve=unpaid+future
  const payday=Number(db.payday)||1
  const now=calendar(today),next=calendar(current()+'-'+dayOf(current(),payday))
  if(next<=now){
   next.setDate(1);next.setMonth(next.getMonth()+1)
   next.setDate(+dayOf(stamp(next).slice(0,7),payday))
  }
  const days=Math.max(1,Math.round((next-now)/86400000))
  const committed=month===current()?plus.beforePayday(stamp(next)):reserve
  const safe=Math.max(0,Math.floor((Math.min(balance,cap?cap-spent:Infinity)-committed)/days))
  // Past payments are already reflected in balance. Reserve future costs once.
  const daily=data.filter(dailyExpense)
  const observed=new Set(daily.map(r=>r.date.slice(0,10))).size
  const forecast=month===current()&&observed>=7
   ?Math.round(balance-reserve-sum(daily)/day*left)
   :null
  const score=income?Math.round(100*Math.max(0,Math.min(1,(income-spent)/(.2*income)))):null
  const dates=new Set((db.goals||[]).filter(g=>g.space===space).flatMap(g=>g.deposits||[]))
  let streak=0
  const cursor=calendar(today)
  if(!dates.has(today))cursor.setDate(cursor.getDate()-1)
  while(dates.has(stamp(cursor))){streak++;cursor.setDate(cursor.getDate()-1)}
  return {income,spent,balance,cap,reserve,committed,score,safe,forecast,observed,streak,payday,days,next:stamp(next)}
 }
 function home(m=metrics()){
  if(db.hide)return '<button class="wide quick" onclick="studio.input()">✦ Catat cepat</button>'
  const live=month===current()
  return `<button class="wide quick" onclick="studio.input()"><span>✦　Catat cepat</span><small>Ketik atau bicara　›</small></button>
  <section class=pulse>
  <div class=row><em>${live?'Aman jajan hari ini':'Arus bersih'}</em><button class=link onclick="studio.story(0)">Wrapped ›</button></div>
  <button class=pulseValue onclick="studio.summary()">${money(live?m.safe:m.income-m.spent)} <span>›</span></button>
  <small>${live?'Estimasi per hari hingga '+dateLabel(m.next):label(month)+' · berdasarkan catatan hingga hari ini'}</small>
  <div class=twins><div><small>${live?'Saldo sekarang':'Pemasukan'}</small><b id=liveBalance>${money(live?m.balance:m.income)}</b></div><div><small>${live?'Prediksi akhir bulan':'Pengeluaran'}</small><b>${live?forecastLabel(m.forecast):money(m.spent)}</b></div></div>
  <button class="wide insight" onclick="studio.summary()">✦　Saku Insight　·　${m.score==null?'Lihat rincian':'Skor '+m.score+'/100'}　›</button>
  </section>`
 }
 function summary(){
  const m=metrics(),live=month===current()
  pop('Saku Insight',`<div class=insights>
  <em>Skor kesehatan · ${label(month)}</em><h1>${m.score==null?'Perlu data pemasukan':m.score+' / 100'}</h1>
  <p>${m.income?'Sisa pemasukan '+reportPercent(100*(m.income-m.spent)/m.income)+'. ':''}Indikator sederhana dari arus bersih. Sisa 20% atau lebih mendapat 100, defisit mendapat 0.</p>
  ${live?`<h3>Jatah harian · ${money(m.safe)}</h3>
  <small>Saldo atau sisa budget yang lebih kecil, dikurangi tagihan belum lunas, utang bertanggal dan pengeluaran terjadwal sebelum gajian (${money(m.committed)}), dibagi ${m.days} hari. Sisa hari ini otomatis terbagi ke hari berikutnya. Hindari mencatat kewajiban yang sama dua kali.</small>
  <label>Tanggal gajian<select id=payday>${Array.from({length:31},(_,i)=>'<option>'+(i+1)+'</option>').join('')}</select></label>
  <h3>Prediksi akhir bulan · ${forecastLabel(m.forecast)}</h3>
  <p>${m.forecast===null?'Belanja harian tercatat pada '+m.observed+' dari minimal 7 hari berbeda bulan ini.':'Saldo dikurangi tagihan belum lunas, pengeluaran terjadwal, dan perkiraan belanja untuk sisa bulan. Rata-rata dihitung per hari kalender sejak awal bulan, tanpa sewa, cicilan, tagihan, atau transaksi berulang. Pemasukan mendatang belum dihitung.'}</p>`:''}
  <h3>${m.streak>=30?'🏆':m.streak>=7?'🌟':'🌱'} ${m.streak} hari menabung</h3>
  <small>Naikkan progres target tabungan tiap hari. Lencana berikutnya di ${m.streak<7?7:m.streak<30?30:(Math.floor(m.streak/30)+1)*30} hari.</small>
  <p id=advice></p><small>Hanya total pemasukan, pengeluaran dan budget periode ini yang dikirim ke Gemini melalui Supabase saat kamu setuju.</small>
  <button id=consult class="wide cta">Setuju & minta saran Gemini</button></div>`)
  if(live){
   $('#payday').value=m.payday
   $('#payday').onchange=e=>{db.payday=+e.target.value;save();summary()}
  }
  $('#consult').onclick=()=>ask({task:'insight',income:m.income,spent:m.spent,cap:m.cap||0},$('#advice'),r=>$('#advice').textContent=r.tip)
 }
 function story(i){
  const data=rows(),r=monthlyReport(data,0),income=sum(data,1)
  const pages=[['Arus bersih',money(income-r.total),money(income)+' masuk · '+money(r.total)+' keluar'],
  ['Kategori terbesar',r.ranked[0]?.name||'Belum ada',r.total?money(r.ranked[0].value)+' · '+reportPercent(r.ranked[0].share)+' dari pengeluaran':'Belum ada pengeluaran'],
  ['Hari paling boros',r.peak?dateLabel(r.peak.date):'Belum ada',r.peak?money(r.peak.value)+' dari '+r.peak.count+' catatan':'Tambahkan catatan untuk melihat ringkasan.'],
  ['Perubahan pengeluaran',money(r.total-r.previous),'Selisih terhadap '+label(offset(-1))]]
  const [title,value,detail]=pages[i]
  pop('Money Wrapped',`<div class="wrapped w${i}"><div class=row>${pages.map((_,n)=>'<i class="'+(n<=i?'lit':'')+'"></i>').join('')}</div><em>SAKUKITA　/　${label(month)}</em>
  <div><b>${title}</b><h1>${esc(value)}</h1>${esc(detail)}</div>
  <div class=row><button ${i?'':'disabled'} onclick="studio.story(${i-1})">‹</button><small>${i+1} / 4</small><button onclick="${i===3?'d.close()':'studio.story('+(i+1)+')'}">${i===3?'Selesai':'Lanjut ›'}</button></div></div>`)
 }

 function heat(data){
  const days=+dayOf(month,31),k=Number(filter===2)
  const values=Array.from({length:days},(_,i)=>sum(data.filter(r=>+r.date.slice(8,10)===i+1),k))
  const max=Math.max(...values,1)
  return `<section><div class=row><h2>Peta harian</h2><button class=link onclick="studio.story(0)">Wrapped ›</button></div>
  <small>${k?'Pemasukan':'Pengeluaran'} · warna paling pekat ${money(Math.max(...values))}</small>
  <div class=heat>${'SSRKJSM'.split('').map(x=>'<small>'+x+'</small>').join('')}${'<i></i>'.repeat((calendar(month+'-01').getDay()+6)%7)}
  ${values.map((v,i)=>`<button class="${v/max>.45?'deep':''}" style="--heat:${v?18+Math.round(82*v/max):0}%" aria-label="${i+1}, ${money(v)}" onclick="studio.day(${i+1},${k})">${i+1}</button>`).join('')}</div></section>`
 }
 function day(n,k){
  const date=month+'-'+dayOf(month,n)
  filters={from:date,until:date,flowKind:String(k)};page=1;render();scrollTo(0,0)
 }
 function ring(e){
  const rect=e.currentTarget.getBoundingClientRect()
  const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
  if(!e.detail||Math.hypot(x,y)<rect.width*.32)return reportEntries()
  let angle=(Math.atan2(x,-y)/(2*Math.PI)+1)%1*100
  const i=monthlyReport(rows()).ranked.findIndex(g=>(angle-=g.share)<=0)
  reportEntries(i<0?undefined:i)
 }
 async function ask(body,status,done){
  if(!cloud.canScan()){status.textContent='Masuk ke Cloud dan hubungkan internet untuk memakai Gemini.';return}
  const key=cloud.scanKey(),control=new AbortController()
  const timeout=setTimeout(()=>control.abort(),35000)
  const cancel=()=>{if(!d.open||!status.isConnected)control.abort()}
  d.addEventListener('close',cancel,{once:true})
  status.textContent='Menunggu Gemini…'
  const button=body.task==='input'?$('#aiDraft'):$('#consult')
  if(button)button.disabled=true
  try{
   const reply=await Promise.race([cloud.scan(body,control.signal),new Promise((_,reject)=>{
    control.signal.addEventListener('abort',()=>reject(Error('TIMEOUT')),{once:true})
   })])
   if(status.isConnected&&d.open&&!appLock.locked&&key===cloud.scanKey()&&!control.signal.aborted)done(reply)
  }catch(error){
   status.textContent=body.task==='question'&&error.message==='PROVIDER'?'Gemini sedang bermasalah. Coba kirim lagi sebentar lagi.':
    body.task==='question'&&error.message==='TIMEOUT'?'Waktu tunggu habis. Coba kirim lagi.':
    ['IMAGE','REQUEST'].includes(error.message)?'Fungsi Gemini perlu diperbarui di Supabase.':scanProblem(error)
  }finally{clearTimeout(timeout);d.removeEventListener('close',cancel);if(button)button.disabled=false}
 }
 function parse(text){
  const matches=[...text.matchAll(/(\d[\d.,]*)\s*(ribu|rb|k|juta|jt)?\b/gi)]
  let start=0
  return matches.map(m=>{
   const note=text.slice(start,m.index).replace(/^(?:\s|,|dan\b|sama\b|tadi\b|beli\b)+|rp\s*$/gi,'').trim()
   start=m.index+m[0].length
   const amount=Math.round(Number(m[1].replace(/\.(?=\d{3}\b)/g,'').replace(',','.'))*(m[2]?/^j/i.test(m[2])?1e6:1000:1))
   const kind=Number(/gaji|bonus|pemasukan|terima/i.test(note))
   const cat=kind?(/bonus/i.test(note)?'Bonus':/gaji/i.test(note)?'Gaji':'Lainnya'):
    [/bensin|pertama[xk]/i,/makan|kopi|jajan|bakso/i,/parkir/i,/ojek|grab|gojek/i,/pulsa/i,/mart/i].map((r,i)=>r.test(note)?['Bensin','Kafe & Resto','Parkir','Transport','Pulsa','Minimarket'][i]:'').find(Boolean)||'Lainnya'
   return {note,amount,kind,cat}
  })
 }
 function input(){
  pop('Catat cepat',`<label>Ceritakan transaksi hari ini<textarea id=phrase maxlength=600 placeholder="Bensin 35rb sama makan 20rb"></textarea></label>
  <button class=wide id=voice>◉　Dikte bahasa Indonesia</button>
  <small>Gunakan nama lalu nominal. Dikte bisa diproses oleh layanan suara perangkat.</small>
  <button class="wide cta" id=localDraft>Periksa di perangkat</button>
  <small>Jika setuju, teks di atas dikirim ke Google Gemini melalui Supabase. Hindari data pribadi.</small>
  <p id=feedback aria-live=polite></p><button class=wide id=aiDraft>Setuju & baca dengan Gemini</button>`)
  const text=$('#phrase'),status=$('#feedback'),voice=$('#voice')
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
  voice.onclick=()=>{
   if(!Speech){status.textContent='Dikte tidak tersedia. Coba mikrofon di keyboard.';return}
   const mic=new Speech()
   mic.lang='id-ID'
   voice.disabled=true;status.textContent='Mendengarkan…'
   const stop=()=>mic.abort()
   d.addEventListener('close',stop,{once:true})
   document.addEventListener('visibilitychange',stop,{once:true})
   mic.onresult=e=>{if(text.isConnected&&d.open&&!appLock.locked){text.value=e.results[0][0].transcript.slice(0,600);status.textContent='Periksa hasil dikte.'}}
   mic.onerror=()=>status.textContent='Dikte terhenti. Cek izin mikrofon atau ketik transaksi.'
   mic.onend=()=>{voice.disabled=false;d.removeEventListener('close',stop);document.removeEventListener('visibilitychange',stop)}
   try{mic.start()}catch{mic.onerror();mic.onend()}
  }
  $('#localDraft').onclick=()=>review(parse(text.value),status)
  $('#aiDraft').onclick=()=>{
   if(!text.value.trim())return text.focus()
   ask({task:'input',text:text.value},status,r=>review(r.entries,status))
  }
 }
 function review(entries,status){
  if(!Array.isArray(entries)||!entries.length||entries.length>20||entries.some(x=>!x||typeof x.note!=='string'||!positive(x.amount)||x.amount>maxRupiah||!spaceOK(x.kind))){
   status.textContent='Isi 1–20 transaksi dengan nominal rupiah yang jelas.';return
  }
  pop('Periksa transaksi',`<form id=quickForm><label>Tanggal<input type=date required value="${today}"></label>${pocketPicker()}
  ${entries.map(x=>`<section><label>Catatan<input required maxlength=120 value="${esc(x.note.slice(0,120))}"></label>
  <label>Nominal (Rp)<input type=number required min=1 max="${maxRupiah}" value="${x.amount}"></label>
  <div class=row><label>Jenis<select><option>Pengeluaran</option><option>Pemasukan</option></select></label><label>Kategori<select></select></label></div>
  <button class=link type=button>Hapus dari draf</button></section>`).join('')}
  <button class="wide cta">Simpan transaksi</button></form>`)
  const form=$('#quickForm')
  form.querySelectorAll('section').forEach((s,i)=>{
   const [type,cat]=s.querySelectorAll('select')
   type.selectedIndex=entries[i].kind
   type.onchange=()=>{cat.innerHTML=(type.selectedIndex?inc:cats).map(c=>'<option>'+c+'</option>').join('')}
   type.onchange()
   if((type.selectedIndex?inc:cats).includes(entries[i].cat))cat.value=entries[i].cat
   s.querySelector('button').onclick=()=>{s.remove();if(!form.querySelector('section'))input()}
  })
  form.onsubmit=e=>{
   e.preventDefault()
   const date=form.querySelector('input').value+'T'+iso(new Date()).slice(11,16)
   if(!validDate(date))return
   const batch=[...form.querySelectorAll('section')].map(s=>{
    const [name,amt,type,cat]=s.querySelectorAll('input,select')
    return {date,space,pocket:+$('#pocket').value,note:name.value.trim(),amount:+amt.value,kind:type.selectedIndex,cat:cat.value}
   })
   const seen=new Set(db.rows.map(matchKey))
   let dup=false
   for(const r of batch){const key=matchKey(r);if(seen.has(key))dup=true;seen.add(key)}
   if(dup&&!confirm('Ada transaksi serupa. Tetap simpan?'))return
   for(const r of batch)db.rows.push({...r,id:uid()})
   if(persist()){d.close();month=date.slice(0,7);go(1)}
  }
 }
 return {dailyExpense,ask,home,summary,story,heat,day,ring,input,metrics}
})()
