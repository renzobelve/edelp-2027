// Mi Club — lógica común a todos los clubes.
// Cada club vive en su carpeta (ej. edelp/) con club.json, fixture.json e íconos.
// Esta app lee esos archivos de la carpeta actual, aplica los colores del club y arma la página.
{
const MES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DOW=['dom','lun','mar','mié','jue','vie','sáb'];
const DOWL=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
// Hora argentina (UTC−3, sin horario de verano). El fixture está en esa hora: "hoy" y cuánto falta para un partido
// se calculan con ella, no con la zona horaria del teléfono. TODAY es el día argentino a las 0 h (como las fechas de P()).
const AR=-3*36e5;
const diaAR=t=>{const d=new Date(t+AR);return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())};
let TODAY,TY,TM;
const setHoy=d=>{TODAY=d;TY=d.getFullYear();TM=d.getMonth()};
setHoy(diaAR(Date.now()));
const SLUG=location.pathname.replace(/[^/]*$/,'').split('/').filter(Boolean).pop()||'club';
const KC={local:'L',visitante:'V',neutral:'N',a_definir:'?'};
const COND={L:'Local',V:'Visitante',N:'Neutral','?':'A definir'};
const WHERE={L:'de local',V:'de visitante',N:'en cancha neutral'};
const EST={pendiente:'Pendiente',confirmado:'Confirmado',terminado:'Terminado'};
const STC={pendiente:'pend',confirmado:'conf',terminado:'term'};
// Con resultado cargado el partido figura como terminado aunque el dato diga otra cosa.
const stOf=e=>e.resultado||e.estado==='terminado'?'terminado':e.estado==='confirmado'?'confirmado':'pendiente';
// "Todavía sin fecha": una entrada se oculta sola cuando su competición ya tiene algún partido confirmado o jugado; sin entradas, la sección desaparece.
const sinFecha=D=>(D.sin_fecha||[]).filter(e=>!(D.partidos||[]).some(p=>p.comp===e.comp&&stOf(p)!=='pendiente'));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const col=c=>'var(--c-'+String(c).replace(/[^a-z0-9_-]/gi,'')+',var(--mute))';
const fmt=s=>{const d=P(s);return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear()};
const $=id=>document.getElementById(id);
let Y=2027,CUR=0,CN={},EV=[],NOTES={},F='all';
const OPEN=new Set();
const show=e=>F==='all'||e.k===F;
const foldable=m=>m!==CUR;

