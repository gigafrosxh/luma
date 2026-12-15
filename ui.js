const $=s=>document.querySelector(s), log=$('section'), input=$('textarea'), modal=$('dialog')
let chats=JSON.parse(localStorage.chats||'[]'), chat=chats[0]||[],nextRequest=0
const pending=new Map(), unsaved=new Map(), notices=new WeakMap()
function button(parent,text,action){
 const el=document.createElement('button')
 el.textContent=text
 el.onclick=action
 parent.append(el)
 return el
}
const picker=$('#model')
for(const [id,name] of Object.entries(api.models)){
 picker.add(new Option(name+(id==='qwen4:35b-a3b'?' ⚠ 37 GB':''),id))
}
const modelName=id=>api.models[id]??(id==='llama3.3:70b-instruct-q2_K'?'Llama 3.3':'Qwen 3.5')
picker.value=localStorage.model||picker.options[0].value
if(!picker.value)picker.selectedIndex=0
const catalog=$('#catalog')
const specs=['18 GB · 256K','18 GB · 256K','23 GB · 256K','14 GB · 128K','37 GB · 1M']
for(const opt of picker.options){
 const item=button($('#choices'),'',()=>{
   picker.value=opt.value
   updateModel()
   catalog.close()
 })
 item.innerHTML='<i>'+ (opt.index===3?'G':'Q')+'</i><div><strong>'+modelName(opt.value)+'</strong><div>'+specs[opt.index]+(opt.index===4?' · Sehr knapper Speicher':'')+'</div></div><span>✓</span>'
}
$('#choose').onclick=()=>{
 catalog.showModal()
 $('#choices').children[picker.selectedIndex].focus()
}
$('#dismiss').onclick=()=>catalog.close()
catalog.onclose=()=>input.focus()
function updateModel(){
 $('#choose').textContent=modelName(picker.value)+(picker.selectedIndex===4?' ⚠':'')+'  ⌄'
 Array.from($('#choices').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===picker.selectedIndex)))
 localStorage.model=picker.value
 $('#think').closest('label').hidden=picker.value==='gpt-oss:20b'
}
picker.onchange=updateModel
updateModel()
function message({role,content,model,stats},streaming=false){
 const el=document.createElement('p')
 el.className=role
 if(role==="assistant")el.dataset.author="✦   "+modelName(model)
 el.textContent=content
 log.append(el)
 if(role==='user'&&!streaming)button(log,'Erneut bearbeiten',()=>insertDraft(content)).className='editQuestion'
 if(role==="assistant"&&content&&!streaming){
   const meta=document.createElement('div')
   meta.className='usage'
   if(stats)meta.textContent=(stats.inputEstimated?'≈':'')+stats.input+' Input · '+(stats.outputEstimated?'≈':'')+stats.output+' Output · '+(stats.cache??'–')+' Cache · '+(stats.ms/1000).toFixed(1)+' s'
   const copy=button(meta,'Kopieren',async()=>{
     try{await navigator.clipboard.writeText(content);copy.textContent='✓ Kopiert'}
     catch{copy.textContent='Kopieren fehlgeschlagen'}
     setTimeout(()=>copy.textContent='Kopieren',1800)
   })
   log.append(meta)
 }
 return el
}
function bottom(){ $('article').scrollTop=$('article').scrollHeight }
function draft(){
 if(chat.length){chat[0].draft=input.value;persist()}
 else if(unsaved.has(chat))unsaved.get(chat).draft=input.value
 else try{localStorage.newDraft=input.value}catch{$('#notice').textContent='Entwurf konnte nicht gespeichert werden.'}
}
input.oninput=draft
function insertDraft(text){
 if(input.value&&input.value!==text&&!confirm('Aktuellen Entwurf ersetzen?'))return
 input.value=text
 draft()
 input.focus()
}
const search=$('#search')
search.oninput=renderNav
function renderNav(){
 const query=search.value.trim().toLowerCase()
 $('nav').replaceChildren()
 for(const c of [...unsaved.keys(),...chats]){
   const request=pending.get(c)
   const title=c[0]?.content??unsaved.get(c).title
   const b=button($('nav'),'',()=>show(c))
   b.innerHTML=icon('chat')+'<span></span>'
   b.lastChild.textContent=title
   if(request){
     b.classList.add('responding')
     b.title='Antwort läuft'
   }
   b.hidden=![title,request?.question.content??'',...c.map(m=>m.content)].some(text=>text.toLowerCase().includes(query))
   b.classList.toggle('selected',chat===c)
 }
}
function markdown(){
 return chat.map(m=>'## '+(m.role==='user'?'Du':modelName(m.model))+'\n\n'+m.content).join('\n\n')
}
$('#export').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([markdown()],{type:'text/markdown;charset=utf-8'}))
 link.download='Luma-'+new Date().toISOString().slice(0,10)+'.md'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function show(next){
 if(next!==chat&&!reduced.matches)log.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:240,easing:"ease-out"})
 chat=next
 const request=pending.get(chat)
 document.body.classList.toggle('home',!chat.length&&!request)
 document.body.classList.toggle('sending',!!request)
 $('#send').innerHTML=icon(request?'stop':'send')
 $('#send').title=request?'Stoppen':'Senden'
 $('#send').disabled=!!request?.stopping
 input.value=chat.length?(chat[0].draft||''):(unsaved.get(chat)?.draft??localStorage.newDraft??'')
 $('#notice').textContent=request?request.status:(notices.get(chat)||'')
 $('#ideas').replaceChildren()
 log.replaceChildren()
 renderNav()
 $('#export').hidden=!chat.length
 $('#remove').hidden=!chat.length&&!unsaved.has(chat)
 if(!chat.length&&!request){
   log.innerHTML='<div id="welcome"><canvas width="1440" height="380" aria-hidden="true"></canvas><h1>Wie kann ich dir <em>helfen?</em></h1></div>'
   aurora()
   for(const [label,prompt] of [['Text verbessern','Verbessere diesen Text auf Deutsch.\n\n'],['Ideen finden','Gib mir fünf Ideen für '],['Etwas erklären','Erkläre mir in einfachen Worten ']]){
     button($('#ideas'),label,()=>{insertDraft(prompt)}).insertAdjacentHTML('afterbegin',icon(['pen','star','book'][$('#ideas').children.length-1]))
   }
 }else chat.forEach(entry=>message(entry))
 if(request){
   message(request.question,true)
   request.answer=message({role:'assistant',content:request.reply,model:request.model},true)
 }
 if(chat.length||request)bottom()
 input.focus()
}
function persist(){
 try{localStorage.chats=JSON.stringify(chats)}
 catch{$('#notice').textContent='Lokaler Speicher voll. Änderungen wurden nicht gespeichert.'}
}
$('#fresh').onclick=()=>show([])
$('#remove').onclick=()=>{
 if(confirm('Diesen Chat endgültig löschen?')){
 const request=pending.get(chat)
 if(request)api.stop(request.id)
 pending.delete(chat)
 unsaved.delete(chat)
 chats=chats.filter(c=>c!==chat)
 show(chats[0]||unsaved.keys().next().value||[])
 persist()
 }
}
$('#settings').onclick=async()=>{
 $('#state').textContent=await api.ready()?'Schlüssel vorhanden':'Schlüssel erforderlich'
 modal.showModal()
}
modal.onclose=()=>$('#secret').value=''
$('#cancel').onclick=()=>modal.close()
async function save(value){
 try{await api.save(value);modal.close();input.focus()}
 catch{$('#state').textContent='Speichern fehlgeschlagen.'}
}
$('#save').onclick=()=>{if($('#secret').value.trim())save($('#secret').value.trim())}
$('#forget').onclick=()=>save('')
api.listen((id,part)=>{
 const request=[...pending.values()].find(entry=>entry.id===id)
 if(!request)return
 request.reply+=part
 if(!request.stopping)request.status=''
 if(pending.get(chat)!==request)return
 const area=$('article'),stick=area.scrollHeight-area.scrollTop-area.clientHeight<80
 request.answer.textContent=request.reply
 $('#notice').textContent=request.status
 if(stick)bottom()
})
$('#send').onclick=async()=>{
 const target=chat
 const running=pending.get(target)
 if(running){
   if(running.stopping)return
   running.stopping=true
   running.status='Antwort wird gestoppt …'
   $('#send').disabled=true
   $('#notice').textContent=running.status
   return api.stop(running.id)
 }
 const original=input.value,content=original.trim()
 if(!content)return
 const ready=await api.ready()
 if(chat!==target||input.value!==original||pending.has(target))return
 if(!ready)return $('#settings').click()
 const model=picker.value,think=$('#think').checked
 const question={role:'user',content}
 const request={id:++nextRequest,question,model,reply:'',status:modelName(model)+' antwortet …'}
 pending.set(target,request)
 notices.delete(target)
 if(target.length)delete target[0].draft
 else{
   if(!unsaved.has(target))localStorage.removeItem('newDraft')
   unsaved.set(target,{title:content,draft:''})
 }
 show(target)
 let error,stats,reply
 try{({error,stats,reply}=await api.ask(request.id,[...target,question],think,model))}
 catch{error='Anfrage fehlgeschlagen.';reply=request.reply}
 if(pending.get(target)!==request)return
 pending.delete(target)
 if(reply){
   if(stats&&stats.output==null){
     stats.output=Math.ceil(reply.length/4)
     stats.outputEstimated=true
   }
   const nextDraft=unsaved.get(target)?.draft
   if(nextDraft)question.draft=nextDraft
   target.push(question,{role:'assistant',content:reply,model,stats})
   unsaved.delete(target)
   chats=[target,...chats.filter(c=>c!==target)]
 }else if(target.length)target[0].draft||=original
 else unsaved.get(target).draft||=original
 notices.set(target,error||'')
 if(chat===target)show(target)
 else renderNav()
 persist()
}
input.onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
   e.preventDefault()
   if(!pending.has(chat))$('#send').click()
 }
}
show(chat)

document.body.classList.toggle('light',localStorage.theme==='light')
function theme(){
 $('#theme').innerHTML=document.body.classList.contains('light')?'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 13A9 9 0 0111 3a9 9 0 1010 10Z"/></svg>':icon('sun')
 if(reduced.matches&&$('canvas'))aurora()
}
theme()
$('#theme').onclick=()=>{
 localStorage.theme=document.body.classList.toggle('light')?'light':'dark'
 theme()
}

$('#panel').onclick=()=>document.body.classList.toggle('collapsed')
if(navigator.platform.includes('Mac'))$('kbd').textContent='⌘ N'
document.onkeydown=e=>{
 if(!document.querySelector('dialog[open]')&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
   e.preventDefault()
   document.body.classList.remove('collapsed')
   search.focus()
 }
 if(!document.querySelector('dialog[open]')&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='n'){
   e.preventDefault()
   $('#fresh').click()
 }
}

