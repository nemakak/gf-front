import {memo,useId} from 'react'

// All ornaments, their empty targets and the illustrations use the same coordinates.
export const spots = [
  [160,76], [130,126],[190,126], [108,179],[212,179],
  [85,231],[160,216],[235,231], [55,284],[125,274],[195,274],[265,284]
]
const boughs=[
  'M160 139 Q120 213 8 295 Q29 307 59 306 L48 315 Q94 323 128 310 Q160 336 192 310 Q226 323 272 315 L261 306 Q291 307 312 295 Q200 213 160 139Z',
  'M160 101 Q115 185 34 238 Q61 252 96 244 L87 254 Q135 255 160 238 Q185 255 233 254 L224 244 Q259 252 286 238 Q205 185 160 101Z',
  'M160 68 Q117 153 60 187 Q81 201 116 193 L108 201 Q143 200 160 186 Q177 200 212 201 L204 193 Q239 201 260 187 Q203 153 160 68Z',
  'M160 44 Q127 106 88 135 Q108 149 138 142 Q160 157 182 142 Q212 149 232 135 Q193 106 160 44Z',
  'M160 26 Q142 64 112 86 Q134 98 160 88 Q186 98 208 86 Q178 64 160 26Z'
]
const ribbons='M117 84 Q162 119 204 86 M95 133 Q159 183 224 133 M70 184 Q162 234 250 184 M45 236 Q157 279 274 236 M21 293 Q160 332 299 293'
export default memo(function Evergreen({mini=false}){
  const id=useId().replace(/:/g,'')
  const paint=name=>'url(#'+id+name+')'
  if(mini)return <svg className="evergreen" viewBox="0 0 128 148" aria-hidden="true">
    <defs>
      <linearGradient id={id+'fir'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#83ae65"/><stop offset=".42" stopColor="#286e45"/><stop offset="1" stopColor="#103c2b"/></linearGradient>
      <linearGradient id={id+'metal'} x2=".8" y2="1"><stop stopColor="#fff3bc"/><stop offset=".5" stopColor="#e3c57c"/><stop offset="1" stopColor="#ae7736"/></linearGradient>
      <radialGradient id={id+'ruby'} cx=".3" cy=".2" r=".8"><stop stopColor="#ffba9b"/><stop offset=".37" stopColor="#bd3b3e"/><stop offset="1" stopColor="#671725"/></radialGradient>
      <radialGradient id={id+'gold'} cx=".3" cy=".2" r=".8"><stop stopColor="#fff5c8"/><stop offset=".45" stopColor="#e3c57c"/><stop offset="1" stopColor="#9b682c"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="139" rx="45" ry="5" fill="#260d11" opacity=".42"/>
    <path d="M56 123h16l-1 16H57z" fill="#884f31"/>
    {[
      'M64 59Q42 105 5 126l8 1-3 5 13-1 1 4 14-4 5 3 12-4 9 5 9-5 12 4 5-3 14 4 1-4 13 1-3-5 8-1Q86 105 64 59Z',
      'M64 43Q46 79 16 101l8 1-4 5 13-1 2 4 13-5 7 4 9-5 9 5 7-4 13 5 2-4 13 1-4-5 8-1Q82 79 64 43Z',
      'M64 29Q49 59 29 76l8 1-3 5 11-2 2 4 10-5 7 5 7-5 10 5 2-4 11 2-3-5 8-1Q79 59 64 29Z',
      'M64 17Q53 41 41 51l7 1-2 4 12-3 6 5 6-5 12 3-2-4 7-1Q75 41 64 17Z'
    ].map((d,i)=><path key={i} d={d} fill={paint('fir')} stroke="#173f2b" strokeWidth="1.1" strokeLinejoin="round"/>)}
    <g fill="none" stroke="#a1bc7d" strokeWidth=".95" strokeLinecap="round" opacity=".65">
      <path d="m63 34-12 12m13-5 11 9M62 50 42 70m23-12 19 13M60 71 30 95m34-15 33 16M61 91 19 121m44-20 45 21M54 111l-17 13m41-14 16 14"/>
      <path d="m47 65-10 2m12-7-8 12m32-9 10 3m-7 3 7 5M40 89l-16 7m20-5-7 11m47-12 13 4m-9 0 10 8M33 114l-15 3m22-1-9 11m59-13 18 5m-13-3 8 11"/>
    </g>
    <g fill="none" stroke={paint('metal')} strokeWidth="1.3" strokeLinecap="round">
      <path d="M48 44q17 12 32 0M36 69q28 16 56 0M25 94q39 20 78 0M16 119q48 20 96 0"/>
    </g>
    {[[51,47],[64,52],[76,47],[41,72],[55,78],[72,79],[87,72],[33,98],[49,104],[69,107],[88,103],[99,98],[23,122],[41,128],[63,132],[85,128],[105,122]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r={i%3===0?1.9:1.35} fill="#fff1bc"/>)}
    {[[61,34,4],[49,61,5],[79,66,5],[35,87,5],[67,90,6],[91,89,5],[44,117,6],[82,119,6],[104,117,4]].map(([x,y,r],i)=><g key={i}><path d={'M'+x+' '+(y-r-5)+'v4'} stroke="#f1d78d" strokeWidth=".8"/><rect x={x-1.6} y={y-r-1} width="3.2" height="2.5" rx=".7" fill="#e3c57c"/><circle cx={x} cy={y} r={r} fill={paint(i%3===1?'gold':'ruby')} stroke="#f2d89e" strokeWidth=".35"/><circle cx={x-r*.3} cy={y-r*.32} r={r*.16} fill="#fff6d8" opacity=".65"/></g>)}
    <path d="m64 2 3.5 9 10 .8-7.7 6.4 2.5 9.8-8.3-5.3-8.3 5.3 2.5-9.8-7.7-6.4 10-.8Z" fill={paint('metal')} stroke="#ffe8b7" strokeWidth=".9"/>
    <path d="m64 2 0 15-13.5-5.2 10-.8Zm0 15 8.3 11-8.3-5.3Z" fill="#fff1bf"/>
  </svg>
  return <svg className="evergreen" viewBox="0 0 320 348" aria-hidden="true">
    <defs>
      <linearGradient id={id+'fir'} x1=".2" y1="0" x2=".7" y2="1">
        <stop stopColor="#0d5035"/><stop offset=".48" stopColor="#083f30"/>
        <stop offset=".97" stopColor="#248c59"/><stop offset="1" stopColor="#54a977"/>
      </linearGradient>
      <linearGradient id={id+'edge'} x1="0" y1=".1" x2="1" y2=".88">
        <stop stopColor="#96daa0"/><stop offset=".5" stopColor="#529f72"/><stop offset="1" stopColor="#2d7959"/>
      </linearGradient>
      <linearGradient id={id+'metal'} x2=".9" y2="1">
        <stop stopColor="#fff5c3"/><stop offset=".5" stopColor="#e9bd64"/><stop offset="1" stopColor="#a96829"/>
      </linearGradient>
      <radialGradient id={id+'halo'}><stop stopColor="#ffd084" stopOpacity=".52"/><stop offset="1" stopColor="#ffba54" stopOpacity="0"/></radialGradient>
      <radialGradient id={id+'ruby'} cx=".34" cy=".2" r=".78"><stop stopColor="#ffd6a2"/><stop offset=".37" stopColor="#c9412b"/><stop offset="1" stopColor="#7b161d"/></radialGradient>
    </defs>
    <ellipse cx="160" cy="332" rx="101" ry="9" fill="#041510" opacity=".6"/>
    <path d="M146 298h28v33q-14 5-28 0Z" fill="#835736"/>
    {boughs.map((d,i)=><path key={i} d={d} fill={paint('fir')} stroke={paint('edge')} strokeLinejoin="round" strokeWidth={mini?3:1.15}/>)}
    <path d={ribbons} stroke="#dbae58" strokeOpacity=".7" fill="none"/>
    <path d={ribbons} stroke="#ffe6a2" strokeWidth={mini?6:3} strokeLinecap="round" strokeDasharray=".1 14" fill="none"/>
    <circle cx="160" cy="25" r="43" fill={paint('halo')}/>
    <path fill={paint('metal')} stroke="#ffe39e" d="m160 2 6 14 16 2-12 11 4 15-14-8-14 8 4-15-12-11 16-2Z"/>
    <path d="m160 2 0 23-22-7 16-2Zm0 23 14 19-14-8Zm0 0 22-7-12 11Z" fill="#fff1ba"/>
    {!mini&&[[72,66],[246,82],[26,163],[272,145],[299,208],[46,112],[86,18],[226,43]].map(([x,y],i)=>
      <path key={x} transform={'translate('+x+' '+y+') scale('+(i%3===0?1:.56)+')'} fill="#f3d996" d="M0-7Q.8-1 5 0Q1 1 0 7Q-1 1-5 0Q-1-1 0-7"/>)}
    {mini&&spots.map(([x,y],i)=><circle cx={x} cy={y} key={i} r={i%3===0?17:13} fill={paint(i%3===1?'metal':'ruby')} stroke="#ffe3a2" strokeWidth="2"/>)}
  </svg>
})
