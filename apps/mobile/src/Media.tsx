import {useEffect,useState} from 'react';
import {Image,Text,AppState,View} from 'react-native';
import {useVideoPlayer,VideoView} from 'expo-video';
import {client} from './client';
import type {Work} from './models';
export function Clip({uri}:{uri:string}){
 const player=useVideoPlayer(uri,p=>{p.loop=false;});
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state!=='active')player.pause();});return()=>sub.remove();},[player]);
 return <VideoView player={player} style={{height:260,width:'100%'}} nativeControls contentFit="contain" accessibilityLabel="Work video player"/>;
}
export function WorkMedia({post}:{post:Work}){
 const [media,setMedia]=useState({path:'',url:'',failed:false});
 const url=media.path===post.media_path?media.url:'',failed=media.path===post.media_path&&media.failed;
 useEffect(()=>{let active=true;if(!post.media_path||!client)return;
 const refresh=async()=>{const r=await client!.storage.from('worksays-posts').createSignedUrl(post.media_path!,900);if(active){setMedia({path:post.media_path!,url:r.data?.signedUrl??'',failed:!!r.error});}};
 void refresh();const timer=setInterval(()=>void refresh(),720000);return()=>{active=false;clearInterval(timer);};},[post.media_path]);
 if(!post.media_path)return null;
 if(!url)return <Text>{failed?'Media unavailable. Refresh to retry.':'Loading media…'}</Text>;
 return <View>{post.media_type?.startsWith('video/')?<Clip uri={url}/>:<Image source={{uri:url}} accessibilityLabel={post.body} style={{width:'100%',height:240}} resizeMode="contain"/>}</View>;
}
