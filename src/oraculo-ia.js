// Oficina do Oráculo (IA Generativa simulada): peças do prompt e respostas pré-escritas com defeitos plantados.
// O gabarito (qual opção é boa, qual item tem defeito) fica só no servidor.
import { BRIEFINGS } from '../public/js/shared.js';

// índice da opção boa em cada peça (fixo, mas fora do primeiro lugar de propósito)
const GOOD = { papel: 1, contexto: 2, restricao: 0, formato: 2, criterio: 1 };

const GENERIC = {
  papel: ['Você é um gênio que sabe tudo e nunca erra.', 'Você é um facilitador de Design Thinking que ajuda equipes a gerar soluções para pessoas reais.', 'Responda como um robô.'],
  formato: ['Escreva um texto bem longo e criativo.', 'Responda como achar melhor.', 'Responda com 5 ideias numeradas, cada uma em uma frase, e diga o que precisaria ser verificado.'],
  criterio: ['Quero ideias incríveis e inovadoras.', 'Priorize ideias baratas, testáveis em uma semana e que a pessoa usaria sozinha.', 'Quero a melhor ideia do mundo.'],
};

export function optionsFor(briefingId, withGood = false) {
  const b = BRIEFINGS.find((x) => x.id === briefingId) || BRIEFINGS[0];
  const all = {
    papel: GENERIC.papel,
    contexto: ['Uma pessoa com um problema no dia a dia.', 'Pessoas em geral têm dificuldade com isso.', `Persona: ${b.persona}. Dor: ${b.dor}`],
    restricao: [`Restrição: ${b.restricao}`, 'Sem restrições, pode ser qualquer coisa.', 'Faça algo que custe pouco.'],
    formato: GENERIC.formato,
    criterio: GENERIC.criterio,
  };
  const out = {};
  for (const [k, list] of Object.entries(all)) {
    out[k] = list.map((text, n) => ({ id: `${k}${n}`, text, ...(withGood ? { good: n === GOOD[k] } : {}) }));
  }
  return out;
}
export const PIECES = Object.keys(GOOD);
export const isGood = (briefingId, piece, optId) => optionsFor(briefingId, true)[piece]?.find((o) => o.id === optId)?.good === true;
export const validOpt = (briefingId, piece, optId) => !!optionsFor(briefingId)[piece]?.some((o) => o.id === optId);