// ---------- Colores del club ----------
const rgb=h=>{h=String(h||'').trim().replace('#','');if(h.length===3)h=h.replace(/./g,c=>c+c);return /^[0-9a-f]{6}$/i.test(h)?[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)):null};
const okHex=h=>!!rgb(h);
const lum=c=>{const [r,g,b]=rgb(c).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const onColor=c=>contrast(c,'#ffffff')>=contrast(c,'#111111')?'#ffffff':'#111111';
// En modo oscuro, un color muy oscuro (ej. azul marino) se pierde contra el fondo: se aclara solo para ese modo, sin cambiarle el tono.
const hex=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const forDark=c=>{
 if(contrast(c,'#141312')>=1.5)return c;
 let [r,g,b]=rgb(c).map(v=>v/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0,l=(mx+mn)/2;const s=d?d/(1-Math.abs(2*l-1)):0;
 if(d)h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;
 const toHex=L=>{const C=(1-Math.abs(2*L-1))*s,X=C*(1-Math.abs(h%2-1)),m=L-C/2,k=[[C,X,0],[X,C,0],[0,C,X],[0,X,C],[X,0,C],[C,0,X]][Math.floor(h)%6];return hex(k.map(v=>(v+m)*255))};
 let out=c;for(;l<.6;l+=.02){out=toHex(l);if(contrast(out,'#141312')>=1.8)break}
 return out};
const dual=c=>{const d=forDark(c);return d===c?c:'light-dark('+c+','+d+')'};
const dualOn=c=>{const a=onColor(c),b=onColor(forDark(c));return a===b?a:'light-dark('+a+','+b+')'};
// Distancia perceptual aproximada ("redmean"): por debajo de ~150 dos colores se confunden en una etiqueta.
const dist=(a,b)=>{const p=rgb(a),q=rgb(b),rm=(p[0]+q[0])/2,dr=p[0]-q[0],dg=p[1]-q[1],db=p[2]-q[2];return Math.sqrt((2+rm/256)*dr*dr+4*dg*dg+(2+(255-rm)/256)*db*db)};
const VIS=['#1c3d8c','#0f5e6b','#7a4a1f','#2b2b2b'];
const NEU=['#1d6b3c','#0f5e6b','#7a4a1f','#2b2b2b'];
const pick=(cands,avoid)=>cands.find(c=>avoid.every(a=>dist(c,a)>=150))||cands[0];
function theme(C){
 const k=C.colores||{},pri=okHex(k.primario)?k.primario:'#d4111b',sec=okHex(k.secundario)?k.secundario:'#ffffff';
 const o=C.condiciones||{};
 // Local va en el color del club; si el primario es casi blanco, se usa el secundario.
 const loc=okHex(o.local)?o.local:(contrast(pri,'#ffffff')<1.6&&okHex(sec)?sec:pri);
 const vis=okHex(o.visitante)?o.visitante:pick(VIS,[loc]);
 const neu=okHex(o.neutral)?o.neutral:pick(NEU,[loc,vis]);
 const cam=typeof C.camiseta==='object'&&C.camiseta?C.camiseta:{patron:C.camiseta};
 const [a,b]=Array.isArray(cam.colores)&&cam.colores.every(okHex)?cam.colores:[pri,sec];
 const stripes={bastones:'repeating-linear-gradient(90deg,'+a+' 0 22px,'+b+' 22px 44px)','banda-horizontal':'linear-gradient(180deg,'+a+' 0 33%,'+b+' 33% 67%,'+a+' 67%)','banda-diagonal':'linear-gradient(100deg,'+b+' 0 46%,'+a+' 46% 54%,'+b+' 54%)',mitades:'linear-gradient(90deg,'+a+' 0 50%,'+b+' 50%)',liso:a}[cam.patron]||a;
 const r=document.documentElement.style;
 r.setProperty('--loc',dual(loc));r.setProperty('--on-loc',dualOn(loc));
 // Texto en el color del club sobre una card (día de partido): si no contrasta lo suficiente (3:1), va en el color del texto.
 const tl=contrast(loc,'#f6f4f1')>=3?loc:'#151515',td=contrast(forDark(loc),'#1e1c1b')>=3?forDark(loc):'#f1efec';
 r.setProperty('--loc-txt',tl===td?tl:'light-dark('+tl+','+td+')');
 r.setProperty('--vis',dual(vis));r.setProperty('--on-vis',dualOn(vis));
 r.setProperty('--neu',dual(neu));r.setProperty('--on-neu',dualOn(neu));
 r.setProperty('--stripes',stripes);
}

// ---------- Estructura de la página ----------
const shell=(C,D)=>'<div class="ptr" id="ptr" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="var(--line)" stroke-width="3"/><circle id="ptr-arc" cx="12" cy="12" r="9" fill="none" stroke="var(--loc)" stroke-width="3" stroke-linecap="round" stroke-dasharray="56.5" stroke-dashoffset="56.5" transform="rotate(-90 12 12)"/></svg></div>'
 +'<div class="stripes" aria-hidden="true"></div>'
 +'<header class="band"><div class="wrap">'
 +'<div class="head"><div><h1>'+esc(C.titulo||C.app||C.nombre)+'</h1>'+(C.subtitulo?'<p class="sub">'+esc(C.subtitulo)+'</p>':'')+'</div><img class="crest" src="icons/escudo.png" alt="Escudo de '+esc(C.nombre)+'"></div>'
 +'<div class="duo"><div id="next"></div><div id="pos"></div><div id="gol"></div></div>'
 +'<hr class="sep">'
 +'<div class="season" role="img" aria-label="Mapa de la temporada '+Y+' por competición"><div id="mapa"></div>'
 +'<p class="cap ley"><i class="sw"></i>Con fecha<span>·</span><i class="sw p"></i>Sin días fijados</p></div>'
 +'</div></header>'
 +'<nav class="bar" aria-label="Filtros"><div class="in"><div class="chips" id="chips">'
 +'<button type="button" id="f-all" data-f="all" aria-pressed="true">Todo</button>'
 +'<button type="button" id="f-local" data-f="L" aria-pressed="false"><i class="cd" style="background:var(--loc)"></i>Local</button>'
 +'<button type="button" id="f-visit" data-f="V" aria-pressed="false"><i class="cd" style="background:var(--vis)"></i>Visitante</button>'
 +'<button type="button" id="f-neutral" data-f="N" aria-pressed="false"><i class="cd" style="background:var(--neu)"></i>Neutral</button>'
 +'</div></div></nav>'
 +'<main class="band"><div class="wrap"><div class="grid" id="cal"></div></div></main>'
 +(sinFecha(D).length?'<section class="band" style="background:var(--card)"><div class="wrap nod"><h2>Todavía sin fecha</h2><ul class="list" id="nod"></ul></div></section>':'')
 +'<footer class="band"><div class="wrap" id="upd"></div></footer>';

// ---------- Mapa de la temporada ----------
// Relleno: tramo con fecha (oficial o borrador). Contorno punteado: tramo sin días fijados (pendiente). Solo van las fases que
// el club ya aseguró (no hay tramos condicionales). Una competición con "tramos": [] va como texto al final ("Copa Argentina · sin fecha").
// Celular: el año en dos semestres, uno debajo del otro. Cada uno muestra solo las competiciones que tienen algo en él, y un
// tramo que cruza de junio a julio se parte en dos. Web (900 px o más): el año entero en una fila.
const MESC=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
// "10–16 ene", "28 ene–3 feb": la etiqueta de un tramo que no tiene una propia.
const rango=(a,b)=>+a===+b?a.getDate()+' '+MESC[a.getMonth()]:a.getMonth()===b.getMonth()?a.getDate()+'–'+b.getDate()+' '+MESC[a.getMonth()]:a.getDate()+' '+MESC[a.getMonth()]+'–'+b.getDate()+' '+MESC[b.getMonth()];
function periodo(D,m0,m1,titulo){
 const ini=new Date(Y,m0,1),fin=new Date(Y,m1+1,0),n=Math.round((fin-ini)/864e5)+1,dias=(x,y)=>Math.round((y-x)/864e5);
 const lanes=(D.temporada||[]).filter(l=>CN[l.comp]).map(l=>{
  const segs=(l.tramos||[]).map(t=>({t,a:P(Y+'-'+t.desde),b:P(Y+'-'+t.hasta)})).filter(x=>x.b>=ini&&x.a<=fin).sort((x,y)=>x.a-y.a).map(({t,a,b})=>{
   const a2=a<ini?ini:a,b2=b>fin?fin:b,L=dias(ini,a2)/n*100,W=Math.max((dias(a2,b2)+1)/n*100,1.2);
   return '<div class="seg '+(t.tipo==='pendiente'?'pend':'ofi')+'" style="left:'+L+'%;width:calc('+W+'% - 2px);--c:'+col(l.comp)+'" title="'+esc((t.etiqueta?t.etiqueta+': ':'')+rango(a,b))+'"><span class="sl">'+esc(t.etiqueta||rango(a2,b2))+'</span></div>'}).join('');
  return segs?'<div class="lane"><div class="ln"><i class="sq" style="background:'+col(l.comp)+'"></i> '+esc(CN[l.comp])+'</div><div class="track" style="--n:'+(m1-m0+1)+'">'+segs+'</div></div>':''}).join('');
 return lanes?'<div class="per">'+(titulo?'<h4 class="per-t">'+titulo+'</h4>':'')+lanes+'<div class="months" style="--n:'+(m1-m0+1)+'"><span class="sp"></span>'+MESC.slice(m0,m1+1).map(m=>'<span>'+m[0].toUpperCase()+m.slice(1)+'</span>').join('')+'</div></div>':'';
}
const mapa=D=>'<div class="m-sem">'+periodo(D,0,5,'Enero a junio')+periodo(D,6,11,'Julio a diciembre')+'</div>'
 +'<div class="m-anio">'+periodo(D,0,11,'')+'</div>'
 +(D.temporada||[]).filter(l=>CN[l.comp]&&!(l.tramos||[]).length).map(l=>'<p class="nofe"><i class="sq" style="background:'+col(l.comp)+'"></i> '+esc(CN[l.comp])+' <span>· sin fecha</span></p>').join('');
// Las etiquetas nunca se cortan: si no entran en el tramo van a la derecha (si hay lugar hasta el tramo siguiente) o no van.
const etiquetas=()=>{for(const tr of document.querySelectorAll('.track')){if(!tr.offsetParent)continue;const segs=[...tr.children];segs.forEach((s,i)=>{
 const l=s.firstChild,cs=getComputedStyle(s);l.className='sl';
 if(l.offsetWidth<=s.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight))return;
 const libre=(segs[i+1]?segs[i+1].offsetLeft:tr.clientWidth)-(s.offsetLeft+s.offsetWidth)-6;
 l.classList.add(l.offsetWidth<=libre?'fuera':'no')})}};
addEventListener('resize',etiquetas);

// ---------- Partidos ----------
const res=r=>{
 if(!r||r.goles_favor==null||r.goles_contra==null)return '<div class="full"><dt>Resultado</dt><dd><span class="pill pend">Pendiente</span></dd></div>';
 const gf=+r.goles_favor,gc=+r.goles_contra;
 const t=['victoria','derrota','empate'].includes(r.tipo)?r.tipo:gf>gc?'victoria':gf<gc?'derrota':'empate';
 let pen='';
 if(r.penales){const [a,b]=String(r.penales).split('-').map(Number);pen=' <span class="pen">'+(a>b?'ganó ':a<b?'perdió ':'')+esc(r.penales)+' en penales</span>'}
 return '<div class="full"><dt>Resultado</dt><dd><span class="rp '+t+'">'+t.toUpperCase()+'</span><span class="sc">'+gf+'-'+gc+'</span>'+pen+'</dd></div>';
};
const row=(e,dt,ds,rg)=>'<li'+(e.id?' id="'+e.id+'"':'')+'><div class="dt'+(rg?' rg':'')+'">'+esc(dt)+'<small>'+esc(ds)+'</small>'+(/^\d{1,2}:\d{2}$/.test(e.hora||'')?'<span class="hr">'+esc(e.hora)+' h</span>':'')+'</div><div><span class="lab">Rival</span><span class="riv">'+esc(e.rival)+'</span><dl class="fields">'
 +'<div class="w"><dt>Competición</dt><dd><i class="sq" style="background:'+col(e.comp)+'"></i> '+esc(CN[e.comp]||e.comp)+(e.ronda?'<span class="ronda">'+esc(e.ronda)+'</span>':'')+'</dd></div>'
 +'<div class="w"><dt>Estadio</dt><dd class="est">'+esc(e.estadio)+'</dd></div>'
 +'<div><dt>Condición</dt><dd><span class="pill '+(e.k!=='?'?e.k:'')+'">'+COND[e.k]+'</span></dd></div>'
 +'<div><dt>Estado</dt><dd><span class="pill '+STC[stOf(e)]+'">'+EST[stOf(e)]+'</span></dd></div>'+res(e.resultado)
 +'</dl></div></li>';

// Estadio y ciudad en una sola línea: achica la letra hasta 12 px si hace falta.
const fit=()=>{for(const el of document.querySelectorAll('.est')){if(!el.offsetParent)continue;el.style.fontSize='';let f=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>el.clientWidth+1&&f>12){f-=.5;el.style.fontSize=f+'px'}el.title=el.scrollWidth>el.clientWidth+1?el.textContent:''}};
addEventListener('resize',fit);

