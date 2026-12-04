import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
const raw=execFileSync('npx',['--yes','supabase@3.5.0','status','-o','json'],{encoding:'utf8'});
const v=JSON.parse(raw);
if(!v.API_URL?.startsWith('http://127.0.0.1:54321'))throw new Error('Only disposable local Supabase is allowed.');
for(const secret of [v.ANON_KEY,v.SERVICE_ROLE_KEY,v.DB_URL])if(secret)console.log(`::add-mask::${secret}`);
const env={NEXT_PUBLIC_SUPABASE_URL:v.API_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:v.ANON_KEY,EXPO_PUBLIC_SUPABASE_URL:v.API_URL,EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:v.ANON_KEY,EXPO_PUBLIC_WEB_URL:'http://127.0.0.1:3100',DB_URL:v.DB_URL};
for(const [key,value] of Object.entries(env)){if(!value)throw new Error(`Missing ${key}`);appendFileSync(process.env.GITHUB_ENV,`${key}=${value}\n`);}

