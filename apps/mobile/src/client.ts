import 'react-native-url-polyfill/auto';
import {createClient,processLock} from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import {Platform} from 'react-native';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured=!!url&&!!key;
// Split large auth sessions into OS-protected entries. No credentials in app config.
const storage={
 async getItem(k:string){if(Platform.OS==='web')return sessionStorage.getItem(k);const count=Number(await SecureStore.getItemAsync(k+'.count'));if(!count)return null;let value='';for(let i=0;i<count;i++){const part=await SecureStore.getItemAsync(k+'.'+i);if(part===null)return null;value+=part;}return value;},
 async setItem(k:string,v:string){if(Platform.OS==='web'){sessionStorage.setItem(k,v);return;}const old=Number(await SecureStore.getItemAsync(k+'.count'));const parts=Math.ceil(v.length/1800);for(let i=0;i<parts;i++)await SecureStore.setItemAsync(k+'.'+i,v.slice(i*1800,(i+1)*1800));await SecureStore.setItemAsync(k+'.count',String(parts));for(let i=parts;i<old;i++)await SecureStore.deleteItemAsync(k+'.'+i);},
 async removeItem(k:string){if(Platform.OS==='web'){sessionStorage.removeItem(k);return;}const count=Number(await SecureStore.getItemAsync(k+'.count'));await SecureStore.deleteItemAsync(k+'.count');for(let i=0;i<count;i++)await SecureStore.deleteItemAsync(k+'.'+i);}
};
export const client=configured?createClient(url!,key!,{auth:{storage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false,lock:processLock}}):null;