function render(){
 const map={};
 EV.filter(show).forEach(e=>{const a=P(e.fecha),b=P(e.hasta||e.fecha);for(let d=new Date(a);d<=b;d.setDate(d.getDate()+1)){if(d.getFullYear()!==Y)continue;const k=d.getMonth()+'-'+d.getDate();(map[k]=map[k]||[]).push(e)}});
 let html='';
 for(let m=0;m<12;m++){
  const first=(new Date(Y,m,1).getDay()+6)%7,n=new Date(Y,m+1,0).getDate();
  let cells=['L','M','M','J','V','S','D'].map(x=>'<div class="h">'+x+'</div>').join('')+'<div></div>'.repeat(first);
  for(let d=1;d<=n;d++){
   const es=map[m+'-'+d]||[];
   let cls='d';
   if(TY===Y&&m===TM&&d===TODAY.getDate())cls+=' hoy';
   if(es.length){cls+=' ev go';if(es.some(e=>e.k==='L'))cls+=' l';else if(es.some(e=>e.k==='V'))cls+=' v';else if(es.some(e=>e.k==='N'))cls+=' n';if(es.every(e=>stOf(e)==='pendiente'))cls+=' pd'}
   cells+='<div class="'+cls+'"'+(es.length?' data-go="'+es[0].id+'" role="button" tabindex="0" aria-label="Ver partido del '+d+' de '+MES[m].toLowerCase()+'"':'')+' title="'+esc(es.map(e=>(CN[e.comp]||'')+': '+e.rival).join(' / '))+'"><b>'+d+'</b><i class="dots">'+es.map(e=>'<span style="background:'+col(e.comp)+'"></span>').join('')+'</i></div>';
  }
  const inM=e=>{const a=P(e.fecha);return a.getFullYear()===Y&&a.getMonth()===m};
  const items=EV.filter(e=>show(e)&&inM(e)).map(e=>{
   const a=P(e.fecha),b=e.hasta?P(e.hasta):null;
   return row(e,b?a.getDate()+'–'+b.getDate():a.getDate(),b?DOW[a.getDay()]+' a '+DOW[b.getDay()]:DOW[a.getDay()],!!b)}).join('');
  const notes=F==='all'?(NOTES[m]||[]).map(x=>'<div class="note"><i class="sq" style="background:'+col(x.comp)+'"></i>'+esc(x.texto)+'</div>').join(''):'';
  const count=EV.filter(e=>show(e)&&!e.alternativo&&inM(e)).length;
  const none=F==='all'?'Sin partidos con día fijado.':'Sin partidos '+WHERE[F]+' definidos.';
  const pm=foldable(m),closed=pm&&!OPEN.has(m);
  const info='<small>'+(count?count+(count>1?' partidos':' partido'):'Sin partidos')+'</small>';
  html+='<section class="month'+(closed?' closed':'')+'" id="m'+(m+1)+'"><h3'+(pm?' data-m="'+m+'"':'')+'>'+MES[m]+' <span class="hx">'+info+(pm?'<button type="button" class="tog" data-m="'+m+'" aria-expanded="'+!closed+'">'+(closed?'Mostrar':'Ocultar')+'</button>':'')+'</span></h3><div class="cal">'+cells+'</div><div class="body"><ul class="list">'+(items||'<li class="empty">'+none+'</li>')+'</ul>'+notes+'</div></section>';
 }
 $('cal').innerHTML=html;
 fit();
}

