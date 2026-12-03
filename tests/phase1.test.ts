import test from 'node:test';
import assert from 'node:assert/strict';
import {profileValues,workValues,rateLabel,validateWorkMedia} from '../packages/core/phase1';
test('role selection is explicit and customer is not a new signup choice',()=>{
 assert.throws(()=>profileValues({role:null,name:'Worker',area:'Mumbai',trades:['Electrician']}));
 assert.throws(()=>profileValues({role:'customer' as never,name:'Worker',area:'Mumbai',trades:['Electrician']}));
 const p=profileValues({role:'employer',name:'Test Crew',area:'Andheri',trades:['Electrician','Electrician'],rate:'1200',unit:'job'});
 assert.equal(p.account_type,'employer');assert.deepEqual(p.skills,['Electrician']);assert.equal(p.experience_years,null);assert.match(rateLabel(p),/job.*self-reported/);
});
test('clip caption is optional but trade and audience are explicit',()=>{
 assert.deepEqual(workValues('','Plumber'),{body:'Plumber work',trade_tag:'Plumber',visibility:'public'});
 assert.throws(()=>workValues('hello',''));assert.throws(()=>workValues('hello','Plumber','anonymous'));
});
test('media type and size cannot be spoofed through the shared client',()=>{
 assert.throws(()=>validateWorkMedia(new Uint8Array([1,2]),'video/mp4',2));
 validateWorkMedia(new Uint8Array([0,0,0,0,102,116,121,112]),'video/mp4',8);
 assert.throws(()=>validateWorkMedia(new Uint8Array([255,216]),'image/jpeg',60*1024*1024));
});

