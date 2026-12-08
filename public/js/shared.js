// Constantes compartilhadas entre servidor (Worker) e cliente (navegador).
// Nada aqui é "segredo": os bancos do Oráculo ficam em src/oracle.js.

export const ROLES = ['Facilitador', 'Escriba', 'Provocador', 'Curador'];

export const ROLE_INFO = {
  Facilitador: 'Controla o tempo e as fases, aciona o "Julgamento!" e sobe o elevador.',
  Escriba: 'Detalha as ideias (para quem, como funciona, por que é diferente).',
  Provocador: 'Lança provocações para destravar o grupo.',
  Curador: 'Agrupa temas, escolhe as ideias que avançam e fecha o cartão final.',
};

export const MEMBER_COLORS = ['#ff6b6b', '#4dabf7', '#ffd43b', '#51cf66', '#cc5de8', '#ff922b', '#22b8cf', '#f06595'];

export const MAX_MEMBERS = 8;
// Ordem das salas no prédio (os ids ficam estáveis; a Imersão, id 7, é a primeira).
export const ORDER = [7, 9, 1, 2, 3, 4, 5, 6, 8];
export const LAST_ROOM = 8; // id da última sala jogável
export const FINAL_ROOM = 10; // Cofre
export const posOf = (room) => (room === FINAL_ROOM ? ORDER.length + 1 : room === 0 ? 0 : ORDER.indexOf(room) + 1);
export const ORACLE_COST = 10; // pontos por uso do Oráculo
export const PASS_COST = 15; // pontos por "passe" de elevador
export const STAR_STEPS = [50, 75, 90]; // 1, 2 e 3 estrelas

// diverge/organize em segundos (multiplicados pelo fator de tempo da turma)
export const ROOMS = [
  null,
  { id: 1, name: 'Sala do Tempestade', tech: 'Brainstorming', color: '#f59f00', diverge: 300, organize: 180 },
  { id: 2, name: 'Oficina SCAMPER', tech: 'SCAMPER', color: '#12b886', diverge: 420, organize: 180 },
  { id: 3, name: 'Sala dos Chapéus', tech: 'Seis Chapéus', color: '#4c6ef5', diverge: 360, organize: 180 },
  { id: 4, name: 'Estúdio Crazy 8', tech: 'Crazy 8 + analogia forçada', color: '#e64980', diverge: 480, organize: 120 },
  { id: 5, name: 'Sala de Cocriação', tech: 'Votação por pontos + matriz impacto x esforço', color: '#40c057', diverge: 240, organize: 360 },
  { id: 6, name: 'Laboratório de Protótipos', tech: 'Prototipação e validação com usuários', color: '#7950f2', diverge: 480, organize: 480 },
  { id: 7, name: 'Laboratório de Imersão', tech: 'Pesquisa, entrevista e Mapa da Empatia', color: '#15aabf', diverge: 360, organize: 420 },
  { id: 8, name: 'Escritório de Projetos', tech: 'Project Model Canvas (versão enxuta)', color: '#e8590c', diverge: 420, organize: 540 },
  { id: 9, name: 'Oficina do Oráculo', tech: 'IA Generativa aplicada a Design Thinking', color: '#ae3ec9', diverge: 300, organize: 420 },
];

// Sala 9 (Oficina do Oráculo): peças do prompt, quem as monta e os tipos de defeito da resposta da IA.
export const AI_PIECES = {
  papel: { name: 'Papel', role: 'Escriba', hint: 'Quem a IA deve ser?' },
  contexto: { name: 'Contexto', role: 'Curador', hint: 'Quem é a pessoa e qual é a dor?' },
  restricao: { name: 'Restrição', role: 'Curador', hint: 'O que a solução não pode exigir?' },
  formato: { name: 'Formato', role: 'Escriba', hint: 'Como a resposta deve vir?' },
  criterio: { name: 'Critério', role: 'Provocador', hint: 'O que torna uma ideia boa?' },
};
export const AI_VERDICTS = {
  ok: 'Aproveitável',
  generica: 'Genérica demais',
  inventada: 'Dado inventado',
  viola: 'Viola a restrição',
};
export const AI_KEEP_MAX = 3;
export const AI_MAX_ROUNDS = 2;