// Cuánto falta para el partido, en hora argentina. Con día fijo: "En 4 días", "Mañana" (+ hora) y "Hoy" (+ hora y lo que falta).
// Con ventana de días (hasta): "En 4 a 6 días", "Desde mañana" y, ya empezada, "Día a confirmar · hasta el domingo".
// El día del partido, con hora: "faltan 3 h" ("faltan 40 min" en la última hora), "en juego" hasta 2 h después y "ya se jugó"
// hasta la medianoche (el resultado lo carga la tarea diaria a la madrugada).
const HORA=/^\d{1,2}:\d{2}$/;
const inicio=e=>{const [y,m,d]=e.fecha.split('-').map(Number),[h,mi]=e.hora.split(':').map(Number);return Date.UTC(y,m-1,d,h,mi)-AR};
function cuenta(e,now){
 const dias=s=>Math.round((P(s)-TODAY)/864e5);
 if(e.hasta){
  const da=dias(e.fecha),db=dias(e.hasta);
  if(da>1)return {html:'<small>En</small><b class="w">'+da+' a '+db+'</b><span>días</span>'};
  if(da===1)return {html:'<small>Desde</small><b class="w">mañana</b>'};
  return {html:'<b class="t">Día a confirmar</b><span>hasta '+(db===0?'hoy':'el '+DOWL[P(e.hasta).getDay()])+'</span>'};
 }
 const dd=dias(e.fecha),h=HORA.test(e.hora||'')?esc(e.hora):'';
 if(dd>1)return {html:'<small>En</small><b>'+dd+'</b><span>días</span>'};
 if(dd===1)return {html:'<b class="w">Mañana</b>'+(h?'<span>'+h+'</span>':'')};
 if(!h)return {hoy:true,html:'<b>Hoy</b>'};
 const min=Math.ceil((inicio(e)-now)/6e4);
 const est=min>59?'faltan '+Math.round(min/60)+' h':min>0?'faltan '+min+' min':min>-120?'en juego':'ya se jugó';
 return {hoy:true,jugado:min<=-120,html:'<b>Hoy</b><span>'+h+' · '+est+'</span>'};
}
let NEXT_HTML='';
function nextCard(){
 const box=$('next');
 const e=EV.find(x=>!x.alternativo&&!x.resultado&&P(x.hasta||x.fecha)>=TODAY);
 if(!e){box.innerHTML=NEXT_HTML='';return}
 const a=P(e.fecha),b=e.hasta?P(e.hasta):null;
 const mes=MES[(b||a).getMonth()].toLowerCase();
 const fecha=b?DOWL[a.getDay()]+' '+a.getDate()+(a.getMonth()!==b.getMonth()?' de '+MES[a.getMonth()].toLowerCase():'')+' al '+DOWL[b.getDay()]+' '+b.getDate()+' de '+mes:DOWL[a.getDay()]+' '+a.getDate()+' de '+mes;
 const hora=HORA.test(e.hora||'')?'<span class="nx-h">'+esc(e.hora)+' h</span>':'';
 const c=cuenta(e,Date.now());
 // Chance de victoria: sale de las cuotas previas al partido (la carga la tarea diaria). Sin cuotas, "Sin definir".
 const cv=e.chance_victoria,okCv=Number.isInteger(cv)&&cv>=0&&cv<=100;
 const win=c.jugado?'<span class="nx-w nd"><span class="nx-wl">El resultado se carga a la madrugada.</span></span>'
  :okCv?'<span class="nx-w"><span class="nx-wl">Chance de victoria</span><b>'+cv+'%</b><i class="nx-bar" aria-hidden="true"><i style="width:'+cv+'%"></i></i></span>'
  :'<span class="nx-w nd"><span class="nx-wl">Chance de victoria</span><b>Sin definir</b></span>';
 const html='<a class="next'+(c.hoy?' hoy':'')+'" href="#'+e.id+'" data-go="'+e.id+'"><div><span class="lab">'+(c.hoy?'Día de partido':'Próximo partido')+'</span><span class="nx-r">'+esc(e.rival)+'</span><span class="nx-d">'+fecha.charAt(0).toUpperCase()+fecha.slice(1)+hora+'</span><span class="nx-m"><i class="sq" style="background:'+col(e.comp)+'"></i> '+esc(CN[e.comp]||e.comp)+(e.ronda?'<span class="ronda">'+esc(e.ronda)+'</span>':'')+'</span><span class="nx-s est">'+esc(e.estadio)+'</span><span class="nx-p"><span class="pill '+(e.k!=='?'?e.k:'')+'">'+COND[e.k]+'</span><span class="pill '+STC[stOf(e)]+'">'+EST[stOf(e)]+'</span>'+'</span></div><div class="nx-c">'+c.html+'</div>'+win+'</a>';
 // Se vuelve a armar cada 30 s: solo se toca la página si cambió algo (no pierde el foco ni hace saltar la letra del estadio).
 if(html===NEXT_HTML)return;
 box.innerHTML=NEXT_HTML=html;
 fit();
}
// Mientras la app está abierta, y apenas se vuelve a ella (en el iPhone queda abierta en segundo plano), se actualiza lo que
// falta. Si cambió el día argentino, también el "hoy" del calendario.
function tick(){
 const d=diaAR(Date.now());
 if(+d!==+TODAY){setHoy(d);CUR=TY<Y?0:TY===Y?TM:-1;render()}
 nextCard();
}

