"use client";
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {useWorkSays} from './platform-provider';
import {Form,Field,text} from './ui';
import {supabase} from '@/lib/supabase';
import {trades,profileValues,type JoinRole} from '../../packages/core/phase1';
export function Phase1Setup(){
 const p=useWorkSays(),router=useRouter();
 const [role,setRole]=useState<JoinRole|null>(null),[selected,setSelected]=useState<string[]>([]);
 return <section className="card setup-card"><h1>Welcome to WorkSays</h1><p>Show your work. Find nearby workers. Connect.</p>
  <div className="setup-choices" role="group" aria-label="Choose your role">
   <button type="button" className={`setup-choice ${role==='worker'?'selected':''}`} aria-pressed={role==='worker'} onClick={()=>setRole('worker')}>I’m a skilled worker</button>
   <button type="button" className={`setup-choice ${role==='employer'?'selected':''}`} aria-pressed={role==='employer'} onClick={()=>setRole('employer')}>I’m a contractor or company</button>
  </div>
  {!role ? <p>Choose one to continue. No degree, résumé or certificates needed.</p> : <Form key={role} submit="Save and continue" onSubmit={async f=>{
   const values=profileValues({role,name:text(f,'name'),area:text(f,'area'),trades:[...selected,...text(f,'trade').split(',')],experience:text(f,'experience'),rate:text(f,'rate'),unit:text(f,'unit')==='job'?'job':'day',available:f.get('available')==='on'});
   await p.write('profiles','update',values,{id:p.userId});
   if(!p.demo){const r=await supabase().auth.updateUser({data:{onboarding_required:false}});if(r.error)throw r.error;}
   await p.refresh();router.push(role==='worker'?'/create':'/workers');
  }}>
   <Field label={role==='worker'?'Your name':'Company / crew name'} name="name" required max={80} defaultValue={p.me?.display_name}/>
   <Field label="Area / city" name="area" required max={80} defaultValue={p.me?.city} placeholder="For example, Andheri, Mumbai"/>
   <p>{role==='worker'?'Your trade':'Trades you hire for'}</p>
   <div className="setup-trades">{trades.map(t=><button type="button" key={t} className="outline" aria-pressed={selected.includes(t)} onClick={()=>setSelected(selected.includes(t)?selected.filter(s=>s!==t):[...selected,t])}>{t}</button>)}</div>
   <Field label="Other trade" name="trade" placeholder="Type a trade if it is not listed" max={1000}/>
   <details><summary>Optional details — you can add these later</summary>
    <Field label="Years of experience" name="experience" type="number" min={0} max={80} defaultValue={p.me?.experience_years??undefined}/>
    <label className="checkbox"><input type="checkbox" name="available" defaultChecked={p.me?.available??true}/>Available for work</label>
    <Field label="Your rate in rupees (self-reported)" name="rate" type="number" min={0} max={1000000} defaultValue={p.me?.rate_amount??undefined}/>
    <Field label="Rate unit" name="unit"><select name="unit" defaultValue={p.me?.rate_unit??'day'}><option value="day">Per day</option><option value="job">Per job</option></select></Field>
   </details>
   <p className="muted">Use an area, not your home address. Your private contact details are not displayed.</p>
  </Form>}
 </section>;
}

