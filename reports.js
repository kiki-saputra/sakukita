// Build the same period and group definitions for both offline export formats.
function exportMenu(){
 pop('Ekspor laporan',`<h3>Pribadi</h3>
 <label>Periode<select id=reportPeriod><option value="month">${label(month)}</option><option value="year">Tahun ${month.slice(0,4)}</option><option value="all">Semua periode</option></select></label>
 <label>Dompet<select id=reportPocket><option value="">Semua dompet</option>${pockets().map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select></label>
 <small>Ringkasan, rekap bulanan dan jurnal transaksi. Jadwal otomatis dihitung sesuai periode, sampai hari ini untuk semua periode.</small>
 <button class="cta wide" onclick="makeReport('xlsx')">Unduh Excel</button>
 <button class="wide" onclick="makeReport('pdf')">Unduh PDF</button><small role=status></small>`)
}
function reportModel(data,scope){
 const groups=field=>{
  const map=new Map()
  for(const r of data){
   const k=field(r)
   if(!map.has(k))map.set(k,[])
   map.get(k).push(r)
  }
  return [...map]
 }
 const years=groups(r=>r.date.slice(0,4))
 const months=groups(r=>r.date.slice(0,7))
 const cats=groups(r=>r.cat).map(([k,a])=>[k,a.filter(r=>!r.kind)]).filter(([,a])=>a.length).sort((a,b)=>sum(b[1])-sum(a[1]))
 const dates=data.length?data[0].date.slice(0,10)+'  –  '+data.at(-1).date.slice(0,10):'Belum ada transaksi'
 const period=dates+'   ·   '+data.length+' transaksi'
 const caption=scope+'   ·   '+new Date().toLocaleString('id-ID')
 return {years,months,cats,data,period,caption}
}
const exportLibraries=new Map()
function loadExport(format){
 if(!exportLibraries.has(format)){
  const script=document.createElement('script')
  script.src=format==='xlsx'?'./vendor/exceljs.js':'./vendor/jspdf.js'
  exportLibraries.set(format,new Promise((resolve,reject)=>{
   script.onload=()=>resolve()
   script.onerror=()=>{exportLibraries.delete(format);reject(Error('Export unavailable'))}
   document.head.append(script)
  }))
 }
 return exportLibraries.get(format)
}
async function makeReport(format){
 const status=$('dialog [role=status]')
 const id=$('#reportPocket').value,range=$('#reportPeriod').value
 const scope=[$('#reportPeriod').selectedOptions[0].text,'Pribadi',$('#reportPocket').selectedOptions[0].text].join('  /  ')
 const data=(range==='month'?rows():range==='year'?Array.from({length:12},(_,i)=>rows(month.slice(0,5)+String(i+1).padStart(2,'0'))).flat():
 rows('').concat(db.rows.filter(r=>r.space===space&&r.date.slice(0,10)>today)))
 .filter(r=>id===''||(r.pocket??0)===+id).sort((a,b)=>a.date.localeCompare(b.date)).map(r=>({...r,accountName:walletName(r)}))
 const name='SakuKita-'+(range==='all'?'semua':range==='year'?month.slice(0,4):month)+'-pribadi.'+format
 status.textContent='Menyiapkan berkas…'
 try{
  await loadExport(format)
  if(appLock.locked||!status.isConnected||!d.open)return
  const model=reportModel(data,scope)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const ctx=canvas.getContext('2d')
  const logo=$('.logo img')
  await logo.decode()
  ctx.beginPath();ctx.roundRect(0,0,96,96,22);ctx.clip();ctx.drawImage(logo,0,0,96,96)
  model.icon=canvas.toDataURL('image/png')
  const blob=format==='xlsx'?await excelReport(model):pdfReport(model)
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob);link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  status.textContent=data.length+' transaksi · '+name
 }catch(error){console.error(error);status.textContent='Ekspor gagal. Coba muat ulang aplikasi saat online.'}
}
const purple='7955A9',ink='302B3A',muted='726B80',lavender='F2EDF9',expense='9D4D3F',income='197457'
const flowTitles=['Transaksi','Pengeluaran','Pemasukan','Selisih tercatat']
const balances=a=>[a.length,sum(a),sum(a,1),sum(a,1)-sum(a)]
async function excelReport({data,years,months,cats,period,caption,icon}){
 const book=new ExcelJS.Workbook()
 book.creator='SakuKita'
 book.calcProperties.fullCalcOnLoad=true
 const logo=book.addImage({base64:icon,extension:'png'})
 const rgb=v=>({argb:'FF'+v})
 const fmt='"Rp" #,##0;[Red]"−Rp" #,##0;"Rp" 0'
 const fx=(formula,result)=>({formula,result})
 const dateOf=s=>new Date(s+'T00:00:00Z')
 function row(sheet,i,values,shade='FFFFFF',size=11,bold=false,color=ink,height=23){
  const r=sheet.getRow(i);r.height=height
  values.forEach((v,j)=>{
   const c=r.getCell(j+1);c.value=v
   c.fill={type:'pattern',pattern:'solid',fgColor:rgb(shade)}
   c.font={name:'Calibri',size,bold,color:rgb(color)}
   c.alignment={vertical:'middle',horizontal:shade===purple?'left':typeof v==='number'||v?.formula?'right':'left',indent:1}
  })
  return r
 }
 function banner(sheet,i,text,size=10,color=muted,height=20){
  sheet.mergeCells(i,1,i,sheet.columnCount)
  return row(sheet,i,[text],'FFFFFF',size,size>=15,color,height)
 }
 function heading(sheet,i,text){banner(sheet,i,text,16,ink,32)}
 function headers(sheet,i,a){row(sheet,i,a,purple,11,true,'FFFFFF',26)}
 function tab(name,widths,title){
  const detail=name!=='Ringkasan'
  const sheet=book.addWorksheet(name,{properties:{tabColor:rgb(purple)},views:[{showGridLines:false,...(detail?{state:'frozen',xSplit:name==='Transaksi'?2:0,ySplit:7}:{})}],
    pageSetup:{paperSize:name==='Transaksi'?8:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{top:.4,bottom:.5,left:.3,right:.3,header:.15,footer:.2}}})
  widths.forEach((w,j)=>sheet.getColumn(j+1).width=w)
  sheet.headerFooter.oddFooter='&LSakuKita&R&P / &N'
  sheet.getRow(1).height=41
  sheet.addImage(logo,{tl:{nativeCol:0,nativeRow:0,nativeColOff:42000,nativeRowOff:49200},br:{nativeCol:0,nativeRow:0,nativeColOff:442050,nativeRowOff:449250}})
  sheet.mergeCells(1,2,1,widths.length)
  const brand=sheet.getCell('B1');brand.value='SakuKita'
  brand.font={name:'Georgia',size:27,bold:true,color:rgb(purple)}
  brand.alignment={vertical:'middle'}
  sheet.getRow(2).height=5
  banner(sheet,3,title,18,ink,29)
  banner(sheet,4,period,11,ink)
  banner(sheet,5,caption,10,muted,30).getCell(1).alignment={vertical:'middle',wrapText:true,indent:1}
  if(detail)sheet.pageSetup.printTitlesRow='1:7'
  return sheet
 }
 const summary=tab('Ringkasan',[28,17,16,24,24,26],'Jurnal keuanganmu')
 const monthly=tab('Bulanan',[12,21,16,16,24,24,26],'Rekap per bulan')
 const tx=tab('Transaksi',[11,18,19,13,20,27,23,17,26,48,40],'Jurnal keuanganmu')
 headers(tx,7,['Tahun','Bulan','Tanggal','Jam','Tipe','Kategori','Jumlah','Mata uang','Dompet','Catatan','ID transaksi'])
 const end=Math.max(8,data.length+7)
 const range=c=>"'Transaksi'!$"+c+'$8:$'+c+'$'+end
 data.forEach((t,j)=>{
  const i=8+j,day=dateOf(t.date.slice(0,10)),m=dateOf(t.date.slice(0,7)+'-01')
  const r=row(tx,i,[fx('YEAR(C'+i+')',day.getUTCFullYear()),fx('DATE(A'+i+',MONTH(C'+i+'),1)',m),day,(+t.date.slice(11,13)*60+Number(t.date.slice(14,16)))/1440,t.kind?'Pemasukan':'Pengeluaran',t.cat,t.amount,'IDR',t.accountName,t.note,String(t.id)+(t.virtual?'@'+t.virtual:'')],j%2?'F7F5FA':'FFFFFF')
  r.getCell(2).numFmt='[$-421]mmmm';r.getCell(3).numFmt='dd mmm yyyy';r.getCell(4).numFmt='hh:mm'
  r.getCell(5).font={...r.getCell(5).font,bold:true,color:rgb(t.kind?income:expense)}
  r.getCell(7).numFmt=fmt;r.getCell(7).font={...r.getCell(7).font,bold:true}
  for(const [col,limit] of [[9,20],[10,38]]){
   const cell=r.getCell(col);cell.alignment={...cell.alignment,wrapText:true}
   r.height=Math.min(409,Math.max(r.height,6+17*String(cell.value).split('\n').reduce((s,v)=>s+Math.max(1,Math.ceil(v.length/limit)),0)))
  }
 })
 tx.autoFilter='A7:K'+end
 function flow(sheet,i,prefix,a,criteria='',shade='FFFFFF'){
  const [count,out,inc,net]=balances(a)
  const args=criteria?criteria+',':''
  const total=type=>'SUMIFS('+range('G')+','+args+range('E')+',"'+type+'")'
  const first=prefix.length+1
  const col=k=>String.fromCharCode(64+first+k)+i
  const r=row(sheet,i,[...prefix,fx(criteria?'COUNTIFS('+criteria+')':'COUNT('+range('C')+')',count),
   fx(total('Pengeluaran'),out),fx(total('Pemasukan'),inc),fx(col(2)+'-'+col(1),net)],shade)
  for(let c=first+1;c<=first+3;c++)r.getCell(c).numFmt=fmt
  return r
 }
 banner(summary,7,'Nilai dalam rupiah. Selisih tercatat = pemasukan dikurangi pengeluaran.')
 heading(summary,9,'Arus kas per mata uang')
 headers(summary,10,['Mata uang',...flowTitles])
 flow(summary,11,['IDR'],data)
 heading(summary,13,'Ringkasan per tahun')
 headers(summary,14,['Tahun','Mata uang',...flowTitles])
 let pos=15
 for(const [year,a] of years){
  flow(summary,pos,[+year,'IDR'],a,range('A')+',A'+pos,pos%2?'FFFFFF':lavender);pos++
 }
 heading(summary,++pos,'Pengeluaran per kategori')
 headers(summary,++pos,['Kategori','Mata uang','Transaksi','Jumlah'])
 cats.forEach(([c,a],j)=>{
  const condition=range('F')+',A'+(++pos)+','+range('E')+',"Pengeluaran"'
  row(summary,pos,[c,'IDR',fx('COUNTIFS('+condition+')',a.length),fx('SUMIFS('+range('G')+','+condition+')',sum(a))],j%2?lavender:'FFFFFF').getCell(4).numFmt=fmt
 })
 if(!cats.length)banner(summary,++pos,'Belum ada pengeluaran untuk periode ini.')
 banner(summary,pos+2,'Saldo awal, anggaran, target tabungan dan buku utang terpisah dari transaksi.')
 banner(monthly,6,'Hanya bulan yang memiliki transaksi dalam pilihan ekspor.')
 headers(monthly,7,['Tahun','Bulan','Mata uang',...flowTitles])
 months.forEach(([m,a],j)=>{
  const i=8+j
  const row=flow(monthly,i,[+m.slice(0,4),dateOf(m+'-01'),'IDR'],a,range('B')+',B'+i,j%2?lavender:'FFFFFF')
  row.getCell(2).numFmt='[$-421]mmmm'
 })
 monthly.autoFilter='A7:G'+Math.max(8,7+months.length)
 return new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function pdfReport({data,years,months,cats,period,caption,icon}){
 const pdf=new jspdf.jsPDF({unit:'pt',format:'a4',compress:true})
 const left=31,width=533,bottom=787
 const clean=s=>String(s).replace(/[^\x20-\x7e\xa0-\xff\u2013]/g,' ')
 const box=(x,y,w,h,color)=>pdf.setFillColor('#'+color).rect(x,y,w,h,'F')
 const font=(size,bold,color)=>pdf.setFont('helvetica',bold?'bold':'normal').setFontSize(size).setTextColor('#'+color)
 function write(s,x,y,size=10,bold=false,color=ink,align='left'){
  // The built-in Helvetica font lacks U+2212. Draw the sign before the number.
  if(String(s).startsWith('−Rp ')){
   s=s.slice(1)
   const left=align==='right'?x-font(size,bold,color).getTextWidth(s)-size*.6:x
   box(left,y-size*.35,size*.49,size*.08,color)
   if(align==='left')x+=size*.6
  }
  font(size,bold,color).text(clean(s),x,y,{align})
 }
 let y=0,section=''
 function start(title){
  if(y)pdf.addPage()
  section=title
  pdf.addImage(icon,'PNG',left,28,30,30,'saku')
  pdf.setFont('times','bold').setFontSize(23).setTextColor('#'+purple).text('SakuKita',left+39,50)
  write('LAPORAN KEUANGAN    /    IDR',564,47,8,true,purple,'right')
  write(title,left,90,19,true)
  write(period,left,108,10)
  const lines=font(9,false,muted).splitTextToSize(clean(caption),width)
  lines.forEach((line,i)=>write(line,left,124+i*11,9,false,muted))
  y=132+lines.length*11
 }
 function table(title,labels,widths,items,right,detail=false){
  function head(){
   if(title){write(title,left,y+16,13,true);y+=26}
   box(left,y,width,23,purple)
   let x=left
   labels.forEach((v,k)=>{
    write(v,x+(right.includes(k)?widths[k]-7:7),y+15,8.5,true,'FFFFFF',right.includes(k)?'right':'left')
    x+=widths[k]
   })
   y+=23
  }
  if(y+90>bottom)start(section)
  head()
  items.forEach((item,j)=>{
   const lines=item.map((v,k)=>{
    if(right.includes(k))return [String(v)]
    return String(v).split('\n').flatMap(s=>font(9,detail&&k===2,ink).splitTextToSize(clean(s),widths[k]-15))
   })
   let cursor=0,total=Math.max(1,...lines.map(l=>l.length))
   while(cursor<total){
    if(y+23>bottom||(cursor===0&&y+total*11+11>bottom&&total<48)){start(section);head()}
    const n=Math.min(total-cursor,Math.floor((bottom-y-11)/11)),height=n*11+11
    if(j%2===0)box(left,y,width,height,detail?'F7F5FA':lavender)
    let x=left
    lines.forEach((l,k)=>{
     const align=right.includes(k),bold=detail&&(k===2||k===6)
     const color=detail&&k===2?(data[j].kind?income:expense):ink
     l.slice(cursor,cursor+n).forEach((str,t)=>{
      const size=align?Math.min(9,9*(widths[k]-14)/Math.max(1,font(9,bold,color).getTextWidth(str))):9
      write(str,x+(align?widths[k]-7:7),y+14+t*11,size,bold,color,align?'right':'left')
     })
     x+=widths[k]
    })
    y+=height;cursor+=n
   }
  })
  y+=13
 }
 start('Jurnal keuanganmu')
 const totals=balances(data)
 box(left,y,width,59,lavender)
 ;['Pengeluaran','Pemasukan','Selisih tercatat'].forEach((name,i)=>{
  const x=left+i*width/3+11
  write(name,x,y+18,9,true,purple)
  const value=money(totals[i+1])
  write(value,x,y+42,Math.min(15,15*154/font(15,true,ink).getTextWidth(value)),true)
 })
 y+=77
 const groupRows=groups=>groups.map(([key,a])=>[key,...balances(a).map((n,i)=>i?money(n):String(n))])
 if(data.length){
  table('Ringkasan per tahun',['Tahun',...flowTitles],[94,64,125,125,125],groupRows(years),[1,2,3,4])
  if(cats.length)table('Pengeluaran per kategori',['Kategori','Transaksi','Jumlah','Porsi'],[192,78,166,97],cats.map(([k,a])=>[k,a.length,money(sum(a)),(100*sum(a)/totals[1]).toLocaleString('id-ID',{maximumFractionDigits:1})+'%']),[1,2,3])
  table('Rekap per bulan',['Bulan',...flowTitles,'Keluar/hari','Masuk/hari'],[64,56,82,82,85,82,82],
   months.map(([m,a])=>{
    const [count,out,inc,net]=balances(a)
    return [label(m),count,...[out,inc,net,dailyAverage(out,m),dailyAverage(inc,m)].map(money)]
   }),[1,2,3,4,5,6])
  start('Rincian transaksi')
  table('', ['Tanggal','Jam','Tipe','Kategori','Dompet','Catatan','Jumlah'],[65,41,81,82,70,105,89],
    data.map(r=>[r.date.slice(0,10).split('-').reverse().join('/'),r.date.slice(11,16),r.kind?'Pemasukan':'Pengeluaran',r.cat,r.accountName,r.note,money(r.amount)]),[6],true)
 }else write('Pilih periode atau dompet lain untuk melihat transaksi.',left,y+18)
 for(let i=1;i<=pdf.getNumberOfPages();i++){
  pdf.setPage(i)
  box(left,800,width,1,lavender)
  write('SakuKita   /   Selisih = pemasukan dikurangi pengeluaran',left,818,8,false,muted)
  write(i+' / '+pdf.getNumberOfPages(),564,818,8,true,purple,'right')
 }
 return pdf.output('blob')
}
