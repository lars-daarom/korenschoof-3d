import json,subprocess
from playwright.sync_api import sync_playwright
subprocess.check_call('npx esbuild src/export.js --bundle --format=iife --outfile=out/export.js --log-level=warning',shell=True)
open('out/export.html','w').write('<script src="export.js"></script>')
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); pg.on('pageerror',lambda e:print('ERR',e.stack[:600]))
    pg.goto('file://'+__import__('os').getcwd()+'/out/export.html'); pg.wait_for_function('window.READY',timeout=60000)
    json.dump(pg.evaluate('OUT()'),open('out/geo.json','w')); b.close()
