"""Joga o Ideatório num Chrome headless (2 jogadores no mesmo grupo) e tira screenshots de cada fase.
Uso: python3 test/shots.py   (com `npx wrangler dev --port 8787` rodando)"""
import re, sys, time, random
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8787'
OUT = '/tmp/shots'
import os; os.makedirs(OUT, exist_ok=True)
CODE = 'UI' + str(random.randint(1000, 9999))

import json, urllib.request
def post(path, body):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), method='POST')
    return json.loads(urllib.request.urlopen(req).read())
post('/api/class/login', {'code': CODE, 'key': 'segredo'})

errors = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def player(name):
        ctx = b.new_context(viewport={'width': 1360, 'height': 800})
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append(f'[{name}] console {m.type}: {m.text}') if m.type in ('error',) else None)
        pg.on('pageerror', lambda e: errors.append(f'[{name}] pageerror: {e}'))
        pg.goto(BASE + '/?class=' + CODE)
        pg.fill('#jTeam', 'Os Criativos'); pg.fill('#jName', name)
        pg.click('#joinForm button[type=submit]')
        pg.wait_for_selector('#panel .btn', timeout=8000)
        return pg
    ana = player('Ana'); bia = player('Bia')
    time.sleep(0.8)
    ana.screenshot(path=f'{OUT}/01_lobby.png')

    def whoami(role_emoji):
        for pg in (ana, bia):
            if role_emoji in (pg.inner_text('.card.small') if pg.query_selector('.card.small') else ''):
                pass
    def click_any(sel_text):
        for pg in (ana, bia):
            btn = pg.query_selector(f'button:has-text("{sel_text}")')
            if btn:
                btn.click(); return pg
        return None

    click_any('Entrar no elevador'); time.sleep(0.6)
    ana.screenshot(path=f'{OUT}/02_transicao.png')
    time.sleep(2.6)
    ana.screenshot(path=f'{OUT}/03_intro.png')
    click_any('Começar a fase'); time.sleep(0.6)
    texts = ['Cardápio fixo com número de pedido', 'Planilha simples da semana', 'Etiquetas de cor no WhatsApp', 'Dia fechado de encomendas', 'Cliente fiel divulga para vizinhos', 'Pagamento por Pix com QR code']
    for i, t in enumerate(texts):
        pg = ana if i % 2 == 0 else bia
        pg.fill('#ideaText', t); pg.press('#ideaText', 'Enter'); time.sleep(0.15)
    ana.click('button:has-text("Oráculo")'); time.sleep(0.4)
    ana.screenshot(path=f'{OUT}/04_sala1_diverge.png')
    click_any('Ir para a organização'); time.sleep(0.6)
    ana.screenshot(path=f'{OUT}/05_sala1_organize.png')
    errs_before = len(errors)
    print('erros JS até aqui:', errors)
    b.close()
print('OK shots em', OUT, '| erros:', len(errors))
for e in errors: print(e)
