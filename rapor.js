// The card and poster use the same full calendar month, including scheduled entries.
const reportColors=['#a4c1ac','#ffdd83','#ee9a82','#bab1dc','#84bade','#e6adc5','#cfb9a5','#9acfc9']
const monthTitle=m=>new Date(m+'-01T12:00').toLocaleString('id-ID',{month:'long'})
const reportPercent=n=>n.toLocaleString('id-ID',{maximumFractionDigits:1})+'%'
function dailyAverage(total,period){
 const divisor=period===today.slice(0,7)?Number(today.slice(8)):Number(dayOf(period,31))
 return Math.round(total/divisor)
}
function monthlyReport(entries,k=Number(filter===2)){
 const title=k?'Pemasukan':'Pengeluaran'
 const selected=entries.filter(r=>r.kind===k)
 const total=sum(selected,k),other=sum(entries,1-k)
 const last=offset(-1),previous=sum(rows(last),k)
 const days=+dayOf(month,31),dates=new Map(),groups=new Map()
 for(const r of selected){
  const date=r.date.slice(0,10)
  if(!dates.has(date))dates.set(date,{date,value:0,count:0})
  const day=dates.get(date)
  day.value+=r.amount
  day.count++
  groups.set(r.cat,(groups.get(r.cat)||0)+r.amount)
 }
 const peak=[...dates.values()].sort((a,b)=>b.value-a.value||a.date.localeCompare(b.date))[0]
 const peakDay=peak?+peak.date.slice(8)+' '+label(month).split(' ')[0]:'—'
 const ranked=[...groups].sort((a,b)=>b[1]-a[1]).map(([name,value],i)=>({
  name,value,share:100*value/total,color:reportColors[i%reportColors.length],
  icon:(k?['💼','🎁','🏪','🎁','•'][inc.indexOf(name)]:icons[cats.indexOf(name)])||'•'
 }))
 return {title,k,total,average:dailyAverage(total,month),other,selected,previous,last,days,active:dates.size,peak,peakDay,ranked,
  count:filter?selected.length:entries.length,period:month,name:monthTitle(month),year:month.slice(0,4),
  room:'Pribadi',lastName:monthTitle(last),
  change:previous?(total>previous?'+':'')+reportPercent((total-previous)*100/previous):'—'}
}
function statisticsPage(entries,r=monthlyReport(entries)){
 const {k,title,name,year,total,previous,other,ranked,peak}=r
 const subtitle=title.toLowerCase()
 let start=0
 const gradient=ranked.map(g=>{
  const from=start
  start+=g.share
  return g.color+' '+from+'% '+start+'%'
 }).join(',')
 const amount=money(total)
 return tabs(['Semua','Pengeluaran','Pemasukan'],filter,'stats')+`
 <section class="paper reportCard">
  <h1>Rapor <i>${name}.</i></h1>
  <small>${name} ${year} · ${r.count} catatan</small>
  <div class="reportLine reportMain ${amount.length>18||r.change.length>9?'largeMain':''}">
   <div><strong>${title}</strong><div class=reportSum style="--digits:${amount.length}">${amount}</div></div>
   <button onclick="reportComparison()" aria-label="Bandingkan dengan bulan lalu"><b>${r.change} ›</b>
    <small>vs bulan lalu<br>${r.lastName} ${r.last.slice(0,4)}</small></button>
  </div>
  <div class="reportLine reportPair ${Math.max(filter?0:other,r.average)>=1e9?'largePair':''}">
   <div><small>${filter?'Jumlah catatan':'Pemasukan'}</small>${filter?r.count:money(other)}</div>
   <div><small>Rata-rata/hari</small>${money(r.average)}</div>
  </div>
  <div class="reportLine reportPeak"><small>Hari tertinggi · ${r.peakDay}</small>${peak?money(peak.value):'Belum ada data'}</div>
  <div class="reportLine reportActions">
   <button onclick="openMonthlyReport()">Rapor lengkap &nbsp;›</button>
   <button onclick="openMonthlyReport(true)">Ekspor PDF &nbsp;↓</button>
  </div>
 </section>
 <section class=reportGroups>
  <div class=groupTitle><div><h2>Rincian <i>${subtitle}</i></h2>
   ${ranked.length?`<button onclick="reportEntries()">Semua ${ranked.length} kategori &nbsp;›</button>`:'<small>Belum ada '+subtitle+'.</small>'}</div>
   <button ${ranked.length?'':'disabled'} aria-label="Geser atau gunakan panah untuk memilih kategori" class=groupRing style="background:${gradient?'conic-gradient('+gradient+')':'var(--line)'}"></button>
  </div>
  <button id=sliceInfo hidden aria-live=polite></button>
  ${ranked.map((g,i)=>`${i===4?'<details class=moreGroups><summary>Lihat '+(ranked.length-4)+' kategori lainnya</summary>':''}<button class="groupRow ${g.value>=1e9?'largeGroup':''}" onclick="reportEntries(${i})" style="--group:${g.color}">
    <span aria-hidden=true>${categoryArt(g.name,g.icon)}</span><span>${esc(g.name)}</span><small>${reportPercent(g.share)}</small><b>${money(g.value)} ›</b>
    <span class=groupTrack><span style="width:${g.share}%"></span></span>
  </button>`).join('')}${ranked.length>4?'</details>':''}
 </section>
 <section><h2>Perkiraan 3 bulan</h2><h2>${money(previous*3)}</h2><small>Jika ${subtitle} tiap bulan sama dengan bulan lalu.</small>
 ${filter?'':'<hr>Selisih bulan ini · '+money(other-total)}</section>`
}
function reportEntries(index){
 const r=monthlyReport(rows()),group=r.ranked[index]
 pop(group?esc(group.name):r.title,list(group?r.selected.filter(x=>x.cat===group.name):r.selected))
}
function reportComparison(){
 const r=monthlyReport(rows())
 pop('Perbandingan '+r.title.toLowerCase(),`<p>${label(r.last)} · ${money(r.previous)}</p>
 <p>${label(month)} · ${money(r.total)}</p><hr><h3>Selisih ${money(r.total-r.previous)}</h3>
 <small>${r.previous?r.change:'Persentase tidak tersedia karena nilai bulan lalu nol.'} · Kedua bulan dihitung penuh, termasuk transaksi terjadwal.</small>`)
}