// Sala 8: marcos e riscos do Project Model Canvas.
// Sensibilidade da originalidade: uma ideia é "repetida" quando a semelhança com a de outro grupo chega ao limite.
export const ORIG_LEVELS = {
  rigoroso: { name: 'Rigoroso', thr: 0.35 },
  padrao: { name: 'Padrão', thr: 0.5 },
  flexivel: { name: 'Flexível', thr: 0.7 },
};
export const PMC_MARCOS = 3;
export const PMC_RISCOS = 3;

// Sala de Imersão: perguntas da entrevista e quadrantes do Mapa da Empatia.
export const EMP_QUESTIONS = [
  { id: 'dia', text: 'Conte como é um dia comum para você.' },
  { id: 'dificil', text: 'O que é mais difícil hoje?' },
  { id: 'tentou', text: 'O que você já tentou para resolver isso?' },
  { id: 'sente', text: 'Como você se sente quando isso acontece?' },
  { id: 'ideal', text: 'Como seria o cenário ideal para você?' },
  { id: 'medo', text: 'O que mais te preocupa?' },
];
export const QUADS = {
  diz: { name: 'Diz', emoji: '💬', hint: 'Frases ditas pela pessoa, entre aspas.' },
  pensa: { name: 'Pensa', emoji: '💭', hint: 'O que ela provavelmente pensa e não fala.' },
  faz: { name: 'Faz', emoji: '🏃', hint: 'Comportamentos que observamos.' },
  sente: { name: 'Sente', emoji: '❤️', hint: 'Emoções e sinais emocionais.' },
};
export const MIN_ASKED = 3;

// Sala 6: características que o protótipo pode ter (máximo de 5: tudo ao mesmo tempo não existe).
export const CHARS = {
  custo: 'Não exige gasto de dinheiro',
  instalar: 'Funciona sem instalar nada novo',
  rapido: 'Leva menos de 5 minutos',
  simples: 'No máximo 3 passos',
  seguranca: 'Passa segurança e confiança (explica regras, dados ou dinheiro)',
  social: 'Envolve outras pessoas (colegas, família, clientes)',
  presencial: 'Tem uma parte presencial ou física',
  personal: 'Se adapta à rotina de cada pessoa',
};
export const MAX_CHARS = 5;
export const FIDELITIES = {
  papel: 'Papel e esboço (baixa fidelidade)',
  storyboard: 'Storyboard (baixa fidelidade)',
  telas: 'Telas no papel ou slides (média fidelidade)',
  encenacao: 'Encenação / roleplay (baixa fidelidade)',
};
export const QUESTIONS = [
  { id: 'valor', text: 'O que mais importa para você numa solução assim?' },
  { id: 'desistir', text: 'O que faria você desistir?' },
  { id: 'hoje', text: 'Como você resolve isso hoje?' },
  { id: 'invest', text: 'Quanto tempo ou dinheiro você investiria?' },
];

export const LENSES = {
  S: { name: 'Substituir', hint: 'O que podemos trocar? Materiais, pessoas, lugares, regras...' },
  C: { name: 'Combinar', hint: 'O que podemos juntar com essa ideia?' },
  A: { name: 'Adaptar', hint: 'O que existe em outro contexto que poderia servir aqui?' },
  M: { name: 'Modificar', hint: 'O que ampliar, reduzir ou mudar de forma?' },
  P: { name: 'Propor outro uso', hint: 'Quem mais usaria? Para que mais serviria?' },
  E: { name: 'Eliminar', hint: 'O que podemos tirar ou simplificar?' },
  R: { name: 'Reorganizar', hint: 'E se invertêssemos ou mudássemos a ordem?' },
};

