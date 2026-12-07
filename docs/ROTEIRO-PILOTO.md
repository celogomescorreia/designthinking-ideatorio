# Roteiro do piloto em sala

## Piloto de 10/12: 5 grupos de 5 pessoas
Os papéis são 4 (Facilitador, Escriba, Provocador, Curador) e rodam a cada sala; com 5 pessoas, uma fica sem papel e vira "observador" naquela sala (o papel dela muda a cada sala). Oriente os grupos a comentarem em voz alta e a ajudarem quem está com o papel.

## Antes da aula (10 min)
1. Abra `/professor.html`, digite um **código de turma** (ex.: `DT2026A`) e uma **chave** (só você sabe). Na primeira vez, a turma é criada.
2. Escolha o **briefing** (ou deixe "Sorteado por grupo"), o **Tempo das fases** e a **sensibilidade de originalidade** (Padrão é um bom começo).
3. Copie o **link dos alunos** e coloque no slide/lousa. Cada aluno abre no próprio celular, digita o nome do grupo e o próprio nome. Grupos de 3 a 5 funcionam melhor (máximo 8).
4. Teste com 2 abas antes: entre como aluno, jogue até a sala 1 e use **Zerar grupo** para limpar.

## Quanto tempo leva
Os cronômetros somam cerca de **104 min** no tempo "Normal (100%)", sem contar leitura e conversa. Use o seletor **Tempo das fases**:

| Escolha | Total aproximado das 9 salas | Quando usar |
|---|---|---|
| Teste rápido (25%) | ~26 min | Ensaio e demonstração |
| Curto (50%) | ~52 min | Aula de 1h30 com fechamento |
| Normal (100%) | ~104 min | Duas aulas ou encontro longo |

| Sala | Nome | Divergir (min) | Organizar (min) | Total (min) |
|---|---|---|---|---|
| 1 | Laboratório de Imersão | 6 | 7 | 13 |
| 2 | Oficina do Oráculo | 5 | 7 | 12 |
| 3 | Sala do Tempestade | 5 | 3 | 8 |
| 4 | Oficina SCAMPER | 7 | 3 | 10 |
| 5 | Sala dos Chapéus | 6 | 3 | 9 |
| 6 | Estúdio Crazy 8 | 8 | 2 | 10 |
| 7 | Sala de Cocriação | 4 | 6 | 10 |
| 8 | Laboratório de Protótipos | 8 | 8 | 16 |
| 9 | Escritório de Projetos | 7 | 9 | 16 |

Dica: se a aula é curta, combine **Curto (50%)** com o modo **Sincronizado** e faça o fechamento oral a cada duas ou três salas.

## Durante a aula
- **Modo livre**: cada grupo segue no seu ritmo; você circula e acompanha o painel.
- **Modo sincronizado**: clique em **Liberar próxima sala ▶** quando a turma toda estiver pronta. O painel mostra quais grupos estão esperando.
- **Pausar turma** para explicar algo (as telas dos alunos bloqueiam e os cronômetros são devolvidos na retomada).
- **Recado** e **Cronômetro da turma** aparecem na tela de todos (use para "voltamos em 5 minutos").
- Ajuste de **originalidade** por ideia no card de cada grupo; **Recalcular** aplica o nível novo às salas já pontuadas.

## Problemas comuns
| Situação | O que fazer |
|---|---|
| Aluno fechou a página ou recarregou | Abrir o mesmo link no mesmo aparelho: ele volta ao mesmo lugar do jogo. |
| Aluno trocou de celular | Entrar no grupo com o **mesmo nome**: se o aparelho antigo estiver offline, ele assume o lugar (ideias e votos incluídos). Se o antigo ainda aparecer online, ele entra como novo integrante; use **Zerar participantes** se precisar limpar. |
| Entrou no grupo errado | Hoje não há botão de sair: use **Zerar participantes** no grupo errado e peça para todos entrarem de novo. |
| Grupo travou ou quer recomeçar | **Zerar grupo** (apaga progresso, mantém os integrantes). |
| Wi-Fi caiu | A tela mostra "Reconectando…" e volta sozinha; nada se perde. |
| O Facilitador sumiu | Se ele estiver offline, qualquer colega do grupo assume o papel. |
| Grupo ficou com 0 estrela | Pode repetir a sala ou usar um passe (custa pontos). |

## Depois da aula
1. No Cofre, cada grupo registra uma **nota (😕 a 🤩)** e escreve **o que foi confuso**. Isso aparece no card do grupo.
2. Clique em **⬇ Baixar resultados (CSV)** para levar pontos, estrelas, ideias e comentários para a planilha (abre direto no Excel/Google Planilhas).
3. Guarde o relatório de cada grupo (botão "Copiar relatório" no Cofre) para a avaliação.

## Teste de carga (opcional, antes do piloto)
`npx wrangler dev --port 8787` e depois `node test/load.js 8 4` simula 8 grupos com 4 alunos. Para testar o endereço real: `BASE=https://SEU-DOMINIO node test/load.js 8 4`.
