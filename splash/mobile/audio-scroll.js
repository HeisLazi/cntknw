let voiceRange=null
viewer.trackVoice=range=>{
 voiceRange=range
 if(!range||!flowing())return false
 positionNarration(true)
 return true
}
function positionNarration(center=false){
 const pane=R('textPane'),bar=R('lit')
 if(!flowing()||!pane.clientHeight||(!voiceRange&&!lastLine))return
 const bounds=pane.getBoundingClientRect(),base=viewer.getBoundingClientRect()
 const rect=article.getBoundingClientRect()
 const word=voiceRange?.getClientRects()[0]
 if(voiceRange&&!word)return
 const top=word?word.top:rect.top+lastLine.top
 const left=word?word.left:rect.left+lastLine.left
 const height=word?word.height:lastLine.h
 const width=word?word.width:lastLine.right-lastLine.left
 const y=top-bounds.top
 const delta=y+(height-pane.clientHeight)/2
 if(center&&Math.abs(delta)>3){
   const dest=pane.scrollTop+Math.max(rect.top-bounds.top,delta)
   pane.scrollTo({top:dest,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(delta)>pane.clientHeight?'instant':'smooth'})
 }
 bar.hidden=y<0||y+height>pane.clientHeight
 Object.assign(bar.style,{top:top-base.top-1+'px',left:left-base.left-4+'px',width:width+8+'px',height:height+2+'px'})
}
