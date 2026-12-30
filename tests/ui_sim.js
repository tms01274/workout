/* 화면 단위 장기 시뮬레이션: 가상 사용자가 몇 달 동안 실제 화면을 눌러 운동을 기록하고,
   화면에 보이는 숫자·문구가 서로 맞는지 매 세트마다 점검한다. ?test 로 연 페이지에서 UISIM(opts) 실행 */
window.UISIM=async(opts)=>{
const T=window.__t,EX=T.EX,$=id=>document.getElementById(id);
let seed=opts.seed||7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const pick=a=>a[Math.floor(rnd()*a.length)];
const tick=()=>new Promise(r=>setTimeout(r,0));
const issues=[];const seen={};
const bad=(ctx,kind,msg)=>{const key=kind+'|'+msg.replace(/\d+(\.\d+)?/g,'#');seen[key]=(seen[key]||0)+1;if(seen[key]<=3)issues.push(Object.assign({kind,msg},ctx));else if(seen[key]===4)issues.push(Object.assign({kind,msg:'(같은 종류 더 있음) '+msg},ctx))};
const setIn=(el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}))};
const DN={UA:'상체 A',LA:'하체 A',UB:'상체 B',LB:'하체 B',CA:'유산소'},DS={UA:'상A',UB:'상B',LA:'하A',LB:'하B'};
/* strength model */
const start={lph:270,scurl:75,lext1:115,hipth:150,calf1:120,bench:105,csrow:120,cbrow:125,smohp:38,latpd:90,lat1:14,skull:30,bbcurl:35,lpl:250,lcurl:45,split:30,lext2:110,abd:95,calf2:110,incdb:30,sminc:75,fly:45,tpush:60,cblat:14,face:50,hammer:22,dbpress:30,ohext:25};
const tru={};const TR=k=>tru[k]??(tru[k]=start[k]||60);
const step=k=>T.stepOf(k);
const BW={hlr:1,ckr:1,rcrunch:1,gbridge:1,band:1,pushup:1};const near=(a,b)=>Math.abs(a-b)<1e-6;
const valid=(k,w)=>{if(w==null||isNaN(w))return true;if(T.LEVEL[k])return Number.isInteger(w)&&w>=1&&w<=9;if(T.SIGNED[k])return true;
  if(T.PLATE[k]!=null)return w>=T.PLATE[k]&&near((w-T.PLATE[k])/5,Math.round((w-T.PLATE[k])/5));
  if(T.DBX[k]&&w>(T.SET.dbmax||20)&&!T.list().some(s=>(s.ex[k]||[]).some(x=>x&&x.d&&x.w>(T.SET.dbmax||20))))return false;if(w===0&&BW[k])return true;const st=step(k);return w>0&&near(w/st,Math.round(w/st))};
