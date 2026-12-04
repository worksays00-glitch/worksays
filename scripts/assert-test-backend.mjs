// Refuse to produce a hosted-test APK with a missing, local or known production backend.
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const web=process.env.EXPO_PUBLIC_WEB_URL;
if(!url||!key||!web)throw new Error('Hosted Android build blocked: configure WORKSAYS_TEST_SUPABASE_URL, WORKSAYS_TEST_SUPABASE_PUBLISHABLE_KEY and WORKSAYS_TEST_WEB_URL for the approved WorkSays test project. No demo APK will be produced.');
const backend=new URL(url),site=new URL(web);
if(backend.protocol!=='https:'||!backend.hostname.endsWith('.supabase.co')||backend.username||backend.password||backend.pathname!=='/'||backend.search||backend.hash)throw new Error('Use an approved hosted Supabase test project URL.');
if(backend.hostname==='excizejptfctcmoqenuj.supabase.co')throw new Error('Production WorkSays backend is not authorized for this test build.');
if(site.protocol!=='https:'||site.hostname==='worksays.vercel.app'||site.username||site.password)throw new Error('Use the authorized HTTPS website preview, not production.');
if(!key.startsWith('sb_publishable_')){
 let role;try{role=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role;}catch{}
 if(role!=='anon')throw new Error('Only a publishable or anon client key is allowed in an APK.');
}
const response=await fetch(new URL('/auth/v1/settings',backend),{headers:{apikey:key},signal:AbortSignal.timeout(15000)});
if(!response.ok)throw new Error(`Approved test Auth endpoint is not accessible (${response.status}).`);
console.log('Approved hosted test backend responds; native build may proceed.');