// ---------- Posiciones ----------
// Una línea por tabla (posición del club) o por instancia (copas por eliminación). Una línea sin posición ni
// instancia dice "Sin definir", y cada competición sin líneas suma una así: la sección se ve antes de que arranquen los torneos.
const EP={en_carrera:'En carrera',eliminado:'Eliminado',campeon:'Campeón'};
function posCard(D){
 const box=$('pos'),ord=Object.keys(CN);
 const L=(D.posiciones||[]).filter(x=>CN[x.comp]);
 for(const c of ord)if(!L.some(x=>x.comp===c))L.push({comp:c});
 L.sort((a,b)=>ord.indexOf(a.comp)-ord.indexOf(b.comp));
 if(!L.length){box.innerHTML='';return}
 const n=v=>Number.isInteger(v)&&v>=0;
 box.innerHTML='<section class="pos" aria-label="Posiciones"><span class="lab">Posiciones</span><ul>'+L.map(x=>{
  // detalle: "Clasificando a los Playoffs", "A 3 puntos de clasificar a Sudamericana", "En fase de grupos"… (lo escribe la tarea diaria)
  const det=x.detalle?'<span class="ps-x'+(/^(Clasificando|Campeón)/.test(x.detalle)?' ok':'')+'">'+esc(x.detalle)+'</span>':'';
  const name='<span class="ps-n"><i class="sq" style="background:'+col(x.comp)+'"></i> '+esc(CN[x.comp])+'</span>'+(x.etiqueta?'<span class="ps-e">'+esc(x.etiqueta)+'</span>':'');
  let r;
  if(n(x.pos)){
   const st=[n(x.de)?'de '+x.de:'',n(x.pts)?x.pts+(x.pts===1?' pt':' pts'):'',n(x.pj)?x.pj+' PJ':''].filter(Boolean).join(' · ');
   r='<b class="ps-p">'+x.pos+'°</b>'+(st?'<small>'+st+'</small>':'');
  }else if(!x.instancia&&!EP[x.estado]){
   r='<b class="ps-i out">Sin definir</b>';
  }else{
   const s=EP[x.estado]?x.estado:'en_carrera';
   r=s==='campeon'?'<b class="ps-i win">Campeón</b>':'<b class="ps-i'+(s==='eliminado'?' out':'')+'">'+esc(x.instancia)+'</b><small>'+EP[s]+'</small>';
  }
  return '<li><div>'+name+'</div><div class="ps-r">'+r+'</div>'+det+'</li>'}).join('')+'</ul></section>';
}

