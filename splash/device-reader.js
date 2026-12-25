window.deviceReader=function({viewer,article,transport,locatePage,follow,next,lit}){
 const api=window.speechSynthesis,box=document.createElement('div')
 box.id='deviceSpeech';box.hidden=true
 box.innerHTML='<button type="button">▷ Read aloud</button><button type="button" disabled>Stop</button><select aria-label="Device voice"></select><select aria-label="Reading speed">'+[.75,1,1.25,1.5,1.75,2].map(x=>'<option '+(x===1?'selected':'')+' value="'+x+'">'+x+'×</option>').join('')+'</select><small role="status"></small>'
 transport.append(box)
 const [play,stop,voice,rate,status]=box.children
 let voices=[],token=0,current,queue=[],paused=false,running=false
 function populate(){
 const prior=voice.value
 voices=api?.getVoices().filter(v=>v.localService)||[]
 voice.replaceChildren(...voices.map(v=>new Option(v.name+' · '+v.lang,v.voiceURI)))
 voice.value=voices.find(v=>v.voiceURI===prior)?.voiceURI||voices.find(v=>v.lang.startsWith('en'))?.voiceURI||voices[0]?.voiceURI||''
 play.disabled=!voices.length
 status.textContent=voices.length?'':'No local voice available'
 }
 api?.addEventListener('voiceschanged',populate)
 function halt(){
 token++
 if(running){api.cancel();lit.hidden=true}
 running=false;paused=false;queue=[];current=null;stop.disabled=true;play.textContent='▷ Read aloud'
 }
 function rangeAt(block,start,end){
 const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT),r=new Range()
 let node,i=0
 while(node=walker.nextNode()){
 const j=i+node.length
 if(start>=i&&start<j)r.setStart(node,start-i)
 if(end>i&&end<=j){r.setEnd(node,end-i);return r}
 i=j
 }
 }
 function mark(chunk,index){
 const m=chunk.text.slice(index).match(/\S+/)
 if(!m)return
 const start=chunk.at+index+m.index
 const r=rangeAt(chunk.p,start,start+m[0].length)
 if(!r)return
 const page=locatePage(r);follow(page)
 const rect=r.getBoundingClientRect(),base=viewer.getBoundingClientRect()
 lit.hidden=false
 Object.assign(lit.style,{left:rect.left-base.left-3+'px',top:rect.top-base.top+'px',height:rect.height+'px',width:rect.width+6+'px'})
 }
 function speak(){
 if(!running||!viewer.open)return halt()
 const chunk=queue.shift()
 if(!chunk){halt();if(next()&&!box.hidden)start();return}
 const u=current=new SpeechSynthesisUtterance(chunk.text),stamp=token
 u.voice=voices.find(v=>v.voiceURI===voice.value)
 if(!u.voice){halt();populate();return}
 u.lang=u.voice.lang;u.rate=Number(rate.value)
 u.onboundary=e=>{if(stamp===token&&e.name==='word')mark(chunk,e.charIndex)}
 u.onend=()=>{if(stamp===token)speak()}
 u.onerror=()=>{if(stamp===token){halt();status.textContent='Voice unavailable'}}
 mark(chunk,0);api.speak(u)
 }
 function start(){
 if(!api||!voices.length)return
 halt();status.textContent=''
 const left=article.getBoundingClientRect().left
 for(const p of article.querySelectorAll('p')){
 if(!queue.length&&p.getBoundingClientRect().right<left)continue
 let text=p.textContent,offset=0
 if(!queue.length){
 const words=[...text.matchAll(/\S+/g)]
 let lo=0,hi=words.length
 while(lo<hi){
 const mid=(lo+hi)>>1,m=words[mid],r=rangeAt(p,m.index,m.index+m[0].length)
 if(r&&r.getBoundingClientRect().right<left)lo=mid+1;else hi=mid
 }
 if(!words[lo])continue
 offset=words[lo].index
 }
 for(const m of text.slice(offset).matchAll(/\S.{0,174}?(?:[.!?…]["”’]?(?=\s|$)|(?=.{0,4}$).*$)|\S.{0,174}(?=\s|$)|\S+/gu)){
 queue.push({p,text:m[0],at:offset+m.index})
 }
 }
 running=true;stop.disabled=false;play.textContent='Ⅱ Pause';api.resume();speak()
 }
 play.onclick=()=>{if(!running)return start();paused=!paused;if(paused)api.pause();else api.resume();play.textContent=paused?'▷ Resume':'Ⅱ Pause'}
 stop.onclick=halt
 viewer.addEventListener('close',halt);window.addEventListener('pagehide',halt)
 return {halt,start,show(on){halt();box.hidden=!on;if(on)populate()}}
}
