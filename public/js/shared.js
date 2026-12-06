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
];
