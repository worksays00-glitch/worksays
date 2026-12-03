// Shared by the native app and web. No platform APIs or credentials here.
export const trades = ['Electrician','Plumber','Carpenter','Welder','Painter','AC technician','Mason','Solar installer'];
export type JoinRole = 'worker' | 'employer';
export type Setup = { role: JoinRole | null; name: string; area: string; trades: string[]; experience?: string; available?: boolean; rate?: string; unit?: 'day'|'job' };
export function profileValues(input: Setup) {
  if (!input.role || !['worker','employer'].includes(input.role)) throw new Error('Choose skilled worker or contractor/company.');
  const name=input.name.trim(),area=input.area.trim();
  const skills=Array.from(new Set(input.trades.map(s=>s.trim()).filter(Boolean)));
  if(name.length<2 || name.length>80) throw new Error('Enter a name between 2 and 80 characters.');
  if(area.length<2 || area.length>80) throw new Error('Enter your area or city, not a full address.');
  if(!skills.length || skills.length>20 || skills.some(s=>s.length>60)) throw new Error('Choose at least one trade (up to 20).');
  const experience=input.experience?.trim() ? Number(input.experience) : null;
  const rate=input.rate?.trim() ? Number(input.rate) : null;
  if(experience!==null && (!Number.isInteger(experience)||experience<0||experience>80))throw new Error('Experience must be 0 to 80 years.');
  if(rate!==null && (!Number.isFinite(rate)||rate<0||rate>1000000))throw new Error('Enter a valid optional rate.');
  return {display_name:name,account_type:input.role,city:area,skills,headline:skills.join(' · ').slice(0,160),experience_years:experience,available:input.available??true,rate_amount:rate,rate_unit:input.unit==='job'?'job' as const:'day' as const};
}
export function workValues(caption:string,trade:string,visibility='public') {
  const tag=trade.trim();
  if(!tag||tag.length>60) throw new Error('Choose a trade for this work.');
  if(!['public','connections','everyone'].includes(visibility))throw new Error('Choose who can see this work.');
  if(caption.trim().length>5000)throw new Error('Keep the caption under 5,000 characters.');
  return {body:caption.trim()||`${tag} work`,trade_tag:tag,visibility};
}
export function rateLabel(p:{rate_amount?:number|null;rate_unit?:string;daily_rate?:number}) {
 const value=p.rate_amount??(p.daily_rate||null);
 return value===null?'':`₹${value.toLocaleString('en-IN')} / ${p.rate_unit==='job'?'job':'day'} · self-reported`;
}
export function validateWorkMedia(bytes:Uint8Array,type:string,size:number){
 if(size>50*1024*1024||size===0)throw new Error('Choose a file between 1 byte and 50 MB.');
 const ascii=(a:number,b:number)=>String.fromCharCode(...bytes.slice(a,b));
 const valid= type==='image/jpeg'?bytes[0]===255&&bytes[1]===216:
 type==='image/png'?bytes[0]===137&&ascii(1,4)==='PNG':
 type==='image/webp'?ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP':
 type==='video/mp4'?ascii(4,8)==='ftyp':
 type==='video/quicktime'?['ftyp','moov','mdat','wide'].includes(ascii(4,8)):
 type==='video/webm'?bytes[0]===26&&bytes[1]===69&&bytes[2]===223&&bytes[3]===163:false;
 if(!valid)throw new Error('Choose a valid JPG, PNG, WebP, MP4, MOV or WebM file.');
}