/* rotation oracle (independent from the app) */
let lastU=null,lastL=null,lastKind=null;
const expNext=()=>!lastKind?'UA':lastKind==='L'?(lastU==='UA'?'UB':'UA'):(lastL==='LA'?'LB':'LA');
const record=d=>{if(d[0]==='U'){lastU=d;lastKind='U'}else if(d[0]==='L'){lastL=d;lastKind='L'}};
const after=d=>{const u=lastU,l=lastL,k=lastKind;record(d);const n=expNext();lastU=u;lastL=l;lastKind=k;return n};
for(const s of T.list())if(['UA','UB','LA','LB'].includes(s.day)&&Object.values(s.ex||{}).some(a=>(a||[]).some(x=>x&&x.d&&x.r)))record(s.day);
let date=new Date(opts.start||'2027-01-05T12:00:00');const ds=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
let painPrev=false;const hist={};const stats={sessions:0,sets:0,cardio:0,lite:0,short:0,offorder:0,deload:0};const log=[];
for(let n=0;n<opts.n;n++){
  /* irregular schedule: 1~3 day gaps, rare long break, never Monday */
  let gap=rnd()<0.06?10+Math.floor(rnd()*7):1+Math.floor(rnd()*3);date=new Date(date.getTime()+gap*864e5);if(date.getDay()===1)date=new Date(date.getTime()+864e5);
  const dt=ds(date);$('date').value=dt;$('date').dispatchEvent(new Event('change',{bubbles:true}));await tick();
  const exp=expNext();const ctx0={n,date:dt};
  const sel=document.querySelector('#days button[aria-pressed=true]');const selD=sel&&sel.dataset.d;
  if(selD!==exp)bad(ctx0,'순서','앱이 고른 날 '+DN[selD]+' ≠ 기대 '+DN[exp]);
  const chip=[...document.querySelectorAll('#days button')].find(b=>b.textContent.includes('다음 차례'));if(!chip||chip.dataset.d!==exp)bad(ctx0,'순서','「다음 차례」 표시 '+(chip?DN[chip.dataset.d]:'없음')+' ≠ '+DN[exp]);
  /* cardio-only day sometimes */
  if(rnd()<0.08){document.querySelector('#days button[data-d=CA]').click();await tick();setIn($('cmin'),30);$('finish').click();await tick();stats.cardio++;
    const sm=document.querySelector('.sum');if(!sm||!sm.textContent.includes('유산소'))bad(ctx0,'요약','유산소 요약이 안 보임');
    const wl=document.querySelector('.wkst .td .wl');if(!wl||wl.textContent!=='유산소')bad(ctx0,'요일 표시','유산소 날 표시 '+(wl&&wl.textContent));
    if(expNext()!==T.nextDay(ds(new Date(date.getTime()+864e5*(date.getDay()===0?2:1)))))bad(ctx0,'순서','유산소 뒤 다음 차례가 바뀜');continue}
  let day=exp;if(rnd()<0.08){day=pick(['UA','LA','UB','LB'].filter(d=>d!==exp));stats.offorder++;document.querySelector('#days button[data-d='+day+']').click();await tick()}
  const ctx={n,date:dt,day};
  if($('goPhase')&&!stats.phase){$('goPhase').click();await tick();stats.phase=1;document.querySelector('#days button[data-d='+day+']').click();await tick()}
  const bn=$('banners').textContent;
  if(painPrev&&day[0]==='L'&&!/허리 통증/.test(bn))bad(ctx,'통증','지난번 통증 6인데 하체 날 경고가 없음');
  const longGap=/만이에요/.test(bn);
  const deload=T.isDeload();if(deload)stats.deload++;
  /* hero 'next' must match what follows this day */
  const hs=document.querySelector('#hero .hsub').textContent;const mm=hs.match(/다음 (\S+ \S)/);const nx=after(day);if(!mm||mm[1]!==DN[nx])bad(ctx,'다음 운동','위 카드 「다음 '+(mm?mm[1]:'?')+'」 ≠ 실제 다음 '+DN[nx]);
  /* readiness: 3 answers, sometimes a rough day */
  const lite=rnd()<0.1;const rqs=[...document.querySelectorAll('.ready .rq')];for(const rq of rqs){const bs=rq.querySelectorAll('.rb');(lite?bs[bs.length-1]:bs[0]).click();await tick()}
  if(document.querySelector('.ready .rq'))bad(ctx,'컨디션','세 번 눌렀는데 컨디션 질문이 남음');
  if(lite)stats.lite++;
  if(!lite&&rnd()<0.08){$('shortBtn').click();await tick();stats.short++}
  /* briefing vs cards */
  const brief=document.querySelector(".brief");let secs=[...document.querySelectorAll('#list .ex[data-k]')];
  const card=sec=>{const rows=[...sec.querySelectorAll('.set')].map(r=>({r,lab:r.querySelector('.n').textContent,w:r.querySelector('[data-f=w]').placeholder,rp:r.querySelector('[data-f=r]').placeholder,top:r.classList.contains('top')}));return rows};
  if(brief&&secs[0]){const bt=brief.textContent;const rows=card(secs[0]);const top=rows.find(x=>x.top),work=rows.filter(x=>!x.top);
    let m=bt.match(/탑세트 (\d+(?:\.\d+)?)kg/);if(m&&(!top||+m[1]!==+top.w))bad(ctx,'브리핑','브리핑 탑세트 '+m[1]+'kg ≠ 카드 T줄 '+(top?top.w:'없음'));if(!m&&top)bad(ctx,'브리핑','카드엔 탑세트가 있는데 브리핑엔 없음');
    m=bt.match(/작업 (\d+(?:\.\d+)?)kg (\d+)세트/);if(m&&(+m[1]!==+work[0].w||+m[2]!==work.length))bad(ctx,'브리핑','브리핑 「작업 '+m[1]+'kg '+m[2]+'세트」 ≠ 카드 '+work[0].w+'kg '+work.length+'세트');
    m=bt.match(/첫 종목 [^:]+: (\d+(?:\.\d+)?)kg로 (\d+)세트, 목표 ([\d/]+)회/);if(m){if(+m[1]!==+work[0].w||+m[2]!==work.length||m[3]!==work.map(x=>x.rp).join('/'))bad(ctx,'브리핑','브리핑 「'+m[0]+'」 ≠ 카드 '+work[0].w+'kg '+work.length+'세트 '+work.map(x=>x.rp).join('/'))}
    for(const mt of bt.matchAll(/([가-힣A-Za-z ]+?) 지난번 [가-힣]+ → 오늘 (\d+(?:\.\d+)?)kg/g)){const nm=mt[1].replace(/^.*·\s*/,'').trim();const sec=secs.find(s=>s.querySelector('.nn').childNodes[0].textContent.trim()===nm);if(sec){const w=card(sec).find(x=>!x.top);if(w&&+w.w!==+mt[2])bad(ctx,'브리핑','브리핑 '+nm+' 오늘 '+mt[2]+'kg ≠ 카드 '+w.w+'kg')}}
    if(deload&&/탑세트/.test(bt))bad(ctx,'디로드','디로드인데 브리핑에 탑세트')}
  const ring=()=>{const b=document.querySelector('#hero .ring span');return b?b.textContent:''};
  /* each exercise */
  if(rnd()<0.05){const sw=[...document.querySelectorAll('#list .swap')];if(sw.length){const b=pick(sw);const idx=b.dataset.idx;b.click();await tick();const pk=b.nextElementSibling;const oc=$('onceOnly');if(oc)oc.checked=true;const opt=[...pk.querySelectorAll('.pc[data-k]')].find(z=>!z.closest('.po').classList.contains('sel'));
    if(opt){const nk=opt.dataset.k;opt.click();await tick();const ns=document.querySelector('#list .ex[data-idx="'+idx+'"]');if(!ns||ns.dataset.k!==nk)bad(ctx,'종목 바꾸기','바꾼 종목이 카드에 안 보임');stats.swap=(stats.swap||0)+1;secs.length=0;secs.push(...document.querySelectorAll('#list .ex[data-k]'))}}}
  const keys=secs.map(s=>s.dataset.k);for(const [si,k] of keys.entries()){const fs=()=>document.querySelector('#list .ex[data-k="'+k+'"]');const sec=fs();const E=EX[k];let rows=card(sec);
    if(lite&&deload===false&&rows.some(x=>x.top))bad({...ctx,k},'컨디션','가볍게 하는 날인데 탑세트가 있음');
    if(deload&&rows.some(x=>x.top))bad({...ctx,k},'디로드','디로드인데 탑세트 줄');
    const want=deload?Math.ceil(E.s/2):lite?Math.max(2,E.s-1):E.s;const work=rows.filter(x=>!x.top);if(work.length!==want)bad({...ctx,k},'세트 수','작업 세트 '+work.length+'줄 ≠ 처방 '+want);
    const meta=sec.querySelector('.meta').textContent;if(!meta.startsWith(want+'×'))bad({...ctx,k},'세트 수','제목 옆 「'+meta.split('휴식')[0]+'」 ≠ 줄 수 '+want);
    rows.forEach((x,i)=>{const lab=x.top?'T':String(i+1-(rows[0].top?1:0));if(x.lab!==lab)bad({...ctx,k},'줄 번호','줄 번호 '+x.lab+' ≠ '+lab);if(x.w!==''&&!valid(k,+x.w))bad({...ctx,k},'불가능한 무게','카드 무게 '+x.w+'kg (만들 수 없는 무게)')});
    const tip=sec.querySelector('.tip:not(.toptip)');const tt=tip?tip.textContent:'';
    const tm=tt.match(/목표 ([\d/]+)회/);if(tm&&tm[1]!==work.map(x=>x.rp).join('/'))bad({...ctx,k},'목표 횟수','안내 「목표 '+tm[1]+'회」 ≠ 칸 '+work.map(x=>x.rp).join('/'));
    if(!T.LEVEL[k])for(const km of tt.matchAll(/(\d+(?:\.\d+)?)kg/g))if(!valid(k,+km[1])&&!/지난번|보조/.test(tt.slice(Math.max(0,km.index-8),km.index)))bad({...ctx,k},'불가능한 무게','안내 문구 '+km[0]);
    const twm=tt.match(/^(?:그다음 )?(\d+(?:\.\d+)?)kg/);if(twm&&work[0].w!==''&&+twm[1]!==+work[0].w)bad({...ctx,k},'카드 불일치','안내 첫 무게 '+twm[1]+' ≠ 1번 줄 '+work[0].w);
    /* skip the last exercise sometimes */
    if(si===secs.length-1&&rnd()<0.07)continue;
    const comp=E.rest>=120,rir=comp?2:1;let wUser=null;
    if(longGap&&!T.LEVEL[k]&&!T.SIGNED[k]&&hist[k]){const w0=+rows.filter(x=>!x.top)[0].w;const lw=hist[k].lastW;if(w0&&lw&&w0>lw)bad({...ctx,k},'오랜만','「10% 낮춰 제안」이라는데 '+w0+'kg > 지난번 '+lw+'kg')}
    const ign=rnd()<0.1&&!T.LEVEL[k];
    const nR=rows.length;for(let i=0;i<nR;i++){rows=card(fs());const x=rows[i];
      const r0=x.r;let w=x.r.querySelector('[data-f=w]').placeholder;let wv;
      if(T.LEVEL[k]){wv=w===''?2:+w}else if(w===''){wv=T.SIGNED[k]?0:Math.round(TR(k)/(1+(E.hi+rir)/30)/step(k))*step(k);if(T.DBX[k])wv=Math.min(wv,T.SET.dbmax||20);if(T.PLATE[k]!=null)wv=Math.max(T.PLATE[k],T.PLATE[k]+Math.round((wv-T.PLATE[k])/5)*5)}else wv=+w;
      if(!x.top&&wUser!=null&&w==='')wv=wUser;
      if(ign&&!x.top&&i===(rows[0].top?1:0)&&wv>0){const w0=wv;wv=wv+step(k)*(rnd()<0.5?-1:1);if(!valid(k,wv))wv=w0;setIn(x.r.querySelector('[data-f=w]'),wv)}
      /* reps the virtual lifter can do */
      let cap;const kgv=T.LEVEL[k]?T.GKG[wv]:wv;
      if(T.LEVEL[k])cap=Math.floor(30*(110/kgv-1));else if(wv<=0)cap=12;else cap=Math.floor(30*(TR(k)/kgv-1));
      cap-=Math.round((x.top?0:i)*(comp?0.7:1));cap+=Math.round((rnd()-0.5)*2);
      const tgtR=+x.rp||E.hi;let r;
      if(x.top)r=Math.max(1,Math.min(tgtR,cap-1));else{r=Math.min(tgtR+(rnd()<0.1?2:0),cap-(deload?3:rir));if(r<1)r=1}
      const left=cap-r;const q=left>=3?'e':left>=1?'m':'h';
      if(w==='')setIn(x.r.querySelector('[data-f=w]'),wv);setIn(x.r.querySelector('[data-f=r]'),r);
      x.r.querySelector('.ok').click();await tick();stats.sets++;
      const fq=$('fq').textContent;const lab=x.top?'탑세트':(i+1-(rows[0].top?1:0))+'세트';if(!fq.includes(' '+lab+','))bad({...ctx,k,row:x.lab},'질문 제목','「'+fq+'」 (줄은 '+lab+')');
      if($('timer').className.indexOf('on')<0)bad({...ctx,k},'타이머','휴식 타이머가 안 켜짐');
      [...document.querySelectorAll('#feel .tq')].find(b=>b.dataset.q===q).click();await tick();
      let fc=$('fc').hidden?'':$('fc').textContent;let c2={...ctx,k,row:x.lab,did:wv+'×'+r,q};
      if(rnd()<0.15){const q2=pick(['e','m','h'].filter(z=>z!==q));[...document.querySelectorAll('#feel .tq')].find(b=>b.dataset.q===q2).click();await tick();fc=$('fc').hidden?'':$('fc').textContent;c2={...c2,q:q2+'(바꿈)'};
        const nr=rows[i+1];if(nr&&/이 무게 그대로/.test(fc)){const ph=nr.r.querySelector('[data-f=w]').placeholder;if(+ph!==+wv)bad(c2,'코치↔칸','코치 「이 무게 그대로」인데 다음 칸 '+ph+'kg (방금 '+wv+'kg)')}}
      const gm=fc.match(/목표\((\d+)회\)/);if(gm&&+gm[1]!==+x.rp)bad(c2,'코치 숫자','코치 「목표('+gm[1]+'회)」 ≠ 이 줄 목표 '+x.rp+'회');
      for(const km of fc.matchAll(/(\d+(?:\.\d+)?)kg/g))if(!/보조 $/.test(fc.slice(Math.max(0,km.index-3),km.index))&&!valid(k,+km[1]))bad(c2,'불가능한 무게','코치가 '+km[0]+' 권함');
      const rest=rows.slice(i+1);const nextRow=rest[0];
      if(/이 종목 끝/.test(fc)&&rest.length)bad(c2,'코치 문구','「이 종목 끝」인데 줄이 '+rest.length+'개 남음');
      if(!rest.length&&fc&&!/종목 끝/.test(fc))bad(c2,'코치 문구','마지막 세트인데 「이 종목 끝」 안내 없음: '+fc);
      const nm=fc.match(/다음 세트(?:는)? (\d+(?:\.\d+)?)kg로/);
      if(nm&&nextRow){const ph=nextRow.r.querySelector('[data-f=w]').placeholder;if(+ph!==+nm[1])bad(c2,'코치↔칸','코치는 다음 세트 '+nm[1]+'kg인데 다음 칸에는 '+ph+'kg')}
      if(nm&&!x.top)wUser=+nm[1];
      if(rest.length&&rnd()<0.2){const before=rest.map(z=>z.r.querySelector('[data-f=w]').placeholder+'/'+z.r.querySelector('[data-f=r]').placeholder).join(' ');$('t-week').click();await tick();$('t-today').click();await tick();
        const sec2=document.querySelector('#list .ex[data-k="'+k+'"]');rows=card(sec2);const after2=rows.slice(i+1).map(z=>z.w+'/'+z.rp).join(' ');if(before!==after2)bad(c2,'다시 열기','탭을 갔다 오면 남은 칸이 바뀜: '+before+' → '+after2)}
      if(x.top){const tw=fc.match(/작업 무게 (\d+(?:\.\d+)?)kg/);if(tw&&nextRow&&+tw[1]!==+nextRow.r.querySelector('[data-f=w]').placeholder)bad(c2,'코치↔칸','탑세트 뒤 작업 무게 '+tw[1]+' ≠ 칸 '+nextRow.r.querySelector('[data-f=w]').placeholder);
        const tr=fc.match(/× (\d+)회 목표/);if(tr&&nextRow&&+tr[1]!==+nextRow.rp)bad(c2,'코치↔칸','탑세트 뒤 목표 '+tr[1]+'회 ≠ 칸 '+nextRow.rp)}
    }
    if(rnd()<0.05&&!T.LEVEL[k]){const s3=document.querySelector('#list .ex[data-k="'+k+'"]');s3.querySelector('.addset').click();await tick();const s4=document.querySelector('#list .ex[data-k="'+k+'"]');const rr=[...s4.querySelectorAll('.set')].pop();
      if(rr.classList.contains('done'))bad({...ctx,k},'세트 추가','추가한 줄이 이미 완료로 보임');else{if(rr.querySelector('[data-f=w]').placeholder==='')setIn(rr.querySelector('[data-f=w]'),T.SIGNED[k]?0:10);if(rr.querySelector('[data-f=r]').placeholder==='')setIn(rr.querySelector('[data-f=r]'),8);rr.querySelector('.ok').click();await tick();const f5=$('fc').hidden?'':$('fc').textContent;if(f5&&!/종목 끝/.test(f5))bad({...ctx,k},'세트 추가','추가 세트 뒤 끝 안내 없음: '+f5);stats.added=(stats.added||0)+1}}
    {const s5=document.querySelector('#list .ex[data-k="'+k+'"]');const ws=[...s5.querySelectorAll('.set.done:not(.top)')].map(r=>+(r.querySelector('[data-f=w]').value||r.querySelector('[data-f=w]').placeholder)).filter(v=>v>0);if(ws.length&&!lite&&!deload)hist[k]=Object.assign(hist[k]||{},{lastW:Math.max(...ws)})}
    const rg=ring();const m=rg.match(/^(\d+)\/ (\d+)/);if(m&&+m[1]>+m[2])bad(ctx,'진행 링','세트 '+m[1]+' > 전체 '+m[2]);
  }
  /* finish */
  painPrev=false;if(rnd()<0.05){const pn=$('pain');pn.value=6;pn.dispatchEvent(new Event('input',{bubbles:true}));await tick();painPrev=true;stats.pain=(stats.pain||0)+1}
  $('finish').click();await tick();stats.sessions++;record(day);
  const sm=document.querySelector('.sum');const st=sm?sm.textContent:'';
  const nxm=st.match(/다음 운동: (\S+ \S)/);if(!nxm||nxm[1]!==DN[expNext()])bad(ctx,'다음 운동','요약 「다음 운동 '+(nxm?nxm[1]:'없음')+'」 ≠ '+DN[expNext()]);
  const kp=sm&&sm.querySelector('.kpi b');const km=kp&&kp.textContent.match(/^(\d+)\/(\d+)$/);if(km&&+km[1]>+km[2])bad(ctx,'요약','세트 '+kp.textContent+' (한 세트가 전체보다 많음)');
  const wl=document.querySelector('.wkst .td .wl');if(!wl||!wl.textContent.split('·').includes(DS[day]))bad(ctx,'요일 표시','오늘 칸 표시 「'+(wl&&wl.textContent)+'」 ≠ '+DS[day]);
  /* strength grows a little each week */
  for(const k in tru)tru[k]*=1+0.004*gap/7;
  log.push(dt+' '+day+(deload?' 디로드':'')+(lite?' 가볍게':''));
}
/* week + growth tabs */
$('t-week').click();await tick();$('caltog')&&$('caltog').click();await tick();
$('t-week').click();await tick();const gb=[...document.querySelectorAll('#glist .gbtn')];for(const b of gb){b.click();await tick();if($('gdet').hidden)bad({},'성장 탭','📈 눌렀는데 상세가 안 열림 '+b.dataset.k)}
$('t-today').click();await tick();
return {issues,stats,counts:seen,last:log.slice(-6)}};
