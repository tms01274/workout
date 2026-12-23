# 코칭 로직 자동 점검 — 사용법: python3 tests/run_long.py '{"seed":7}'  (가상 사용자 48회: 내림·왕복이 적고 마지막 무게가 이상적 무게 근처여야 함)
import threading, http.server, functools, json, sys, os
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE)  # repo root (index.html)
from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT);H.log_message=lambda *a:None
class Q(http.server.ThreadingHTTPServer): allow_reuse_address=True
srv=Q(('127.0.0.1',8794),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
opts=json.loads(sys.argv[1]) if len(sys.argv)>1 else {}
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://127.0.0.1:8794/?test');pg.wait_for_timeout(800);pg.evaluate('()=>{'+open(os.path.join(HERE,'long.js'),encoding='utf-8').read()+'}')
    rep=pg.evaluate("o=>LONG(o)",dict({'n':48,'seed':7},**opts))
    for k,v in rep.items(): print(f"{k:7} {v['first']:>6}→{v['last']:>6} (이상적 {v['ideal']:>4}) 내림{v['downs']} 왕복{v['osc']} 최장정체{v['maxFlat']}/{v['exposures']} | {v['trail']}")
    print('errs',errs);br.close()
srv.shutdown()
