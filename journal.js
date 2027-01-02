const weekNames=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu']
const weekIndex=date=>(new Date(date.slice(0,10)+'T12:00').getDay()+6)%7
function shortRupiah(value){
 const units=['','rb','jt','M','T']
 const unit=Math.min(4,Math.floor(Math.log10(Math.max(1,value))/3))
 const amount=value/1000**unit
 return amount.toLocaleString('id-ID',{maximumFractionDigits:amount<10?1:0})+units[unit]
}
function homePage(a,out,limit){
 const last=offset(-1),prev=sum(rows(last))
 const delta=prev?reportPercent(Math.abs(out-prev)*100/prev):''
 const change=!prev?'Lihat rapor':prev===out?'Tetap':(out>prev?'▲ Naik ':'▼ Turun ')+delta
 const total=db.hide?'••••••':money(out)
 const current=month===today.slice(0,7)
 const days=dayOf(month,31)
 const badge=current?'Hari '+Number(today.slice(-2))+' / '+days:days+' hari penuh'
 const alerts=db.hide?'':budgetPanel(a,limit,out,true)
 const recent=current?a.filter(r=>r.date.startsWith(today)):a
 return `<div class=welcome><em>${new Date().toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</em>
 <h1>Selamat ${['pagi','siang','sore','malam'][[11,15,18,24].findIndex(h=>new Date().getHours()<h)]}, <i>${esc(db.name)}.</i></h1><div id=exploreHome></div></div>
 <section class=overview>
  <div class=overviewTitle><em>Sudah keluar · ${label(month).split(' ')[0]}</em><span>${badge}</span>
   <button class=eye aria-label="${db.hide?'Tampilkan':'Sembunyikan'} nominal" onclick="db.hide=!db.hide;save()">
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>${db.hide?'<path d="M3 3L21 21"/>':''}</svg>
   </button>
  </div>
  <button class="big totalSpent" style="--digits:${total.length}" onclick="distribution()" aria-label="Rincian pengeluaran ${total}">${total} <span>⌄</span></button>
  <button class=noteCount onclick="go(1)">${a.length} catatan <b>›</b></button>
  <div class=overviewTools>
   <button onclick="budgetEdit()">Atur budget<small>${!limit?'Belum diatur':db.hide?'••••':(out>limit?'Lebih ':'Sisa ')+money(Math.abs(limit-out))}</small>
   ${limit&&!db.hide?`<progress class="${out>=limit?'high':out>=limit*.8?'near':''}" value="${out}" max="${limit}"></progress>`:''}</button>
   <button onclick="go(4)"><b>${db.hide?'Lihat rapor':change}</b><small>${!prev?'Statistik bulan ini':'vs '+label(last)}</small></button>
  </div>
  ${limit&&!db.hide&&out>=limit*.8?`<small class=budgetWarning>${out>=limit?'Batas budget tercapai':'Budget sudah terpakai 80% atau lebih'}</small>`:''}
  ${alerts}
 </section>
 ${homeLayout().filter(item=>item.show).map(({id})=>{
  switch(id){
   case 'shortcuts':return ` <div class="row shortcuts">
  <button class=yellow onclick="scanReceipt()">${shortcutArt(false)}<span><b>Scan struk</b>Dari foto</span></button>
  <button class=purple onclick="split()">${shortcutArt(true)}<span><b>Bagi tagihan</b>Bagi rata bareng</span></button>
 </div>`
   case 'insight':return '<div id="studioHome"></div>'
   case 'week':return db.hide?'':weekChart(a)
   case 'plan':return ` <button class="entry wide simulateLink" onclick="plus.buy()"><span>Kalau aku beli…<small>Cek sisa uang sampai gajian</small></span>›</button>`
   case 'flow':return db.hide?'':'<div id="flowSlot"></div>'
   case 'recent':return ` <div class=recentHeading><em>${current?'Hari ini':'Catatan terbaru'}</em><button class=link onclick="go(1)">Lihat semua ›</button></div>
 ${db.hide?'':recent.length?journalDays(recent,false,true):list([])}`
  }
 }).join('')}
 <button class="wide link arrangeHome" onclick="personalizeHome()">Atur Beranda</button>`
}
function shortcutArt(split){
 const receipt='<path d="M7 2H39V43L34 39L29 43L23 39L17 43L12 39L7 43Z" fill="#fff9e9"/><path d="M13 10H32M13 15H27M17 23V25M29 23V25M19 29Q23 34 27 29"/>'
 return `<svg viewBox="0 0 64 64" fill="none" stroke="#453c43" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden=true>
 ${split?`<g transform="translate(26 0) rotate(15) scale(.78)">${receipt}</g><g transform="translate(0 23) rotate(-12) scale(.91)">${receipt}</g><path d="M49 43V57M42 50H56" stroke="#8463ad" stroke-width="4"/>`:
 `<g transform="translate(26 0) rotate(7) scale(.74)">${receipt}</g><rect x="3" y="19" width="45" height="40" rx="12" fill="#fff5dd" stroke="#dfa944" stroke-width="3"/><path d="M11 32H18L21 28H31L34 32H40V49H11Z" fill="#ffdf99"/><circle cx="26" cy="40" r="6" fill="#fff9ef"/>`}
 </svg>`
}
function weekChart(a){
 const amounts=Array(7).fill(0)
 for(const item of a)if(!item.kind)amounts[weekIndex(item.date)]+=item.amount
 const max=Math.max(...amounts)
 return `<section class=weekChart><em>Hari apa paling tinggi?</em>
 ${max?`<div class=weekBars>${amounts.map((n,i)=>`<button ${n?'':'disabled'} class="${n===max?'peakBar':''}" onclick="weekdayDetails(${i})" aria-label="${weekNames[i]} · ${money(n)}">
 <span>${n?shortRupiah(n):'–'}</span><b style="height:${n?Math.max(3,n/max*70):2}px"></b>${weekNames[i].slice(0,3)}</button>`).join('')}</div>`:'<p>Belum ada pengeluaran bulan ini.</p><button class=link onclick="edit()">＋ Catat pengeluaran</button>'}</section>`
}
function weekdayDetails(i){
 const items=rows().filter(r=>!r.kind&&weekIndex(r.date)===i)
 pop('Setiap '+weekNames[i],`<small>${label(month)} · ${items.length} pengeluaran</small><h2>${money(sum(items))}</h2>`+list(items))
}

