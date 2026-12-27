const host = 'ep-lively-smoke-bg8p3sc2.c-9.eu-central-1.aws.neon.tech'
export async function sql(query, ...params) {
  const url = new URL(process.env.THREADS_DATABASE_URL.trim())
  if (![host,host.replace('.c-9','-pooler.c-9')].includes(url.hostname) || url.pathname !== '/threads') throw Error('Wrong database')
  const response = await fetch('https://'+host+'/sql', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(20000),
    headers:{'Content-Type':'application/json','Neon-Connection-String':url.href,
      'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},
    body:JSON.stringify({query,params:params.map(x=>x==null?null:String(x))})
  })
  if (!response.ok) throw Error('Neon '+response.status)
  const {rows}=await response.json()
  if (!Array.isArray(rows)||rows.some(Array.isArray)) throw Error('Neon format')
  return rows
}
export const names=['themommylux','ne_makakk']
export function slot(now, start, name) {
  const ms=now.getTime()+3*3600000
  const day=Math.floor(ms/86400000)-Date.parse(start+'T00:00:00Z')/86400000
  const minute=Math.floor(ms/60000)%1440
  const offset=0
  const i=[9,12,15,18,21].findIndex(h=>minute>=h*60+17+offset && minute<h*60+107+offset)
  return day>=0 && day<20 && i>=0 ? day*5+i+1 : null
}
