const {app,net}=require('electron')
app.setPath('userData',require('fs').mkdtempSync(require('os').tmpdir()+'/luma-'))
process.env.AI_API_KEY='test'
let calls=0
Object.defineProperty(net,'fetch',{value:async(url,opt)=>{
 const body=JSON.parse(opt.body)
 const prompt=body.messages.at(-1).content
 if(prompt==='Hintergrundtest'){
   return new Response(new ReadableStream({
     start(stream){
       stream.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Teil A"}}]}\n\n'))
       opt.signal.addEventListener('abort',()=>stream.error(opt.signal.reason),{once:true})
     }
   }))
 }
 if(prompt==='Zweiter Chat'){
   return new Response('data: {"choices":[{"delta":{"content":"Antwort B"}}]}\n\ndata: [DONE]\n\n')
 }
 const sampling={reasoning_effort:'none',temperature:0.7,top_p:0.8,presence_penalty:1.5}
 if(!body.stream_options.include_usage||body.max_tokens!==16384||!body.stream)throw Error('Ausgabelimit oder Streaming')
 for(const [key,value] of Object.entries(sampling)){
   if((calls!==1&&calls!==3)?body[key]!==value:key in body)throw Error(key)
 }
 if(body.messages.some(m=>'model' in m||'stats' in m))throw Error('metadata')
 if(body.model!==["qwen3.8:27b", "qwen3.6:27b", "qwen3.6:35b", "gpt-oss:20b", "qwen4:35b-a3b"][calls]||body.messages.length!==1+2*calls++)throw Error()
 const usage=calls===5?'':'data: {"choices":[],"usage":{"prompt_tokens":120,"completion_tokens":30,"prompt_tokens_details":{"cached_tokens":64}}}\n\n'
 return new Response('data: {"choices":[{"delta":{"content":"Grüße"}}]}\n\n'+usage+'data: [DONE]\n\n')
}})
app.on('browser-window-created',(_,win)=>{
 win.webContents.once('did-finish-load',async()=>{
 try{
 await win.webContents.executeJavaScript(`(async()=>{
 for(let n=1;n<=5;n++){
 if(picker.options.length!==5)throw Error('models')
 $('#choose').click()
 $('#choices').children[n-1].click()
 if(catalog.open||picker.selectedIndex!==n-1)throw Error('catalog')
 if($('#think').closest('label').hidden!==(n===4)||localStorage.model!==picker.value)throw Error('picker')
 $('#think').checked=n===2
 input.value=n===1?'a'.repeat(7000):'Hallo'
 await $('#send').onclick()
 if(chat.length!==2*n||chat.at(-1).content!=='Grüße')throw Error('Antwort '+n+': '+chat.length+' Nachrichten. '+$('#notice').textContent)
 }
 if(chat[1].stats.cache!==64||!chat.at(-1).stats.outputEstimated)throw Error('usage')
 if(!markdown().includes('## GPT-OSS 20B'))throw Error('export')
 search.value='xyz-not-found'
 search.oninput()
 if(!$('nav button').hidden)throw Error('search')
 search.value=''
 $('.editQuestion').click()
 if(input.value.length!==7000)throw Error('edit')
 $('#fresh').click()
 $('nav button').click()
 if(input.value.length!==7000)throw Error('draft')
 $('#insights').click()
 $('#engine').selectedIndex=2
 $('#engine').onchange()
 if($('#summary strong').textContent!=='150'||document.querySelectorAll('#heat button').length!==182)throw Error(document.getElementById("summary").innerText+' heat '+document.querySelectorAll('#heat button').length)
 if(getComputedStyle($('#watts')).opacity!=='1')throw Error('watts hidden')
 $('#watts').value=150
 $('#watts').oninput()
 if(!$('#power').textContent.includes('mWh'))throw Error('power')
 $('#heat .level5').click()
 if(!$('#day').value)throw Error('day')
 $('#leave').click()
 window.confirm=()=>true
 $('#remove').click()
 if(localStorage.chats!=='[]')throw Error('delete')
 })()`)
 await win.webContents.executeJavaScript(`(async()=>{
 const send=text=>{
   input.value=text
   return $('#send').onclick()
 }
 const first=send('Hintergrundtest')
 for(let i=0;i<200&&$('.assistant')?.textContent!=='Teil A';i++){
   await new Promise(resolve=>setTimeout(resolve,20))
 }
 if($('.assistant')?.textContent!=='Teil A')throw Error('Erster Stream startete nicht')
 if(!$('nav button').classList.contains('responding'))throw Error('Laufstatus fehlt')
 if(input.disabled)throw Error('Entwurf während Antwort blockiert')
 input.value='Nächste Frage'
 input.oninput()
 input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',cancelable:true}))
 if($('#send').disabled)throw Error('Enter hat die Antwort gestoppt')
 $('#choose').click()
 if(!catalog.open)throw Error('Modellmenü ist blockiert')
 $('#dismiss').click()
 $('#insights').click()
 if(!$('#leave').closest('dialog').open)throw Error('Statistik ist blockiert')
 $('#leave').click()
 $('#fresh').click()
 if(input.disabled||$('#send').title!=='Senden')throw Error('Neuer Chat ist blockiert')
 await send('Zweiter Chat')
 if(chat.at(-1)?.content!=='Antwort B')throw Error('Zweiter Chat erhielt eine falsche Antwort')
 input.value='Entwurf B'
 input.oninput()
 $('nav button.responding').click()
 if($('.assistant')?.textContent!=='Teil A'||$('#send').title!=='Stoppen')throw Error('Laufender Stream wurde nicht wiederhergestellt')
 $('#send').click()
 await first
 if(chat.at(-1)?.content!=='Teil A'||$('#notice').textContent!=='Abgebrochen.')throw Error('Stopp betraf den falschen Stream')
 if(input.value!=='Nächste Frage')throw Error('Entwurf während Antwort ging verloren')
 Array.from($('nav').children).find(el=>el.textContent==='Zweiter Chat').click()
 if(input.value!=='Entwurf B'||chat.at(-1)?.content!=='Antwort B')throw Error('Zweiter Chat oder Entwurf wurde verändert')
 })()`)
 console.log('PASS',calls);app.exit(0)
 }catch(e){console.error(e);app.exit(1)}
 })
})
require('./main')