function journalTools(expanded){
 return `<div class=searchBar>
 <div class=viewSwitch>
  <button aria-label="Daftar harian" aria-pressed="${!filters.grid}" onclick="setJournalView(false)">
   <svg viewBox="0 0 18 18"><path d="M3 4H15M3 9H15M3 14H15"/></svg></button>
  <button aria-label="Kalender catatan" aria-pressed="${!!filters.grid}" onclick="setJournalView(true)">
   <svg viewBox="0 0 18 18"><path d="M2 2H16V16H2ZM2 7H16M2 11H16M7 2V16M11 2V16"/></svg></button>
 </div>
 <label class=findNote><svg viewBox="0 0 18 18"><circle cx="7" cy="7" r="5"/><path d="M11 11L16 16"/></svg>
 <input type=search id=query aria-label="Cari catatan, nominal atau kategori" placeholder="Cari" title="Misalnya makan minggu lalu" inputmode="search" name="sk-query" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <button id=toggleFilters aria-controls=advanced aria-expanded="${expanded}" onclick="togglePanel()">Filter<span id=filterCount></span><span>⌄</span></button>
 <button class=journalMenu aria-label="Opsi catatan" onclick="journalOptions()">•••</button>
 </div>`
}
function setJournalView(grid){
 filters.grid=grid
 notesPage($('#toggleFilters').getAttribute('aria-expanded')==='true')
}
function journalOptions(){
 pop('Opsi catatan',`
 ${filters.grid?'':'<button class=wide onclick="d.close();bulk.start()">Pilih beberapa catatan</button>'}
 <button class=wide onclick="d.close();allMonths()">Semua bulan</button>
 <button class=wide onclick="d.close();go(1)">Kembali ke ${label(month)}</button>
 ${filters.grid?'':`<button class=wide onclick="foldJournal(false)">Ciutkan semua hari</button>
 <button class=wide onclick="foldJournal(true)">Buka semua hari</button>`}
 <button class=wide onclick="exportMenu()">Ekspor laporan</button>`)
}
function foldJournal(open){
 d.close()
 for(const day of document.querySelectorAll('#results details'))day.open=open
}
function journalDays(items,grid,limitDays=false){
 const groups=new Map()
 for(const item of items){
  const date=item.date.slice(0,10)
  if(!groups.has(date))groups.set(date,[])
  groups.get(date).push(item)
 }
 if(grid)return journalCalendar(groups)
 const wallets=new Map(pockets().map(w=>[w.id,w.name]))
 const days=[...groups]
 return (limitDays?days.slice(0,1):days).map(([date,records])=>{
  const net=sum(records,1)-sum(records)
  const counts=new Map()
  const keys=records.map(matchKey)
  for(const k of keys)counts.set(k,(counts.get(k)||0)+1)
  return `<details open class=daySheet style="--estimated:${100+records.length*72}px" id="day-${date}">
  <summary>
   <span class=dateBadge><span>${label(date.slice(0,7)).split(' ')[0]}</span>${date.slice(8)}</span>
   <span class=dayName>${weekNames[weekIndex(date)]}<small>${date.slice(0,4)}</small></span>
   <span class="dayTotal ${net>0?'positive':''}">${net<0?'−':net>0?'+':''}${money(Math.abs(net))}<small>${records.length} catatan <span>⌄</span></small></span>
  </summary>
  ${records.map((r,i)=>journalItem(r,counts.get(keys[i])>1,wallets)).join('')}
  </details>`
 }).join('')
}
function journalItem(r,similar,wallets){
 const index=(r.kind?inc:cats).indexOf(r.cat)
 const icon=(r.kind?['💼','🎁','🏪','🎁','＋']:icons)[index]||'•'
 const color=r.kind?'#a6d4b6':reportColors[Math.max(index,0)%reportColors.length]
 return `<button class=noteItem data-record="${r.id}@${r.virtual||''}" onclick="transactionDetail(${r.id},'${r.virtual||''}')">
  <span aria-hidden=true class=noteIcon style="background:${color}">${categoryArt(r.cat,icon)}</span>
  <span><span class=txTitle>${esc(transactionTitle(r))}</span><small>${esc(r.cat)} · ${r.date.slice(11,16)} · ${esc(wallets.get(r.pocket??0)??"Tunai")}</small>
   ${similar?'<small class=similar>Periksa · catatan serupa</small>':''}</span>
  <b class="${r.kind?'positive':''}">${r.kind?'+':'−'}${money(r.amount)}</b>
 </button>`
}
function journalCalendar(groups){
 const months=new Set([...groups.keys()].map(s=>s.slice(0,7)))
 return [...months].map(m=>{
  let cells='<span></span>'.repeat(weekIndex(m+'-01'))
  const days=Number(dayOf(m,31))
  for(let i=1;i<=days;i++){
   const date=m+'-'+String(i).padStart(2,'0'),items=groups.get(date)
   if(!items){cells+='<span>'+i+'</span>';continue}
   const net=sum(items,1)-sum(items)
   cells+=`<button aria-label="${date} · ${items.length} catatan · ${money(net)}" onclick="openJournalDate('${date}')">${i}
    <small class="${net>0?'positive':''}">${net<0?'−':net>0?'+':''}${shortRupiah(Math.abs(net))}</small></button>`
  }
  return `<section class=monthSheet><h2>${monthTitle(m)} <i>${m.slice(0,4)}</i></h2><small>Selisih harian · pilih tanggal untuk melihat catatan</small>
  <div>${weekNames.map(w=>'<em>'+w.slice(0,3)+'</em>').join('')}${cells}</div></section>`
 }).join('')
}
function openJournalDate(date){
 setJournalView(false)
 const day=document.getElementById('day-'+date)
 day.querySelector('summary').focus({preventScroll:true})
 day.scrollIntoView({block:'start'})
}

