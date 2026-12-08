// Banco do Oráculo (IA SIMULADA). Edite à vontade: é aqui que o professor controla o que a "IA" responde.
// De propósito, as primeiras ideias de cada lista são genéricas ("crie um app"): a turma precisa
// discutir por que a curadoria humana importa. Ideias não editadas pela equipe valem 50% na pontuação.

export const ORACLE = {
  // Sala 1: lista por briefing (o Oráculo entrega 3 por vez, em sequência)
  marina: [
    'Criar um aplicativo para ajudar a Marina a comer melhor.',
    'Usar inteligência artificial para recomendar refeições.',
    'Montar uma plataforma de delivery de comida saudável.',
    'Geladeira comunitária no posto de enfermagem com marmitas preparadas pelas equipes do dia.',
    'Rodízio de "quem traz a janta" entre colegas, organizado por uma planilha compartilhada.',
    'Parceria com restaurantes próximos para um cardápio noturno com retirada na portaria.',
    'Micro-ondas e mesa de refeição no corredor, com receitas rápidas fixadas na parede.',
    'Banco de horário: pausa de 20 minutos combinada entre duplas para ninguém comer sozinha em pé.',
  ],
  rafael: [
    'Criar um aplicativo para os alunos estudarem melhor.',
    'Usar inteligência artificial para organizar a rotina do Rafael.',
    'Construir uma plataforma de reserva de espaços.',
    'Mapa colaborativo de lugares silenciosos do campus, atualizado pelos próprios alunos.',
    'Reserva de mesas de estudo em blocos de 50 minutos usando um formulário simples.',
    'Grupo de caronas entre alunos que moram no mesmo bairro.',
    'Gravação das primeiras aulas disponibilizada para quem pega trânsito.',
    'Salas de aula ociosas liberadas como salas de estudo nos horários vagos.',
  ],
  antonio: [
    'Criar um aplicativo para ensinar o Seu Antônio a usar o banco.',
    'Usar inteligência artificial para detectar golpes.',
    'Montar uma plataforma de educação financeira.',
    'Cartilha ilustrada de bolso com "sinais de golpe" em letra grande.',
    'Plantão de dúvidas semanal na agência com um monitor digital voluntário.',
    'Código combinado com a família: o banco nunca pede senha por mensagem, só confirma pelo "código da família".',
    'Vídeos curtos de 1 minuto no WhatsApp ensinando uma tarefa por vez.',
    'Modo simplificado do app com 3 botões: saldo, pagar conta e falar com atendente.',
  ],
  julia: [
    'Criar um aplicativo para organizar as encomendas da Júlia.',
    'Usar inteligência artificial para responder os clientes.',
    'Montar uma plataforma de e-commerce para a doceria.',
    'Cardápio fixo com número de pedido e formulário de encomenda no lugar da conversa solta.',
    'Etiquetas de cor do WhatsApp Business para cada etapa: pedido, pago, entregue.',
    'Dia fechado de encomendas: pedidos só até quinta, entrega no sábado.',
    'Planilha simples com os pedidos da semana, preenchida em 1 minuto após cada conversa.',
    'Cliente fiel vira divulgador e agrupa pedidos da vizinhança.',
  ],
  carla: [
    'Criar um aplicativo para ensinar os moradores a reciclar.',
    'Usar inteligência artificial para identificar o tipo de lixo.',
    'Montar uma plataforma de gestão de resíduos para condomínios.',
    'Lixeiras com cores e desenhos grandes, coladas com material que o condomínio já tem.',
    'Placar mensal entre andares no mural do hall, com o resultado da coleta seletiva.',
    'Mensagem semanal com foto do certo e do errado no grupo do condomínio.',
    'Guia ilustrado de separação entregue pelo porteiro aos novos moradores.',
    'Voluntário por andar que mostra aos vizinhos o que a coleta recusou e o que aceitou.',
  ],
  diego: [
    'Criar um aplicativo de vagas para jovens.',
    'Usar inteligência artificial para escrever o currículo do Diego.',
    'Montar uma plataforma de cursos de preparação para entrevistas.',
    'Modelo de currículo de uma página que valoriza trabalhos informais e voluntariado.',
    'Roteiro de perguntas de entrevista para ensaiar por áudio com alguém de confiança.',
    'Grupo de jovens no WhatsApp para trocar vagas e treinar entrevistas.',
    'Lista de habilidades do dia a dia que viram pontos fortes no currículo.',
    'Mensagem pronta para pedir indicação a conhecidos que trabalham em empresas da região.',
  ],


  // Sala 2: variações genéricas por lente
  scamper: [
    { lens: 'S', text: 'Substituir a solução principal por algo digital.' },
    { lens: 'C', text: 'Combinar a ideia com um aplicativo.' },
    { lens: 'A', text: 'Adaptar a ideia de uma empresa famosa.' },
    { lens: 'M', text: 'Ampliar a ideia para ela ficar maior.' },
    { lens: 'P', text: 'Usar a ideia em qualquer outro contexto.' },
    { lens: 'E', text: 'Eliminar as partes mais complicadas.' },
    { lens: 'R', text: 'Reorganizar as etapas da ideia.' },
  ],

  // Sala 3: comentários genéricos por chapéu
  hats: [
    { hat: 'branco', text: 'Precisamos de mais dados sobre o problema.' },
    { hat: 'vermelho', text: 'Parece uma boa ideia, gostei dela.' },
    { hat: 'preto', text: 'Pode dar errado se ninguém usar.' },
    { hat: 'amarelo', text: 'Pode trazer muitos benefícios para todos.' },
    { hat: 'verde', text: 'Poderíamos tentar algo diferente também.' },
    { hat: 'azul', text: 'Vamos organizar melhor os próximos passos.' },
  ],

  // Sala 4: rascunhos genéricos para os quadros do Crazy 8
  crazy: [
    'Um aplicativo com ícone azul.',
    'Um robô que ajuda a persona.',
    'Uma plataforma web moderna.',
    'Um painel com vários gráficos.',
    'Um site com login e senha.',
    'Uma pulseira inteligente.',
    'Um chatbot no WhatsApp.',
    'Uma tela com botões grandes.',
  ],
};

export const PROVOCATIONS = [
  'E se o orçamento fosse zero?',
  'E se a persona tivesse apenas 5 minutos para resolver isso?',
  'Como uma criança de 8 anos resolveria?',
  'O que faria o concorrente que vocês mais admiram?',
  'E se fizéssemos exatamente o oposto do óbvio?',
  'E se tudo precisasse caber em uma única mensagem de WhatsApp?',
  'E se usássemos só o que a persona já tem em casa?',
  'Que ideia seria possível amanhã de manhã?',
  'Quem mais sofre com esse problema e ninguém lembrou?',
  'Qual seria a versão mais engraçada (ou mais ousada) dessa solução?',
];

export const ANALOGIES = [
  'Como um aeroporto',
  'Como um formigueiro',
  'Como um restaurante de sushi giratório',
  'Como um jogo de futebol',
  'Como uma biblioteca',
  'Como um parque de diversões',
  'Como uma orquestra',
  'Como o trânsito de uma cidade grande',
  'Como uma feira livre',
  'Como um jogo de tabuleiro',
];
