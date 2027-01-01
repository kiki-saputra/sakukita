// Interpret old Smart Scan notes at display time. Keep their original text intact.
function receiptInfo(r){
 const x=r.receipt
 if(x&&typeof x.shop==='string'&&typeof x.memo==='string'&&Array.isArray(x.items)&&
   x.items.every(i=>i&&typeof i.name==='string'&&typeof i.qty==='string'&&Number.isSafeInteger(i.amount)))return x
 const parts=r.note.split(' · ')
 if(parts.length<2)return null
 const detail=parts.pop()
 const shop=parts.shift()
 const lines=detail.split(/, (?=.+? (?:−)?Rp [0-9.]+(?:, |$))/)
 const items=[]
 for(const line of lines){
  const match=line.match(/^(?:(\d+(?:[.,]\d+)?) × )?(.+?) (−?)Rp ([\d.]+)$/)
  if(!match){
   const single=detail.match(/^(\d+(?:[.,]\d+)?) × (.+)$/)
   if(!single||lines.length!==1)return null
   return {shop,memo:parts.join(' · '),separate:true,items:[{qty:single[1],name:single[2],amount:r.amount}]}
  }
  items.push({qty:match[1]||'',name:match[2],amount:Number(match[4].replaceAll('.',''))*(match[3]?-1:1)})
 }
 if(items.reduce((sum,i)=>sum+i.amount,0)!==r.amount)return null
 return {shop,memo:parts.join(' · '),items}
}
function tidyScan(text){
 return text===text.toUpperCase()?text.toLowerCase().replace(/(^|[\s-])([a-z])/g,s=>s.toUpperCase()):text
}
function transactionTitle(r,info=receiptInfo(r)){
 if(!info)return r.note.trim()||r.cat
 const item=info.items[0]?.name||''
 const short=item.replace(/\s+(?:\d+['’]?S?X)?\d+(?:[.,]\d+)?\s*(?:G|ML|KG|GR|L)(?:\/\d+)?$/i,'')
 return tidyScan((info.separate?short:info.shop)||info.shop||item||info.memo||r.cat)
}
function receiptKey(shop,day,total){
 return [day,shop.toLowerCase().replace(/[^a-z0-9]/g,''),total].join('|')
}
function transactionDetail(id,virtual=''){
 const r=virtual?records(virtual).find(x=>x.id===id):db.rows.find(x=>x.id===id)
 if(!r)return
 const info=receiptInfo(r),title=transactionTitle(r,info)
 const date=new Date(r.date).toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
 const amount=(r.kind?'+':'−')+money(r.amount)
 const field=(key,value)=>`<div class=txField><small>${key}</small><span>${value}</span></div>`
 const qty=i=>i.qty&&Number(i.qty.replace(',','.'))!==1?i.qty+' × ':''
 const items=info?.items||[]
 const memo=info?info.memo:r.note
 const lines=items.map(i=>qty(i)+i.name+' · '+money(i.amount))
 const recorded=!virtual&&validDate(r.recordedAt)?r.recordedAt:''
 const copy=[title,info?.separate?info.shop:'',date+' · '+r.date.slice(11,16),r.cat,memo===title?'':memo,...lines,'Total '+amount].filter(Boolean).join('\n')
 pop('<small>CATATAN</small>'+esc(title),`<div id=txDetail>
 <div class="txAmount ${r.kind?'income':''}"><small>JUMLAH · ${r.kind?'PEMASUKAN':'PENGELUARAN'}</small>
 <span>${r.kind?'+':'−'}Rp</span> <strong>${money(r.amount).slice(3)}</strong></div>
 ${field('Tanggal',esc(date))}
 ${field('Jam transaksi',r.date.slice(11,16))}
 ${recorded?field('↳ Dicatat',(recorded.slice(0,10)!==r.date.slice(0,10)?dateLabel(recorded.slice(0,10))+' · ':'')+recorded.slice(11,16)):''}
 ${field('Kategori','<b class=txBadge>'+esc(r.cat)+'</b>')}
 ${field('Dompet',esc(walletName(r)))}
 ${info?field('Sumber','✧ Smart Scan'):''}
 ${info?.separate?field('Toko',esc(tidyScan(info.shop))):''}
 ${memo?`<small>CATATAN</small><p>${esc(memo)}</p>`:''}
 ${items.length?`<small>RINCIAN · ${items.length} BARIS</small>
 <div class=txPaper>${items.map(i=>`<div><span>${esc(qty(i)+tidyScan(i.name))}</span><b>${money(i.amount)}</b></div>`).join('')}
 <div><strong>Total catatan</strong><strong>${money(r.amount)}</strong></div></div>
 ${items.reduce((n,i)=>n+i.amount,0)!==r.amount?'<small>Nominal catatan berbeda dari rincian struk.</small>':''}
 <details><summary>Teks asli catatan</summary><p>${esc(r.note)}</p></details>`:''}
 <button class=wide id=copyTx>Salin rincian</button>
 <div class=row><button class=wide id=cloneTx>Duplikat</button><button class=wide id=shareTx>Bagi tagihan</button></div>
 </div><footer><button id=deleteTx>Hapus</button><button class=cta id=editTx>Edit catatan</button></footer>`)
 $('#editTx').onclick=()=>edit(id,0,virtual)
 $('#deleteTx').onclick=()=>erase(id,virtual)
 $('#copyTx').onclick=async e=>{
  const button=e.currentTarget
  try{await navigator.clipboard.writeText(copy);button.textContent='Tersalin ✓'}
  catch{pop('Salin rincian','<textarea rows=10 readonly></textarea>');$('dialog textarea').value=copy;$('dialog textarea').select()}
 }
 $('#shareTx').onclick=()=>{
  split()
  setRupiah($('#total'),r.amount)
  d.oninput()
  if(lines.length)$('#share').insertAdjacentHTML('afterend','<p class=txLines>'+esc(lines.join('\n'))+'</p>')
 }
 $('#cloneTx').onclick=()=>{
  edit(0,r.kind)
  setRupiah($('#amt'),r.amount)
  $('#note').value=r.note
  $('#pocket').value=String(r.pocket??0)
  $('#when').value=iso(new Date()).slice(0,16)
  choose(Math.max(0,(r.kind?inc:cats).indexOf(r.cat)))
 }
}