// ---------- Goleador ----------
// El goleador del club en el torneo de Liga en curso (Apertura y después Clausura), solo fase regular: se suman los goleadores
// (resultado.goleadores, un nombre por gol; "En contra" no cuenta) de los partidos de Liga "Fecha N" jugados desde
// goleador_torneo.desde. goleador_torneo.goles y .empatados son los del goleador del torneo (todos los clubes); los carga la
// tarea diaria. Con empate en el club van todos en la misma card. Antes de la primera fecha, "Sin definir".
const EN_CONTRA='En contra';
function golCard(D){
 const box=$('gol'),G=D.goleador_torneo;
 if(!CN.liga||!G||!/^Torneo (Apertura|Clausura)$/.test(G.etiqueta||'')){box.innerHTML='';return}
 const PJ=EV.filter(e=>e.comp==='liga'&&/^Fecha \d+$/.test(e.ronda||'')&&e.resultado&&e.fecha>=(G.desde||''));
 const T={};for(const e of PJ)for(const n of e.resultado.goleadores||[])if(n&&n!==EN_CONTRA)T[n]=(T[n]||0)+1;
 const top=Math.max(0,...Object.values(T)),L=Object.keys(T).filter(n=>T[n]===top).sort((a,b)=>a.localeCompare(b,'es'));
 const max=Number.isInteger(G.goles)?G.goles:null,emp=Number.isInteger(G.empatados)&&G.empatados>0?G.empatados:1,fin=G.terminado===true;
 let quien,num,det='',ok=false;
 if(!PJ.length){quien='';num='<b class="ps-i out">Sin definir</b>';det='A la espera de inicio'}
 else if(!top){quien='<span class="gl-j">'+(fin?'Sin goles':'Sin goles todavía')+'</span>';num='';det=max?'El goleador del torneo '+(fin?'hizo ':'tiene ')+max:''}
 else{
  quien=L.map(n=>'<span class="gl-j">'+esc(n)+'</span>').join('');
  num='<b class="ps-p">'+top+'</b><small>'+(top===1?'gol':'goles')+(L.length>1?' cada uno':'')+'</small>';
  if(max!==null&&top<max)det=(fin?'Terminó a ':'A ')+(max-top)+' del goleador del torneo';
  else if(max===top){ok=true;det=(fin?(L.length>1?'Fueron los goleadores':'Fue el goleador'):(L.length>1?'Goleadores':'Goleador'))+' del torneo'+(emp>L.length?', compartido':'')}
 }
 box.innerHTML='<section class="pos gol" aria-label="Goleador"><span class="lab">Goleador</span><ul><li><div>'+(quien?'<span class="ps-n">'+quien+'</span>':'')+'<span class="ps-e">'+esc(G.etiqueta)+(fin?' · terminado':'')+'</span></div><div class="ps-r">'+num+'</div>'+(det?'<span class="ps-x'+(ok?' ok':'')+'">'+det+'</span>':'')+'</li></ul></section>';
}

