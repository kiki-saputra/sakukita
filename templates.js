function validTemplates(x){
 return x.templates===undefined||collection(x.templates,t=>
  spaceOK(t.space)&&typeof t.name==='string'&&t.name.trim().length>0&&t.name.length<=60&&
  positive(t.amount)&&t.amount<=maxRupiah&&spaceOK(t.kind)&&(t.kind?inc:cats).includes(t.cat)&&
  typeof t.note==='string'&&(t.pocket===0||x.pockets?.some(w=>w.id===t.pocket&&w.space===t.space)))
}
function roomTemplates(){
 return (db.templates||[]).filter(t=>t.space===space)
}
function transactionFields(r,virtual){
 return `<form id=transaction>
 ${r?'':`<div class="row tabs" id=transactionKind>
 <button type=button onclick="if(kind!==0)setKind(0)">Pengeluaran</button>
 <button type=button onclick="if(kind!==1)setKind(1)">Pendapatan</button></div>`}
 <label class=amountBox><span>Rp</span>
 <input type=text data-rp inputmode="numeric" required data-min=1 data-max="${maxRupiah}" aria-label="Rupiah" id=amt placeholder="0" value="${r?.amount??''}" name="sk-amt" autocomplete="off" spellcheck="false" autocorrect="off">
 </label>
 <div class=quickAmounts>
 ${[10,25,50,100].map(n=>`<button type=button onclick="quickAmount(${n*1000})">${n}rb</button>`).join('')}
 <button type=button id=tripleZero onclick="quickAmount()">000</button>
 </div>
 <div id=templateStrip></div>
 <div id=templateActions></div>
 <label>Catatan<textarea id=note rows="1" wrap="off" enterkeyhint="done" data-memo placeholder="Buat apa?" name="sk-note" autocomplete="off" spellcheck="false" autocorrect="off">${esc(r?.note||'')}</textarea></label>
 <div class=grid id=categories aria-label="Kategori"></div>
 <div class=transactionMeta>
 <label>Tanggal dan jam<input id=when type=datetime-local required value="${r?.date||(month===today.slice(0,7)?today:month+'-01')+iso(new Date()).slice(10,16)}"></label>
 ${pocketPicker(r)}</div>
 ${r?.payment?'<small>Pembayaran tagihan</small>':virtual||r?.occurrence?'<small>Perubahan hanya untuk bulan ini.</small>':repeatBox(r)}

 ${r?`<button type=button class=wide onclick="erase(${r.id},'${virtual}')">Hapus catatan</button>`:''}
 <footer><button type=button onclick="d.close()">Batal</button><button class=cta>Simpan ✓</button></footer></form>`
}
function setKind(next,category=0){
 kind=next
 $('dialog header h2').textContent=kind?'Berapa masuk?':'Berapa keluar?'
 document.querySelectorAll('#transactionKind button').forEach((el,i)=>{
  el.classList.toggle('active',kind===i)
  el.setAttribute('aria-pressed',kind===i)
 })
 choose(category)
}
function showTemplates(selected){
 // Applying a template starts a new transaction. Editing history can only create one.
 const choices=$('#transactionKind')?roomTemplates():[]
 $('#templateStrip').innerHTML=`<button type=button class=newTemplate onclick="nameTemplate()">+ Simpan template</button>`+
  choices.map(t=>`<button type=button aria-pressed="${t.id===selected}" onclick="useTemplate(${t.id})">${esc(t.name)}</button>`).join('')
 const t=choices.find(t=>t.id===selected)
 $('#templateActions').innerHTML=t?`<small>Sesuaikan isian untuk memperbarui template.</small>
 <button type=button class=link onclick="nameTemplate(${t.id})">Ubah template</button>
 <button type=button onclick="removeTemplate(${t.id})">Hapus template</button>`:''
}
function useTemplate(id){
 const t=roomTemplates().find(item=>item.id===id)
 if(!t)return
 setKind(t.kind,(t.kind?inc:cats).indexOf(t.cat))
 setRupiah($('#amt'),t.amount)
 $('#pocket').value=t.pocket
 $('#note').value=t.note
 $('#when').value=iso(new Date()).slice(0,16)
 $('#repeat').checked=false
 $('#transaction .scanHint')?.remove()
 showTemplates(id)
}
function nameTemplate(id){
 if(!$('#amt').reportValidity())return
 const category=(kind?inc:cats)[cat]
 if(!category)return feedback('Pilih kategori terlebih dahulu.')
 const current=roomTemplates().find(item=>item.id===id)
 const data={space,kind,cat:category,amount:rupiahValue($('#amt')),pocket:+$('#pocket').value,note:$('#note').value}
 const editor=document.createElement('dialog')
 editor.className='templateEditor'
 editor.innerHTML=`<h2>${current?'Ubah':'Simpan'} template</h2>
 <small>Pribadi · ${kind?'Pendapatan':'Pengeluaran'}</small>
 <h3>${money(data.amount)}</h3><p>${esc(category)} · ${esc(walletName(data))}</p>
 <form><label>Nama template<input id=presetLabel required maxlength=60 autofocus value="${esc(current?.name??data.note.slice(0,60))}" placeholder="Misalnya, makan siang" name="sk-presetLabel" autocomplete="off" spellcheck="false" autocorrect="off"></label>
 <small>Hanya template yang disimpan. Transaksi belum dicatat.</small>
 <div class=row><button type=button>Batal</button><button class=cta>Simpan template</button></div></form>`
 document.body.append(editor)
 editor.onclose=()=>editor.remove()
 editor.querySelector('[type=button]').onclick=()=>editor.close()
 editor.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const name=$('#presetLabel').value.trim()
  if(!name)return feedback('Isi nama template.')
  if(roomTemplates().some(t=>t.id!==id&&t.name.toLowerCase()===name.toLowerCase()))return feedback('Nama sudah dipakai. Gunakan nama lain atau ubah template yang ada.')
  const item={...data,name,id:id??uid()}
  if(current)Object.assign(current,item)
  else (db.templates??=[]).push(item)
  editor.close()
  if(persist())showTemplates(item.id)
  else showTemplates()
 }
 editor.showModal()
 $('#presetLabel').select()
}
function removeTemplate(id){
 const t=roomTemplates().find(item=>item.id===id)
 if(!t||!confirm('Hapus template “'+t.name+'”? Catatan yang sudah disimpan tetap ada.'))return
 db.templates=db.templates.filter(item=>item.id!==id)
 persist()
 showTemplates()
}

// Keep Android memo fields on one line, including IME actions and multiline paste.
document.addEventListener('keydown',event=>{
 if(event.target.matches?.('textarea[data-memo]')&&event.key==='Enter'&&!event.isComposing){
  event.preventDefault()
  event.target.blur()
 }
})
document.addEventListener('beforeinput',event=>{
 if(event.target.matches?.('textarea[data-memo]')&&['insertLineBreak','insertParagraph'].includes(event.inputType))event.preventDefault()
})
document.addEventListener('input',event=>{
 const memo=event.target
 if(!memo.matches('textarea[data-memo]')||!memo.value.includes('\n'))return
 const {selectionStart,selectionEnd}=memo
 memo.value=memo.value.replaceAll('\n',' ')
 memo.setSelectionRange(selectionStart,selectionEnd)
},true)
