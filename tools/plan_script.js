const MN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],DN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const esc=s=>String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[m]);
const pd=s=>{const [y,m,d]=String(s).slice(0,10).split("-").map(Number);return new Date(y,m-1,d)};
const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const fmt=d=>`${DN[d.getDay()]} ${d.getDate()} ${MN[d.getMonth()]}`;
const NOW=new Date(),TODAY=new Date(NOW.getFullYear(),NOW.getMonth(),NOW.getDate()),LD=P.meta.days;
document.head.insertAdjacentHTML("beforeend",`<style>.cell.r{background:hsl(38 90% 58%)}.cell.ev{background:repeating-linear-gradient(45deg,hsl(38 80% 60%) 0 3px,transparent 3px 6px)}
.les.rev{background:color-mix(in srgb,hsl(38 90% 58%) 16%,var(--bg));border-color:hsl(38 70% 60%)}.les+.les{margin-top:8px}
.stt{font-size:13px;font-weight:700;margin-top:4px}.stt.ok{color:hsl(150 55% 32%)}.stt.warn{color:var(--pen)}
.les li i{font-style:normal;font-size:13px;color:var(--soft)}.les li.ad b{color:hsl(150 55% 32%)}.les li.no{opacity:.6}</style>`);
const TI={};P.topics.forEach((t,i)=>{t.h=Math.round(i*137.5)%360;TI[t.code]=t});
const byDay={};P.plan.forEach(r=>{const k=String(r.d).slice(0,10);(byDay[k]=byDay[k]||[]).push(r)});Object.values(byDay).forEach(a=>a.sort((x,y)=>(x.p||0)-(y.p||0)));
const offDay={};P.off.forEach(r=>offDay[r.d]=r.why);
const weeks=[];for(let d=new Date(2027,1,1);d<=new Date(2027,11,3);d.setDate(d.getDate()+7))weeks.push(new Date(d));
const $=id=>document.getElementById(id);
const tw=weeks.findIndex(w=>TODAY>=w&&TODAY<new Date(w.getFullYear(),w.getMonth(),w.getDate()+7));
let sel=tw<0?0:tw;
const isL=r=>r.k==="L"&&r.st!=="off";
const range=t=>{const ds=P.plan.filter(r=>isL(r)&&String(r.t)===String(t.code)).map(r=>String(r.d).slice(0,10)).sort();return ds.length?[pd(ds[0]),pd(ds[ds.length-1])]:null};
const skill=(t,c)=>{const T=TI[t];return T?((T[c[0]]||[])[+c.slice(1)-1]||""):""};
const st=P.stats,last=pd(st.last);
$("finding").textContent=P.synced?`Updated from your lessons up to ${fmt(pd(P.synced))}: ${st.total} lessons in the plan, the last on ${fmt(last)}${st.rev?`, then ${st.rev} lessons of IGCSE revision`:""}, with ${st.flex} flex lessons left`
 :`All ${st.total} ${P.meta.year} lessons fit by ${fmt(last)}${st.rev?`, then ${st.flex} flex lessons and ${st.rev} lessons of IGCSE revision in September`:`, leaving ${st.flex} flex lessons at the end of the year`}`;
$("figs").innerHTML=[[st.teach,`school days with a ${P.meta.year} lesson`],[st.total,P.synced?"lessons, taught and still to come":"lessons in the scheme of work"],[st.flex,st.rev?"flex lessons, then "+st.rev+" for IGCSE revision":"flex lessons left at the end of the year"],[fmt(last),"last scheme lesson"]].map(([a,b])=>`<div class="fig"><b>${a}</b><span>${b}</span></div>`).join("");
function cellFor(d){const k=key(d),a=byDay[k]||[],L=a.find(isL),cls=`${d<TODAY?" past":""}${+d===+TODAY?" today":""}`;
 if(L){const t=TI[L.t]||{h:0};return `<button class="cell${cls}" style="--h:${t.h}" data-w="${k}" aria-label="${fmt(d)}: Topic ${esc(L.t)}" title="${fmt(d)} · T${esc(L.t)} ${esc(t.title||"")}${a.length>1?" · "+a.length+" lessons":""}"></button>`}
 if(a.some(r=>r.st==="off"))return `<button class="cell ev${cls}" data-w="${k}" aria-label="${fmt(d)}: ${esc(a[0].note||"no lesson")}" title="${fmt(d)} · ${esc(a[0].note||"no lesson")}"></button>`;
 if(a.some(r=>r.k==="R"))return `<button class="cell r${cls}" data-w="${k}" aria-label="${fmt(d)}: IGCSE revision" title="${fmt(d)} · IGCSE revision"></button>`;
 if(a.length)return `<button class="cell f${cls}" data-w="${k}" aria-label="${fmt(d)}: flex lesson" title="${fmt(d)} · Flex"></button>`;
 if(offDay[k])return `<span class="cell x" title="${fmt(d)} · ${esc(offDay[k])}"></span>`;
 if(!LD.includes((d.getDay()+6)%7))return `<span class="cell e" title="${fmt(d)} · no ${esc(P.meta.year)} lesson"></span>`;
 return `<span class="cell e"></span>`}