// Draw common categories with the same outline and pastel badge as the journal.
function categoryArt(name,fallback){
 const bag='M5 8h14l2 13H3ZM8 10V6a4 4 0 0 1 8 0v4'
 const art={
  Pulsa:'M7 2H17V22H7ZM11 19H13M10 5H14',
  Pendidikan:'M2 9 12 4 22 9 12 14ZM6 11V17Q12 21 18 17V11M22 9V16',
  'Pesan Antar':'M3 15H21M5 15A7 7 0 0 1 19 15M12 8V5M10 5H14M3 19H21',
  Parkir:'M4 4H20V20H4ZM10 17V8H13A3 3 0 0 1 13 14H10',
  Laundry:'M5 3H19V21H5ZM5 8H19M8 5.5H9M16 14A4 4 0 1 1 8 14A4 4 0 1 1 16 14',
  'Perawatan Tubuh':'M8 8H16L18 21H6ZM12 8V3M8 3H17L19 5M10 14H14',
  Salon:'M4 3 17 16M20 3 7 16M8 18A3 3 0 1 1 2 18A3 3 0 1 1 8 18M22 18A3 3 0 1 1 16 18A3 3 0 1 1 22 18',
  Skincare:'M6 3H18L16 17H8ZM8 17V21H16V17M10 9H14',
  Hadiah:'M3 8H21V12H3ZM5 12V21H19V12M12 8V21M12 8C2 8 6-3 12 8C18-3 22 8 12 8',
  Bioskop:'M3 7 20 3 21 7 4 11ZM4 11H21V21H4ZM8 6 11 9M14 5 17 8',
  Staycation:'M3 5V20M3 16H21V20M3 10H9V16M9 8H18Q21 8 21 11V16',
  Game:'M8 6H16Q20 6 21 13L22 18Q20 22 16 16H8Q4 22 2 18L3 13Q4 6 8 6ZM6 11H10M8 9V13M15 12H15.1M18 10H18.1',
  Anabul:'M4 11 3 3 9 7H15L21 3 20 11Q23 21 12 21T4 11ZM8 12V13M16 12V13M11 16H13',
  Sedekah:'M12 21 4 13C-3 6 7 0 12 7C17 0 27 6 20 13Z',
  Investasi:'M3 4V20H21M6 15 11 10 14 13 21 6M16 6H21V11',
  Olahraga:'M2 10V14M5 6V18M8 8V16M8 12H16M16 8V16M19 6V18M22 10V14',
  Cicilan:'M2 5H22V19H2ZM2 10H22M6 15H10',
  Elektronik:'M4 4H20V16H4ZM2 20H22M10 16V20M14 16V20',
  Keluarga:'M12 8A4 4 0 1 1 4 8A4 4 0 1 1 12 8M2 20Q2 14 8 14T14 20M16 5Q23 9 16 12M17 15Q22 16 22 20',
  Bonus:'M12 2 15 9 22 9 17 14 18 21 12 17 6 21 7 14 2 9 9 9Z',
  Usaha:bag,Lainnya:'M3 4H10V11H3ZM14 4H21V11H14ZM3 15H10V21H3ZM14 15H21V21H14Z',
  Rumah:'M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7',
  Belanja:bag,Fashion:bag,
  Minimarket:'M4 11v10h16V11M2 9l3-6h14l3 6a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2ZM9 21v-6h6v6',
  'Kafe & Resto':'M3 10h18a9 9 0 0 1-18 0ZM8 20h8M7 7V4M12 7V2M17 7V4',
  Bensin:'M3 21h13M5 21V3h9v18M5 10h9M14 13h2q2 0 2 2v2a2 2 0 0 0 4 0V8l-4-4',
  Transport:'M3 17v-6l3-6h12l3 6v6ZM3 11h18M6 17v3M18 17v3M6 14h2M16 14h2',
  Gaji:'M3 7h18v13H3ZM8 7V4h8v3M3 12h18M12 11v3',
  Kesehatan:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  Langganan:'M2 5h20v13H2ZM8 21h8M10 9v5l5-2.5Z'
 }
 return Object.hasOwn(art,name)?`<svg width="23" height="23" viewBox="0 0 24 24" fill="#fffcf266" stroke="#272635" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.55" aria-hidden="true"><path d="${art[name]}"/></svg>`:fallback
}

