const {app,net}=require('electron')
app.setPath('userData',require('fs').mkdtempSync(require('os').tmpdir()+'/luma-'))
process.env.AI_API_KEY='test'
let calls=0
Object.defineProperty(net,'fetch',{value:async(url,opt)=>{
 const body=JSON.parse(opt.body)
 const sampling={reasoning_effort:'none',temperature:0.7,top_p:0.8,presence_penalty:1.5}
 if(body.max_tokens!==16384||!body.stream)throw Error('Ausgabelimit oder Streaming')
 for(const [key,value] of Object.entries(sampling)){
   if((calls===0||calls===3)?body[key]!==value:key in body)throw Error(key)
 }
 if(body.messages.some(m=>'model' in m))throw Error('metadata')
 if(body.model!==(calls===2?'llama3.3:70b-instruct-q2_K':'qwen3.5:35b-a3b')||body.messages.length!==1+2*calls++)throw Error()
 return new Response('data: {"choices":[{"delta":{"content":"Grüße"}}]}\n\ndata: [DONE]\n\n')
}})
app.on('browser-window-created',(_,win)=>{
 win.webContents.once('did-finish-load',async()=>{
 try{
 await win.webContents.executeJavaScript(`(async()=>{
 for(let n=1;n<=4;n++){
 picker.selectedIndex=n===3?1:0
 picker.dispatchEvent(new Event('change'))
 if($('#think').closest('label').hidden!==(n===3)||localStorage.model!==picker.value)throw Error('picker')
 $('#think').checked=n===2
 input.value=n===1?'a'.repeat(7000):'Hallo'
 await $('#send').onclick()
 if(chat.length!==2*n||chat.at(-1).content!=='Grüße')throw Error($('#notice').textContent)
 }
 window.confirm=()=>true
 $('#remove').click()
 if(localStorage.chats!=='[]')throw Error('delete')
 })()`)
 console.log('PASS',calls);app.exit(0)
 }catch(e){console.error(e);app.exit(1)}
 })
})
require('./main')

