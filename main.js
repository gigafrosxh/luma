const {app,BrowserWindow,ipcMain,safeStorage,net}=require('electron')
const fs=require('node:fs'), path=require('node:path')
const active=new Map()
app.whenReady().then(()=>{
 const file=path.join(app.getPath('userData'),'access.bin')
 function key(){
   try{return safeStorage.decryptString(fs.readFileSync(file))}
   catch{return process.env.AI_API_KEY}
 }
 const models={
  "qwen3.8:27b": "Qwen3.8 27B",
  "qwen3.6:27b": "Qwen3.6 27B",
  "qwen3.6:35b": "Qwen3.6 35B-A3B",
  "gpt-oss:20b": "GPT-OSS 20B",
  "qwen4:35b-a3b": "Qwen4 35B-A3B"
}
 ipcMain.on('models',e=>{e.returnValue=models})
 ipcMain.handle('ready',()=>!!key())
 ipcMain.handle('save',(_,value)=>{
   if(value)fs.writeFileSync(file,safeStorage.encryptString(value))
   else fs.rmSync(file,{force:true})
   return !!key()
 })
 ipcMain.on('stop',(e,id)=>active.get(e.sender.id+':'+id)?.abort())
 ipcMain.handle('ask',async(e,id,history,think,model)=>{
   const requestId=e.sender.id+':'+id
   const stats={at:Date.now()}
   let reply=''
   const error=await generate()
   stats.ms=Date.now()-stats.at
   return {error,stats,reply}
   async function generate(){
   if(!Object.hasOwn(models,model))return 'Unbekanntes Modell.'
   const gpt=model==='gpt-oss:20b'
   history=history.map(({role,content})=>({role,content}))
   if(active.has(requestId))return 'Anfrage läuft bereits.'
   const controller=new AbortController()
   active.set(requestId,controller)
   const timer=setTimeout(()=>controller.abort('timeout'),30*60*1000)
   try{
     const messages=history.slice(-1)
     // Approximate token budget, retaining complete pairs.
     const cost=m=>Buffer.byteLength(m.content)+32
     // Keep some room for generation even with long histories.
     // The server enforces the shared context independently of max_tokens.
     let left=16384-4096-256-cost(messages[0])
     if(left<0)return 'Bitte kürze deine Nachricht.'
     for(let i=history.length-3;i>=0;i-=2){
       left-=cost(history[i])+cost(history[i+1])
       if(left<0)break
       messages.unshift(history[i],history[i+1])
     }
     stats.input=Math.ceil(messages.reduce((n,m)=>n+m.content.length+12,0)/4)
     stats.inputEstimated=true
     const request=includeUsage=>net.fetch('https://ai-api.fnsndn.at/v1/chat/completions',{
       method:'POST',redirect:'error',signal:controller.signal,
       headers:{Authorization:'Bearer '+key(),'Content-Type':'application/json'},
       body:JSON.stringify({model,messages,stream:true,stream_options:includeUsage?{include_usage:true}:undefined,
         max_tokens:16384,
         ...(gpt||think?{}:{reasoning_effort:'none',temperature:0.7,top_p:0.8,presence_penalty:1.5})})
     })
     let res=await request(true)
     if(res.status===400&&/stream_options|include_usage/i.test(await res.clone().text()))res=await request(false)
     if(!res.ok)return ({404:'Modell auf dem Server nicht gefunden. Prüfe Installation und Freigabe.',401:'API-Key ungültig. Bitte in den Einstellungen ändern.',429:'Zu viele Anfragen. Bitte kurz warten.'})[res.status]||'Serverfehler HTTP '+res.status
     let limited=false,buffer='',received=false,finished=false
     for await(const part of res.body.pipeThrough(new TextDecoderStream())){
       const lines=(buffer+part).split('\n')
       buffer=lines.pop()
       for(const line of lines){
         if(!line.startsWith('data:'))continue
         const data=line.slice(5).trim()
         if(data==='[DONE]')return limited?'Ausgabelimit erreicht.':received?'':'Keine Textantwort. Versuche es ohne Denkmodus.'
         const packet=JSON.parse(data)
         const usage=packet.usage
         if(usage){
           const valid=n=>Number.isSafeInteger(n)&&n>=0
           if(valid(usage.prompt_tokens)){
             stats.input=usage.prompt_tokens
             stats.inputEstimated=false
           }
           if(valid(usage.completion_tokens))stats.output=usage.completion_tokens
           const cached=usage.prompt_tokens_details?.cached_tokens??usage.cached_tokens
           if(valid(cached))stats.cache=cached
         }
         const choice=packet.choices?.[0]
         if(choice?.delta?.content){
           received=true
           reply+=choice.delta.content
           e.sender.send('part',id,choice.delta.content)
         }
         if(choice?.finish_reason==='length')limited=true
         if(choice?.finish_reason==='stop')finished=true
       }
     }
     return limited?'Ausgabelimit erreicht.':finished&&received?'':'Antwort unvollständig.'
   }catch{
     return controller.signal.aborted?(controller.signal.reason==='timeout'?'Zeitlimit erreicht.':'Abgebrochen.'):'Verbindung fehlgeschlagen. Prüfe Netzwerk und Server.'
   }finally{clearTimeout(timer);active.delete(requestId)}
   }
 })
 const win=new BrowserWindow({width:1060,height:760,minWidth:760,minHeight:560,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'bridge.js')}})
 win.loadFile('index.html')
 win.on('closed',()=>app.quit())
})
