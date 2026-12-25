const shapes={
  tree:'<path d="M12 22v-9m-4 9h8M6 17a4 4 0 0 1-1-8 5 5 0 0 1 4-5 4 4 0 0 1 7 1 5 5 0 0 1 3 6 3 3 0 0 1-1 6M8 10l4 4 4-4"/>',
  fish:'<path d="M2 12q8-12 15 0-7 12-15 0Zm15 0 5-6v12ZM7 11h.3M10 7 8 4l6 2"/>',
  paw:'<path d="M6 15Q12 5 18 15q4 7-3 5l-3-1-3 1q-7 2-3-5Z"/><ellipse cx="4" cy="10" rx="1.5" ry="2.1"/><ellipse cx="20" cy="10" rx="1.5" ry="2.1"/><ellipse cx="9" cy="5.5" rx="1.6" ry="2.4"/><ellipse cx="15" cy="5.5" rx="1.6" ry="2.4"/>',
  house:'<path d="M2 12 12 3l10 9M5 10v10h14V10M10 20v-6h4v6"/>',
  feather:'<path d="M3 21 16 8M6 18V12L15 3Q23 1 21 9L16 14H12L13 15L10 18Z"/>',
  medal:'<circle cx="12" cy="9" r="7"/><path d="m8 15-2 7 6-3 6 3-2-7M12 6v6M9 9h6"/>',
  view:'<path d="M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M7 17q5-8 10 0"/><circle cx="12" cy="9" r="3"/>',
  storm:'<path d="M6 15A5 5 0 0 1 6 5a6 6 0 0 1 11 2 4 4 0 1 1 1 8M13 10l-4 6h5l-4 6"/>',
  rainbow:'<path d="M2 18a10 10 0 1 1 20 0M5 18a7 7 0 1 1 14 0M8 18a4 4 0 1 1 8 0"/>',
  cycle:'<path d="M3 11a9 9 0 0 1 16-5l2 3M16 9h5V4M21 13a9 9 0 0 1-16 5l-2-3M8 15H3v5"/>',
  hand:'<path d="M8 11V5a2 2 0 0 1 4 0v6-2a1.8 1.8 0 0 1 3.6 0v2a1.8 1.8 0 0 1 3.6 0v1a1.65 1.65 0 0 1 3.3 0v3q0 7-7 7h-2q-3 0-5-2l-6-7a2 2 0 0 1 3-2l2.5 2z"/>',
  sparkle:'<path d="M11 1C12 9 14 11 21 12C14 13 12 15 11 23C10 15 8 13 1 12C8 11 10 9 11 1" fill="currentColor" stroke="none"/><path d="M20 2v4m-2-2h4"/>',
  sun:'<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 1v2M12 21v2M1 12h2M21 12h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5"/>',
  sunrise:'<path d="M3 17h18M6 21h12M5 13a7 7 0 0 1 14 0ZM12 1v2M3 5l1.5 1.5m15 0L21 5M1 12h1m20 0h1"/>',
  sunset:'<path d="M2 18h20M6 22h12M6 14a6 6 0 0 1 12 0ZM12 1v4m-3-3 3 3 3-3M2 6l2 2m16 0 2-2"/>',
  moon:'<path d="M20.8 14.2A9 9 0 0 1 9.7 3.1 9 9 0 1 0 20.8 14.2ZM17 2v6m-3-3h6"/>',
  mist:'<path d="M3 6h14M7 10h14M2 14h14M6 18h16"/>',
  rain:'<path d="M5 15A4 4 0 0 1 5 7a6 6 0 0 1 11.5 0A4.2 4.2 0 0 1 19 15M10 13l-2 4m7-4-2 4m-2 3-1 2m8-4-1 2"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  sound:'<path d="M11 4 6 8H3v8h3l5 4zm4 5a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  muted:'<path d="M11 4 6 8H3v8h3l5 4zm5 5 6 6m-6 0 6-6"/>',
  settings:'<path d="M10 2h4l.7 2.6 2 .9L19 4.2l2.7 3.4-1.8 2 .3 2.3 2.3 1.6-1.4 4-2.7-.2-1.6 1.6.1 2.2-4 1.2-1.5-2.1-2.1-.5-2.1 1.5-3.2-2.7.9-2.5-.9-1.9-2.5-.6V10l2.5-.9.9-2-1-2.1L7 2.9l2.1 1.5Z"/><circle cx="12" cy="12" r="3.45"/>',
  shop:'<path d="M4 4h16l2 6a3.25 3.25 0 0 1-6.6 0 3.4 3.4 0 0 1-6.8 0A3.25 3.25 0 0 1 2 10zm0 9v7h16v-7M9 20v-4h6v4"/>',
  fire:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 23C2 23 1 13 8 7q-.6 4 1.6 4C13 8 10 3 10 1c6 2 9 8 8 11q1.6-1.5 1.6-4C25 17 19 23 12 23m0-2q7-1 .5-9Q13 15 10 16q-3 4 2 5"/>',
  lotus:'<path d="M12 19c-5-4-5-10 0-16 5 6 5 12 0 16Zm-4-9Q5 8 2 8q0 11 10 11 10 0 10-11-3 0-6 2M3 19q4 3 9 0 5 3 9 0"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M8.9 9a3.2 3 0 1 1 4.7 2.7q-1.6.9-1.6 2.2m0 3.1h.01"/>',
  mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 2v8M5 10h14"/><path d="M11 3Q6 4 6 9h5Z" fill="currentColor" stroke="none"/>',
  leaf:'<path d="M4 19q5-8 13-11M6 16C0 6 11 4 21 3q0 19-13 14"/>'
}
export type Icon=keyof typeof shapes
export function icon(name:Icon){
  return '<svg aria-hidden="true" class="ic '+name+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+shapes[name]+'</svg>'
}
export const logIcon=`<svg class="logs" aria-hidden="true" viewBox="0 0 64 56">
  <g stroke="#4c2817" stroke-width="2.3" stroke-linejoin="round">
    ${[[18,30],[38,33],[27,15]].map(([x,y])=>`<g transform="translate(${x} ${y}) rotate(-21)">
    <path fill="#a34a1e" d="M-6-11H12Q23-10 23 0T13 11H-6Z"/>
    <path fill="#ed8935" stroke="none" d="M-5-10h18q4 0 7 6H-4Z"/>
    <path d="M4-2h10M4 5h16" stroke="#733211"/>
    <ellipse rx="10.4" ry="11.6" cx="-6" fill="#ffcc70"/>
    <ellipse rx="6" ry="7" cx="-6" fill="#e69647" stroke="#b95a23" stroke-width="1.5"/>
    <path fill="none" d="M-9 2q-1-6 3-5t1 5" stroke="#ffdc8a" stroke-width="2"/>
    </g>`).join('')}
  </g>
  <path fill="#9ae643" stroke="#285524" stroke-width="2" d="M9 25Q1 23 1 12q12 2 11 13Q6 10 19 5q2 15-10 20"/>
</svg>`
export function toolIcon(id:number){
  const col=['#8397a4','#8dbadc','#606b8b','#b497ff','#ffbd35','#24a4b8'][id]
  const handle='<rect x="28" y="5" width="9" height="56" rx="3" fill="#a45a2c" stroke="#412918" stroke-width="2"/><path d="M31 9v49" stroke="#ffc479" stroke-width="2.5"/><path d="M28 42h9m-9 5h9m-9 5h9" stroke="#623118" stroke-width="3"/>'
  const blade=id<4?`<path d="M43 11 29 13 9 7Q2 20 8 34L29 24h14Z" fill="${col}" stroke="#293338" stroke-width="2"/><path d="M10 9Q5 19 9 32l7-3Q12 17 17 11Z" fill="#ebfaff"/><path d="m17 12 11 3-12 5" fill="#fff" opacity=".54"/><path d="M27 11l11 14m-11 0 11-14M32 10v17" stroke="#613b20" stroke-width="6"/><path d="M27 11l11 14m-11 0 11-14M32 10v17" stroke="#ffcc79" stroke-width="3"/>`:
    `<path d="M25 46 21 8 36 0l4 39Z" fill="${col}" stroke="${id===4?'#fff288':'#7affff'}" stroke-width="4"/><path d="M21 43h23" stroke="#624325" stroke-width="5"/>`
  const one='<g transform="rotate(38 32 32)">'+handle+blade+'</g>'
  return '<svg class="tool" viewBox="0 0 64 64" aria-hidden="true">'+(id===3?'<g transform="translate(64 0) scale(-1 1)">'+one+'</g>':'')+one+'</svg>'
}

const charms=[
  '<path d="M4 7q10-6 16 1t-15 3q13-5 14 1t-12 3q7-2 9 1t-6 3" stroke="#66faec"/><path d="m6 5 4 1-1 3m7 9-2 3"/>',
  '<path d="M12 3v13q0 6 5 5t3-8l-2 3"/><path d="M12 6Q3 7 5 13t7 3q7-4 0-10" fill="#ef9124"/><path d="m6 10 8 2" stroke="white"/>',
  '<path d="M4 18q11 3 12-15l6 4Q19 24 4 20Z" fill="#c86736"/><path d="m14 4 8 4m-10 7 4 4M6 5l3 4m-7 0 4 2"/>',
  '<path d="M11 22q2-8 6-10M10 22Q8 16 5 15" stroke="#fe8148"/><path d="M12 2v3M6 4l2 2m8 0 2-2M4 9h3m10 0h3M12 8v3M2 12v2m19-1v2m-2 4h2" stroke="#ffe9a2"/><path d="m9 9 3-3 3 3-3 3Z" fill="#ff699a" stroke="#ff92af"/>'
]
export function charm(i:number){
  return '<svg viewBox="0 0 24 24" class="charm" fill="none" stroke="#ffd465" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+charms[i]+'</svg>'
}
