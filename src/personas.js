// Personas SIMULADAS da Sala 6 (privado: as respostas ficam no servidor). Edite à vontade.
// Cada persona valora 2 características (`must`) e pode rejeitar uma (`avoid`).
// Regra: avoid presente OU 2 `must` ausentes => rejeita; 1 `must` ausente => em dúvida; senão => gosta.
// Chaves de características: custo, instalar, rapido, simples, seguranca, social, presencial, personal.

export const PERSONAS = {
  marina: [
    {
      id: 'helena', name: 'Dra. Helena', emoji: '👩‍⚕️', color: '#f783ac',
      perfil: 'Coordenadora de enfermagem, 52 anos. Responde pelas regras do setor.',
      must: ['seguranca', 'simples'], avoid: null,
      ok: 'Gostei: dá para começar amanhã sem mexer em nada do hospital.',
      obj: { seguranca: 'Quem garante a higiene e a validade dessas refeições? Isso me preocupa.', simples: 'Parece complicado para quem está em plantão. Precisa ser mais simples.' },
      avoidLine: '',
      q: { valor: 'Que não quebre as regras do hospital nem crie mais trabalho para a equipe.', desistir: 'Se precisar de autorização da direção ou virar mais uma tarefa no plantão.', hoje: 'As meninas trazem marmita de casa e comem em pé na copa.', invest: 'Zero de orçamento e, no máximo, 10 minutos por semana de organização.' },
    },
    {
      id: 'beto', name: 'Beto', emoji: '🧑‍⚕️', color: '#4dabf7',
      perfil: 'Técnico de enfermagem, 28 anos, plantão noturno. Pausa de 15 minutos.',
      must: ['rapido', 'instalar'], avoid: 'presencial',
      ok: 'Isso eu usaria! Rápido e sem complicação.',
      obj: { rapido: 'Tenho 15 minutos de pausa. Se demorar, eu não uso.', instalar: 'Outro app ou cadastro? Meu celular já está lotado.' },
      avoidLine: 'Ter que ir a algum lugar fora do posto? Não consigo sair do andar.',
      q: { valor: 'Que seja rápido e não me faça instalar nada.', desistir: 'Se eu precisar sair do posto ou preencher cadastro.', hoje: 'Compro salgado na máquina e como no corredor.', invest: 'No máximo 5 minutos e nenhum real.' },
    },
    {
      id: 'marina', name: 'Marina', emoji: '👩', color: '#ffa94d',
      perfil: 'Enfermeira, 34 anos. A persona principal do briefing.',
      must: ['personal', 'custo'], avoid: 'social',
      ok: 'Isso encaixa na minha rotina e não pesa no bolso. Eu usaria!',
      obj: { personal: 'Meu horário muda toda semana. Tem que se adaptar à minha escala.', custo: 'Não posso gastar mais. Meu salário já está apertado.' },
      avoidLine: 'Depender de combinar com a equipe toda noite me cansa mais ainda.',
      q: { valor: 'Que se encaixe na minha escala maluca e não custe nada.', desistir: 'Se eu precisar combinar tudo com a equipe toda noite.', hoje: 'Como o que encontro: bolacha, café e às vezes nada.', invest: 'Dinheiro, nenhum. Tempo, só se economizar o da fome.' },
    },
  ],
  rafael: [
    {
      id: 'camila', name: 'Camila', emoji: '👩‍🎓', color: '#9775fa',
      perfil: 'Veterana, 21 anos. Estuda sozinha e não suporta barulho.',
      must: ['simples', 'personal'], avoid: 'social',
      ok: 'Gostei: eu acharia meu lugar sem perder tempo.',
      obj: { simples: 'Se tiver muito passo para chegar ao lugar de estudo, eu desisto.', personal: 'Meu horário de aula é picado. Precisa se encaixar nele.' },
      avoidLine: 'Algo que me obrigue a estudar com gente conversando? Não. Preciso de silêncio.',
      q: { valor: 'Silêncio e saber onde achar uma mesa livre.', desistir: 'Se for barulhento ou eu tiver que reservar com antecedência.', hoje: 'Estudo na biblioteca quando tem lugar ou na cantina em horário vazio.', invest: 'Dinheiro nenhum, e uns 2 minutos para achar o lugar.' },
    },
    {
      id: 'dantas', name: 'Prof. Dantas', emoji: '👨‍🏫', color: '#74c0fc',
      perfil: 'Coordenador do campus, 55 anos. Cuida do orçamento e das regras.',
      must: ['custo', 'seguranca'], avoid: 'presencial',
      ok: 'Isso cabe no que temos e tem regra clara. Pode testar.',
      obj: { custo: 'O orçamento deste semestre já foi fechado. Não há verba.', seguranca: 'Quem responde se algo der errado? Preciso de regra clara.' },
      avoidLine: 'Algo presencial vai exigir funcionário para cuidar. Já disse: sem contratar.',
      q: { valor: 'Que não custe nada e tenha regras claras de uso.', desistir: 'Se precisar de obra, de verba ou de funcionário novo.', hoje: 'Os espaços ociosos ficam trancados por falta de pessoal.', invest: 'Verba nenhuma. Posso liberar salas que já existem.' },
    },
    {
      id: 'lucas', name: 'Lucas', emoji: '🧑‍💻', color: '#63e6be',
      perfil: 'Calouro, 19 anos. Mora longe e trabalha de dia.',
      must: ['rapido', 'instalar'], avoid: 'presencial',
      ok: 'Dá para usar no ônibus. Gostei!',
      obj: { rapido: 'Chego em cima da hora. Precisa ser coisa de segundos.', instalar: 'Meu celular não tem espaço. Nada de app novo.' },
      avoidLine: 'Ir a um balcão ou posto antes da aula? Não tenho tempo nenhum.',
      q: { valor: 'Que eu resolva do celular, rapidinho.', desistir: 'Se eu precisar baixar app ou passar em algum lugar.', hoje: 'Pergunto no grupo da turma se tem mesa livre.', invest: 'No máximo 1 minuto e nenhum real.' },
    },
  ],
  antonio: [
    {
      id: 'lourdes', name: 'Dona Lourdes', emoji: '👵', color: '#f06595',
      perfil: 'Vizinha, 70 anos. Já quase caiu em um golpe.',
      must: ['seguranca', 'simples'], avoid: 'social',
      ok: 'Isso eu entendi e me sinto segura. Aprovado!',
      obj: { seguranca: 'E se for golpe? Preciso saber que posso confiar.', simples: 'Muita coisa para apertar me confunde. Só uns poucos passos.' },
      avoidLine: 'Contar sobre o meu dinheiro para outras pessoas? De jeito nenhum.',
      q: { valor: 'Sentir que ninguém vai me enganar.', desistir: 'Se pedir senha ou muitos códigos.', hoje: 'Peço para o neto fazer tudo, ou nem faço.', invest: 'Paciência eu tenho. Dinheiro, nenhum.' },
    },
    {
      id: 'gabriel', name: 'Gabriel', emoji: '🧑', color: '#4dabf7',
      perfil: 'Neto, 17 anos. Ajuda o avô, mas não tem tempo.',
      must: ['rapido', 'simples'], avoid: 'presencial',
      ok: 'Dá para ele fazer sozinho. Isso me alivia!',
      obj: { rapido: 'Eu ajudo no intervalo da escola. Tem que ser rápido.', simples: 'Se eu tiver que explicar dez passos, ele desiste.' },
      avoidLine: 'Ter que levar o vô a algum lugar toda vez? Não dá.',
      q: { valor: 'Que o vô consiga sozinho, em poucos toques.', desistir: 'Se precisar de mim toda vez.', hoje: 'Eu faço tudo no celular dele nos fins de semana.', invest: 'Cinco minutos para ensinar uma vez, só.' },
    },
    {
      id: 'joaquim', name: 'Sr. Joaquim', emoji: '🧑‍💼', color: '#ffd43b',
      perfil: 'Gerente da agência, 48 anos. Já viu muito cliente ser enganado.',
      must: ['presencial', 'seguranca'], avoid: null,
      ok: 'Isso reforça a confiança no banco. Posso apoiar na agência.',
      obj: { presencial: 'Sem contato com a agência, o cliente fica sozinho. Precisa ter apoio humano.', seguranca: 'Segurança é o que o banco mais precisa garantir. Explique como protege o cliente.' },
      avoidLine: '',
      q: { valor: 'Que o cliente se sinta amparado e seguro.', desistir: 'Se aumentar o risco de golpe.', hoje: 'Temos plantão de dúvidas, mas poucos clientes idosos aparecem.', invest: 'Posso ceder um funcionário por algumas horas na semana.' },
    },
  ],
  julia: [
    {
      id: 'cida', name: 'Dona Cida', emoji: '👵', color: '#f783ac',
      perfil: 'Cliente fiel, 60 anos. Encomenda todo mês pelo WhatsApp.',
      must: ['simples', 'personal'], avoid: 'social',
      ok: 'Fácil e do meu jeito. Continuo pedindo!',
      obj: { simples: 'Se tiver formulário comprido, eu desisto e ligo.', personal: 'Eu sempre peço o mesmo bolo. Lembrem do que eu gosto.' },
      avoidLine: 'Não quero entrar em grupo nem fila. Gosto de falar direto com a Júlia.',
      q: { valor: 'Falar direto e ser lembrada do que eu gosto.', desistir: 'Se virar formulário complicado.', hoje: 'Mando áudio no WhatsApp da Júlia.', invest: 'Dois minutinhos, e dinheiro só do bolo.' },
    },
    {
      id: 'renata', name: 'Renata', emoji: '👩‍💼', color: '#74c0fc',
      perfil: 'Compradora de uma empresa, 35 anos. Pede docinhos para eventos.',
      must: ['rapido', 'seguranca'], avoid: 'presencial',
      ok: 'Rápido e com comprovante. Isso funciona para a empresa!',
      obj: { rapido: 'Preciso do pedido confirmado rápido, em minutos.', seguranca: 'Preciso de comprovante e de confirmação de pagamento.' },
      avoidLine: 'Passar em algum lugar para combinar? Não tenho tempo.',
      q: { valor: 'Confirmação rápida e comprovante.', desistir: 'Se eu não tiver recibo ou prazo definido.', hoje: 'Peço por WhatsApp e fico esperando resposta.', invest: 'Posso pagar adiantado se for seguro.' },
    },
    {
      id: 'tania', name: 'Tânia', emoji: '🧁', color: '#ffa94d',
      perfil: 'Doceira vizinha, 45 anos. Poderia dividir encomendas com a Júlia.',
      must: ['custo', 'social'], avoid: null,
      ok: 'Grátis e juntas, assim a gente cresce. Topo!',
      obj: { custo: 'Não posso pagar mensalidade de nada. Tem que ser grátis.', social: 'Se não envolver as outras doceiras, não faz sentido para mim.' },
      avoidLine: '',
      q: { valor: 'Que seja grátis e dê para dividir pedidos com colegas.', desistir: 'Se cobrar mensalidade ou comissão.', hoje: 'Perco pedidos quando estou cheia e não sei quem indicar.', invest: 'Zero de dinheiro e umas 2 horas para combinar com o grupo.' },
    },
  ],
  carla: [
    {
      id: 'carla', name: 'Carla', emoji: '👩‍💼', color: '#ffa94d',
      perfil: 'Síndica, 52 anos. A persona principal do briefing.',
      must: ['custo', 'social'], avoid: null,
      ok: 'Não pesa no bolso de ninguém e envolve os moradores. Vamos testar!',
      obj: { custo: 'Qualquer taxa extra gera briga na assembleia. Tem que ser de graça.', social: 'Se não envolver os vizinhos, vira só mais um cartaz esquecido.' },
      avoidLine: '',
      q: { valor: 'Que não custe nada e que os vizinhos queiram participar.', desistir: 'Se precisar de taxa extra ou de obra.', hoje: 'Cartazes e avisos no grupo, que ninguém lê depois de duas semanas.', invest: 'Umas 2 horas por semana, e dinheiro nenhum do condomínio.' },
    },
    {
      id: 'bruna', name: 'Bruna', emoji: '🧑‍💻', color: '#4dabf7',
      perfil: 'Moradora, 27 anos, trabalha o dia todo e chega tarde.',
      must: ['rapido', 'instalar'], avoid: 'presencial',
      ok: 'Rápido e sem complicação. Eu faria no caminho do lixo.',
      obj: { rapido: 'Chego tarde e cansada. Se demorar, não faço.', instalar: 'Mais um aplicativo no celular? Já tenho demais.' },
      avoidLine: 'Reunião ou mutirão presencial no meu horário? Não consigo.',
      q: { valor: 'Que seja rápido e sem instalar nada.', desistir: 'Se tiver reunião, cadastro ou horário marcado.', hoje: 'Jogo tudo no mesmo saco e desço de pressa.', invest: 'No máximo 1 minuto por dia e nenhum real.' },
    },
    {
      id: 'ze', name: 'Seu Zé', emoji: '👨‍🔧', color: '#69db7c',
      perfil: 'Porteiro, 58 anos. Vê todo mundo descartando o lixo.',
      must: ['simples', 'presencial'], avoid: null,
      ok: 'Simples e dá para ver acontecendo na portaria. Eu ajudo!',
      obj: { simples: 'Se tiver muita regra, ninguém lembra. Precisa ser fácil de entender.', presencial: 'Precisa ter algo físico, na lixeira, que a pessoa veja na hora.' },
      avoidLine: '',
      q: { valor: 'Que seja fácil de entender e esteja na frente da pessoa na hora de jogar o lixo.', desistir: 'Se virar mais uma tarefa só para mim.', hoje: 'Peço com educação, mas cada um faz do seu jeito.', invest: 'Cinco minutos por dia, se ajudar a manter a portaria limpa.' },
    },
  ],
  diego: [
    {
      id: 'rose', name: 'Dona Rose', emoji: '👩', color: '#f783ac',
      perfil: 'Mãe do Diego, 45 anos, vendedora. Quer ver o filho empregado.',
      must: ['simples', 'custo'], avoid: null,
      ok: 'Simples e de graça. Ele consegue fazer sozinho. Gostei!',
      obj: { simples: 'Se for complicado, ele desanima. Precisa ser passo a passo.', custo: 'Não temos dinheiro para curso pago.' },
      avoidLine: '',
      q: { valor: 'Que seja simples e gratuito.', desistir: 'Se cobrar alguma coisa ou exigir computador.', hoje: 'Peço indicação para conhecidas, mas nem sempre dá certo.', invest: 'Dinheiro nenhum; tempo eu arrumo.' },
    },
    {
      id: 'tiago', name: 'Tiago', emoji: '🧑‍💼', color: '#4dabf7',
      perfil: 'Recrutador, 34 anos. Lê dezenas de currículos por dia.',
      must: ['rapido', 'seguranca'], avoid: null,
      ok: 'Claro, rápido de ler e confiável. Chamaria para entrevista.',
      obj: { rapido: 'Olho cada currículo por poucos segundos. Tem que ser direto.', seguranca: 'Preciso confiar no que está escrito. Dados claros e verdadeiros.' },
      avoidLine: '',
      q: { valor: 'Clareza e informação confiável logo no começo.', desistir: 'Se for longo, confuso ou parecer exagerado.', hoje: 'Descarto o que não me diz nada em dez segundos.', invest: 'Dez segundos por currículo, no máximo.' },
    },
    {
      id: 'diego', name: 'Diego', emoji: '🧑', color: '#ffa94d',
      perfil: 'Jovem de 20 anos, buscando o primeiro emprego. A persona principal.',
      must: ['instalar', 'personal'], avoid: 'presencial',
      ok: 'Funciona no meu celular e tem a ver comigo. Eu usaria!',
      obj: { instalar: 'Meu celular tem pouco espaço e pouca internet. Não posso instalar nada.', personal: 'Preciso de algo que fale do que eu já sei fazer, não de um modelo igual ao dos outros.' },
      avoidLine: 'Ir até um lugar longe? Gasto passagem que não tenho.',
      q: { valor: 'Que funcione no meu celular, sem gastar internet, e fale de mim.', desistir: 'Se precisar de computador, pagar ou ir longe.', hoje: 'Copio modelos da internet e mando para todo lugar.', invest: 'Uma hora por dia, se ajudar de verdade, e nenhum dinheiro.' },
    },
  ],
};

// Reação de uma persona a um conjunto de características (lista de chaves).
export function react(persona, chars) {
  const has = (k) => chars.includes(k);
  const misses = persona.must.filter((k) => !has(k));
  const bad = persona.avoid && has(persona.avoid);
  const lines = [];
  if (bad) lines.push(persona.avoidLine);
  misses.forEach((k) => lines.push(persona.obj[k]));
  let r;
  if (bad || misses.length >= 2) r = 'no';
  else if (misses.length === 1) r = 'doubt';
  else r = 'ok';
  if (r === 'ok') lines.push(persona.ok);
  return { r, lines };
}

export const publicPersonas = (briefingId) =>
  (PERSONAS[briefingId] || []).map(({ id, name, emoji, color, perfil }) => ({ id, name, emoji, color, perfil }));
