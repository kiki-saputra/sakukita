// Calculations use the active space. Scenarios never post transactions.
const plus=(()=>{
 const live=()=>month===today.slice(0,7)
 const loans=()=>(db.loans||[]).filter(l=>l.space===space&&remaining(l)>0)
 const total=(list,fn)=>list.reduce((s,x)=>s+fn(x),0)
 const menu=[
 ['Tanya Saku','Ngobrol soal uang','chat()'],['Mampu beli?','Hitung sisa setelah belanja','buy()'],
 ['Wishlist','Target tabungan','wish()'],['Kalender finansial','Gaji & jatuh tempo','agenda()'],
 ['Langganan','Cek pola bulanan','subscriptions()'],['Utang & piutang','Cicilan & pelunasan','debt()'],
 ['Tantangan hemat','Hari tanpa belanja','challenge()'],['Saku Wrapped','Bulan & tahun','wrapped()'],
 ['Mesin waktu','Proyeksi 3, 6, atau 12 bulan','future()'],['Bagi tagihan','Hitung bagian per orang','splitBill()']]
 function home(m){
  if(db.hide)return '<button class=link onclick="plus.open()">Jelajah ›</button>'
  const due=loans().filter(l=>l.due&&l.due<=today).length
  return `<div class=plusHome><div class=row><div>
  <small>${live()&&m?m.days+' hari menuju gajian':label(month)}</small></div>
  <button class=pill onclick="plus.open()">Jelajah ›</button></div>
  ${due?`<button class=link onclick="plus.debt()">${due} utang atau piutang jatuh tempo ›</button>`:''}</div>`
 }
 const groups=[
  ['Harian',[0,1,9,3,5]],
  ['Rencana',[2,6,8]],
  ['Laporan',[4,7]]
 ]
 const paths=[
  'M4 4h16v13H9l-5 4z M8 9h8M8 13h5',
  'M4 8h16l-1 13H5z M9 10V6a3 3 0 0 1 6 0v4',
  'M12 21 3 12C-1 5 8 1 12 7c4-6 13-2 9 5z',
  'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18M8 15h3',
  'M20 8a9 9 0 0 0-16 0M4 4v5h5M4 16a9 9 0 0 0 16 0m0 4v-5h-5',
  'M3 8h18l-5-5M21 16H3l5 5',
  'M6 3h12v6a6 6 0 0 1-12 0z M6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v6m-5 0h10',
  'M4 20V10m8 10V4m8 16v-7',
  'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v6l4 2',
  'M5 5h14v14H5zM8 12h8M12 8h.1M12 16h.1'
 ]
 let group=0
 function open(){
  pop('Jelajah Saku',`<div class=explore>
   <small>${space?'Keluarga':'Pribadi'} · ${label(month)}</small>
   <div class="row tabs">${groups.map(([name])=>`<button>${name}</button>`).join('')}</div>
   <div class=toolsGrid></div>
   <button class="wide link" onclick="plus.security()">Privasi & data ›</button></div>`)
  const buttons=[...d.querySelectorAll('.explore .tabs button')]
  function select(i){
   group=i
   buttons.forEach((b,n)=>{
    b.classList.toggle('active',n===i)
    b.setAttribute('aria-pressed',String(n===i))
   })
   $('.toolsGrid').innerHTML=groups[i][1].map(n=>{
    const [name,hint,action]=menu[n]
    return `<button data-tool="${n}" onclick="plus.${action}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg><span>${name}<small>${hint}</small></span>›</button>`
   }).join('')
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(i))
  select(group)
 }
 function show(title,html){
  pop(title,'<button class="link exploreBack" aria-label="Kembali ke Jelajah Saku" onclick="plus.open()">‹ Jelajah</button><div class=plusPanel>'+html+'</div>')
 }
 // In-memory only. General and personal chats never share context.
 let session
 function chat(personal=false){
  const owner=JSON.stringify([cloud.scanKey(),space,month])
  if(session?.owner!==owner)session={owner,general:[],personal:[]}
  const turns=personal?session.personal:session.general
  const m=personal?rows().filter(r=>r.date.slice(0,10)<=today):null
  show('Tanya Saku',`<div class="row tabs">
   <button class="${personal?'':'active'}" id=general>Umum</button>
   <button class="${personal?'active':''}" id=personal>Keuanganku</button></div>
   <div class=row><small>${personal?label(month)+' · '+(space?'Keluarga':'Pribadi'):'Tanpa data catatan'}</small>
   <button class=link id=clearChat>Hapus obrolan</button></div>
   <div id=thread role=log aria-label="Percakapan" tabindex=0></div>
   <textarea rows=2 maxlength=320 id=question aria-label="Pertanyaan" placeholder="Tulis pertanyaanmu…" autocomplete=off></textarea>
   <small>Google Gemini menerima pesan dan maks. 4 tanya jawab terakhir via Supabase${personal?', termasuk periode, tanggal hari ini, total masuk, keluar dan budget':''}. Hindari data pribadi.</small>
   <button class="wide cta" id=consult>Setuju & kirim ↑</button>`)
  $('.exploreBack').insertAdjacentHTML('afterend','<button class=link id=simulate>Simulasi beli ›</button>')
  const thread=$('#thread'),input=$('#question'),send=$('#consult'),clear=$('#clearChat')
  const tabs=[$('#general'),$('#personal')]
  tabs.forEach((button,i)=>button.onclick=()=>{if(!!i!==personal)chat(!!i)})
  $('#simulate').onclick=()=>buy()
  function bubble(text,kind){
   const p=document.createElement('p')
   p.className=kind
   p.textContent=text
   thread.append(p)
   return p
  }
  tabs.forEach((button,i)=>button.setAttribute('aria-pressed',String(!!i===personal)))
  function draw(){
   thread.replaceChildren()
   if(!turns.length){
    bubble(personal?'Mau kita cek anggaran bulan ini?':'Apa yang lagi kamu pikirkan soal uang?','answer')
    const prompts=personal?['Berapa sisa budgetku?', 'Bagaimana cara hemat bulan ini?']:['Mulai dana darurat dari mana?', 'Emas atau deposito?']
    for(const text of prompts){
     const chip=document.createElement('button')
     chip.className='suggestion'
     chip.textContent=text
     chip.onclick=()=>{input.value=text;input.focus()}
     thread.append(chip)
    }
   }
   for(const turn of turns){
    bubble(turn.q,'mine')
    bubble(turn.a,'answer')
   }
   thread.scrollTop=thread.scrollHeight
  }
  draw()
  clear.onclick=()=>{turns.length=0;input.value='';draw()}
  send.onclick=async()=>{
   const q=input.value.trim()
   if(!q)return input.focus()
   if(send.disabled)return
   if(owner!==JSON.stringify([cloud.scanKey(),space,month]))return chat()
   const body={task:'question',text:q,history:turns.slice(-4)}
   if(personal)Object.assign(body,{month,today,income:sum(m,1),spent:sum(m),cap:inherited(db.limits)||0})
   if(!turns.length)thread.replaceChildren()
   const error=thread.querySelector('.chatError')
   if(error?.previousElementSibling?.textContent===q){
    error.previousElementSibling.remove()
    error.remove()
   }
   bubble(q,'mine')
   const answer=bubble('','typing')
   input.value=''
   const controls=[clear,...tabs,$('#simulate')]
   controls.forEach(b=>b.disabled=true)
   let ok=false
   const reveal=()=>{thread.scrollTop=thread.scrollHeight-thread.clientHeight-Math.max(0,answer.offsetHeight-thread.clientHeight)}
   try{
    const pending=studio.ask(body,answer,r=>{
     if(typeof r?.tip!=='string'||!r.tip.trim())throw Error('RESPONSE')
     answer.textContent=r.tip.trim()
     turns.push({q,a:answer.textContent})
     if(turns.length>20)turns.shift()
     ok=true
    })
    reveal()
    await pending
   }finally{
    if(thread.isConnected){
     controls.forEach(b=>b.disabled=false)
     if(!ok&&!input.value)input.value=q
     answer.className=ok?'answer':'chatError'
     if(!ok){
      const retry=document.createElement('button')
      retry.className='link'
      retry.textContent='Gunakan pertanyaan ini'
      retry.onclick=()=>{input.value=q;input.focus()}
      answer.append(retry)
     }
     reveal()
    }
   }
  }
 }
 function current(action){
  if(live())return true
  show('Bulan berjalan',`<p>Simulasi memakai saldo hari ini.</p><button class="wide cta" onclick="month=today.slice(0,7);render();plus.${action}()">Buka bulan ini</button>`)
  return false
 }
 // Include upcoming entries once. A payment row already suppresses its bill.
 function beforePayday(day,entries){
  const date=new Date(day+'T12:00')
  date.setDate(date.getDate()-1)
  return reserveThrough(iso(date).slice(0,10),entries)
 }
 function reserveThrough(until,entries){
  let reserved=total(dueBills(until),b=>b.amount)
  reserved+=total(loans().filter(l=>!l.type&&l.due&&l.due<=until),remaining)
  const cursor=new Date(today.slice(0,7)+'-01T12:00')
  for(let i=0;i<=13;i++){
   const period=iso(cursor).slice(0,7)
   if(period>until.slice(0,7))break
   reserved+=sum((i===0&&entries?entries:rows(period)).filter(r=>r.date.slice(0,10)>today&&r.date.slice(0,10)<=until))
   cursor.setMonth(cursor.getMonth()+1)
  }
  return reserved
 }
 const field=(id,title,value='')=>`<label>${title}<input id="${id}" type=text inputmode=numeric data-rp data-min=0 data-max=999999999999 value="${value}"></label>`
 function buy(){
  if(current('buy'))purchasePlan()
 }
 function future(){
  if(!current('future'))return
  const m=studio.metrics()
  show('Mesin waktu',`<small>Saldo awal ${money(m.balance)}. Ubah estimasi bulanan, termasuk cicilan dan tagihan. Nilai awal dari bulan lalu.</small>
  ${field('earn','Pemasukan per bulan',sum(rows(offset(-1)),1))}${field('cost','Pengeluaran per bulan',sum(rows(offset(-1))))}
  <div id=timeline></div><small>Simulasi arus tetap tanpa bunga atau perubahan harga.</small>`)
  const update=()=>$('#timeline').innerHTML=[3,6,12].map(n=>line(label(offset(n)),money(m.balance+n*(rupiahValue($('#earn'))-rupiahValue($('#cost')))))).join('')
  $('.plusPanel').oninput=update;update()
 }
 const line=(name,value)=>`<div class="row plusLine"><span>${esc(name)}</span><b>${esc(value)}</b></div>`
 function wish(){
  show('Wishlist',goalsPanel()+'<small>Setoran memperbarui progres target tanpa mengubah saldo dompet.</small>')
  for(const g of (db.goals||[]).filter(g=>g.space===space&&g.track==null&&g.saved<g.target)){
   const el=d.querySelector('[onclick="goalEdit('+g.id+')"]')
   if(!el)continue
   const btn=document.createElement('button')
   btn.className='wide';btn.textContent='Setor · kurang '+money(g.target-g.saved)
   el.after(btn)
   btn.onclick=()=>{
    show('Setor ke target',`<form><b>${esc(g.name)}</b>${field('deposit','Setoran (Rp)')}<button class="wide cta">Catat setoran</button></form>`)
    $('dialog form').onsubmit=e=>{
     e.preventDefault()
     const n=rupiahValue($('#deposit'))
     if(!(n>0&&n<=g.target-g.saved))return feedback('Isi antara Rp1 dan '+money(g.target-g.saved))
     g.saved+=n;g.deposits=[...new Set([...(g.deposits||[]),today])]
     save();wish()
    }
   }
  }
 }
 function debt(){show('Pinjaman',loanPanel())}
 function agenda(){
  const entries=[[dayOf(month,db.payday||1),'Gajian','Perkiraan']]
  for(const b of bills())entries.push([dayOf(month,b.day),b.name,b.paid?'Lunas':money(b.amount)])
  for(const l of loans().filter(l=>l.due?.startsWith(month)))entries.push([l.due.slice(-2),(l.type?'Terima · ':'Bayar · ')+l.name,money(remaining(l))])
  for(const r of rows().filter(r=>!r.payment&&(r.virtual||r.repeat||r.occurrence)))entries.push([r.date.slice(8,10),r.note||r.cat,money(r.amount)])
  show('Kalender finansial',`<h3>${label(month)}</h3>`+entries.sort(([a],[b])=>a-b).map(([day,name,v])=>line(day+' · '+name,v)).join('')+'<button class=wide onclick="d.close();go(5);document.querySelector(\'#calendar\')?.scrollIntoView()">Kelola tagihan</button>')
 }
 function subscriptions(){
  const groups=new Map()
  for(let i=0;i<3;i++)for(const r of rows(offset(-i))){
   if(r.kind||r.date.slice(0,10)>today)continue
   const name=(r.receipt?.shop||r.note).trim().toLowerCase()
   if(!name)continue
   const k=name+'|'+r.amount
   if(!groups.has(k))groups.set(k,{name,amount:r.amount,months:new Set()})
   groups.get(k).months.add(i)
  }
  const found=[...groups.values()].filter(x=>x.months.size>=2)
  show('Deteksi langganan','<small>Nama dan harga sama dalam minimal dua dari tiga bulan hingga '+label(month)+'. Cek dulu, bisa juga belanja biasa.</small>'+(found.map(x=>line(x.name+' · '+x.months.size+' bulan',money(x.amount))).join('')||'<p>Belum ada pola berulang.</p>')+'<button class=wide onclick="plus.agenda()">Periksa kalender</button>')
 }
 function challenge(){
  const data=rows().filter(r=>r.date.slice(0,10)<today)
  const start=data.map(r=>+r.date.slice(8,10)).sort((a,b)=>a-b)[0]
  const end=live()?+today.slice(-2)-1:+dayOf(month,31)
  const days=start?end-start+1-new Set(data.filter(r=>!r.kind).map(r=>r.date.slice(0,10))).size:0
  const streak=studio.metrics().streak
  show('Tantangan hemat',`<em>${label(month)}</em><h2>${days} / 7 hari</h2><progress value="${Math.min(days,7)}" max=7></progress><p>${days>=7?'🏆 Target tercapai':'Tantangan tanpa belanja'}</p><small>Hari selesai tanpa pengeluaran sejak catatan pertama bulan ini. Pastikan semua belanja sudah dicatat.</small>
  <h2>${streak} / 7 hari</h2><progress value="${Math.min(streak,7)}" max=7></progress><p>${streak>=7?'🏆 Konsisten menabung':'Setor tiap hari selama seminggu'} · saat ini</p><button class=wide onclick="plus.wish()">Setor ke Wishlist</button>`)
 }
 function wrapped(){
  const year=month.slice(0,4),months=Array.from({length:12},(_,i)=>year+'-'+String(i+1).padStart(2,'0'))
  const data=months.map(m=>rows(m).filter(r=>r.date.slice(0,10)<=today)),all=data.flat(),peak=Math.max(...data.map(a=>sum(a)))
  show('Saku Wrapped',`<button class="wide cta" onclick="studio.story(0)">Cerita ${label(month)} ›</button><section class=annual><em>SAKUKITA / ${year}</em><h2>${money(sum(all,1)-sum(all))}</h2>Arus bersih · ${all.length} catatan
  <div class=bars>${data.map(a=>`<i style="height:${peak?sum(a)/peak*100:0}%"></i>`).join('')}</div><div class=row><small>Jan</small><small>Des</small></div>
  ${line('Masuk',money(sum(all,1)))}${line('Keluar',money(sum(all)))}${peak?line('Terbesar · '+label(months[data.findIndex(a=>sum(a)===peak)]),money(peak)):''}</section><small>Hanya transaksi sampai hari ini.</small>`)
 }
 const fresh=b=>b&&Number.isSafeInteger(b.time)&&b.time<=Date.now()&&Date.now()-b.time<30*86400000
 function archive(before){
  const old=JSON.parse(before),ids=new Set(db.rows.map(r=>r.id)),prior=new Set(old.skips)
  db.bin=(db.bin||[]).filter(fresh)
  db.bin.push({time:Date.now(),space,rows:old.rows.filter(r=>!ids.has(r.id)),refs:(db.skips||[]).filter(k=>!prior.has(k))})
 }
 function restore(index){
  const batch=db.bin[index]
  if(!fresh(batch)||batch.space!==space)return security()
  const next={...db,rows:db.rows.concat(batch.rows),skips:(db.skips||[]).filter(k=>!batch.refs.includes(k)),bin:db.bin.filter(b=>b!==batch)}
  if(!validData(next))return feedback('Periksa dompet dan data terkait sebelum memulihkan.')
  const conflicts=batch.rows.some(r=>db.rows.some(x=>r.payment&&x.payment===r.payment||r.occurrence&&x.occurrence===r.occurrence||x.space===space&&matchKey(x)===matchKey(r)))
  if(conflicts||batch.refs.some(k=>!db.skips?.includes(k)))return feedback('Data sudah berubah atau ada transaksi serupa. Periksa catatan dulu.')
  if(!confirm('Pulihkan seluruh kelompok catatan ini?'))return
  db=next;save();security()
 }
 const copyKey='saku.previous.'+(localStorage.getItem('saku.active')||'local')
 function snapshot(raw){
  if(!raw)return
  try{
   if(localStorage.getItem(copyKey+'.on'))localStorage.setItem(copyKey,JSON.stringify({time:Date.now(),raw}))
  }catch{feedback('Perubahan tersimpan, tetapi backup lokal gagal. Periksa ruang penyimpanan.')}
 }
 function security(){
  const on=localStorage.getItem(copyKey+'.on'),copy=JSON.parse(localStorage.getItem(copyKey)||'null')
  show('Privasi & data',`<button class=wide onclick="plus.cover()">Sembunyikan layar</button>
  <button class=wide onclick="appLock.settings()">PIN & biometrik</button>
  <button class=wide onclick="cloud.menu()">Akun & Sinkronisasi</button>
  <h3>Backup otomatis lokal</h3><small>Satu salinan sebelum perubahan terakhir di perangkat ini. Tidak terenkripsi. Mematikan fitur menghapus salinan.</small>
  <button id=autoCopy class=wide>${on?'Matikan':'Aktifkan'} backup</button>
  ${copy?'<button id=downloadCopy class=wide>Unduh · '+new Date(copy.time).toLocaleString('id-ID')+'</button>':''}
  <h3>Tempat sampah · 30 hari</h3><small>Catatan yang dihapus dapat dipulihkan per kelompok. Entri kedaluwarsa dibersihkan saat menyimpan perubahan.</small>
  ${(db.bin||[]).map((b,i)=>fresh(b)&&b.space===space?`<button class=wide onclick="plus.restore(${i})">Pulihkan · ${new Date(b.time).toLocaleString('id-ID')}<small>${esc(b.rows[0]?.note||'Transaksi berulang')} · ${b.rows.length} catatan tersimpan</small></button>`:'').join('')||'<p>Kosong</p>'}`)
  $('#autoCopy').onclick=()=>{
   if(on){
    if(!confirm('Matikan dan hapus backup lokal?'))return
    localStorage.removeItem(copyKey+'.on');localStorage.removeItem(copyKey)
   }else{localStorage.setItem(copyKey+'.on','1');snapshot(stored)}
   security()
  }
  if(copy)$('#downloadCopy').onclick=()=>backup(JSON.parse(copy.raw),'previous')
 }
 function cover(){
  pop('Mode privasi','<button class="wide cta" onclick="d.close()">Tampilkan kembali</button>')
  d.classList.add('curtain')
  function reveal(){
   if(d.open)return
   d.classList.remove('curtain')
   d.removeEventListener('close',reveal)
  }
  d.addEventListener('close',reveal)
 }
 return {splitBill:()=>split(),open,home,chat,buy,future,wish,agenda,debt,subscriptions,challenge,wrapped,security,cover,archive,restore,snapshot,fresh,reserveThrough,beforePayday}
})()
