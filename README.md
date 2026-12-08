# 💡 Ideatório · Laboratório de Criatividade

Simulador isométrico de **Design Thinking** para as turmas da FIAP. Grupos de 3 a 5 alunos (cada um no seu dispositivo) sobem um prédio de 9 salas, uma técnica de criatividade por andar, e são pontuados por fluência, flexibilidade, originalidade, elaboração e aderência ao briefing.

| Sala | Técnica | Tópico da pauta |
|---|---|---|
| 1 · Laboratório de Imersão | Entrevista simulada da persona + Mapa da Empatia, dores e ganhos, insight e "Como poderíamos…?" | Pesquisa, mapa da empatia e personas |
| 2 · Oficina do Oráculo | Montar o prompt (5 peças), receber a resposta simulada com defeitos plantados, julgar, curar, reescrever e refinar em até 2 tentativas | IA Generativa aplicada a Design Thinking |
| 3 · Tempestade | Brainstorming | Técnicas de criatividade, ideação |
| 4 · Oficina SCAMPER | SCAMPER | Técnicas de criatividade |
| 5 · Sala dos Chapéus | Seis Chapéus | Cocriação, avaliação de ideias |
| 6 · Estúdio Crazy 8 | Crazy 8 + analogia forçada | Ideação, prototipação rápida |
| 7 · Sala de Cocriação | Votação + matriz impacto x esforço + cartão da ideia | Cocriação, validação, do conceito ao projeto |
| 8 · Laboratório de Protótipos | Protótipo barato + 3 personas simuladas por briefing (reação, entrevista, versão 2, aprendizados) | Prototipação e validação de ideias |
| 9 · Escritório de Projetos | Project Model Canvas enxuto (8 blocos): justificativa, objetivo SMART, produto, stakeholders, entregas, riscos com resposta, marcos e custos; sugestões vindas das salas anteriores | Project Model Canvas: da solução ao projeto |

O briefing (persona, dor, restrição) cobre pesquisa/personas; o **Oráculo** (IA simulada) cobre IA Generativa aplicada a Design Thinking.

## Como funciona

- **Professor** abre `/professor.html`, escolhe um código de turma e uma chave (senha) e acompanha as equipes em tempo real. Configura briefing, fator de tempo e liga/desliga o Oráculo.
- **Alunos** abrem o link da turma (`/?class=CODIGO`), informam nome do grupo e o próprio nome. Quem usa o mesmo grupo na mesma turma joga junto.
- **Papéis rotativos** a cada sala: ⏱️ Facilitador, ✍️ Escriba, 💡 Provocador, 🗂️ Curador. Se o titular do papel estiver offline, qualquer colega assume.
- **Pontuação** (até 100 por sala, 500 no total): fluência, flexibilidade, originalidade (comparada às outras equipes da turma), elaboração e aderência (autoavaliação), mais bônus de equilíbrio e de tempo, e penalidades por "Julgamento!" e uso do Oráculo. Mínimo de 1 estrela (50 pts) para subir; senão, repete a sala ou usa um passe (−15).
- **Oráculo**: custa 10 pts por uso; ideias não editadas valem 50% até a equipe **curar** (editar) a sugestão.

## Arquitetura

```
public/                 front-end estático (HTML, CSS, canvas isométrico, sem build)
  js/shared.js          constantes compartilhadas (salas, papéis, briefings, lentes, chapéus)
  js/scene.js           desenho isométrico (prédio, salas, avatares, post-its, confete)
  js/app.js             jogo do aluno (painéis de cada sala e fase)
  js/professor.js       painel do professor
src/
  index.js              Worker: rotas /api e /ws, serve os arquivos estáticos
  game.js               REGRAS DO JOGO (lógica pura, testável em Node)
  team.js               Durable Object por grupo (estado + WebSocket)
  classroom.js          Durable Object por turma (config, resumo, ranking, originalidade)
  oracle.js             banco do Oráculo, provocações e analogias (editável pelo professor)
test/                   testes (lógica, e2e por WebSocket, partida completa no navegador)
```

