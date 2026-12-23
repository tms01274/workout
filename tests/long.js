window.LONG=(opts)=>{const T=window.__t;const EX=T.EX;let seed=opts.seed||7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  T.S={};T.SET=Object.assign({},T.SET,{phase:1,dbmax:20,deloadSkip:null,custom:{},pref:{},no:{}});
  const tru={};const start={lph:270,scurl:75,lext1:115,hipth:150,calf1:120,grip:60,bench:105,csrow:120,cbrow:125,smohp:38,latpd:90,lat1:14,skull:30,bbcurl:35,lpl:250,lcurl:45,split:30,lext2:110,abd:95,calf2:110,incdb:30,sminc:75,pullup:0,fly:45,tpush:60,cblat:14,face:50,hammer:22};
  const gain=opts.gain??0.004; // per week fraction
  const P=T.P();let date=new Date('2027-01-04');const log={};const days=['UA','LA','UB','LB'];
  for(let n=0;n<opts.n;n++){const day=days[n%4];date=new Date(date.getTime()+(n%2?2:1)*864e5);if(date.getDay()===1)date=new Date(date.getTime()+864e5);
    const ds=date.toISOString().slice(0,10);T.cur.date=ds;T.cur.day=day;const dl=T.isDeload(ds);const ex={};
    for(const e of P[day].ex){const k=e[0];const E=EX[k];if(!E||k==='grip')continue;const g=T.suggest(k);const weeks=n/4;
      const T1=(start[k]||60)*(1+gain*weeks);const comp=E.rest>=120;const rir=comp?2:1;
      let w=g.w;if(w==null){w=T1/(1+(E.hi+rir)/30);const st=T.stepOf(k);w=Math.round(w/st)*st;if(T.DBX[k])w=Math.min(w,20)}
      const sets=[];const ns=dl?Math.ceil(E.s/2):E.s;const tgt=g.r||[];
      if(g.top&&!dl){const tw=g.top.w;const cap=Math.floor(30*(T1/tw-1));sets.push({w:tw,r:Math.max(1,Math.min(3,cap-1)),d:true,q:'m'})}
      for(let i=0;i<ns;i++){let cap=w<=0?Math.round(12+weeks*0.3):Math.floor(30*(T1/w-1));cap-= Math.round(i*(comp?0.7:1));cap+=Math.round((rnd()-0.5)*2*(opts.noise??1));
        const hiStop=Math.max(E.hi,...tgt);let r=Math.min(hiStop,cap-(dl?3:rir));if(r<1)r=1;const left=cap-r;const q=left>=3?'e':left>=1?'m':'h';sets.push({w,r,d:true,q})}
      ex[k]=sets;(log[k]=log[k]||[]).push({n,w,r:sets.filter(x=>x.w===w).map(x=>x.r).join('/'),T1:Math.round(T1),c:g.c,dl})}
    T.S[ds+'_'+day]={id:ds+'_'+day,ph:1,dl,date:ds,day,ex,core:[],pain:0,ts:date.getTime(),fin:true}}
  const rep={};for(const k in log){const L=log[k];const ws=L.filter(x=>!x.dl).map(x=>x.w);let downs=0,osc=0,maxFlat=0,flat=0;
    for(let i=1;i<ws.length;i++){if(ws[i]<ws[i-1])downs++;if(i>1&&ws[i]<ws[i-1]&&ws[i-1]>ws[i-2])osc++;if(ws[i]===ws[i-1])flat++;else flat=0;maxFlat=Math.max(maxFlat,flat)}
    const E=EX[k],last=L[L.length-1];const ideal=Math.round(last.T1/(1+((E.lo+E.hi)/2+(E.rest>=120?2:1))/30));
    rep[k]={first:ws[0],last:ws[ws.length-1],ideal,downs,osc,maxFlat,exposures:ws.length,trail:L.slice(-3).map(x=>x.w+'×'+x.r).join(' | ')}}
  return rep};
