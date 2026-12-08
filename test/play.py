"""Partida completa no navegador (2 jogadores): joga as 5 salas, chega ao Cofre e abre o painel do professor.
Uso: python3 test/play.py   (com `npx wrangler dev --port 8787` rodando). Screenshots em /tmp/play."""
import os, time, random, json, urllib.request
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8787'
OUT = '/tmp/play'; os.makedirs(OUT, exist_ok=True)
CODE = 'PLAY' + str(random.randint(1000, 9999))

def post(path, body):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), method='POST')
    return json.loads(urllib.request.urlopen(req).read())
post('/api/class/login', {'code': CODE, 'key': 'segredo'})

errors = []
def settle(t=0.5): time.sleep(t)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    def player(name):
        ctx = b.new_context(viewport={'width': 1360, 'height': 800})
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append(f'[{name}] {m.text}') if m.type == 'error' and 'favicon' not in m.text else None)
        pg.on('pageerror', lambda e: errors.append(f'[{name}] pageerror: {e}'))
        pg.goto(BASE + '/?class=' + CODE)
        pg.fill('#jTeam', 'Os Criativos'); pg.fill('#jName', name)
        pg.click('#joinForm button[type=submit]')
        pg.wait_for_selector('#panel .btn', timeout=8000)
        return pg
    A = player('Ana'); B = player('Bia'); P = [A, B]
    settle(0.8)

    def has(sel): return [pg for pg in P if pg.query_selector(sel)]
    def click_any(text, shot=None):
        for _ in range(20):
            for pg in P:
                btn = pg.query_selector(f'#panel button:has-text("{text}")')
                if btn:
                    btn.click(); settle(0.35); return pg
            settle(0.25)
        raise SystemExit(f'botão não encontrado: {text}')
    def shot(name, pg=None): (pg or A).screenshot(path=f'{OUT}/{name}.png')
    def add_ideas(texts):
        for i, t in enumerate(texts):
            pg = P[i % 2]; pg.fill('#ideaText', t); pg.press('#ideaText', 'Enter'); settle(0.2)

    click_any('Entrar no elevador'); settle(1.0); shot('00_elevador'); settle(1.6)
    # ---- Sala 7 (Imersão, primeira do prédio)
    click_any('Começar a fase')
    for _ in range(6):
        pg = has('[data-act="emp-ask"]:not([disabled])')[0]
        pg.locator('[data-act="emp-ask"]:not([disabled])').first.click(); settle(0.4)
    shot('00a_imersao_entrevista')
    click_any('Montar o Mapa da Empatia'); settle(0.6)
    esc = has('[data-act="emp-place"]')[0]
    for _ in range(12):
        btn = esc.locator('.card:has-text("para posicionar") [data-act="emp-place"][data-quad="diz"]')
        if not btn.count(): break
        btn.first.click(); settle(0.3)
    cur = has('[data-act="emp-mark"]')[0]
    cur.locator('[data-act="emp-mark"][data-kind="dor"]').nth(0).click(); settle(0.3)
    cur.locator('[data-act="emp-mark"][data-kind="ganho"]').nth(2).click(); settle(0.3)
    esc.fill('#emp-need', 'Organizar pedidos e pagamentos num só lugar'); settle(0.3)
    esc.fill('#emp-insight', 'Percebemos que Júlia perde pedidos porque tudo fica espalhado em conversas e se sente envergonhada.'); settle(0.3)
    esc.fill('#emp-hmw', 'Como poderíamos ajudar Júlia a organizar pedidos e pagamentos sem gastar com sistemas caros?'); settle(0.9)
    shot('00b_imersao_mapa', esc)
    click_any('Encerrar sala'); settle(0.5); shot('00c_imersao_resultado')
    click_any('Subir de elevador'); settle(3.0)
    # ---- Sala 9 (Oficina do Oráculo)
    click_any('Começar a fase')
    for piece in ['papel', 'contexto', 'restricao', 'formato', 'criterio']:
        good = {'papel': 1, 'contexto': 2, 'restricao': 0, 'formato': 2, 'criterio': 1}[piece]
        pg = has(f'[data-act="ai-pick"][data-piece="{piece}"]:not([disabled])')[0]
        pg.locator(f'[data-act="ai-pick"][data-piece="{piece}"]').nth(0 if piece in ('papel',) else good if False else 0).click(); settle(0.4)
    shot('00d_oraculo_prompt_ruim')
    click_any('Enviar o prompt'); settle(0.6)
    click_any('Revisar a resposta'); settle(0.6)
    cur = has('[data-act="ai-pick"]:not([disabled])')[0]
    for piece in ['papel', 'contexto', 'restricao', 'formato', 'criterio']:
        good = {'papel': 1, 'contexto': 2, 'restricao': 0, 'formato': 2, 'criterio': 1}[piece]
        for pg in has(f'[data-act="ai-pick"][data-piece="{piece}"]:not([disabled])')[:1]:
            pg.locator(f'[data-act="ai-pick"][data-piece="{piece}"]').nth(good).click(); settle(0.4)
    click_any('Enviar novo prompt'); settle(0.8)
    pv = has('[data-aiv]')[0]
    for i in range(5):
        pv.locator('[data-aiv]').nth(i).select_option(['ok', 'ok', 'ok', 'inventada', 'ok'][i]); settle(0.4)
    ck = has('[data-act="ai-keep"]:not([disabled])')[0]
    for i in (0, 1, 2): ck.locator('[data-act="ai-keep"]').nth(i).click(); settle(0.4)
    esc = has('#aiw-rewrite:not([readonly])')[0]
    esc.fill('#aiw-rewrite', 'Rodízio de marmitas entre colegas com lista por turno.'); settle(0.3)
    esc.fill('#aiw-note', 'A IA deu boas opções rápidas, mas inventou um dado sem fonte.'); settle(0.9)
    shot('00e_oraculo_revisao', esc)
    click_any('Encerrar sala'); settle(0.5); shot('00f_oraculo_resultado')
    click_any('Subir de elevador'); settle(3.0)
    # ---- Sala 1
    click_any('Começar a fase')
    add_ideas(['Cardápio fixo com número de pedido', 'Planilha simples com os pedidos da semana', 'Etiquetas de cor no WhatsApp Business',
               'Dia fechado de encomendas até quinta', 'Clientes fiéis divulgam para vizinhos', 'Pagamento antecipado por Pix com QR code'])
    A.click('#panel button:has-text("Oráculo")'); settle(0.4)
    click_any('Ir para a organização'); settle(0.5)
    cur = has('[data-tag]')[0]
    for i in range(6):
        loc = cur.locator('[data-tag]').nth(i)
        loc.fill(['Processo', 'Tecnologia', 'Comunicação'][i % 3]); loc.blur(); settle(0.3)
    for i in range(3):
        cur.locator('#panel button:has-text("Escolher")').first.click(); settle(0.35)
    esc = has('button:has-text("Detalhar")')[0]
    esc.locator('#panel button:has-text("Detalhar")').first.click(); settle(0.4)
    esc.locator('[id^=el-who-]').fill('Júlia e clientes'); esc.locator('[id^=el-how-]').fill('Cardápio com número do pedido'); esc.locator('[id^=el-diff-]').fill('Fim da conversa solta')
    esc.click('button:has-text("Salvar detalhes")'); settle(0.5)
    for i in range(3): cur.check(f'[data-check="{i}"]'); settle(0.25)
    shot('01_sala1_organizacao', cur)
    click_any('Encerrar sala'); settle(0.6); shot('02_sala1_resultado')
    click_any('Subir de elevador'); settle(1.2); shot('03_subindo'); settle(1.4)
    # ---- Sala 2
    click_any('Começar a fase')
    for i, (lens, txt) in enumerate([('S', 'Substituir a planilha por um formulário simples'), ('C', 'Combinar cardápio com lista de preços fixa'),
                                     ('E', 'Eliminar a conversa solta e usar só formulário'), ('R', 'Reorganizar a semana com dia de encomenda')]):
        pg = P[i % 2]; pg.click(f'.lens[data-k="{lens}"]'); settle(0.25)
        pg.fill('#ideaText', txt); pg.press('#ideaText', 'Enter'); settle(0.3)
    shot('04_sala2_scamper')
    click_any('Ir para a organização'); click_any('Encerrar sala'); settle(0.5); shot('05_sala2_resultado')
    click_any('Subir de elevador'); settle(3.0)
    # ---- Sala 3
    click_any('Começar a fase')
    add_ideas(['Quais dados temos sobre quantos pedidos se perdem por semana?', 'Sinto alívio só de imaginar um cardápio organizado'])
    click_any('Trocar chapéus')
    add_ideas(['Risco: clientes antigos resistirem ao formulário novo', 'Benefício: Júlia ganha tempo para produzir mais doces'])
    shot('06_sala3_chapeus')
    click_any('Ir para a organização'); click_any('Encerrar sala'); settle(0.5); shot('07_sala3_resultado')
    click_any('Subir de elevador'); settle(3.0)
    # ---- Sala 4
    click_any('Começar a fase')
    for n in range(6):
        pg = P[n % 2]; pg.fill(f'#slot-{n}', f'Esboço {n+1}: ideia de solução número {n+1} para a doceira'); pg.click(f'[data-act="add-slot"][data-slot="{n}"]'); settle(0.3)
    shot('08_sala4_crazy8')
    click_any('Ir para a organização')
    cur = has('[data-tag]')[0]
    for i in range(6):
        loc = cur.locator('[data-tag]').nth(i)
        loc.fill(['Processo', 'Serviço'][i % 2]); loc.blur(); settle(0.3)
    click_any('Encerrar sala'); settle(0.5); shot('09_sala4_resultado')
    click_any('Subir de elevador'); settle(3.0)
    # ---- Sala 5
    click_any('Começar a fase')
    cur = has('[data-final]:not([disabled])')[0]
    for i in range(3):
        cur.locator('[data-final]').nth(i).check(); settle(0.3)
    shot('10_sala5_finalistas', cur)
    cur.click('button:has-text("Abrir votação")'); settle(0.5)
    for pg in P:
        pg.click('[data-act="vote"][data-d="1"] >> nth=0'); pg.click('[data-act="vote"][data-d="1"] >> nth=1'); settle(0.3)
    shot('11_sala5_votacao')
    click_any('Ir para a matriz'); settle(0.5)
    cur = has('select[data-mx]:not([disabled])')[0]
    n = cur.locator('select[data-mx]').count()
    for i in range(0, n, 2):
        cur.locator('select[data-mx]').nth(i).select_option('alto'); settle(0.4)
        cur.locator('select[data-mx]').nth(i + 1).select_option('baixo' if i == 0 else 'alto'); settle(0.5)
    for k, v in [('problem', 'Júlia perde pedidos em dezenas de conversas'), ('persona', 'Júlia, doceira de 41 anos'), ('solution', 'Cardápio fixo com formulário de encomenda'),
                 ('diff', 'Custo zero e funciona no próprio celular'), ('test', 'Testar com 10 clientes fiéis por uma semana'),
                 ('why', 'Resolve a dor principal com baixo esforço e pode ser testada ainda esta semana com clientes reais.')]:
        cur.fill(f'#card-{k}', v); settle(0.7)
    for i in range(3): cur.check(f'[data-check="{i}"]'); settle(0.25)
    shot('12_sala5_matriz', cur)
    click_any('Encerrar sala'); settle(0.5); shot('13_sala5_resultado')
    click_any('Subir de elevador'); settle(3.0)
    # ---- Sala 6
    click_any('Começar a fase')
    esc = has('#pr-name:not([readonly])')[0]
    esc.fill('#pr-name', 'Cardápio de papel com formulário'); settle(0.3)
    esc.select_option('#pr-fid', 'papel'); settle(0.3)
    esc.fill('#pr-hyp', 'Acreditamos que um cardápio fixo com formulário vai reduzir pedidos perdidos porque centraliza tudo em um lugar só.'); settle(0.3)
    for i, s in enumerate(['Cliente abre o cardápio', 'Preenche o formulário de pedido', 'Júlia recebe a lista organizada']):
        esc.fill(f'#pr-step{i}', s); settle(0.3)
    esc.fill('#pr-metric', 'Zero pedidos perdidos em uma semana'); settle(0.7)
    cur = has('[data-char]:not([disabled])')[0]
    for k in ['custo', 'rapido', 'simples']:
        cur.check(f'[data-char="{k}"]'); settle(0.4)
    shot('13b_sala6_prototipo', cur)
    click_any('Ir para a validação'); settle(0.6)
    fac = has('[data-send*="test"]')[0]
    for i in range(3):
        fac.locator('button:has-text("Mostrar protótipo")').first.click(); settle(0.5)
    shot('13c_sala6_validacao')
    pv = has('[data-act="ask"]')[0]
    for i in range(3):
        pv.locator('[data-act="ask"]').first.click(); settle(0.5)
    shot('13d_sala6_entrevistas')
    if has('button:has-text("Criar versão 2")'):
        click_any('Criar versão 2'); settle(0.6)
        cur = has('[data-char]:not([disabled])')[0]
        for k in ['custo', 'rapido', 'simples']:
            cur.uncheck(f'[data-char="{k}"]'); settle(0.3)
        for k in ['instalar', 'rapido', 'simples', 'seguranca', 'custo']:
            cur.check(f'[data-char="{k}"]'); settle(0.3)
        fac = has('[data-send*="test"]')[0]
        for i in range(3):
            fac.locator('button:has-text("Mostrar protótipo")').first.click(); settle(0.5)
    esc = has('#ln-learned:not([readonly])')[0]
    esc.fill('#ln-learned', 'Clientes querem rapidez e não instalar nada novo.'); settle(0.3)
    esc.fill('#ln-change', 'Trocamos o app por um formulário simples.'); settle(0.3)
    esc.select_option('#ln-decision', 'pivotar'); settle(0.3)
    esc.fill('#ln-why', 'A primeira versão exigia instalação e as personas rejeitaram.'); settle(0.8)
    shot('13e_sala6_aprendizados', esc)
    click_any('Encerrar sala'); settle(0.5); shot('13f_sala6_resultado')
    click_any('Subir de elevador'); settle(3.0)
    # ---- Sala 8 (Project Model Canvas)
    click_any('Começar a fase')
    def fill_as(sel, text):
        pg = has(sel + ':not([readonly])')[0]; pg.fill(sel, text); settle(0.7)
    pg = has('[data-act="pmc-sug"][data-k="just"]')
    if pg: pg[0].click('[data-act="pmc-sug"][data-k="just"]'); settle(0.5)
    else: fill_as('#pm-just', 'Júlia perde pedidos porque tudo fica espalhado em conversas e isso afeta sua renda.')
    fill_as('#pm-goal', 'Até 60 dias, 30 clientes fazendo pedido pelo formulário, com zero pedidos perdidos.')
    pg = has('[data-act="pmc-sug"][data-k="product"]')
    if pg: pg[0].click('[data-act="pmc-sug"][data-k="product"]'); settle(0.5)
    else: fill_as('#pm-product', 'Cardápio fixo com formulário de encomenda no celular.')
    fill_as('#pm-stake', 'Júlia, clientes fiéis, feiras onde vende e quem entrega os pedidos.')
    shot('17a_sala8_fundamentos')
    click_any('Montar o plano'); settle(0.6)
    for i, s in enumerate(['Cardápio fixo publicado', 'Formulário de pedido no ar', 'Primeira semana medida']):
        fill_as(f'#pm-deliv-{i}', s)
    for i, (r, a) in enumerate([('Clientes antigos resistirem ao formulário', 'Ajudar por WhatsApp nas duas primeiras semanas'), ('Esquecer de conferir pagamentos', 'Conferência fixa toda sexta-feira')]):
        fill_as(f'#pm-r-{i}', r); fill_as(f'#pm-a-{i}', a)
    for i, (w, q) in enumerate([('Cardápio no ar', 'semana 1'), ('Formulário testado', 'semana 3'), ('Avaliação', 'semana 8')]):
        fill_as(f'#pm-w-{i}', w); fill_as(f'#pm-t-{i}', q)
    fill_as('#pm-costItems', 'Domínio simples e tempo de configuração do formulário gratuito')
    fill_as('#pm-costTotal', '250')
    cur = has('[data-check="0"]:not([disabled])')[0]
    for i in range(3): cur.check(f'[data-check="{i}"]'); settle(0.25)
    shot('17b_sala8_plano', cur)
    click_any('Encerrar sala'); settle(0.5); shot('17c_sala8_resultado')
    click_any('Abrir o Cofre'); settle(2.5); shot('14_cofre')
    A.evaluate('document.querySelector("#panel").scrollTop = 0'); settle(0.3); shot('15_cofre_painel')
    assert A.is_disabled('#pdfBtn'), 'relatório deve estar bloqueado sem a avaliação'
    A.fill('#fb-text', 'Os exemplos nos campos ajudaram, mas a sala de protótipos ficou confusa no começo.'); settle(1.2)
    assert not A.is_disabled('#pdfBtn'), 'relatório deve liberar após a avaliação'
    with A.expect_download(timeout=20000) as dl:
        A.click('#pdfBtn')
    dl.value.save_as(f'{OUT}/relatorio.pdf'); settle(0.5)

    prof = b.new_context(viewport={'width': 1300, 'height': 900}).new_page()
    prof.on('pageerror', lambda e: errors.append(f'[prof] pageerror: {e}'))
    prof.goto(BASE + '/professor.html'); prof.fill('#lc', CODE); prof.fill('#lk', 'segredo'); prof.click('#lf button[type=submit]')
    prof.wait_for_selector('.team', timeout=8000); settle(0.6)
    prof.click('details[data-team] summary'); settle(0.4)
    prof.screenshot(path=f'{OUT}/16_professor.png')
    prof.select_option('#sMode', 'sincrono'); settle(0.8)
    prof.fill('#sMsg', 'Vamos comparar os resultados em 5 minutos'); prof.click('#sSend'); settle(0.5)
    prof.screenshot(path=f'{OUT}/16b_professor_sync.png')
    prof.select_option('#sMode', 'livre'); settle(0.5)
    # celular: botão ampliar cena
    mctx = b.new_context(viewport={'width': 390, 'height': 800}); mp = mctx.new_page()
    mp.goto(BASE + '/?class=' + CODE); mp.fill('#jTeam', 'Mobile'); mp.fill('#jName', 'Zé'); mp.click('#joinForm button[type=submit]')
    mp.wait_for_selector('#zoomBtn', state='visible', timeout=8000); settle(1.0)
    mp.screenshot(path=f'{OUT}/17_mobile.png'); mp.click('#zoomBtn'); settle(1.2); mp.screenshot(path=f'{OUT}/17_mobile_big.png')
    assert mp.evaluate("document.querySelector('#stage').offsetHeight") > 400
    # professor: zerar participantes do grupo "Os Criativos"
    prof.once('dialog', lambda d: d.accept())
    prof.locator('[data-clear][data-name="Os Criativos"]').click(); settle(1.5)
    assert A.is_visible('#join') and not A.is_visible('#game'), 'aluno deveria voltar à entrada'
    prof.screenshot(path=f'{OUT}/18_prof_sem_participantes.png')
    b.close()
print('Screenshots em', OUT)
print('Erros no navegador:', errors or 'nenhum')
