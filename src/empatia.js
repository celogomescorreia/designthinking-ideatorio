// Sala de Imersão: a persona "responde" à entrevista com anotações de campo pré-escritas.
// Cada pergunta rende 2 anotações. `t` é o quadrante correto do Mapa da Empatia (fica só no servidor);
// `k` marca dor ou ganho (também só no servidor).
// formato: EMP[briefing][pergunta] = [[t, k, texto], [t, k, texto]]
export const EMP = {
  marina: {
    dia: [['faz', 'dor', 'Marina chega às 19h, passa 12 horas em pé e só consegue comer algo às 3h da manhã, quando consegue.'], ['diz', '', '"Eu organizo o plantão pelo paciente, nunca pela minha fome."']],
    dificil: [['diz', 'dor', '"A cantina fecha às 22h e depois só tem máquina de salgadinho."'], ['sente', 'dor', 'Ao falar da madrugada, ela suspira e esfrega os olhos: parece exausta e desanimada.']],
    tentou: [['faz', '', 'Ela leva marmita de casa, mas a geladeira da equipe vive lotada e a comida estraga.'], ['pensa', 'dor', 'Provavelmente pensa que se cuidar dos outros o tempo todo, sobra pouco para cuidar de si.']],
    sente: [['sente', 'dor', 'Fica irritada e culpada: sabe que comer mal prejudica a saúde de quem cuida de pessoas.'], ['pensa', '', 'Deve pensar que ninguém no hospital vê isso como problema real.']],
    ideal: [['diz', 'ganho', '"Se eu pudesse pegar algo quentinho e saudável em 5 minutos, já mudava meu plantão."'], ['pensa', 'ganho', 'Talvez pense que uma solução simples, dentro do hospital, teria adesão da equipe inteira.']],
    medo: [['sente', 'dor', 'Demonstra preocupação com a própria saúde a longo prazo e medo de cometer erros por cansaço.'], ['faz', 'ganho', 'Já combinou de dividir pedidos de comida com colegas do plantão quando alguém consegue sair.']],
  },
  rafael: {
    dia: [['faz', 'dor', 'Rafael acorda às 5h30, trabalha o dia todo e pega 1h30 de trânsito para chegar à aula noturna.'], ['diz', '', '"Meu dia só começa de verdade quando eu sento na sala de aula."']],
    dificil: [['diz', 'dor', '"Eu chego cansado e não tem um canto tranquilo para estudar, é tudo lotado e barulhento."'], ['sente', 'dor', 'Ao comentar as aulas perdidas, abaixa o olhar: parece frustrado e com vergonha.']],
    tentou: [['faz', '', 'Já tentou estudar no ônibus e na praça de alimentação, mas rende muito pouco.'], ['pensa', 'dor', 'Provavelmente pensa que o campus foi feito para quem não precisa trabalhar.']],
    sente: [['sente', 'dor', 'Sente ansiedade por estar ficando para trás da turma e cansaço constante.'], ['pensa', '', 'Deve pensar que pedir ajuda à coordenação não adianta.']],
    ideal: [['diz', 'ganho', '"Queria um lugar para estudar nem que fosse 40 minutos antes da aula, sem fila."'], ['pensa', 'ganho', 'Talvez pense que usar melhor o espaço que já existe resolveria sem precisar de obra.']],
    medo: [['sente', 'dor', 'Teme reprovar por faltas e perder o emprego se não conseguir equilibrar os dois.'], ['faz', 'ganho', 'Já combinou grupos de estudo com colegas que também chegam mais cedo.']],
  },
  antonio: {
    dia: [['faz', '', 'Seu Antônio acorda cedo, caminha na praça e passa a manhã no WhatsApp com a família.'], ['diz', '', '"Meus netos moram longe, então o celular é a minha janela para eles."']],
    dificil: [['diz', 'dor', '"Eu tenho medo de apertar errado no aplicativo do banco e perder meu dinheiro."'], ['sente', 'dor', 'Ao falar de golpes, a voz treme: demonstra insegurança e medo.']],
    tentou: [['faz', 'dor', 'Sempre liga para um neto antes de qualquer operação e anota o passo a passo num caderno.'], ['pensa', 'dor', 'Provavelmente pensa que está atrapalhando a família e que é um peso.']],
    sente: [['sente', 'dor', 'Sente vergonha de depender dos outros e raiva de si mesmo por não aprender.'], ['pensa', '', 'Deve pensar que o banco só se importa com quem entende de tecnologia.']],
    ideal: [['diz', 'ganho', '"Eu queria conferir meu saldo sozinho, com calma, sem medo de ser enganado."'], ['pensa', 'ganho', 'Talvez pense que, se fosse tão simples quanto o WhatsApp, ele usaria todo dia.']],
    medo: [['sente', 'dor', 'Teme cair em golpes de falsas ligações em nome do banco, como aconteceu com um vizinho.'], ['faz', 'ganho', 'Já pediu a um neto que gravasse um áudio explicando como usar, e ouve com atenção.']],
  },
  julia: {
    dia: [['faz', 'dor', 'Júlia produz doces de manhã e à tarde responde dezenas de conversas, anotando pedidos em papel e prints.'], ['diz', '', '"Eu faço tudo sozinha: cozinho, entrego e ainda atendo."']],
    dificil: [['diz', 'dor', '"Eu perco pedido no meio das conversas e às vezes esqueço quem já pagou."'], ['sente', 'dor', 'Ao lembrar de uma encomenda esquecida, fica tensa e envergonhada diante do cliente.']],
    tentou: [['faz', '', 'Já tentou caderno, planilha e lista de transmissão, mas abandona porque dá trabalho manter.'], ['pensa', 'dor', 'Provavelmente pensa que sistemas "de verdade" são caros e feitos para lojas grandes.']],
    sente: [['sente', 'dor', 'Sente estresse nas semanas de feira e medo de perder clientes fiéis por um deslize.'], ['pensa', '', 'Deve pensar que crescer significa trabalhar ainda mais, não organizar melhor.']],
    ideal: [['diz', 'ganho', '"Eu queria algo no celular que mostrasse o pedido e o pagamento de cada cliente num só lugar."'], ['pensa', 'ganho', 'Talvez pense que, com mais organização, teria tempo para produzir novos sabores.']],
    medo: [['sente', 'dor', 'Teme perder a reputação de confiável construída ao longo de anos.'], ['faz', 'ganho', 'Já combina datas fixas de encomenda com os clientes mais antigos, e eles aceitam bem.']],
  },
  carla: {
    dia: [['faz', 'dor', 'Carla cuida do condomínio depois do trabalho: atende reclamações, confere a limpeza e vê as lixeiras cheias de sacos misturados.'], ['diz', '', '"Eu sou síndica e ainda tenho emprego. Não dá para vigiar lixeira."']],
    dificil: [['diz', 'dor', '"A prefeitura devolve o material porque está tudo misturado, e a conta de lixo do condomínio continua igual."'], ['sente', 'dor', 'Ao falar das reuniões de condomínio, suspira: parece cansada e pouco ouvida.']],
    tentou: [['faz', '', 'Já colou cartazes e mandou aviso no grupo de mensagens, mas depois de duas semanas tudo volta ao normal.'], ['pensa', 'dor', 'Provavelmente pensa que a maioria dos moradores acha que reciclar é problema dos outros.']],
    sente: [['sente', 'dor', 'Sente frustração e vergonha quando a coleta recusa o lixo na frente dos vizinhos.'], ['pensa', '', 'Deve pensar que ninguém quer se envolver, mas todo mundo reclama do resultado.']],
    ideal: [['diz', 'ganho', '"Eu queria que separar fosse tão fácil que as crianças fizessem sozinhas."'], ['pensa', 'ganho', 'Talvez pense que, se os próprios moradores vissem o resultado, mudariam o hábito sem precisar de cobrança.']],
    medo: [['sente', 'dor', 'Teme brigas entre vizinhos e perder o apoio dos moradores se cobrar demais.'], ['faz', 'ganho', 'Já viu um andar organizar sozinho uma caixa de papel e vidro, e o exemplo foi copiado por dois vizinhos.']],
  },
  diego: {
    dia: [['faz', 'dor', 'Diego acorda cedo, ajuda em casa e passa a tarde enviando currículos pelo celular quando o plano de dados permite.'], ['diz', '', '"Eu mando currículo todo dia, mas nunca ligam de volta."']],
    dificil: [['diz', 'dor', '"Não sei o que colocar no currículo se eu nunca trabalhei."'], ['sente', 'dor', 'Ao falar das entrevistas que não saiu, abaixa a voz: parece inseguro e desanimado.']],
    tentou: [['faz', '', 'Já copiou um modelo de currículo da internet, mas ficou igual ao de todo mundo e sem resposta.'], ['pensa', 'dor', 'Provavelmente pensa que as vagas boas ficam com quem tem contato ou estudou em escola cara.']],
    sente: [['sente', 'dor', 'Sente vergonha de pedir ajuda e medo de decepcionar a família que conta com ele.'], ['pensa', '', 'Deve pensar que empresas só valorizam quem já tem experiência.']],
    ideal: [['diz', 'ganho', '"Se alguém me mostrasse como contar o que eu já sei fazer, eu me sentiria mais seguro."'], ['pensa', 'ganho', 'Talvez pense que treinar a entrevista com alguém antes faria muita diferença.']],
    medo: [['sente', 'dor', 'Teme ficar muito tempo parado e depender da família por mais um ano.'], ['faz', 'ganho', 'Já ajudou vizinhos com o celular e com trabalhos informais, e sabe explicar coisas com paciência.']],
  },
};

export function notesFor(briefingId, q) {
  const b = EMP[briefingId]?.[q] || [];
  return b.map(([t, k, text], n) => ({ id: `${q}-${n}`, q, text, t, k }));
}
export function truthOf(briefingId, noteId) {
  const [q, n] = String(noteId).split('-');
  const row = EMP[briefingId]?.[q]?.[Number(n)];
  return row ? { t: row[0], k: row[1] } : null;
}
export function totalOfKind(briefingId, kind) {
  return Object.values(EMP[briefingId] || {}).flat().filter((r) => r[1] === kind).length;
}