function year(){let h="",lm=-1;
 weeks.forEach((w,i)=>{const m=w.getMonth(),lab=m!==lm&&w.getDate()<=7||i===0?MN[m]:"";if(lab)lm=m;
  h+=`<span class="mo">${lab}</span>`;for(let d=0;d<5;d++){const dd=new Date(w.getFullYear(),w.getMonth(),w.getDate()+d);h+=cellFor(dd).replace(/^<(button|span) class="cell/,`<$1 class="cell${i===sel?" wsel":""}`)}});
 $("year").innerHTML=h}
function lesson(r){const per=r.p?`P${r.p} · `:"";
 if(r.st==="off")return `<div class="les flex"><b>${esc(r.note||"Didn't happen")}</b><div class="tp">${per}No lesson: it moved to the next one.</div></div>`;
 if(r.k==="R")return `<div class="les rev"><b>IGCSE revision</b><div class="tp">${per}Revision block before the October IGCSE exams.</div></div>`;
 if(r.k!=="L")return `<div class="les flex"><b>Flex lesson</b><div class="tp">${per}Spare at the end of the year: used up when lessons run over, otherwise review and revision.</div></div>`;
 const t=TI[r.t]||{title:"",h:0},fin=r.fin||[],sta=r.sta||[],part=r.st==="part";
 const rows=(r.s||[]).map(c=>{const id=r.t+":"+c,f=fin.includes(id),s=sta.includes(id);
  return `<li class="${part&&!f&&!s?"no":""}"><b>${esc(c)}</b><span>${esc(skill(r.t,c))}${part?(f?" <i>✓ finished</i>":s?" <i>started, not finished</i>":" <i>not reached</i>"):""}</span></li>`}).join("")
  +(r.add||[]).map(x=>`<li class="ad"><b>+${String(x.t)!==String(r.t)?"T"+esc(x.t)+" ":""}${esc(x.s)}</b><span>${esc(skill(x.t,x.s))} <i>${x.started?"added, started":"added, finished"}</i></span></li>`).join("");
 const stt=r.st==="all"?`<div class="stt ok">✓ Taught</div>`:r.st==="part"?`<div class="stt warn">Part taught: the rest moved to the next lesson</div>`:r.st==="none"?`<div class="stt warn">Not taught: moved to the next lesson</div>`:"";
 return `<div class="les" style="--h:${t.h}"><span class="chip">T${esc(r.t)}</span><b>${esc(t.title)}</b><div class="tp">${per}Lesson ${r.i} of ${r.n}${r.cu?" · catch-up":""}</div>
  <ul>${rows}</ul>${r.note&&r.st!=="off"?`<div class="tp">${esc(r.note)}</div>`:""}${stt}<div class="ev">Calendar event: ${esc(P.meta.cls)} T${esc(r.t)}: Skills ${esc((r.s||[]).join(", "))}</div></div>`}
function week(){const w=weeks[sel];$("wlabel").textContent=`Week of ${fmt(w)}`;
 $("week").innerHTML=[0,1,2,3,4].map(i=>{const d=new Date(w.getFullYear(),w.getMonth(),w.getDate()+i),k=key(d),a=byDay[k]||[];
  let body;
  if(a.length)body=a.map(lesson).join("");
  else if(offDay[k])body=`<div class="off">${esc(offDay[k])}</div>`;
  else body=`<div class="off">No ${esc(P.meta.year)} lesson on this day</div>`;
  return `<div class="day${+d===+TODAY?" now":""}"><div class="dt">${DN[d.getDay()]} ${d.getDate()}<small>${MN[d.getMonth()]}${+d===+TODAY?" · today":""}</small></div><div>${body}</div></div>`}).join("");
 $("prev").disabled=sel===0;$("next").disabled=sel===weeks.length-1}
function topics(){$("topics").innerHTML=P.topics.map(t=>{const rg=range(t);
 return `<tr class="tp" data-t="${esc(t.code)}" tabindex="0"><td><span class="chip" style="--h:${t.h}">T${esc(t.code)}</span>${esc(t.title)}</td><td class="n">${t.n}</td><td class="w">${rg?`${rg[0].getDate()} ${MN[rg[0].getMonth()]} – ${rg[1].getDate()} ${MN[rg[1].getMonth()]}`:"–"}</td></tr>`}).join("")}
function go(i){sel=Math.max(0,Math.min(weeks.length-1,i));year();week()}
const weekOf=d=>weeks.findIndex(w=>d>=w&&d<new Date(w.getFullYear(),w.getMonth(),w.getDate()+7));
document.addEventListener("click",e=>{const c=e.target.closest("[data-w]");if(c){go(weekOf(pd(c.dataset.w)));return}
 const t=e.target.closest("[data-t]");if(t){const rg=range(TI[t.dataset.t]);if(rg){go(weekOf(rg[0]));$("wlabel").scrollIntoView({block:"start"})}}});
document.addEventListener("keydown",e=>{const t=e.target.closest&&e.target.closest("[data-t]");if(t&&(e.key==="Enter"||e.key===" ")){e.preventDefault();t.click()}});
$("prev").onclick=()=>go(sel-1);$("next").onclick=()=>go(sel+1);$("today").onclick=()=>go(tw<0?0:tw);
year();week();topics();
}