export const HAT_KEYS = ['branco', 'vermelho', 'preto', 'amarelo', 'verde', 'azul'];
export const HATS = {
  branco: { name: 'Branco', color: '#f1f3f5', focus: 'Fatos, dados e informações que faltam.' },
  vermelho: { name: 'Vermelho', color: '#fa5252', focus: 'Emoções, sensações e intuição.' },
  preto: { name: 'Preto', color: '#343a40', focus: 'Riscos, problemas e cuidados.' },
  amarelo: { name: 'Amarelo', color: '#fcc419', focus: 'Benefícios, valor e otimismo.' },
  verde: { name: 'Verde', color: '#40c057', focus: 'Alternativas, novas ideias e possibilidades.' },
  azul: { name: 'Azul', color: '#339af0', focus: 'Processo, próximos passos e visão geral.' },
};

export const THEME_SUGGESTIONS = ['Tecnologia', 'Serviço', 'Processo', 'Espaço físico', 'Comunicação', 'Comunidade', 'Gamificação', 'Custo'];

export const CHECKS = {
  default: [
    'As ideias resolvem a dor principal da persona?',
    'As ideias respeitam a restrição do briefing?',
    'Há pelo menos uma ideia com um diferencial claro?',
  ],
  8: [
    'O objetivo é mensurável e tem prazo?',
    'Os riscos têm uma ação de resposta combinada?',
    'O projeto cabe no custo e no prazo que vocês escreveram?',
  ],
  5: [
    'A ideia escolhida resolve a dor principal da persona?',
    'Ela respeita a restrição do briefing?',
    'O primeiro teste é viável nesta semana?',
  ],
};

export const BRIEFINGS = [
  {
    id: 'marina',
    titulo: 'Plantão sem janta',
    persona: 'Marina, 34 anos, enfermeira de plantão noturno',
    contexto: 'Hospital público de grande porte, sem horário fixo de pausa.',
    dor: 'Passa 12 horas sem conseguir uma refeição saudável: a cantina fecha às 22h e as máquinas só vendem salgadinho.',
    restricao: 'Custo zero de infraestrutura nova.',
  },
  {
    id: 'rafael',
    titulo: 'Campus sem lugar para estudar',
    persona: 'Rafael, 19 anos, estudante que trabalha durante o dia',
    contexto: 'Campus com 4 mil alunos e pouco espaço de estudo.',
    dor: 'Chega cansado, não encontra um lugar tranquilo para estudar e perde as primeiras aulas no trânsito.',
    restricao: 'Sem obras e sem contratar novos funcionários.',
  },
  {
    id: 'antonio',
    titulo: 'Banco sem medo',
    persona: 'Seu Antônio, 68 anos, aposentado',
    contexto: 'Mora sozinho em uma cidade de médio porte e usa WhatsApp todos os dias.',
    dor: 'Precisa usar o app do banco, mas tem medo de golpes e depende dos netos para tudo.',
    restricao: 'Não pode exigir um celular novo nem conhecimento técnico.',
  },
  {
    id: 'julia',
    titulo: 'Encomendas perdidas',
    persona: 'Júlia, 41 anos, doceira que vende por WhatsApp e em feiras',
    contexto: 'Vende de 40 a 60 encomendas por semana, sem equipe.',
    dor: 'Perde pedidos no meio de dezenas de conversas e esquece quem já pagou.',
    restricao: 'Gratuito e usável por uma pessoa só, no celular.',
  },
  {
    id: 'carla',
    titulo: 'Lixo misturado no condomínio',
    persona: 'Carla, 52 anos, síndica de um condomínio de 120 apartamentos',
    contexto: 'A prefeitura recolhe material reciclável, mas os moradores misturam tudo nas mesmas lixeiras.',
    dor: 'A coleta seletiva recusa o lixo misturado e Carla não sabe como mudar o hábito de dezenas de famílias.',
    restricao: 'Sem taxa extra para os moradores e sem obras no condomínio.',
  },
  {
    id: 'diego',
    titulo: 'Primeiro emprego sem experiência',
    persona: 'Diego, 20 anos, jovem de bairro periférico procurando o primeiro emprego',
    contexto: 'Ensino médio completo, nenhuma experiência registrada e celular pré-pago com internet limitada.',
    dor: 'Envia currículos e não recebe resposta: não sabe o que escrever sem experiência nem como se preparar para uma entrevista.',
    restricao: 'Gratuito e que funcione no celular, com pouca internet.',
  },
];