Cloudflare Workers + Durable Objects (com a API de WebSocket hibernável: grupo ocioso não consome). Cada grupo é uma instância isolada com o estado autoritativo no servidor.

## Rodar localmente

```bash
npm install
npm run dev          # http://127.0.0.1:8787
npm test             # testa a lógica do jogo (sem servidor)
node test/e2e.test.js   # com o servidor rodando: professor + 2 grupos por WebSocket
```

## Publicar na Cloudflare

```bash
npx wrangler login
npm run deploy       # gera https://ideatorio.<sua-conta>.workers.dev
```

Durable Objects com SQLite funcionam no plano gratuito da Cloudflare. Para um domínio próprio, adicione uma rota em `wrangler.toml`.

## Subir para o GitHub

```bash
git init && git add . && git commit -m "Ideatório: protótipo inicial"
gh repo create ideatorio --private --source=. --push
```

Para deploy automático a cada push, use a integração *Workers Builds* da Cloudflare (Workers & Pages → Connect to Git).

## Personalizar

- **Oficina do Oráculo** (andar 2, id interno 9): peças do prompt, respostas pré-escritas e gabarito dos defeitos em `src/oraculo-ia.js` (3 níveis de resposta por briefing, conforme a qualidade do prompt; o gabarito fica só no servidor).
- **Imersão** (andar 1, id interno 7): entrevistas e anotações de campo em `src/empatia.js` (12 anotações por briefing; o gabarito fica só no servidor). A ordem dos andares é `ORDER` em `shared.js`; os ids das salas não mudam.
- **Personas de teste** (sala 6): `src/personas.js` (3 por briefing, com regras de reação e falas) e características/perguntas em `shared.js`.
- **Briefings**: `public/js/shared.js` (`BRIEFINGS`) e as respostas do Oráculo para cada um em `src/oracle.js`.
- **Oráculo**: as primeiras ideias de cada lista são genéricas de propósito ("crie um app"), para a turma discutir o valor da curadoria humana.
- **Originalidade**: o professor escolhe o nível da turma (Rigoroso 35%, Padrão 50%, Flexível 70% de semelhança) em `ORIG_LEVELS` (`shared.js`); a semelhança de cada ideia fica guardada, então o botão "Recalcular" do painel reaplica o nível às salas já pontuadas. Ajustes manuais por ideia sempre prevalecem.
- **Tempos, pesos e custos**: `ROOMS`, `ORACLE_COST`, `PASS_COST`, `STAR_STEPS` em `shared.js`; fórmulas em `scoreRoom` (`src/game.js`).

## Limitações do protótipo

- A **originalidade** compara as ideias com as das outras equipes que já registraram ideias até o momento em que o grupo encerra a sala (similaridade de palavras); quem encerra primeiro leva vantagem. O professor ainda não tem como ajustar notas.
- A **chave do professor** é guardada em texto simples e não há limite de requisições: suficiente para uso em aula, não para exposição pública.
- Se alguém entra no grupo no meio do jogo, os papéis são recalculados.
- Próximos andares naturais: imersão/mapa da empatia, Project Model Canvas e personas geradas por IA.

## Modo de aula (painel do professor)

- **Livre** (padrão): cada grupo avança no seu ritmo.
- **Sincronizado**: o professor libera as salas ("Liberar próxima sala"); ao terminar, o grupo espera. Ao ligar o modo, nenhum grupo fica preso (a liberação começa na sala mais avançada).
- **Pausar turma**: bloqueia as telas e congela os cronômetros das fases (ao retomar, o tempo parado é devolvido).
- **Recado** para todas as telas e **cronômetro da turma** (informativo).
- **Zerar grupo** apaga o progresso; **Zerar participantes** remove os integrantes (o progresso fica).

## Relatório final em PDF

No Cofre, o botão **Baixar relatório em PDF** só libera depois que o grupo escreve como foi a experiência (mínimo de 10 letras). O PDF é gerado no navegador com jsPDF (`public/vendor/jspdf.umd.min.js`, carregado só ao clicar) e traz pontuação, ideias, Mapa da Empatia, protótipo, plano do projeto e a avaliação do grupo.
