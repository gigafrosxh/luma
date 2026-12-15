const {contextBridge,ipcRenderer:i}=require('electron')
contextBridge.exposeInMainWorld('api',{
 models:i.sendSync('models'),
 ready:()=>i.invoke('ready'),save:k=>i.invoke('save',k),
 ask:(id,m,t,model)=>i.invoke('ask',id,m,t,model),stop:id=>i.send('stop',id),
 listen:f=>i.on('part',(_,id,s)=>f(id,s))
})
