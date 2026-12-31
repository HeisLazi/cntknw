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
 function renderProviders(external){
  // Simple Icons v14 (CC0), bundled locally for offline use.
  const paths={
  "Google": "M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z",
  "GitHub": "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  "Apple": "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701",
  "Facebook":"M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
  "Discord": "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"
}
  // Keep Meta's development-only login off the public sign-in screen until review.
  if(new URLSearchParams(location.search).get('testProvider')!=='facebook')delete paths.Facebook
  for(const name of Object.keys(paths))if(external?.[name.toLowerCase()]&&!$('alternatives').querySelector('[data-provider='+name+']')){
   const b=document.createElement('button');b.type='button';b.dataset.provider=name;b.title='Continue with '+name
   b.setAttribute('aria-label',b.title)
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   svg.setAttribute('viewBox','0 0 24 24')
   svg.setAttribute('aria-hidden','true')
   const path=document.createElementNS(svg.namespaceURI,'path')
   path.setAttribute('d',paths[name])
   svg.append(path);b.append(svg)
   b.onclick=()=>run(()=>provider(name.toLowerCase()))
   $('alternatives').append(b)
  }
 }
 // Verified production providers stay available while optional provider discovery loads.
 renderProviders({google:true,github:true})
 request('/auth/v1/settings').then(({external})=>renderProviders(external)).catch(()=>{})
}
