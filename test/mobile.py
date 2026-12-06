"""Screenshot em tela de celular. Uso: python3 test/mobile.py (com wrangler dev rodando)."""
import json, random, urllib.request, time
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:8787'; CODE='MOB'+str(random.randint(1000,9999))
urllib.request.urlopen(urllib.request.Request(BASE+'/api/class/login', data=json.dumps({'code':CODE,'key':'segredo'}).encode(), method='POST')).read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2).new_page()
    pg.goto(BASE+'/?class='+CODE); pg.fill('#jTeam','Mobile'); pg.fill('#jName','Lia'); pg.click('#joinForm button[type=submit]')
    pg.wait_for_selector('#panel .btn'); pg.click('button:has-text("Entrar no elevador")'); time.sleep(2.6)
    pg.click('button:has-text("Começar a fase")'); time.sleep(0.4)
    pg.fill('#ideaText','Ideia criada no celular para testar'); pg.press('#ideaText','Enter'); time.sleep(0.5)
    pg.screenshot(path='/tmp/play/17_mobile.png')
    b.close()
