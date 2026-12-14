const $=s=>document.querySelector(s), log=$('section'), input=$('textarea'), modal=$('dialog')
let chats=JSON.parse(localStorage.chats||'[]'), chat=chats[0]||[],busy=false,answer
function button(parent,text,action){
 const el=document.createElement('button')
 el.textContent=text
 el.onclick=action
 parent.append(el)
 return el
}
const picker=$('#model')
const modelName=id=>id===picker.options[1].value?'Llama 3.3':'Qwen 3.5'
picker.value=localStorage.model||picker.options[0].value
if(!picker.value)picker.selectedIndex=0
function updateModel(){
 localStorage.model=picker.value
 $('#think').closest('label').hidden=picker.selectedIndex===1
}
picker.onchange=updateModel
updateModel()
function message({role,content,model,stats}){
 const el=document.createElement('p')
 el.className=role
 if(role==="assistant")el.dataset.author="✦   "+modelName(model)
 el.textContent=content
 log.append(el)
 if(stats){
   const meta=document.createElement('div')
   meta.className='usage'
   meta.textContent=(stats.inputEstimated?'≈':'')+stats.input+' Input · '+(stats.outputEstimated?'≈':'')+stats.output+' Output · '+(stats.cache??'–')+' Cache · '+(stats.ms/1000).toFixed(1)+' s'
   log.append(meta)
 }
 return el
}
function bottom(){ $('article').scrollTop=$('article').scrollHeight }
function show(next){
 if(next!==chat&&!reduced.matches)log.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:240,easing:"ease-out"})
 document.body.classList.toggle('home',!next.length)
 $('#ideas').replaceChildren()
 chat=next
 input.value=''
 $('#notice').textContent=''
 log.replaceChildren()
 $('nav').replaceChildren()
 chats.forEach(c=>{
 const b=button($('nav'),'',()=>show(c))
 b.innerHTML=icon('chat')+'<span></span>'
 b.lastChild.textContent=c[0].content
 b.classList.toggle('selected',chat===c)
 })
 $('#remove').hidden=!chat.length
 if(!chat.length){
   log.innerHTML='<div id="welcome"><canvas width="1440" height="380" aria-hidden="true"></canvas><h1>Wie kann ich dir <em>helfen?</em></h1></div>'
   aurora()
   for(const [label,prompt] of [['Text verbessern','Verbessere diesen Text auf Deutsch.\n\n'],['Ideen finden','Gib mir fünf Ideen für '],['Etwas erklären','Erkläre mir in einfachen Worten ']]){
     button($('#ideas'),label,()=>{input.value=prompt;input.focus()}).insertAdjacentHTML('afterbegin',icon(['pen','star','book'][$('#ideas').children.length-1]))
   }
 }else chat.forEach(message)
 if(chat.length)bottom()
 input.focus()
}
function persist(){
 try{localStorage.chats=JSON.stringify(chats)}
 catch{$('#notice').textContent='Lokaler Speicher voll. Änderungen wurden nicht gespeichert.'}
}
$('#fresh').onclick=()=>show([])
$('#remove').onclick=()=>{
 if(confirm('Diesen Chat endgültig löschen?')){
 chats=chats.filter(c=>c!==chat)
 show(chats[0]||[])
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
api.listen(s=>{
 if(!answer)return
 const area=$('article'),stick=area.scrollHeight-area.scrollTop-area.clientHeight<80
 answer.textContent+=s
 $('#notice').textContent=''
 if(stick)bottom()
})
$('#send').onclick=async()=>{
 if(busy)return api.stop()
 const content=input.value.trim()
 if(!content)return
 if(!await api.ready())return $('#settings').click()
 if(busy)return
 const model=picker.value
 busy=true
 document.body.classList.add('sending')
 const question={role:'user',content}
 log.replaceChildren()
 chat.forEach(message)
 message(question)
 answer=message({role:'assistant',content:'',model})
 input.value=''
 input.disabled=true
 $('aside').inert=$('header').inert=true
 document.body.classList.remove('home')
 $('#send').innerHTML=icon('stop')
 $('#send').title='Stoppen'
 $('#notice').textContent=modelName(model)+' antwortet …'
 bottom()
 let error,stats
 try{({error,stats}=await api.ask([...chat,question],$('#think').checked,model))}
 catch{error='Anfrage fehlgeschlagen.'}
 const reply=answer.textContent
 answer=null
 busy=false
 document.body.classList.remove('sending')
 input.disabled=false
 $('aside').inert=$('header').inert=false

 $('#send').innerHTML=icon('send')
 $('#send').title='Senden'
 if(reply){
   if(stats&&stats.output==null){
     stats.output=Math.ceil(reply.length/4)
     stats.outputEstimated=true
   }
   chat.push(question,{role:'assistant',content:reply,model,stats})
   chats=[chat,...chats.filter(c=>c!==chat)]
 }
 show(chat)
 if(!reply)input.value=content
 $('#notice').textContent=error||''
 persist()
}
input.onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#send').click()}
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
 if(!busy&&!document.querySelector('dialog[open]')&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='n')$('#fresh').click()
}

