function cashTrend(values){
 return `<section><h2>Arus kas</h2><small>Pengeluaran · ${['akumulasi per hari','per hari','per 7 hari','6 bulan terakhir'][mode]}</small><br>${tabs(['Bulan ini','Harian','Mingguan','Bulanan'],mode,'trend')}${values.some(Boolean)?'<div class=bars>'+values.map(v=>'<div title="'+money(v)+'" style="height:'+100*v/Math.max(...values)+'%"></div>').join('')+'</div><small>Puncak '+money(Math.max(...values))+'</small>':'<p class=center>Belum ada data buat tren.</p>'}</section>`
}

const weekNames=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu']
const weekIndex=date=>(new Date(date.slice(0,10)+'T12:00').getDay()+6)%7
function shortRupiah(value){
 const units=['','rb','jt','M','T']
 const unit=Math.min(4,Math.floor(Math.log10(Math.max(1,value))/3))
 const amount=value/1000**unit
 return amount.toLocaleString('id-ID',{maximumFractionDigits:amount<10?1:0})+units[unit]
}
function homePage(a,out,limit,values){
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
 <h1>Halo, <i>${esc(db.name)}.</i></h1></div>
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
   <button onclick="go(4)"><b>${db.hide?'Lihat rapor':change}</b><small>${!prev?'Rapor '+label(month):'vs '+label(last)}</small></button>
  </div>
  ${limit&&!db.hide&&out>=limit*.8?`<small class=budgetWarning>${out>=limit?'Batas budget tercapai':'Budget sudah terpakai 80% atau lebih'}</small>`:''}
  ${alerts}
 </section>
 <div class="row shortcuts">
  <button class=yellow onclick="scanReceipt()">${shortcutArt(false)}<span><b>Scan struk</b>Foto, isi otomatis</span></button>
  <button class=purple onclick="split()">${shortcutArt(true)}<span><b>Split bill</b>Bagi rata bareng</span></button>
 </div>
 ${db.hide?'':weekChart(a)}
 <button class="entry wide simulateLink" onclick="purchasePlan()"><span>Kalau aku beli…<small>Cek sisa uang sampai gajian</small></span>›</button>
 ${db.hide?'':cashTrend(values)}
 <div class=recentHeading><em>${current?'Hari ini':'Catatan terbaru'}</em><button class=link onclick="go(1)">Lihat semua ›</button></div>
 ${db.hide?'':recent.length?journalDays(recent,false,true):list([])}`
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
 <input type=search id=query aria-label="Cari catatan, nominal atau kategori" placeholder="Cari" inputmode="search" name="sk-query" autocomplete="off" spellcheck="false" autocorrect="off"></label>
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
 const days=[...groups]
 return (limitDays?days.slice(0,1):days).map(([date,records])=>{
  const net=sum(records,1)-sum(records)
  const counts=new Map()
  for(const r of records)counts.set(matchKey(r),(counts.get(matchKey(r))||0)+1)
  return `<details open class=daySheet id="day-${date}">
  <summary>
   <span class=dateBadge><span>${label(date.slice(0,7)).split(' ')[0]}</span>${date.slice(8)}</span>
   <span class=dayName>${weekNames[weekIndex(date)]}<small>${date.slice(0,4)}</small></span>
   <span class="dayTotal ${net>0?'positive':''}">${net<0?'−':net>0?'+':''}${money(Math.abs(net))}<small>${records.length} catatan <span>⌄</span></small></span>
  </summary>
  ${records.map(r=>journalItem(r,counts.get(matchKey(r))>1)).join('')}
  </details>`
 }).join('')
}
function journalItem(r,similar){
 const index=(r.kind?inc:cats).indexOf(r.cat)
 const icon=(r.kind?['💼','🎁','🏪','🎁','＋']:icons)[index]||'•'
 const color=r.kind?'#a6d4b6':reportColors[Math.max(index,0)%reportColors.length]
 return `<button class=noteItem data-record="${r.id}@${r.virtual||''}" onclick="transactionDetail(${r.id},'${r.virtual||''}')">
  <span class=noteIcon style="background:${color}">${icon}</span>
  <span><span class=txTitle>${esc(transactionTitle(r))}</span><small>${esc(r.cat)} · ${r.date.slice(11,16)} · ${esc(walletName(r))}</small>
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
