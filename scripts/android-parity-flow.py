"""Exercise the installed APK against isolated WorkSays Test with synthetic data."""
import json,os,re,secrets,subprocess,time,urllib.request,xml.etree.ElementTree as ET
import uiautomator2 as u2
device=u2.connect()
from pathlib import Path
config=json.loads(Path('scripts/worksays-test-public.json').read_text())
assert config['EXPO_PUBLIC_SUPABASE_URL']=='https://akuiyhdsfsxmnpjjzcne.supabase.co'
def adb(*args):return subprocess.check_output(['adb',*args],stderr=subprocess.STDOUT,timeout=30)
def tree():
 xml=device.dump_hierarchy()
 Path('worksays-connected-native-flow.xml').write_text(xml)
 root=ET.fromstring(xml)
 if any(n.get('text')=="Quickstep isn't responding" for n in root.iter('node')):
  device(text='Close app').click();time.sleep(1)
  return ET.fromstring(device.dump_hierarchy())
 return root

def point(n):
 x1,y1,x2,y2=map(int,re.findall(r'\d+',n.attrib['bounds']));return str((x1+x2)//2),str((y1+y2)//2)
def find(label,scroll=False):
 for attempt in range(15):
  root=tree()
  matches=[n for n in root.iter('node') if label in [n.get('text'),n.get('content-desc')] and n.get('enabled')!='false']
  matches.sort(key=lambda n:(n.get('class')!='android.widget.EditText',n.get('content-desc')!=label,n.get('clickable')!='true'))
  if matches:
   n=matches[0];bounds=list(map(int,re.findall(r'\d+',n.attrib['bounds'])))
   if bounds[3]<=device.window_size()[1] and bounds[3]-bounds[1]>=40:return n
  if scroll and attempt in [2,4,6,8]:adb('shell','input','swipe','500','1800','500','700','350')
  time.sleep(1)
 raise AssertionError('Native control not found: '+label)
def tap(label,scroll=False):adb('shell','input','tap',*point(find(label,scroll)))
def fill(label,value):
 tap(label);time.sleep(.5);adb('shell','input','text',value.replace(' ','%s'));time.sleep(.5)
 if b'mInputShown=true' in adb('shell','dumpsys','input_method'):adb('shell','input','keyevent','4')
def request(path,data=None,token=None):
 headers={'apikey':config['EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'],'Content-Type':'application/json'}
 if token:headers['Authorization']='Bearer '+token
 req=urllib.request.Request(config['EXPO_PUBLIC_SUPABASE_URL']+path,headers=headers,data=json.dumps(data).encode() if data is not None else None)
 with urllib.request.urlopen(req,timeout=30) as response:
  body=response.read();return json.loads(body) if body else None
email='native-'+str(int(time.time()))+'@example.com';password=secrets.token_hex(18)
try:
 tap('New here? Create account');fill('Email',email);fill('Password',password);tap('Create account')
 tap('Skilled Worker');fill('Your name','Native Test Electrician');fill('Area / city','Andheri Mumbai');tap('Electrician');tap('Save and continue',True)
 find('Choose photo or video');tap('Choose photo or video')
 # The clean emulator contains only our generated clip; choose its video thumbnail.
 selected=False
 for attempt in range(12):
  root=tree();nodes=list(root.iter('node'))
  for n in nodes:
   desc=n.get('content-desc','');rid=n.get('resource-id','');txt=n.get('text','')
   if ('Video taken' in desc or 'work.mp4' in desc or txt=='work.mp4' or rid.endswith('/icon_thumbnail')) and n.get('enabled')!='false':
    adb('shell','input','tap',*point(n));selected=True;break
  if selected:break
  for n in nodes:
   if n.get('text') in ['Videos','Allow','Allow all','Allow access to all photos','Continue']:
    adb('shell','input','tap',*point(n));break
  time.sleep(1)
 assert selected,'Synthetic video thumbnail not found'
 # Some Android picker versions require an explicit Add button.
 for n in tree().iter('node'):
  if n.get('text') in ['Add','Add (1)','Done']:adb('shell','input','tap',*point(n));break
 tap('Post work',True)
 time.sleep(10)
 auth=request('/auth/v1/token?grant_type=password',{'email':email,'password':password})
 posts=request('/rest/v1/posts?select=id,media_path,trade_tag,visibility&author_id=eq.'+auth['user']['id'],token=auth['access_token'])
 assert len(posts)==1 and posts[0]['media_path'] and posts[0]['trade_tag']=='Electrician' and posts[0]['visibility']=='public'
 # A separate synthetic contractor uses the same backend and sends a request.
 crew=request('/auth/v1/signup',{'email':'native-crew-'+str(int(time.time()))+'@example.com','password':password,'data':{'display_name':'Native Test Crew'}})
 token=crew['access_token'];cid=crew['user']['id'];wid=auth['user']['id']
 request('/rest/v1/connections',{'requester':cid,'recipient':wid,'status':'pending'},token)
 tap('Network');tap('Refresh connections');tap('Accept request',True)
 connected=request('/rest/v1/connections?select=status&requester=eq.'+cid+'&recipient=eq.'+wid,token=token)
 assert connected[0]['status']=='accepted'
 conversation=request('/rest/v1/rpc/start_conversation',{'other_user':wid},token)
 request('/rest/v1/messages',{'conversation_id':conversation,'sender_id':cid,'body':'Synthetic native incoming message'},token)
 tap('Inbox');tap('Refresh inbox');tap('Chat with Native Test Crew',True)
 find('Synthetic native incoming message',True)
 fill('Private message','Synthetic native reply');tap('Send message',True)
 time.sleep(3)
 replies=request('/rest/v1/messages?select=body&conversation_id=eq.'+conversation,token=token)
 assert any(m['body']=='Synthetic native reply' for m in replies)
 Path('worksays-connected-native-flow.json').write_text(json.dumps({'passed':True,'user_id':auth['user']['id'],'email':email,'post_id':posts[0]['id'],'checks':['native signup','explicit worker role','minimum profile','native gallery upload','shared backend post','native connection acceptance','native incoming private message','native private reply']}))
 print('Installed APK signup, minimum worker setup and video upload passed.')
finally:
 Path('worksays-connected-final-runtime.txt').write_bytes(adb('logcat','-d','-s','AndroidRuntime','ReactNativeJS'))
 Path('worksays-connected-activity.txt').write_bytes(adb('shell','dumpsys','activity','activities'))
 Path('worksays-connected-native-flow.png').write_bytes(adb('exec-out','screencap','-p'))

