import {createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto'
import {sql,names,slot} from './db.mjs'
import {pathToFileURL} from 'node:url'

const hash=s=>createHash('sha256').update(s).digest()
export function vault(secret, data, decrypt=false) {
  const key=hash('gf-threads:'+secret)
  if(decrypt){
    const b=Buffer.from(data,'base64')
    const d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
    d.setAuthTag(b.subarray(12,28))
    return Buffer.concat([d.update(b.subarray(28)),d.final()]).toString()
  }
  const iv=randomBytes(12), c=createCipheriv('aes-256-gcm',key,iv)
  const encrypted=Buffer.concat([c.update(data),c.final()])
  return Buffer.concat([iv,c.getAuthTag(),encrypted]).toString('base64')
}
async function meta(path,token,body){
  const r=await fetch('https://graph.threads.net/'+path,{
    headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000),
    ...(body?{method:'POST',body:new URLSearchParams(body)}:{})
  })
  const data=await r.json()
  if(!r.ok||data.error)throw Error('Meta '+r.status+' / '+Number(data.error?.code||0))
  return data
}
const log=(name,n,event)=>sql('insert into gf_threads.events(account,n,event) values($1,$2,$3) returning id',name,n,event)
export async function run(name,live=false,db=sql,api=meta,now=new Date()){
  const [a]=await db('select name,enabled,starts,vault,fingerprint,renewed from gf_threads.accounts where name=$1',name)
  if(!a)throw Error('Missing account')
  const n=slot(now,a.starts,name)
  if(live && (a.enabled!=='t'||!n))return
  const secret=process.env['THREADS_TOKEN_'+name.toUpperCase()]?.trim().replace(/^Bearer /,'')
  if(!secret)throw Error('Missing token')
  const fp=hash(secret).toString('hex')
  const cached=a.fingerprint===fp&&a.vault
  let token=cached?vault(secret,a.vault,true):secret
  async function identity(t){
    const me=await api('me?fields=id,username',t)
    if(!me.id||me.username?.toLowerCase()!==name)throw Error('Account mismatch')
  }
  await identity(token)
  if(!live){
    await api('me/threads_publishing_limit?fields=quota_usage',token)
    console.log(name,'identity OK, quota readable')
    return
  }
  if(!cached||now-Date.parse(a.renewed)>30*86400000){
    try{
      const data=await api('refresh_access_token?grant_type=th_refresh_token',token)
      if(!data.access_token)throw Error()
      await identity(data.access_token)
      await db('update gf_threads.accounts set vault=$2,fingerprint=$3,renewed=now() where name=$1 returning name',name,vault(secret,data.access_token),fp)
      token=data.access_token
    }catch{
      await db("insert into gf_threads.events(account,event) values($1,'refresh_failed') returning id",name)
    }
  }
  const [post]=await db(`with claimed as (
    update gf_threads.posts p set state='sending',claimed=now()
    from gf_threads.accounts a where p.account=$1 and p.n=$2 and p.state='approved'
    and a.name=p.account and a.enabled and a.starts=$3::date
    and (now() at time zone 'Europe/Moscow')::date=a.starts+(p.n-1)/5
    and (now() at time zone 'Europe/Moscow')::time >= time '09:17'+((p.n-1)%5)*interval '3 hours'
    and (now() at time zone 'Europe/Moscow')::time < time '10:47'+((p.n-1)%5)*interval '3 hours'
    returning p.account,p.n,p.body
  ), audit as (insert into gf_threads.events(account,n,event) select account,n,'sending' from claimed)
  select body from claimed`,name,n,a.starts)
  if(!post)return
  try{
    const [active]=await db("select name from gf_threads.accounts where name=$1 and enabled and starts=$2::date",name,a.starts)
    if(!active)throw Error('Stopped')
    const result=await api('me/threads',token,{media_type:'TEXT',text:post.body,auto_publish_text:'true'})
    if(!result.id)throw Error('Unconfirmed')
    await db(`with done as (update gf_threads.posts set state='sent',remote_id=$3,sent=now()
      where account=$1 and n=$2 and state='sending' returning account,n)
      insert into gf_threads.events(account,n,event) select account,n,'sent' from done returning id`,name,n,result.id)
  }catch(e){
    await db("update gf_threads.posts set state='review' where account=$1 and n=$2 and state='sending' returning n",name,n)
    throw e
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const live=process.env.GITHUB_EVENT_NAME==='schedule'&&process.env.GITHUB_REF==='refs/heads/main'
  const counts=await sql("select account,count(*) as total from gf_threads.posts group by account").catch(()=>[])
  if(!names.every(name=>counts.some(x=>x.account===name&&Number(x.total)===100))){
    console.log('FAIL database or queue');process.exit(1)
  }
  console.log('PASS database: 2 x 100')
  for(const name of names){
    try{await run(name,live)}
    catch(e){
      const reason=/^(Meta \d+ \/ \d+|Account mismatch|Missing token|Neon \d+|Stopped)$/.test(e.message)?e.message:'Unconfirmed'
      console.log(name,'check failed',reason)
      await log(name,null,(live?'worker ':'check ')+reason).catch(()=>{})
      process.exitCode=1
    }
  }
}
