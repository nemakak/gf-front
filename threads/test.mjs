import test from 'node:test'
import assert from 'node:assert/strict'
import {run,vault} from './worker.mjs'
import {slot,names} from './db.mjs'
test('100 slots per profile, 20 Moscow days',()=>{
 for(const name of names){
  const slots=[]
  for(let i=-1;i<101;i++){
   const date=new Date(Date.UTC(2027,0,1+Math.floor(i/5),6+(i%5)*3,17))
   slots.push(slot(date,'2027-01-01',name))
  }
  assert.deepEqual(slots,[null,...Array.from({length:100},(_,i)=>i+1),null])
 }
})
test('vault',()=>{const v=vault('abc','xyz');assert.equal(vault('abc',v,true),'xyz');assert.throws(()=>vault('x',v,true))})
test('no posts during checks or pause, identity guard, claim once, no retry after timeout',async()=>{
 const name=names[0],now=new Date('2027-01-01T06:18Z')
 process.env.THREADS_TOKEN_THEMOMMYLUX='fake'
 let enabled='f',state='draft',calls=0,username=name,fail=false
 const db=async q=>{
  if(q.startsWith('select name,'))return [{enabled,starts:'2027-01-01'}]
  if(q.includes('with claimed')){if(state!=='approved')return [];state='sending';return [{body:'test'}]}
  if(q.includes("state='review'"))state='review'
  if(q.includes('with done'))state='sent'
  return [{}]
 }
 const api=async(p,t,b)=>{if(b){calls++;if(fail)throw Error('timeout')}return {id:'123',username,access_token:'new'}}
 const go=(live=true)=>run(name,live,db,api,now)
 await go();enabled='t';await go();state='approved';await go(false);username='wrong';await assert.rejects(go());assert.equal(calls,0)
 username=name;await Promise.all([go(),go()]);assert.equal(calls,1);assert.equal(state,'sent')
 state='approved';fail=true;await assert.rejects(go());await go();assert.equal(state,'review');assert.equal(calls,2)
})