// Draw the preview once at print resolution. PDF export uses this exact frame.
function reportPoster(r){
 const canvas=document.createElement('canvas')
 canvas.className='poster'
 canvas.width=1440
 canvas.height=2560
 const ctx=canvas.getContext('2d',{alpha:false})
 ctx.scale(2,2)
 const ink='#261e1a',body='#463c38',paper='#fbf5e9',green='#d3e8d3',gold='#ffe28c'
 const lines=[]
 function panel(x,y,w,h,color,radius=17){
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,radius)
  ctx.fillStyle=color
  ctx.fill()
 }
 function line(text,x,y,size,width,face='Rapor',color=ink,align='left'){
  lines.push(text)
  const font=face==='Rapor'?'Rapor, Georgia, serif':'Arial, sans-serif'
  ctx.font=(face==='bold'?'bold ':'')+size+'px '+font
  ctx.fillStyle=color
  ctx.textAlign=align
  ctx.fillText(text,x,y,width)
 }
 const tag=(t,x,y)=>line(t,x,y,15,490,'bold',body)
 const note=(t,x,y,w=602)=>line(t,x,y,19,w,'sans',body)
 const {title,total,selected,active,days,peak,peakDay,ranked,previous,name,year,k}=r
 const type=title.toLowerCase(),n=selected.length
 panel(0,0,720,1280,paper,0)
 tag('RAPOR SAKUKITA   /   '+r.room.toUpperCase(),40,52)
 line(name,40,126,76,482)
 line(year,40,167,36,140,'Rapor','#ad522b')
 line('Buku saku kamu bulan ini.',40,196,21,460,'sans')
 reportSketch(ctx,'book',607,126)
 panel(32,218,656,158,'#f9ccaf')
 tag(title.toUpperCase(),58,253)
 line(money(total),56,319,63,603)
 line(n+' catatan · '+active+' dari '+days+' hari',58,354,18,255,'sans',body)
 line('Rata-rata/hari · '+money(r.average),661,354,18,330,'bold',body,'right')
 reportSketch(ctx,'wallet',618,253)
 panel(32,390,320,128,green)
 line(previous?r.change:'—',56,447,52,272,'Rapor','#21543d')
 line('vs '+r.lastName+' · Bulan penuh',56,477,17,273,'bold')
 line(previous?'Dari '+money(previous)+' ke '+money(total):'Bulan lalu '+money(0)+' · tanpa persentase',56,499,15,272,'sans',body)
 panel(368,390,320,128,gold)
 line(peakDay.toUpperCase(),390,429,34,270)
 line('Hari tertinggi',390,455,17,270,'sans')
 line(peak?money(peak.value):'Belum ada data',390,487,30,273)
 line('dalam '+(peak?.count||0)+' catatan',390,508,16,270,'sans')
 panel(32,533,656,206,green)
 tag('KATEGORI TERATAS',58,564)
 if(!n)note('Belum ada '+type+' di bulan ini.',58,628)
 ranked.slice(0,3).forEach((g,i)=>{
  const y=596+i*48
  panel(56,y-22,38,38,g.color,19)
  line(g.icon,75,y+4,22,35,'sans',ink,'center')
  line((i+1)+'. '+g.name,106,y,26,302)
  line(money(g.value),663,y,24,238,'Rapor',ink,'right')
  panel(107,y+10,374,6,'#bdd5bf',3)
  panel(107,y+10,374*g.share/100,6,['#d58110','#dbad05','#7365ce'][i],3)
 })
 panel(32,753,656,298,'#e6dbef')
 tag('RINGKASAN CATATAN',58,786)
 reportSketch(ctx,'bot',633,796)
 const share=peak?reportPercent(peak.value/total*100):''
 line(peak?'Satu hari menyumbang '+share:'Belum ada '+type,58,829,32,532)
 line(peak?type+'mu.':'di bulan '+name+'.',58,863,32,602)
 if(peak){
  note('Pada '+peakDay+', '+money(peak.value)+' tercatat dalam '+peak.count+' catatan.',58,902)
  note('Kategori terbesar bulan ini adalah '+ranked[0].name+'.',58,930)
  note('Porsinya '+reportPercent(ranked[0].share)+' dari total '+type+'.',58,958)
 }else{
  note('Tambahkan catatan untuk melihat hari tertinggi,',58,904)
  note('porsi tiap kategori, dan perbandingan antarbulan.',58,932)
 }
 tag('LANGKAH BERIKUTNYA',58,995)
 note(!n?'Mulai dengan mencatat satu transaksi di bulan ini.':k?'Sisihkan sebagian pemasukan untuk target tabunganmu.':'Tinjau biaya terbesar sebelum menyusun budget bulan depan.',58,1025)
 panel(32,1065,656,86,gold)
 tag('PERTANYAAN UNTUKMU',58,1092)
 line(k?'Berapa yang ingin kamu sisihkan untuk ditabung?':'Pengeluaran mana yang memang kamu rencanakan?',58,1127,22,607)
 panel(32,1165,656,70,'#f9b69a')
 line(active>=days*.8?'Konsisten mencatat':n?'Jejak bulan ini':'Mulai dari satu catatan',56,1195,25,604)
 line(active+' dari '+days+' hari di bulan '+name+' punya catatan '+type+'.',56,1221,17,608,'sans')
 line('SAKUKITA   /   '+name.toUpperCase()+' '+year,40,1263,14,600,'bold',body)
 canvas.role='img'
 canvas.setAttribute('aria-label',lines.join(' · '))
 return canvas
}