function goTo(id){
 const e=EV.find(x=>x.id===id);if(!e)return;
 if(!show(e)){F='all';for(const x of document.querySelectorAll('#chips button'))x.setAttribute('aria-pressed',x.dataset.f==='all')}
 OPEN.add(P(e.fecha).getMonth());render();
 const el=$(id);if(!el)return;
 el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');
}
document.addEventListener('click',ev=>{
 const c=ev.target.closest('#chips button');
 if(c){F=c.dataset.f;for(const x of document.querySelectorAll('#chips button'))x.setAttribute('aria-pressed',x===c);render();return}
 const t=ev.target.closest('[data-go]');
 if(t){ev.preventDefault();goTo(t.dataset.go);return}
 const g=ev.target.closest('.tog,h3[data-m]');
 if(g){const m=+g.dataset.m;OPEN.has(m)?OPEN.delete(m):OPEN.add(m);render()}
});
document.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('.d[data-go]')){ev.preventDefault();goTo(ev.target.dataset.go)}});

// Deslizar hacia abajo desde arriba de todo para recargar (solo como app de pantalla de inicio;
// en Safari ya existe el gesto nativo).
function pullToRefresh(){
 if(!((matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)&&'ontouchstart' in window))return;
 const ptr=$('ptr'),arc=$('ptr-arc'),TH=70,MAX=110;
 let y0=null,dist=0,busy=false;
 const set=p=>{ptr.style.transform='translateY('+(p-48)+'px)';ptr.style.opacity=Math.min(p/40,1);arc.style.strokeDashoffset=56.5*(1-Math.min(p/TH,1))};
 addEventListener('touchstart',e=>{if(busy||window.scrollY>0||e.touches.length!==1){y0=null;return}y0=e.touches[0].clientY;dist=0;ptr.style.transition='none'},{passive:true});
 addEventListener('touchmove',e=>{if(y0===null)return;const d=e.touches[0].clientY-y0;if(d<=0||window.scrollY>0){if(dist){dist=0;set(0)}return}e.preventDefault();dist=Math.min(d*.5,MAX);set(dist)},{passive:false});
 const end=()=>{if(y0===null)return;y0=null;ptr.style.transition='transform .2s,opacity .2s';if(dist>=TH){busy=true;set(TH);arc.style.strokeDashoffset=40;ptr.classList.add('spin');setTimeout(()=>location.reload(),350)}else set(0);dist=0};
 addEventListener('touchend',end);addEventListener('touchcancel',end);
}