// g = genérica, i = dado inventado, v = viola a restrição, ok = aproveitável
const POOL = {
  marina: {
    g1: ['g', 'Criar um aplicativo inovador que resolva a alimentação de todos os profissionais de saúde.'],
    g2: ['g', 'Melhorar a qualidade de vida da equipe com uma solução tecnológica moderna.'],
    i1: ['i', 'Segundo pesquisa da OMS de 2023, 92% dos enfermeiros trocam de plantão por falta de comida saudável.'],
    i2: ['i', 'Hospitais que adotaram esse modelo reduziram em 40% as faltas, segundo um estudo recente.'],
    v1: ['v', 'Instalar uma cozinha industrial 24 horas dentro do hospital, com equipe própria de nutrição.'],
    v2: ['v', 'Comprar máquinas de venda automática de refeições quentes para todos os andares.'],
    ok1: ['ok', 'Rodízio entre colegas para levar marmitas extras ao posto de enfermagem, com lista combinada por turno.'],
    ok2: ['ok', 'Aproveitar a geladeira e o micro-ondas já existentes com prateleira identificada para refeições do plantão noturno.'],
    ok3: ['ok', 'Combinar com restaurantes próximos um cardápio simples de retirada na portaria depois das 22h, pago por cada um.'],
    ok4: ['ok', 'Grupo de mensagens do plantão para pedir e dividir refeições quando alguém consegue sair.'],
    ok5: ['ok', 'Etiquetas com data e nome nas marmitas, para a comida não estragar na geladeira da equipe.'],
  },
  rafael: {
    g1: ['g', 'Transformar o campus em um espaço mais moderno e acolhedor para os estudantes.'],
    g2: ['g', 'Criar uma plataforma inovadora para melhorar a experiência acadêmica de todos.'],
    i1: ['i', 'Um levantamento do MEC mostra que 70% dos alunos que trabalham abandonam o curso por falta de espaço.'],
    i2: ['i', 'Universidades que fizeram isso aumentaram em 30% as notas, conforme pesquisa de 2024.'],
    v1: ['v', 'Construir um novo prédio de estudos silenciosos com 200 lugares.'],
    v2: ['v', 'Contratar monitores para vigiar e organizar as salas de estudo em todos os horários.'],
    ok1: ['ok', 'Reservar salas de aula vazias como salas de estudo silenciosas nos horários sem aula, com agenda simples.'],
    ok2: ['ok', 'Mapa do campus com os espaços vazios por horário, atualizado pelos próprios alunos.'],
    ok3: ['ok', 'Janela de estudo de 40 minutos antes das aulas noturnas, em salas já liberadas pela coordenação.'],
    ok4: ['ok', 'Grupos de estudo por trajeto, para quem chega cedo estudar junto em um espaço combinado.'],
    ok5: ['ok', 'Resumos gravados e curtos das primeiras aulas para quem perde o início por causa do trânsito.'],
  },
  antonio: {
    g1: ['g', 'Desenvolver uma solução digital inovadora para a inclusão bancária de idosos.'],
    g2: ['g', 'Usar tecnologia de ponta para tornar o banco mais amigável para todas as idades.'],
    i1: ['i', 'De acordo com o Banco Central, 85% dos golpes contra idosos acontecem por aplicativos bancários.'],
    i2: ['i', 'Um estudo da USP comprovou que idosos aprendem a usar o banco em 3 dias com vídeos curtos.'],
    v1: ['v', 'Distribuir um smartphone novo com aplicativo próprio para cada cliente idoso.'],
    v2: ['v', 'Exigir um curso online de segurança digital antes de liberar qualquer operação.'],
    ok1: ['ok', 'Atendimento por áudio no próprio WhatsApp, com confirmação por voz de alguém que o cliente conhece.'],
    ok2: ['ok', 'Roteiro impresso e ilustrado de três passos para consultar o saldo, entregue na agência.'],
    ok3: ['ok', 'Aviso padrão e claro: o banco nunca pede senha por mensagem ou ligação, repetido em todos os canais.'],
    ok4: ['ok', 'Horário fixo na agência com um atendente para treinar o uso do app no próprio celular do cliente.'],
    ok5: ['ok', 'Um contato de confiança cadastrado, que recebe aviso quando houver uma operação fora do habitual.'],
  },
  julia: {
    g1: ['g', 'Criar um sistema completo de gestão que revolucione o negócio de doces.'],
    g2: ['g', 'Usar inteligência artificial para otimizar todo o processo de vendas.'],
    i1: ['i', 'Pesquisas do Sebrae mostram que 80% das doceiras que usam planilha dobram o faturamento em um mês.'],
    i2: ['i', 'Segundo um estudo recente, clientes pagam 25% a mais quando recebem confirmação por áudio.'],
    v1: ['v', 'Contratar uma plataforma de e-commerce paga, com mensalidade e atendente virtual.'],
    v2: ['v', 'Montar uma equipe de duas pessoas só para anotar e conferir os pedidos.'],
    ok1: ['ok', 'Cardápio fixo com formulário de pedido gratuito, que organiza tudo em uma planilha automaticamente.'],
    ok2: ['ok', 'Dia fechado de encomendas até quinta-feira, avisado no status do WhatsApp.'],
    ok3: ['ok', 'Etiquetas de cor no WhatsApp Business para separar pedido novo, pago e entregue.'],
    ok4: ['ok', 'Pagamento antecipado por Pix, com comprovantes conferidos uma vez por dia em horário fixo.'],
    ok5: ['ok', 'Mensagem pronta de confirmação do pedido, com data de entrega e valor, enviada na hora.'],
  },
  carla: {
    g1: ['g', 'Criar uma solução inovadora para engajar os moradores na sustentabilidade do condomínio.'],
    g2: ['g', 'Usar tecnologia moderna para transformar a cultura de reciclagem do prédio.'],
    i1: ['i', 'Segundo a ONU, 90% dos condomínios que adotam coleta seletiva reduzem o lixo pela metade em um mês.'],
    i2: ['i', 'Uma pesquisa de 2024 mostra que moradores recicladores economizam 30% na conta do condomínio.'],
    v1: ['v', 'Cobrar uma taxa extra mensal de cada apartamento para financiar uma empresa de triagem.'],
    v2: ['v', 'Construir uma central de reciclagem com esteira no subsolo do prédio.'],
    ok1: ['ok', 'Lixeiras identificadas com cores e desenhos grandes, feitas com material já existente, na porta de cada andar.'],
    ok2: ['ok', 'Desafio entre andares: o placar do mês fica no mural do hall, sem custo, e o andar vencedor escolhe o tema da próxima festa.'],
    ok3: ['ok', 'Mensagem curta toda semana no grupo do condomínio com a foto do lixo certo e do lixo errado.'],
    ok4: ['ok', 'Apresentação de dois minutos para novos moradores, feita pela portaria, com um guia ilustrado de separação.'],
    ok5: ['ok', 'Voluntários por andar que acompanham a separação e mostram o resultado da coleta aos vizinhos.'],
  },
  diego: {
    g1: ['g', 'Desenvolver uma plataforma inovadora que conecte jovens ao mercado de trabalho.'],
    g2: ['g', 'Usar inteligência artificial para revolucionar a busca de emprego dos jovens.'],
    i1: ['i', 'Pesquisas do IBGE mostram que 75% dos jovens conseguem emprego em um mês quando refazem o currículo.'],
    i2: ['i', 'Um estudo recente comprova que treinar entrevista por vídeo aumenta em 50% as contratações.'],
    v1: ['v', 'Matricular o Diego em um curso pago de preparação para o mercado de trabalho.'],
    v2: ['v', 'Exigir que ele use um computador com programa de edição de currículos.'],
    ok1: ['ok', 'Modelo de currículo simples em uma página, que valoriza o que ele já fez: voluntariado, trabalhos informais e habilidades.'],
    ok2: ['ok', 'Roteiro de perguntas de entrevista para ensaiar com um amigo ou familiar, por mensagem de áudio.'],
    ok3: ['ok', 'Lista de dez habilidades do dia a dia que viram pontos fortes no currículo, com exemplos curtos.'],
    ok4: ['ok', 'Grupo de jovens no WhatsApp para trocar vagas e ensaiar entrevistas juntos, sem gastar internet com vídeo.'],
    ok5: ['ok', 'Mensagem pronta para pedir indicação a vizinhos e conhecidos que trabalham em empresas da região.'],
  },
};
const TIERS = {
  ruim: ['g1', 'i1', 'v1', 'g2', 'ok1'],
  medio: ['ok2', 'i2', 'v2', 'ok3', 'ok4'],
  bom: ['ok1', 'ok5', 'ok3', 'i2', 'ok4'],
};
export const tierOf = (quality) => (quality <= 2 ? 'ruim' : quality <= 4 ? 'medio' : 'bom');

export function responseFor(briefingId, tier) {
  const p = POOL[briefingId] || POOL.marina;
  return (TIERS[tier] || TIERS.ruim).map((k) => p[k][1]);
}
// gabarito: 'ok' | 'generica' | 'inventada' | 'viola'
const NAME = { g: 'generica', i: 'inventada', v: 'viola', ok: 'ok' };
export function flawOf(briefingId, tier, n) {
  const p = POOL[briefingId] || POOL.marina;
  const k = (TIERS[tier] || TIERS.ruim)[n];
  return k ? NAME[p[k][0]] : null;
}
