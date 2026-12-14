{
const panel=document.createElement('dialog')
panel.id='analytics'
panel.innerHTML=`
<div class="row"><b>Statistik</b><button id="leave" aria-label="Schließen">✕</button></div>
<div class="row filters"><select id="scope" aria-label="Chat"></select><select id="engine" aria-label="Modell"><option value="">Alle Modelle</option></select>
<select id="range" aria-label="Zeitraum"><option value="7">7 Tage</option><option value="30">30 Tage</option><option value="90">90 Tage</option><option value="0" selected>Gesamt</option></select>
<input type="date" id="day" aria-label="Einzelner Tag"></div>
<div id="summary"></div>
<div class="tile"><div class="row"><strong>Aktivität</strong><span id="period"></span><select id="metric" aria-label="Heatmap-Metrik"><option value="tokens">Tokens</option><option value="input">Input</option><option value="output">Output</option><option value="cache">Cache</option><option value="count">Antworten</option><option value="ms">Dauer</option><option value="energy">Strom</option></select></div>
<div id="heat"></div><div class="row"><span id="readout">Tag auswählen, um Details zu sehen</span><span>Wenig ░▒▓ Viel</span></div></div>
<div class="graphs"><div class="tile"><div class="row"><strong>Tagesverlauf</strong><span class="blue">● Input</span><span class="pink">● Output</span></div><div id="trend"></div></div>
<div class="tile"><strong>Tokens je Modell</strong><div id="split"></div></div></div>
<div class="tile"><div class="row"><strong>Stromschätzung</strong><label>Serverleistung <input type="number" id="watts" min="0" max="100000" placeholder="Watt"> W</label><strong id="power"></strong></div>
Antwortdauer × angenommene mittlere Leistung, inklusive Lade- und Wartezeit. Keine Messung.</div>
<div class="tile"><strong>Details nach Chat und Modell</strong><div id="breakdown"></div></div>
<div class="note">Lokale Daten ab diesem Update. Beim Löschen eines Chats verschwinden seine Werte. ≈ enthält Schätzungen mit rund vier Zeichen pro Token. Cache ist Teil des Inputs. „–“ bedeutet unbekannt, * bedeutet unvollständig.</div>`
document.body.append(panel)
const scope=$('#scope'),engine=$('#engine'),range=$('#range'),day=$('#day'),metric=$('#metric'),watts=$('#watts')

watts.value=localStorage.watts||''
const fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2})
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
function offset(date,n){
 const d=new Date(date+'T12:00:00')
 d.setDate(d.getDate()+n)
 return dateKey(d)
}
function aggregate(rows){
 const a={input:0,output:0,cache:null,ms:0,count:rows.length}
 let known=0
 for(const r of rows){
   for(const k of ['input','output','ms'])a[k]+=r[k]
   if(r.cache!=null){known++;a.cache=(a.cache??0)+r.cache}
   a.inputEstimated||=r.inputEstimated
   a.outputEstimated||=r.outputEstimated
 }
 a.partial=known<rows.length
 a.tokens=a.input+a.output
 a.tokensEstimated=a.inputEstimated||a.outputEstimated
 a.energy=watts.valueAsNumber>0&&watts.validity.valid?a.ms*watts.valueAsNumber/3600000:null
 return a
}
function value(a,k){
 if(a[k]==null)return '–'
 if(k==='energy')return '≈ '+fmt(a.energy*1000)+' mWh'
 if(k==='ms')return fmt(a.ms/1000)+' s'
 return (a[k+'Estimated']?'≈ ':'')+fmt(a[k])+(k==='cache'&&a.partial?'*':'')
}
function group(rows,key){
 const groups=new Map()
 for(const r of rows){
   if(!groups.has(r[key]))groups.set(r[key],[])
   groups.get(r[key]).push(r)
 }
 return [...groups].map(([name,list])=>[name,aggregate(list)]).sort((a,b)=>b[1].tokens-a[1].tokens)
}
let rows=[]
function render(){
 const today=dateKey(new Date()),end=day.value&&day.value<offset(today,-174)?day.value:today
 const start=+range.value?offset(today,1-range.value):'0000-01-01'
 const all=rows.filter(r=>(!scope.value||r.chat===scope.value)&&(!engine.value||r.model===engine.value)&&(day.value||r.date>=start))
 const selected=all.filter(r=>!day.value||r.date===day.value)
 const a=aggregate(selected)
 $('#summary').innerHTML=Object.entries({tokens:'Tokens',input:'Input',output:'Output',cache:'Cache',count:'Antworten',ms:'Dauer'}).map(([k,label])=>'<div>'+label+'<strong>'+value(a,k)+'</strong></div>').join('')
 $('#power').textContent=value(a,'energy')
 const days=new Map(group(all,'date')),key=metric.value
 const last=offset(end,6-(new Date(end+'T12:00:00').getDay()+6)%7)
 const first=offset(last,-181)
 const dates=Array.from({length:182},(_,i)=>offset(first,i))
 const peak=Math.max(1,...dates.map(d=>days.get(d)?.[key]||0))
 const short=d=>d.slice(8)+'.'+d.slice(5,7)+'.'
 $('#period').textContent=short(first)+' – '+short(end)+end.slice(0,4)
 const heat=$('#heat')
 heat.replaceChildren()
 $('#readout').textContent=day.value?'Filter entfernen mit erneutem Klick':a.count?'Tag auswählen für Details':'Keine Antworten in dieser Auswahl'
 for(const d of dates){
   const item=days.get(d)
   const b=button(heat,'',()=>{day.value=day.value===d?'':d;render()})
   b.disabled=d>today||(!day.value&&d<start)
   b.className=item?.[key]>0?'level'+Math.ceil(5*Math.sqrt(item[key]/peak)):''
   if(d===day.value)b.classList.add('picked')
   b.title=short(d)+d.slice(0,4)+' · '+(item?value(item,key)+' '+metric.selectedOptions[0].text:'Keine Antworten')
   b.setAttribute('aria-label',b.title)
   b.onmouseenter=b.onfocus=()=>$('#readout').textContent=b.title
 }
 const series=Array.from({length:Math.min(+range.value||14,14)},(_,i)=>i)
 const points=series.map(i=>offset(end,i-series.length+1))
 const max=Math.max(1,...points.map(d=>days.get(d)?.tokens||0))
 $('#trend').innerHTML='<svg viewBox="0 0 420 110" width="100%">'+points.map((d,i)=>{
   const v=days.get(d)||aggregate([]),w=420/points.length,x=i*w+3,h=v.input/max*100,o=v.output/max*100
   return `<g><title>${short(d)} · ${value(v,'input')} Input · ${value(v,'output')} Output</title><rect x="${x}" y="5" width="${w-6}" height="100" rx="4" fill="currentColor" opacity=".06"/><rect x="${x}" y="${105-h}" width="${w-6}" height="${h}" fill="#769eff"/><rect x="${x}" y="${105-h-o}" width="${w-6}" height="${o}" fill="#c185fa"/></g>`
 }).join('')+'</svg><div class="row">'+short(points[0])+'<span>'+short(end)+'</span></div>'
 const split=$('#split')
 split.replaceChildren()
 for(const [id,v] of group(selected,'model')){
   const line=document.createElement('div')
   line.textContent=modelName(id)+' · '+value(v,'tokens')+' ('+Math.round(100*v.tokens/(a.tokens||1))+' %)'
   const bar=document.createElement('progress')
   bar.max=a.tokens||1
   bar.value=v.tokens
   split.append(line,bar)
 }
 if(!selected.length)split.textContent='Noch keine Daten'
 const table=document.createElement('table')
 table.innerHTML='<tr><th>Chat</th><th>Modell</th><th>Input</th><th>Output</th><th>Cache</th><th>Dauer</th><th>Strom</th></tr>'
 for(const [id,v] of group(selected,'pair')){
   const [index,model]=id.split('|')
   const tr=table.insertRow()
   for(const s of [scope.options[+index+1].text,modelName(model),...['input','output','cache','ms','energy'].map(k=>value(v,k))]){
     const cell=tr.insertCell()
     cell.textContent=cell.title=s
   }
 }
 $('#breakdown').replaceChildren(table)
}
$('#insights').onclick=()=>{
 rows=[]
 engine.options.length=1
 const ids=new Set([...Object.keys(api.models),...chats.flat().filter(m=>m.stats).map(m=>m.model)])
 for(const id of ids)engine.add(new Option(modelName(id),id))
 scope.replaceChildren(new Option('Alle Chats',''))
 chats.forEach((c,i)=>{
   scope.add(new Option((i+1)+' · '+c[0].content.slice(0,60),String(i)))
   for(const m of c)if(m.stats)rows.push({...m.stats,model:m.model,chat:String(i),pair:i+'|'+m.model,date:dateKey(new Date(m.stats.at))})
 })
 render()
 panel.showModal()
}
$('#leave').onclick=()=>panel.close()
for(const x of [scope,engine,metric])x.onchange=render
range.onchange=()=>{day.value='';render()}
day.onchange=()=>{range.value='0';render()}
watts.oninput=()=>{if(watts.validity.valid)localStorage.watts=watts.value;render()}
}
