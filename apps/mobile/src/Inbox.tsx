import {useCallback,useEffect,useRef,useState} from 'react';
import {AppState,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {client} from './client';
type Thread={id:string;name:string};
type Message={id:string;conversation_id:string;sender_id:string;body:string;created_at:string};

export function Inbox({userId,peerId}:{userId:string;peerId?:string}){
 const [threads,setThreads]=useState<Thread[]>([]),[active,setActive]=useState('');
 const [messages,setMessages]=useState<Message[]>([]),[body,setBody]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const alive=useRef(true),generation=useRef(0),selection=useRef('');
 const loadThreads=useCallback(async()=>{
  const r=await client!.from('conversation_members').select('conversation_id,user_id');if(r.error)throw r.error;
  const peers=(r.data??[]).filter(m=>m.user_id!==userId);
  const ids=[...new Set(peers.map(m=>m.user_id))];
  const p=ids.length?await client!.from('profiles').select('id,display_name').in('id',ids):{data:[],error:null};if(p.error)throw p.error;
  if(alive.current)setThreads(peers.map(m=>({id:m.conversation_id,name:p.data?.find(v=>v.id===m.user_id)?.display_name??'WorkSays member'})));
 },[userId]);
 const loadMessages=useCallback(async(cid:string)=>{
  const request=++generation.current;
  const r=await client!.from('messages').select('id,conversation_id,sender_id,body,created_at').eq('conversation_id',cid).order('created_at',{ascending:false}).limit(100);
  if(r.error)throw r.error;
  if(alive.current&&selection.current===cid&&generation.current===request)setMessages((r.data??[]).reverse());
 },[]);
 useEffect(()=>{
  alive.current=true;let cancelled=false;
  const start=async()=>{
   if(peerId){const r=await client!.rpc('start_conversation',{other_user:peerId});if(r.error)throw r.error;if(!cancelled){selection.current=r.data;setActive(r.data);}}
   await loadThreads();
  };
  void start().catch(e=>{if(!cancelled)setError(e.message);});
  return()=>{cancelled=true;alive.current=false;};
 },[peerId,loadThreads]);
 useEffect(()=>{
  if(!active)return;let cancelled=false;
  const reload=()=>void loadMessages(active).catch(e=>{if(!cancelled)setError(e.message);});
  reload();
  const channel=client!.channel('mobile-inbox-'+active).on('postgres_changes',{event:'*',schema:'public',table:'messages',filter:`conversation_id=eq.${active}`},reload).subscribe();
  // Polling also recovers when mobile connectivity interrupts realtime delivery.
  const timer=setInterval(reload,10000),app=AppState.addEventListener('change',state=>{if(state==='active')reload();});
  return()=>{cancelled=true;clearInterval(timer);app.remove();void client!.removeChannel(channel);};
 },[active,loadMessages]);
 async function refresh(){setError('');try{await loadThreads();if(active)await loadMessages(active);}catch(e){if(alive.current)setError(e instanceof Error?e.message:'Could not refresh messages.');}}
 async function send(){
  const text=body.trim(),cid=active;if(busy||!text||!cid)return;
  setBusy(true);setError('');
  try{const r=await client!.from('messages').insert({conversation_id:cid,sender_id:userId,body:text});if(r.error)throw r.error;if(alive.current&&selection.current===cid){setBody('');await loadMessages(cid);}}
  catch(e){if(alive.current)setError(e instanceof Error?e.message:'Message not sent. Please retry.');}
  finally{if(alive.current)setBusy(false);}
 }
 return <View style={s.container}><Text style={s.heading}>Private messages</Text><Text>Only conversation members can read these messages.</Text>
  <Pressable accessibilityRole="button" accessibilityLabel="Refresh inbox" style={s.button} onPress={()=>void refresh()}><Text>Refresh inbox</Text></Pressable>
  {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  {threads.map(t=><Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`Chat with ${t.name}`} accessibilityState={{selected:t.id===active}} disabled={busy} style={[s.thread,t.id===active&&s.selected]} onPress={()=>{if(t.id===active)return;generation.current++;selection.current=t.id;setActive(t.id);setMessages([]);setBody('');setError('');}}><Text>{t.name}</Text></Pressable>)}
  {!threads.length&&<Text>No conversations yet. Open a worker profile and tap Message.</Text>}
  {!!active&&<View style={s.container}>
   <Text style={s.title}>{threads.find(t=>t.id===active)?.name??'Private conversation'}</Text>
   <View accessibilityLiveRegion="polite" style={s.container}>{messages.map(m=><View key={m.id} style={[s.bubble,m.sender_id===userId&&s.sent]}><Text>{m.body}</Text><Text style={s.time}>{m.sender_id===userId?'You':'Member'} · {new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</Text></View>)}</View>
   <TextInput accessibilityLabel="Private message" multiline maxLength={5000} placeholder="Write a message" value={body} onChangeText={setBody} editable={!busy} style={s.input}/>
   <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={busy||!body.trim()} onPress={()=>void send()} style={[s.button,s.primary,(busy||!body.trim())&&{opacity:.5}]}><Text style={{color:'white'}}>{busy?'Sending…':'Send message'}</Text></Pressable>
  </View>}
 </View>;
}
const s=StyleSheet.create({container:{gap:12},heading:{fontSize:25,fontWeight:'700'},title:{fontSize:19,fontWeight:'600'},button:{minHeight:48,padding:14,borderWidth:1,borderColor:'#00549c',borderRadius:10,alignItems:'center',justifyContent:'center'},primary:{backgroundColor:'#00549c'},thread:{minHeight:48,padding:14,backgroundColor:'white',borderRadius:10},selected:{borderWidth:2,borderColor:'#00549c'},bubble:{padding:14,backgroundColor:'white',borderRadius:12,maxWidth:'90%',alignSelf:'flex-start'},sent:{backgroundColor:'#e0f2eb',alignSelf:'flex-end'},time:{fontSize:12,color:'#4c6072',marginTop:6},input:{minHeight:90,padding:12,borderWidth:1,borderColor:'#94a7b8',borderRadius:10,fontSize:16,backgroundColor:'white'},error:{padding:12,color:'#9a2424',backgroundColor:'#ffeded'}});
