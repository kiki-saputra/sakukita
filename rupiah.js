// Keep localized text in the control, integers in persisted data.
const maxRupiah=999999999999
const digitsOnly=text=>text.replace(/\D/g,'')
const rupiahValue=field=>Number(digitsOnly(field.value))
function setRupiah(field,value){
 field.value=value==null?'':String(value)
 formatRupiah(field)
}
function initRupiah(root){
 for(const field of root.querySelectorAll('input[data-rp]'))formatRupiah(field)
}
function formatRupiah(field){
 const raw=field.value,all=digitsOnly(raw)
 const digits=all.replace(/^0+(?=\d)/,'')
 const display=digits.replace(/\B(?=(\d{3})+(?!\d))/g,'.')
 // Map each selection endpoint to the same digit, even as grouping changes.
 function position(index){
  const count=digitsOnly(raw.slice(0,index)).length-(all.length-digits.length)
  if(count<=0)return 0
  let seen=0
  for(let i=0;i<display.length;i++){
   if(display[i]!=='.'&&++seen===count)return i+1+Number(raw[index-1]==='.'&&display[i+1]==='.')
  }
  return display.length
 }
 if(display!==raw){
  const start=position(field.selectionStart),end=position(field.selectionEnd)
  field.value=display
  field.setSelectionRange(start,end)
 }
 const n=Number(digits),max=Number(field.dataset.max||maxRupiah),min=Number(field.dataset.min||0)
 field.setCustomValidity(!digits&&field.required?'Isi nominal dalam rupiah, ya.':n>max?'Nominal maksimal '+money(max)+'.':digits&&n<min?min===1?'Masukkan nominal lebih besar dari Rp0.':'Masukkan minimal '+money(min)+'.':'')
 if(field.id==='amt'){
  field.style.setProperty('--length',Math.max(7,display.length))
  document.getElementById('tripleZero').disabled=!n||n*1000>max
 }
}
document.addEventListener('input',e=>{
 if(e.target.matches('input[data-rp]')&&!e.isComposing)formatRupiah(e.target)
},true)
document.addEventListener('compositionend',e=>{
 if(e.target.matches('input[data-rp]'))formatRupiah(e.target)
})
// Backspace/Delete immediately beside a separator should remove a digit in one tap.
document.addEventListener('beforeinput',e=>{
 const field=e.target
 if(!field.matches('input[data-rp]')||field.selectionStart!==field.selectionEnd)return
 const at=field.selectionStart
 if(e.inputType==='deleteContentBackward'&&field.value[at-1]==='.')field.setSelectionRange(at-2,at)
 if(e.inputType==='deleteContentForward'&&field.value[at]==='.')field.setSelectionRange(at,at+2)
})
document.addEventListener('paste',e=>{
 const field=e.target
 if(!field.matches('input[data-rp]')||!e.clipboardData)return
 const text=e.clipboardData.getData('text/plain').trim().replace(/^rp\.?\s*/i,'').replace(/\s/g,'')
 e.preventDefault()
 if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,00)?$/.test(text)&&!/^\d{1,3}(?:,\d{3})+(?:\.00)?$/.test(text)){
  feedback('Tempel nominal rupiah bulat, misalnya Rp 12.500.')
  return
 }
 const digits=digitsOnly(text.replace(/[.,]00$/,''))
 field.setRangeText(digits,field.selectionStart,field.selectionEnd,'end')
 field.dispatchEvent(new Event('input',{bubbles:true}))
})
function quickAmount(value){
 const field=$('#amt')
 const n=value??rupiahValue(field)*1000
 if(!n||n>maxRupiah)return
 setRupiah(field,n)
 field.focus({preventScroll:true})
 field.setSelectionRange(field.value.length,field.value.length)
}