// Small line illustrations in the margins of the monthly journal.
function reportSketch(c,which,x,y){
 c.save()
 c.translate(x,y)
 c.rotate(which==='book' ? .18 : -.15)
 c.lineWidth=2
 c.lineJoin='round'
 c.lineCap='round'
 function path(d,color,stroke){
  const p=new Path2D(d)
  if(color){c.fillStyle=color;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.stroke(p)}
 }
 if(which==='book'){
  path('M-61 -36 Q-32 -44 0 -33 Q33 -44 61 -36 L61 42 Q23 38 0 47 Q-21 38 -61 42Z','#aa8c64','#735736')
  path('M-57 -40 Q-28 -48 0 -37 Q28 -48 57 -40 L57 37 Q25 31 0 42 Q-23 31 -57 37Z','#fffae9','#cbb18b')
  path('M0 -37V41 M-45 -20H-13 M-45 -10H-24 M-45 0H-16 M-45 10H-25',null,'#cab896')
  path('M13 -42L26 -43V-7L19 -14L13 -7Z','#b093d4')
  path('M34 28 Q31 10 39 -12',null,'#54745d')
  path('M34 21 Q21 18 20 7 Q30 7 34 21 M35 14Q36 2 48 0Q46 12 35 14 M38 -4Q35 -18 45 -21Q49 -13 38 -4','#83a07e')
 }else if(which==='wallet'){
  path('M-20 -12L15 -17L16 10L-19 15Z','#a46737','#7e4725')
  path('M-20 -10H20V17H-20Z','#d3924a','#945322')
  path('M22 -2H10Q4 3 10 8H22Z','#b7763e','#854a23')
  path('M12 3h1',null,'#ffdf8b')
 }else{
  const dark='#644683'
  path('M0 -12V-21M-20 0H-24V8H-20M20 0H24V8H20',null,dark)
  path('M-3 -21a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M-20 -4Q-20 -12 -9 -12H9Q20 -12 20 -4V9Q20 17 9 17H-9Q-20 17 -20 9Z','#d9bcef',dark)
  path('M-14 2Q-14 -5 -7 -5H7Q14 -5 14 2V5Q14 11 7 11H-7Q-14 11 -14 5Z',dark)
  path('M-8 1V4M8 1V4M-3 4Q0 7 3 4',null,'#f5edff')
 }
 c.restore()
}
function downloadMonthlyReport(canvas,r){
 const pdf=new jspdf.jsPDF({unit:'pt',format:[540,960],compress:true})
 pdf.setProperties({title:'Rapor SakuKita · '+r.name+' '+r.year})
 pdf.addImage(canvas.toDataURL('image/jpeg',.96),'JPEG',0,0,540,960)
 pdf.save('SakuKita-Rapor-'+r.period+'-'+r.room+'-'+r.title+'.pdf')
}
async function openMonthlyReport(download=false){
 const r=monthlyReport(rows())
 try{
  await loadExport('pdf')
  if(appLock.locked)return
  await document.fonts.load('32px Rapor').catch(()=>[])
  const canvas=reportPoster(r)
  if(download)return downloadMonthlyReport(canvas,r)
  pop('Rapor lengkap','')
  const saveButton=document.createElement('button')
  saveButton.className='cta'
  saveButton.textContent='Ekspor PDF ↓'
  saveButton.onclick=()=>downloadMonthlyReport(canvas,r)
  d.querySelector('header').lastElementChild.before(saveButton)
  d.append(canvas)
 }catch(error){
  console.error(error)
  feedback('Rapor gagal dibuat. Muat ulang aplikasi dan coba lagi.')
 }
}
// Reuse the displayed report while exploring slices. No database reads on drag.
function bindCategoryRing({ranked}){
 const ring=$('.groupRing'),info=$('#sliceInfo')
 if(!ranked.length)return
 let selected=-1
 function select(i){
  if(i===selected)return
  selected=i
  const g=ranked[i]
  info.hidden=false
  info.textContent=g.name+' · '+reportPercent(g.share)+' · '+money(g.value)+' ›'
  info.style.setProperty('--slice',g.color)
  info.onclick=()=>reportEntries(i)
  ring.style.setProperty('--slice',g.color)
  polish.buzz(6)
 }
 function locate(e){
  const rect=ring.getBoundingClientRect()
  const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
  if(Math.hypot(x,y)<rect.width*.32)return
  let angle=(Math.atan2(x,-y)/(2*Math.PI)+1)%1*100
  const i=ranked.findIndex(g=>(angle-=g.share)<0)
  if(i>=0)select(i)
 }
 ring.onpointerdown=e=>{
  if(e.isPrimary&&e.button===0){ring.setPointerCapture(e.pointerId);locate(e)}
 }
 ring.onpointermove=e=>{if(ring.hasPointerCapture(e.pointerId))locate(e)}
 ring.onclick=e=>{
  if(!e.detail||selected<0)return reportEntries(selected<0?undefined:selected)
  const rect=ring.getBoundingClientRect()
  if(Math.hypot(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2)<rect.width*.32)reportEntries()
 }
 ring.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  select(selected<0?0:(selected+(e.key==='ArrowLeft'?-1:1)+ranked.length)%ranked.length)
 }
}
