import React from 'react'
export default function Pool(){
 const points=[[92,120],[180,170],[90,207],[415,66],[459,108],[390,189],[480,205],[237,28],[488,75],[107,98],[204,83],[156,127],[275,197],[75,45],[88,94],[209,6],[332,180],[372,74],[454,162],[427,157],[384,130],[284,174],[238,122],[167,35],[316,54],[451,169]]
 return <svg className="pool" viewBox="0 0 580 220" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
 <defs>
  <linearGradient id="aqua" x2="0.9" y2="1"><stop stopColor="#1360e1"/><stop offset="1" stopColor="#01c8da"/></linearGradient>
  <linearGradient id="fade"><stop stopColor="#155ddc"/><stop offset=".39" stopColor="#155ddc" stopOpacity="0"/></linearGradient>
  <linearGradient id="skin" x1="0" x2=".3" y2="1"><stop stopColor="#ffdfac"/><stop offset=".58" stopColor="#ffad73"/><stop offset="1" stopColor="#ed7652"/></linearGradient>
  <linearGradient id="cap" x1=".1" y1=".1" x2="1" y2="1"><stop stopColor="white"/><stop offset=".65" stopColor="#f1faff"/><stop offset="1" stopColor="#76c4ff"/></linearGradient>
  <g id="lane">{Array.from({length:48},(_,i)=><g key={i} transform={'translate('+i*15+',0)'}>
   <rect width="14" height="12" rx="3" fill={i%12<4?'#feae19':i%12<8?'#f7fbff':'#1449c5'}/>
   <rect x="1" y="1" width="12" height="3.3" rx="1.6" fill="white" opacity=".57"/><path d="M2 10h10" stroke="#154784" strokeOpacity=".34" strokeWidth="2"/></g>)}</g>
  <g id="spray"><path fill="#7ffaff" d="M-8 7Q19 6 32 -6Q40 -10 31 1Q70 -12 82 -10L48 3Q78 0 68 7Q50 9 39 13L47 18L28 15Q20 13 23 20L4 12Z"/><path fill="white" d="M-5 8L33 1L19 7L59 1Q36 12 27 10L30 13L7 10Z"/><circle cx="43" cy="-6" r="3" fill="white"/><circle cx="60" cy="15" r="2" fill="white"/></g>
 </defs>
 <path fill="url(#aqua)" d="M0 0h580v220H0z"/>
 <g transform="rotate(-13 290 110)">
  <path d="M-60 100H700" stroke="#033cb5" opacity=".31" strokeWidth="13"/>
  {Array.from({length:85},(_,i)=><path key={i} d={'M'+(i*217%680-60)+' '+(i*47%370-70)+' q14 -3 24 -1 t'+(i*59%80+3)+' -2'} fill="none" stroke={i%3?'#e0ffff':'#003cb2'} strokeWidth={i%4+0.7} opacity={i%2?'.15':'.26'} strokeLinecap="round"/>)}
  <use href="#lane" x="-40" y="-8"/><use href="#lane" x="-40" y="202"/>
  <path d="M80 85 Q189 69 242 82 Q305 82 379 72Q391 65 418 77Q484 79 519 97Q425 95 388 113Q303 116 230 137T76 100" fill="#72ecff" opacity=".46"/>
  <path d="M83 60Q218 52 273 70T412 60M98 156Q239 162 298 144T464 126" stroke="#c6ffff" opacity=".5" fill="none" strokeWidth="2"/>
  <g opacity=".82">
   <use href="#spray" transform="translate(255 84) scale(-2.2 1.15)"/>
   <use href="#spray" transform="translate(211 125) scale(-1.7 1.6)"/>
   <use href="#spray" transform="translate(408 118) scale(-1.7 1.6)"/>
  </g>
  <path d="M125 127q125 -52 217 -38l74 2 105 35 -159 10 -70 14 -92 -11 -90 19z" fill="#033ead" opacity=".25"/>
  <path d="M247 109Q182 83 155 85L101 87Q80 89 62 84C49 78 53 72 69 71L151 62Q178 61 248 76Z" fill="#80d5e7"/>
  <path d="M250 94L188 111Q166 112 143 124L67 136C43 150 106 152 133 144L201 137L262 117Z" fill="#74d3ed"/>
  <path d="M161 91Q180 88 222 103L244 83L184 72Z" fill="#ffb38c" opacity=".66"/>
  <path d="M213 93L166 111Q139 121 122 127Q160 119 182 120L235 113Z" fill="#ffbb8e" opacity=".7"/>
  <path d="M207 74Q249 69 275 80L299 88L289 119Q258 124 202 129L198 101L228 95L205 94Z" fill="#09225b"/>
  <path d="M208 78L252 85L211 87Z" fill="#2056ab"/>
  <path d="M264 79Q248 108 259 122" fill="none" stroke="#f7fafa" strokeWidth="4"/>
  <path d="M372 79Q395 60 420 73Q451 86 479 84L527 91Q555 91 560 104Q544 111 526 107L478 107Q438 115 416 106L375 108Z" fill="url(#skin)"/>
  <path d="M414 102Q467 110 477 99L520 103L541 109L468 110Q438 116 408 105Z" fill="#e4774e"/>
  <path d="M271 82Q308 86 345 63Q376 50 390 74L412 102Q408 127 386 132Q359 144 324 128Q293 115 268 121Q253 104 271 82Z" fill="url(#skin)"/>
  <path d="M277 91Q330 87 360 68Q352 90 379 95L306 101Z" fill="#ffca87"/>
  <path d="M354 121Q347 155 301 175Q282 178 288 164L327 126Q333 111 354 121Z" fill="#dc623e"/>
  <path d="M372 116Q392 119 368 144Q349 162 308 179Q291 185 281 173Q262 143 233 138L213 128Q210 123 221 120Q251 120 269 134L297 150Q328 123 347 115Z" fill="url(#skin)"/>
  <path d="M375 120Q375 129 357 141L312 167L348 133Z" fill="#ffe5aa"/>
  <path d="M380 72Q398 60 416 78Q426 94 422 111L411 121Q400 125 386 117L369 110Z" fill="#d36143"/>
  <path d="M379 66Q408 52 424 77L427 91Q424 112 401 118Q373 126 363 102Q357 80 379 66Z" fill="url(#cap)"/>
  <path d="M409 65Q422 89 395 119L411 115Q437 92 417 69Z" fill="#0a3073"/>
  <path d="M414 64Q427 85 405 115" stroke="#428cff" fill="none" strokeWidth="2.4"/>
  <path d="M375 88Q389 83 400 85M374 94Q390 90 399 91" stroke="#176cf4" fill="none" strokeWidth="3.5" strokeLinecap="round"/>
  <g opacity=".95">
   <use href="#spray" transform="translate(219 64) scale(-1.3 .85)"/>
   <use href="#spray" transform="translate(231 128) scale(-2 1.1)"/>
   <use href="#spray" transform="translate(341 76) scale(-1.1 .7)"/>
   <use href="#spray" transform="translate(433 104) scale(-.85 .86)"/>
   <use href="#spray" transform="translate(544 107) scale(-1.2 .6)"/>
   <use href="#spray" transform="translate(205 101) scale(-1.2 .7)"/>
  </g>
  {points.map(([x,y],i)=><g key={x} fill="white" opacity=".86"><circle cx={x} cy={y-4} r={i%4+1}/><circle cx={x+9} cy={y-11} r={i%3+1}/><ellipse cx={x-5} cy={y+4} rx="5" ry="1.6"/></g>)}
 </g>
 <path fill="url(#fade)" d="M0 0h580v220H0z"/>
 </svg>
}
