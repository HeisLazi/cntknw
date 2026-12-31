function galleryPicker(input,label){
 function node(p,tag,title,cls){const el=document.createElement(tag);el.textContent=title||'';if(cls)el.className=cls;p.append(el);return el}
 const trigger=node(input.parentElement,'button','','choiceTrigger')
 input.before(trigger);input.hidden=true
 trigger.type='button';trigger.setAttribute('aria-haspopup','dialog')
 const reflect=()=>{
  const text=input.selectedOptions[0]?.textContent||label
  trigger.textContent=text;trigger.setAttribute('aria-label',label+' · '+text)
 }
 new MutationObserver(reflect).observe(input,{childList:true})
 input.addEventListener('change',reflect)
 input.closest('form')?.addEventListener('input',reflect)
 trigger.onclick=()=>{
  const sheet=node(document.body,'dialog','','galleryPicker')
  const top=node(sheet,'div')
  node(top,'strong',label)
  node(top,'button','Close').onclick=()=>sheet.close()
  const search=node(sheet,'input')
  search.type='search';search.placeholder='Search '+label.toLowerCase()
  search.setAttribute('aria-label',search.placeholder)
  const list=node(sheet,'section')
  function fill(){
   list.replaceChildren()
   for(const option of input.options){
    if(!option.text.toLowerCase().includes(search.value.trim().toLowerCase()))continue
    const item=node(list,'button',option.text)
    item.setAttribute('aria-pressed',String(option.selected))
    item.onclick=()=>{
     input.value=option.value
     sheet.close()
     for(const type of ['input','change'])input.dispatchEvent(new Event(type,{bubbles:true}))
     reflect()
    }
   }
   if(!list.children.length)node(list,'p','No matches')
  }
  search.oninput=fill;fill()
  sheet.onclose=()=>{sheet.remove();trigger.focus({preventScroll:true})}
  sheet.showModal()
 }
 reflect()
 return reflect
}
