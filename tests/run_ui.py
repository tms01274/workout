# 화면 단위 장기 시뮬레이션 — 사용법: python3 tests/run_ui.py '{"seed":7,"n":80}'
# 실제 기록에서 이어 하기: '{"data":"백업.json","start":"2026-12-25T12:00:00"}'
# 가상 사용자가 몇 달 동안 실제 화면을 눌러 기록하면서, 화면 숫자·문구가 서로 맞는지 점검. 문제 0개여야 함
import threading, http.server, functools, json, sys, os
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE)
from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT);H.log_message=lambda *a:None
class Q(http.server.ThreadingHTTPServer): allow_reuse_address=True
srv=Q(('127.0.0.1',0),H);port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
opts=dict({'n':80,'seed':7},**(json.loads(sys.argv[1]) if len(sys.argv)>1 else {}))
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page(viewport={'width':412,'height':880});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.route('**/script.google.com/**',lambda r:r.abort())
    pg.goto(f'http://127.0.0.1:{port}/?test');pg.wait_for_timeout(800)
    if opts.get('data'):
        d=json.load(open(opts['data'],encoding='utf-8'))
        pg.evaluate("d=>{const m={};d.sessions.forEach(s=>m[s.id]=s);localStorage.setItem('split2-sessions',JSON.stringify(m));localStorage.setItem('split2-settings',JSON.stringify(d.settings))}",d);pg.reload();pg.wait_for_timeout(800)
    pg.evaluate('()=>{'+open(os.path.join(HERE,'ui_sim.js'),encoding='utf-8').read()+'}')
    res=pg.evaluate('o=>UISIM(o)',opts)
    print('통계',json.dumps(res['stats'],ensure_ascii=False))
    for x in res['issues']: print('❌',x.get('kind'),'|',x.get('msg'),'|',{k:v for k,v in x.items() if k not in('kind','msg')})
    print('종류별',json.dumps({k.split('|')[0]:0 for k in res['counts']}|{},ensure_ascii=False) if False else '')
    tot={};[tot.__setitem__(k.split('|')[0],tot.get(k.split('|')[0],0)+v) for k,v in res['counts'].items()]
    print('문제 합계',sum(tot.values()),json.dumps(tot,ensure_ascii=False))
    print('오류',errs[:5]);br.close()
srv.shutdown()