const homeSections={
 shortcuts:'Scan & split bill',insight:'Catat cepat & Insight',week:'Pola mingguan',
 plan:'Simulasi belanja',flow:'Arus kas',recent:'Catatan terbaru'
}
function homeLayout(saved=db.homeLayout){
 const remaining=new Set(Object.keys(homeSections)),items=[]
 if(Array.isArray(saved))for(const entry of saved){
  if(remaining.delete(entry?.id))items.push({id:entry.id,show:entry.show!==false})
 }
 return items.concat([...remaining].map(id=>({id,show:true})))
}
function personalizeHome(){
 let draft=homeLayout()
 pop('Atur Beranda',`<p>Centang bagian yang ingin kamu lihat. Gunakan panah untuk mengubah urutannya.</p>
 <div id=homeOrder></div><button id=resetHome class="wide link">Kembali ke urutan awal</button>
 <button id=saveHome class="wide cta">Simpan Beranda</button>`)
 const list=$('#homeOrder')
 function draw(){
  list.innerHTML=draft.map(({id,show},i)=>`<div data-home="${id}">
   <label><input type=checkbox ${show?'checked':''}>${homeSections[id]}</label>
   <button aria-label="Naikkan ${homeSections[id]}" ${i?'':'disabled'}>↑</button>
   <button aria-label="Turunkan ${homeSections[id]}" ${i===draft.length-1?'disabled':''}>↓</button></div>`).join('')
  for(const [i,row] of [...list.children].entries()){
   row.querySelector('input').onchange=e=>draft[i].show=e.target.checked
   row.querySelectorAll('button').forEach((button,n)=>button.onclick=()=>{
    const j=i+(n?1:-1)
    const before=[...list.children].map(el=>el.getBoundingClientRect().top)
    ;[draft[i],draft[j]]=[draft[j],draft[i]]
    draw()
    const buttons=list.children[j].querySelectorAll('button')
    buttons[buttons[n].disabled?1-n:n].focus({preventScroll:true})
    if(motionAllowed())for(const k of [i,j]){
     list.children[k].animate([{transform:'translateY('+(before[k===i?j:i]-before[k])+'px)'},{transform:'none'}],{duration:230,easing})
    }
   })
  }
 }
 $('#resetHome').onclick=()=>{draft=homeLayout([]);draw()}
 $('#saveHome').onclick=()=>{
  db.homeLayout=draft
  if(persist()){d.close();render();if(page===0)scrollTo(0,0)}
 }
 draw()
}