function start(C,D,offline){
 Y=+D.anio||2027;
 // Solo el mes en curso queda abierto (antes de la temporada: enero). El resto, plegado hasta que se abra a mano.
 CUR=TY<Y?0:TY===Y?TM:-1;
 theme(C);
 for(const c of D.competiciones||[])if(okHex(c.color))document.documentElement.style.setProperty('--c-'+String(c.id).replace(/[^a-z0-9_-]/gi,''),c.color);
 $('app').innerHTML=shell(C,D);
 CN={};(D.competiciones||[]).forEach(c=>CN[c.id]=c.nombre);
 EV=(D.partidos||[]).map(e=>Object.assign({},e,{k:KC[e.condicion]||'?'})).sort((a,b)=>a.fecha<b.fecha?-1:1);
 EV.forEach((e,i)=>e.id='p'+(i+1));
 NOTES={};(D.notas||[]).forEach(x=>(NOTES[x.mes-1]=NOTES[x.mes-1]||[]).push(x));
 $('mapa').innerHTML=mapa(D);etiquetas();if(document.fonts)document.fonts.ready.then(etiquetas);
 if($('nod'))$('nod').innerHTML=sinFecha(D).map(e=>row(Object.assign({},e,{k:KC[e.condicion]||'?'}),e.fecha_texto||'Sin fecha',e.instancia||'',true)).join('');
 $('upd').textContent='Datos al '+(D.actualizado?fmt(D.actualizado):'—')+'.'+(offline?' Sin conexión: se muestran los últimos datos guardados.':'');
 render();
 nextCard();
 golCard(D);
 posCard(D);
 pullToRefresh();
 setInterval(tick,30e3);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick()});
 addEventListener('pageshow',ev=>{if(ev.persisted)tick()});
}

if('serviceWorker' in navigator){navigator.serviceWorker.register('../sw.js',{scope:'../'}).catch(()=>{})}
const KEY='mi-club:'+SLUG;
const get=u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});
Promise.all([get('club.json'),get('fixture.json')])
 .then(([C,D])=>{try{localStorage.setItem(KEY,JSON.stringify({C,D}))}catch(e){}start(C,D,false)})
 .catch(()=>{let s=null;try{s=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(s&&s.C&&s.D)start(s.C,s.D,true);else $('app').innerHTML='<p class="band">No se pudieron cargar los datos. Revisá la conexión y volvé a abrir.</p>'});
}
