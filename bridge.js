const {contextBridge,ipcRenderer:i}=require('electron')
contextBridge.exposeInMainWorld('api',{
 models:i.sendSync('models'),
 ready:()=>i.invoke('ready'),save:k=>i.invoke('save',k),
 ask:(m,t,model)=>i.invoke('ask',m,t,model),stop:()=>i.send('stop'),
 listen:f=>i.on('part',(_,s)=>f(s))
})
