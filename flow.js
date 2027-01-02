const flowState={kind:0,mode:0,period:'',index:null}
const flowNames=['Pengeluaran','Pemasukan','Arus bersih']
function cashTrend(){
 return `<section id=flow aria-label="Arus kas">
 <div class=flowHead><div><h2>Arus kas</h2><small id=flowDesc></small></div>
 <select id=flowType aria-label="Jenis arus kas">${flowNames.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select></div>
 <div class=flowTabs>${['Bulan ini','Harian','Mingguan','Bulanan'].map(n=>`<button>${n}</button>`).join('')}</div>
 <div id=flowChart role=slider tabindex=0 aria-label="Jelajahi arus kas" aria-valuemin="1"></div>
 <small id=flowHelp>Ketuk atau geser grafik untuk melihat rincian</small>
 <div class=flowDates><button aria-label="Periode sebelumnya">‹</button><strong></strong><button aria-label="Periode berikutnya">›</button></div>
 <button id=flowRecord><span><span id=flowKey></span><span id=flowLink></span></span>
 <strong></strong><small id=flowCompare></small></button>
 </section>`
}
function flowPoints(period,mode,kind){
 const end=+dayOf(period,31)
 const last=period===today.slice(0,7)?Number(today.slice(-2)):end
 const day=i=>period+'-'+String(i).padStart(2,'0')
 const items=rows(period).filter(r=>kind===2||kind===r.kind)
 const points=[]
 let amount=0,count=0
 for(let i=1;i<=last;i++){
  const date=day(i)
  if(mode===1||mode===2&&(i-1)%7===0){amount=0;count=0}
  for(const r of items){
   if(!r.date.startsWith(date))continue
   amount+=kind===2&&!r.kind?-r.amount:r.amount
   count++
  }
  if(mode===2&&i%7&&i<last)continue
  const first=mode===0?1:mode===1?i:i-(i-1)%7
  const full=new Date(date+'T12:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})
  points.push({amount,count,from:day(first),until:date,tick:mode===2?'M'+(points.length+1):i,
   title:mode===2&&first!==i?first+'–'+full:full})
 }
 return points
}
function flowSeries(mode,kind){
 if(mode!==3){
  const points=flowPoints(month,mode,kind)
  const prior=flowPoints(offset(-1),mode,kind).slice(0,points.length)
  return {points,prior,comparison:label(offset(-1))}
 }
 const months=Array.from({length:7},(_,i)=>{
  const period=offset(i-6)
  const p=flowPoints(period,0,kind).at(-1)
  return {...p,tick:label(period).split(' ')[0],title:monthTitle(period)+' '+period.slice(0,4)}
 })
 return {points:months.slice(1),prior:months.slice(0,-1),comparison:'bulan sebelumnya'}
}
function flowShort(n){
 const units=['','rb','jt','M','T']
 const i=Math.min(4,Math.floor(Math.log10(Math.max(1,Math.abs(n)))/3))
 return (n<0?'−':'')+(Math.abs(n)/1000**i).toLocaleString('id-ID',{maximumFractionDigits:2})+units[i]
}
function mountFlow(){
 const state=flowState,chart=$('#flowChart'),picker=$('#flowType')
 const tabs=[...document.querySelectorAll('.flowTabs button')]
 const [back,next]=document.querySelectorAll('.flowDates button')
 const record=$('#flowRecord')
 let points,prior,comparison,x,y,drag
 if(state.period!==month){state.period=month;state.index=null}
 picker.value=state.kind
 picker.onchange=()=>{state.kind=+picker.value;draw()}
 tabs.forEach((button,i)=>button.onclick=()=>{
  if(state.mode===i)return
  state.mode=i;state.index=null;draw()
 })
 function draw(){
  const {mode,kind}=state
  ;({points,prior,comparison}=flowSeries(mode,kind))
  $('#flow').dataset.kind=kind
  $('#flowDesc').textContent=['Akumulasi per hari','Total per hari','Total per 7 hari','6 bulan terakhir'][mode]
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
  const amounts=[...points,...prior].map(p=>p.amount)
  const extent=Math.max(1,...amounts.map(Math.abs))
  const base=10**Math.floor(Math.log10(extent))
  const step=Math.max(1,Math.ceil(extent/base*2)*base/4)
  const top=Math.max(0,Math.ceil(Math.max(...amounts)/step))*step
  const low=Math.min(0,Math.floor(Math.min(...amounts)/step))*step
  const high=top===low?1:top
  const gap=points.length>1?270/(points.length-1):0
  x=i=>points.length===1?183:49+i*gap
  y=n=>38+108*(high-n)/(high-low)
  const ticks=[high,...(low<0&&high>0?[0]:Number.isInteger((high+low)/2)?[(high+low)/2]:[]),low]
  // Keep each segment inside its two values so smoothing never invents a peak.
  const curve=data=>data.map((p,i)=>{
   if(!i)return 'M'+x(i)+' '+y(p.amount)
   const mid=(x(i-1)+x(i))/2
   return 'C'+mid+' '+y(data[i-1].amount)+' '+mid+' '+y(p.amount)+' '+x(i)+' '+y(p.amount)
  }).join(' ')
  const line=(data,cls)=>`<g class="${cls}"><path class=series d="${curve(data)}"/>
  ${data.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.amount)}" r="${cls==='previous'?1.5:2.6}"/>`).join('')}</g>`
  const stepX=Math.max(1,Math.ceil((points.length-1)/5))
  chart.setAttribute('aria-valuemax',points.length)
  chart.innerHTML=`<svg viewBox="0 0 330 175" aria-hidden="true">
   <defs><linearGradient id=flowFade x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".18"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>
   ${ticks.map(n=>`<path class=guide d="M49 ${y(n)}H319"/><text text-anchor=end x="43" y="${y(n)+4}">${flowShort(n)}</text>`).join('')}
   <path fill="url(#flowFade)" d="${curve(points)} L${x(points.length-1)} ${y(0)} H${x(0)} Z"/>
   ${line(prior,'previous')}${line(points,'actual')}
   ${points.map((p,i)=>i===points.length-1||i%stepX===0&&points.length-1-i>=stepX?`<text text-anchor=middle x="${x(i)}" y="168">${p.tick}</text>`:'').join('')}
   <g id=flowMarker></g></svg>`
  select(state.index??points.length-1)
 }
 function select(index){
  const i=state.index=Math.min(points.length-1,Math.max(0,index))
  const p=points[i],cx=x(i),cy=y(p.amount)
  const tx=Math.max(58,Math.min(273,cx)),ty=cy-33
  $('#flowMarker').innerHTML=`<path d="M${cx} ${cy}V146" stroke="currentColor" stroke-dasharray="3 4"/>
  <circle cx="${cx}" cy="${cy}" r="5.5" fill="currentColor" stroke="var(--card)" stroke-width="2"/>
  <rect x="${tx-54}" y="${ty}" width="108" height="24" rx="7" fill="var(--bg)" stroke="currentColor"/>
  <text x="${tx}" y="${ty+16}" text-anchor="middle">${p.amount<0?'−':''}Rp ${flowShort(Math.abs(p.amount))}</text>`
  chart.setAttribute('aria-valuenow',i+1)
  chart.setAttribute('aria-valuetext',p.title+', '+money(p.amount))
  $('.flowDates strong').textContent=p.title
  back.disabled=!i;next.disabled=i===points.length-1
  $('#flowKey').textContent=flowNames[state.kind]
  $('#flowLink').textContent=p.count?'Lihat catatan · '+p.count:'Belum ada catatan'
  record.disabled=!p.count
  $('#flowRecord strong').textContent=money(p.amount)
  $('#flowCompare').textContent=prior[i]?'┄ '+comparison+' · '+money(prior[i].amount):'Tidak ada tanggal pembanding'
 }
 back.onclick=()=>select(state.index-1)
 next.onclick=()=>select(state.index+1)
 chart.onkeydown=e=>{
  const keys={ArrowLeft:state.index-1,ArrowRight:state.index+1,Home:0,End:points.length-1}
  if(Object.hasOwn(keys,e.key)){e.preventDefault();select(keys[e.key])}
 }
 function locate(e){
  const rect=chart.querySelector('svg').getBoundingClientRect()
  const previous=state.index
  select(Math.round(((e.clientX-rect.left)*330/rect.width-49)/270*(points.length-1)))
  if(previous!==state.index)polish.buzz(7)
 }
 chart.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  drag=e.pointerId;chart.setPointerCapture(drag);locate(e)
 }
 chart.onpointermove=e=>{if(e.pointerId===drag)locate(e)}
 chart.onlostpointercapture=()=>{drag=null}
 record.onclick=()=>{
  const {from,until}=points[state.index]
  filters={from,until,flowKind:state.kind===2?'':String(state.kind)}
  page=1;render();scrollTo(0,0)
 }
 draw()
}
