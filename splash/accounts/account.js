import {session,request,signIn,signOut,sync,versions,restore,useLocal} from './sync.js'
const $=id=>document.getElementById(id)
async function run(fn){
 if(document.body.hasAttribute('aria-busy'))return
 document.body.setAttribute('aria-busy','true')
 document.querySelectorAll('button').forEach(b=>b.disabled=true)
 $('status').textContent='Working…'
 try{$('status').textContent=await fn()||''}catch(e){$('status').textContent=e.message}
 finally{document.body.removeAttribute('aria-busy');document.querySelectorAll('button').forEach(b=>b.disabled=false);if($('status').textContent)$('status').scrollIntoView({block:'nearest'})}
}
let mode='login',recoveryToken=''
function show(next){
 mode=next
 const login=mode==='login',create=mode==='create',forgot=mode==='forgot',reset=mode==='reset'
 if(!reset)recoveryToken=''
 $('heading').textContent=login?'Sign in to sync':create?'Create account':forgot?'Reset password':'New password'
 $('submitAuth').textContent=login?'Sign in':create?'Create account':forgot?'Send reset link':'Save password'
 $('toggle').textContent=login?'Create account':'Back to sign in'
 $('intro').textContent=create?'Confirm your email before signing in to sync your work.':forgot?'We’ll email you a reset link. If you use Google, choose Continue with Google instead.':''
 $('guestPath').hidden=!login
 $('alternatives').hidden=reset
 $('forgot').hidden=!login
 $('passwordGroup').hidden=$('password').disabled=forgot
 $('emailGroup').hidden=$('email').disabled=reset
 $('rules').hidden=login||forgot
 const password=$('password')
 password.minLength=login?0:8
 password.autocomplete=login?'current-password':'new-password'
 password.placeholder=login?'Enter your password':'Choose a password'
 password.value=''
 password.setAttribute('aria-describedby',login?'':'rules')
 if(password.type==='text')$('reveal').onclick()
 $('status').textContent=''
}
$('toggle').onclick=()=>show(mode==='login'?'create':'login')
$('forgot').onclick=()=>show('forgot')
$('reveal').onclick=()=>{
 const show=$('password').type==='password'
 $('password').type=show?'text':'password'
 $('reveal').setAttribute('aria-pressed',String(show))
 $('reveal').setAttribute('aria-label',show?'Hide password':'Show password')
}
const welcome=location.search.includes('welcome')||sessionStorage.getItem('cnt.welcome')==='yes'
const home=matchMedia('(max-width:760px)').matches?'/mobile/index.html':'/Navigate.html#library'
function proceed(){
 localStorage.setItem('cnt.welcomed','1')
 sessionStorage.removeItem('cnt.welcome')
 location.replace(welcome?'/#passage':home)
}
$('guest').onclick=proceed
$('continue').onclick=proceed
$('back').onclick=()=>location.replace(welcome?'/':home)
async function list(){
 const container=$('versions')
 container.replaceChildren()
 for(const item of await versions()){
  const row=document.createElement('article'),button=document.createElement('button')
  row.textContent=new Date(item.created_at).toLocaleString()
  button.textContent='Restore'
  button.onclick=()=>{if(confirm('Restore this copy on all devices? A backup of this device will be saved first.'))run(async()=>{await restore(item.name.slice(0,-3));location.reload()})}
  row.append(button);container.append(row)
 }
}
async function check(){
 try{await sync()}
 catch(e){
  if(!/Both devices/.test(e.message))return
  $('syncState').textContent='Two copies have different edits. Choose which to keep.'
  const local=document.createElement('button')
  local.textContent='Use this device’s copy'
  local.onclick=()=>{if(confirm('Make this version current on all devices? The previous version stays in Previous copies.'))run(async()=>{await useLocal();location.reload()})}
  $('syncState').append(document.createElement('br'),local)
  $('desk').querySelector('details').open=true
 }
 await list()
}

$('logout').onclick=()=>run(async()=>{await signOut();location.replace('/Account.html')})
const callback=location.origin+'/Account.html'
const emailCallback=location.origin==='https://www.cntknw.com'?'https://cntknw.com/Account.html':callback
$('login').onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  const registering=mode==='create'
  if((registering||mode==='reset')&&$('password').value.length<8)return 'Your password needs at least 8 characters.'
  if(mode==='forgot'){
   await request('/auth/v1/recover?redirect_to='+encodeURIComponent(emailCallback),{email:$('email').value.trim()})
   show('login')
   return 'If you have an email account here, check your inbox for a reset link.'
  }
  if(mode==='reset'){
   await request('/auth/v1/user',{password:$('password').value},recoveryToken,'PUT')
   if(current)location.replace('/Account.html')
   show('login')
   return 'Password saved. Sign in with your new password.'
  }
  const s=await request('/auth/v1/'+(registering?'signup?redirect_to='+encodeURIComponent(emailCallback):'token?grant_type=password'),{email:$('email').value.trim(),password:$('password').value})
  $('password').value=''
  if(!s.access_token){
   if(registering)show('login')
   return 'Check your email to confirm your account, then sign in here.'
  }
  await signIn(s);proceed()
 })
}
const painting=$('painting'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
function playback(){
 if(!reduced.matches&&!document.hidden)painting.play().catch(()=>{})
 else painting.pause()
}
document.addEventListener('visibilitychange',playback)
reduced.onchange=playback
playback()
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
async function provider(name){
 const verifier=encode(crypto.getRandomValues(new Uint8Array(48)))
 const challenge=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
 sessionStorage.setItem('cnt.verifier',verifier)
 sessionStorage.setItem('cnt.welcome',welcome?'yes':'no')
 const params=new URLSearchParams({provider:name,redirect_to:callback,code_challenge:challenge,code_challenge_method:'s256'})
 location.assign('https://rtzlgzxfidbqcrswwesn.supabase.co/auth/v1/authorize?'+params)
}
const current=session()
$('login').hidden=!!current
$('desk').hidden=!current
$('emailLabel').textContent=current?.user.email||''
const code=new URLSearchParams(location.search).get('code')
const hash=new URLSearchParams(location.hash.slice(1))
if(code||hash.size)history.replaceState(null,'','/Account.html')
if(hash.get('type')==='recovery'&&hash.get('access_token')){
 $('login').hidden=false
 $('desk').hidden=true
 recoveryToken=hash.get('access_token')
 show('reset')
}
else if(current)check().catch(()=>{})
else if(code)run(async()=>{
 const code_verifier=sessionStorage.getItem('cnt.verifier')
 sessionStorage.removeItem('cnt.verifier')
 if(!code_verifier)throw Error('Please start sign-in again in this tab.')
 const result=await request('/auth/v1/token?grant_type=pkce',{auth_code:code,code_verifier})
 await signIn(result);proceed()
})
else{
 if(hash.get('error_description'))$('status').textContent=hash.get('error_description')
 else if(hash.get('type')==='signup')$('status').textContent='Email confirmed. Sign in to continue.'
 request('/auth/v1/settings').then(({external})=>{
  for(const name of ['Google','Apple'])if(external?.[name.toLowerCase()]){
   const b=document.createElement('button');b.type='button';b.textContent='Continue with '+name
   b.onclick=()=>run(()=>provider(name.toLowerCase()))
   $('alternatives').append(b)
  }
 }).catch(()=>{})
}
