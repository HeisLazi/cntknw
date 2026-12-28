// The static preview server only serves text and known browser assets.
const nativeFetch=self.fetch.bind(self)
self.fetch=async (url,options)=>{
 if(String(url).endsWith('/eng.traineddata.gz')){
  const response=await nativeFetch('english.txt')
  if(!response.ok)return response
  return new Response(Uint8Array.from(atob(await response.text()),c=>c.charCodeAt(0)))
 }
 return nativeFetch(url,options)
}
importScripts('worker.min.js')
