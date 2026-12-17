(()=>{
const root=document.documentElement,stage=document.getElementById('stage')
function fit(){
 const v=window.visualViewport
 if(v&&Math.abs(v.scale-1)>.03)return
 const w=Math.floor(Math.min(innerWidth,v?v.width:innerWidth)),h=Math.floor(Math.min(innerHeight,v?v.height:innerHeight))
 if(!w||!h)return
 const portrait=w<=h
 const scale=portrait?Math.min(w/402,h/714,2.8):Math.min(1,w/900,h/500)
 const width=portrait?402:Math.min(Math.floor(w/scale),Math.floor(h/scale*2.27))
 const height=portrait?714:Math.min(Math.floor(h/scale),Math.floor(width*.83))
 const top=Math.min(96,Math.floor(height*.088)),gap=Math.max(6,Math.floor(height*.012))
 const board=Math.min(height-top-2*gap,Math.floor(width*.55))
 root.classList.toggle('phone',portrait)
 root.classList.toggle('wide',!portrait)
 stage.classList.toggle('short',height<720)
 const vars={sw:width,sh:height,sx:(w-width*scale)/2,sy:(h-height*scale)/2,head:top,pad:gap,board,fontsize:Math.min(19,Math.max(14,height*.017))}
 for(const [key,value] of Object.entries(vars))stage.style.setProperty('--'+key,value+'px')
 stage.style.setProperty('--scale',scale)
 compact()
}
function compact(){
 const a=document.getElementById('action')
 a.classList.remove('tight')
 if(a.scrollHeight>a.clientHeight+1)a.classList.add('tight')
}
window.addEventListener('resize',fit)
window.addEventListener('pageshow',fit)
if(window.visualViewport)visualViewport.addEventListener('resize',fit)
new MutationObserver(compact).observe(document.getElementById('action'),{childList:true})
document.addEventListener('change',compact)
document.addEventListener('click',e=>{
 const summary=e.target.closest('#action summary')
 if(!summary)return
 e.preventDefault()
 const fields=Array.from(summary.parentElement.querySelectorAll('input'))
 popup('<h2>编辑五位玩家昵称</h2>')
 const article=document.querySelector('article')
 for(const input of fields){
 const copy=input.cloneNode()
 copy.value=input.value
 copy.oninput=()=>input.value=copy.value
 article.append(copy)
 }
})
fit()
})()

