# 코칭 로직 자동 점검 — 사용법: python3 tests/run_scen.py  (36개 상황, 모두 ✅여야 함)
import threading, http.server, functools, json, sys, os
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE)  # repo root (index.html)
from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT)
class Q(http.server.ThreadingHTTPServer): allow_reuse_address=True
srv=Q(('127.0.0.1',8792),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
H.log_message=lambda *a:None
JS=open(os.path.join(HERE,'scen.js'),encoding='utf-8').read()
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page()
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8792/?test');pg.wait_for_timeout(800);pg.evaluate(JS)
    res=pg.evaluate("""()=>{const T=window.__t,out=[];for(const sc of SCEN){const m={};sc.ss.forEach(s=>m[s.id]=s);T.S=m;T.SET=Object.assign({},T.SET,{phase:1,dbmax:20,deloadSkip:null});
      T.cur.date='2026-12-08';T.cur.day=sc.day;let g,ic,err='';try{g=T.suggest(sc.k);const L=sc.ss.filter(s=>s.ex[sc.k]).pop();ic=L?T.ichk(sc.k,L.ex[sc.k]):null;err=sc.chk(g,ic,T.EX);if(sc.nd){const n=T.nextDay('2026-12-27');if(n!==sc.nd)err='다음 차례 '+n+' (기대 '+sc.nd+')'}}catch(e){err='오류: '+e.message}
      out.push({n:sc.n,ok:!err,err,w:g&&g.w,r:g&&g.r&&g.r.join('/'),t:g&&g.t,top:g&&g.top&&g.top.t,ic:ic&&ic.t})}return out}""")
    for r in res: print(('✅' if r['ok'] else '❌'),r['n'],'| w=',r['w'],'r=',r['r'],'|',(r['t'] or '')[:90],('| top '+r['top'][:40] if r['top'] else ''),('| '+r['err'] if not r['ok'] else ''))
    print('pass',sum(r['ok'] for r in res),'/',len(res),'errs',errs)
    br.close()
srv.shutdown()
