const paths={
 panel:'M3 5Q3 3 5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19Z M9 3V21',
 plus:'M5 12H19M12 5V19',send:'M12 20V4M5 11L12 4 19 11',
 gear:'M14 9a5 5 0 1 1-3-3L15 2h6v5h-3v3h-3l-2 2 M7 14h.1',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 trash:'M4 6H20M9 6V3H15V6M6 6L7 21H17L18 6M10 10v7m4-7v7',
 think:'M9 18H15M10 21h4M9 15C9 13 5 12 5 8a7 6 0 1 1 14 0c0 4-4 5-4 7',
 pen:'M4 16L17 3Q18 2 21 6L8 19 3 21Z M14 6l4 4',
 star:'M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3ZM19 2V8M16 5H22',
 book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
 chat:'M21 11a9 9 0 1 1-17 4L3 21 9 19',
 stop:'M6 6H18V18H6Z'}
function icon(name){return '<svg width="18" height="18" viewBox="0 0 24 24" fill="'+(name==='stop'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)))

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let frame
function aurora(){
 cancelAnimationFrame(frame)
 const canvas=document.querySelector('canvas'),c=canvas.getContext('2d')
 const {sin,cos,PI}=Math
 let last=-100,hover=0
 canvas.onpointermove=e=>hover=e.offsetX/canvas.clientWidth-.5
 canvas.onpointerleave=()=>hover=0
 let shift=0
 function draw(ms){
   if(!canvas.isConnected)return
   if(!reduced.matches)frame=requestAnimationFrame(draw)
   if(ms-last<32)return
   last=ms
   const t=reduced.matches?0:ms*.00065
   shift+=(hover-shift)*.06
   c.clearRect(0,0,1440,380)
   const light=document.body.classList.contains('light')
   c.globalCompositeOperation=light?'source-over':'lighter'
   const g=c.createLinearGradient(0,0,1440,0)
   ;['#138cff00','#207bff','#28b9ff','#675aff','#bc52ff','#ff639e','#ff639e00'].forEach((v,i)=>g.addColorStop(i/6,v))
   c.strokeStyle=g
   c.lineWidth=1.6
   for(let j=0;j<82;j++){
     const v=j/81
     c.beginPath()
     for(let x=0;x<=1440;x+=6){
       const u=(x-720)/720
       const phase=7*u+1.6*v+.6*sin(t)+shift
       const y=192+sin(PI*u)*((93+35*cos(t+u*5))*sin(phase)+64*(v-.5)*cos(8*u-t))+20*sin(11*u+t+v*4)
       c.lineTo(x,y)
     }
     c.globalAlpha=light?.19:.075+.045*cos(6*v)
     c.stroke()
   }
   for(let i=1;i<95;i++){
     c.globalAlpha=.35+.32*sin(t*2+i)
     c.fillStyle=light?'#6651d8':'#c0d8ff'
     c.beginPath()
     c.arc(720+630*sin(i*521),190+152*cos(i*71)+14*sin(t+i),i%8===0?2.7:1.35,0,7)
     c.fill()
   }
   c.globalAlpha=1
   const halo=c.createRadialGradient(720,190,0,720,190,145)
   halo.addColorStop(0,'#846affbb')
   halo.addColorStop(1,'#674aff00')
   c.fillStyle=halo
   c.fillRect(575,45,290,290)
   c.save()
   c.translate(720,190)
   c.rotate(.1*sin(t))
   const r=73+6*sin(2*t)
   c.fillStyle=light?'#593ce7':'white'
   c.beginPath()
   c.moveTo(0,-r)
   for(let i=0;i<4;i++){c.quadraticCurveTo(6,-6,r,0);c.rotate(PI/2)}
   c.fill()
   c.restore()
 }
 draw(0)
}
reduced.onchange=()=>{if(document.querySelector('canvas'))aurora()}
