# Roadmap

## Pronto — v0.2.0

- **Dado separado da apresentação.** 154 KB de arquivo único viraram JSONs versionados,
  assets em disco e um painel que não guarda dado nenhum.
- **Ingestão determinística.** As 18 semanas e os playoffs vêm da API da ESPN. A tabela da
  temporada nunca mais é digitada à mão, e a regra "placar só em jogo encerrado" virou
  código em vez de instrução.
- **Fuso resolvido na origem.** Kickoff em UTC, conversão na exibição. A regra manual de
  horário de verão deixou de existir.
- **Regras fixas da grade brasileira.** TNF e SNF no SporTV, MNF na ESPN, Netflix nos jogos
  dela: 44 jogos preenchidos sem nenhuma busca.
- **Portão de validação.** Dez regras, cada uma correspondendo a uma falha real do v1.
- **Publicação automática** no GitHub Pages a cada push em `main`.
- **Painel novo**: próximo jogo com contagem regressiva, números da temporada, corrida da
  AFC, grade navegável por rodada, temporada do Pittsburgh, radar de transmissão e log de
  alterações.
- **Selo de frescor.** Verde, âmbar ou vermelho conforme a idade do último sync — falha
  silenciosa virou falha visível.

## Pronto — v0.3.0

- **Placares numa coluna só.** O cartão do jogo passou a ter largura previsível nas colunas
  das pontas, então o placar cai na mesma vertical em todos os jogos.
- **Emissora americana em cada jogo**, para assistir viajando. Marcas tipográficas nas cores
  de cada rede, com troca automática por imagem se o arquivo existir (ver DADOS.md).
- **TNF, SNF e MNF marcados** no cartão do jogo, no hero e nos cards da temporada — a mesma
  definição que decide o canal brasileiro.
- **Corrida da NFC** ao lado da AFC, com líderes de divisão e seeding.
- **Netflix e Game Pass com marca própria** (DAZN, no caso do Game Pass) em vez de texto.
- **Cards da temporada com logo** em vez do nome do canal escrito.

## Pronto — v0.4.0

- **Duas colunas de transmissão** em cada jogo: canais do Brasil à esquerda, emissoras dos
  EUA à direita, com rótulo no cabeçalho do dia. Vários canais empilham em vez de brigar
  por largura.
- **Logos de verdade**, baixados do Wikimedia Commons com verificação de licença
  (`scripts/baixar-logos.mjs`) — oito emissoras americanas, SNF, MNF, AFC e NFC.
- **Cards de prime time estilizados**: faixa e clarão na cor do pacote, com o logo oficial
  dentro da pílula quando existe.
- **Conferência e divisão** em cada confronto, com os escudos da AFC e da NFC — jogo de
  divisão, de conferência ou interconferência se distinguem de relance.
- **Classificação ao lado do time**: cartaz da temporada e posição na conferência.

## Pronto — v0.5.0

- **O cartão do jogo virou tabela.** Sete colunas de largura fixa — horário, confronto,
  campanha, pontos, liga, destaque, transmissão — com cabeçalho nomeando cada uma uma vez
  por rodada. Campanha, placar e selos caem na mesma vertical em todos os jogos.
- **Destaque de prime time em coluna própria**, no meio do cartão e em tamanho grande. O
  TNF, que não tem logo livre, ganhou marca desenhada com o mesmo peso visual.
- **Liga padronizada**: sempre conferência e divisão, uma linha por time, alinhada com as
  linhas do confronto. Antes a divisão aparecia só quando os dois times eram da mesma, o
  que dava a impressão de informação faltando.
- **Netflix com um arquivo só** para Brasil e EUA, e na marca atual.
- **Selos uniformes**: mesma caixa para todos, e uma marca por selo — logo, desenho ou
  texto, nunca logo e texto juntos.

## Pronto — v0.6.0

- **Resultado virou coluna própria**, com rótulo "Resultado" no cabeçalho. Antes os pontos
  ficavam espremidos entre a campanha e a liga — o dado mais importante do cartão era o
  menos visível. Agora são dois números em corpo grande num bloco só, alinhados com as
  linhas do confronto, com o vencedor destacado e o perdedor recuado.
- Jogo do Pittsburgh tem o bloco de resultado tingido de dourado.
- Nos cards da temporada o resultado também virou bloco, com a mesma lógica.
- No celular o resultado fica ao lado do confronto, e não empurrado para baixo: é o que
  se olha primeiro.

## Corrigido — v0.6.1

- **O sync voltou a publicar.** Push feito pelo `GITHUB_TOKEN` de uma Action não dispara
  outros workflows, então o sync commitava dados novos e o painel no ar ficava parado no dia
  anterior — sem erro nenhum para avisar. Agora o sync chama a publicação explicitamente.
- **Dispatch com `publicar=true`** republica o painel sem mexer em dados.
- **O painel revalida os dados ao abrir**, em vez de aceitar a cópia em cache do navegador:
  logo depois de um sync, dava para ver dados de até dez minutos atrás e confundir isso com
  sync quebrado.

## Corrigido — v0.6.4

- **A publicação chamada pelo sync publicava a versão antiga.** O checkout usava o SHA do
  evento, que é o commit anterior ao que o sync acabou de fazer. Agora faz checkout de
  `main`, e o log diz qual `verificadoEm` e qual commit foram ao ar.

## Pronto — v0.7.0

- **A grade brasileira virou automática.** A agenda do ge publica, em JSON estruturado,
  quais jogos passam no SporTV, na ge TV e na ESPN. `sync-grade-br.mjs` lê isso a cada
  execução. A tarefa agendada do Claude, que era o plano desde o começo, deixou de ser
  necessária — e com ela some o risco de um modelo confundir a grade de 2025 com a de 2026.
- **O sync passou a rodar de 30 em 30 minutos, sempre.** As janelas por tipo de jogo
  deixavam 27 jogos de fora (quintas, sextas, sábados e quartas). Para isso não custar
  caro na API, o script ganhou modo incremental: busca só as semanas com jogo por perto.
- **As descobertas de canal entram no "O que mudou"** do painel, junto com os placares.

## Corrigido — v0.7.1

- **Publicação voltou a funcionar.** O `deploy-pages@v4` procurava o artefato no endpoint
  por tentativa, que passou a responder 404, e falhava com "No artifacts named github-pages"
  mesmo com o upload bem-sucedido. Todas as actions foram para a versão atual.

## Pronto — v0.8.0

- **Mapa dos playoffs**, com a geometria de chave da NFL: cada caixa nasce no vão entre as
  duas que a alimentam, o que permite as colunas se sobreporem em um terço da largura sem
  nenhuma encostar na outra. Conferência ganhou coluna própria depois da Divisional.
- **Seeds oficiais da ESPN** (`playoffSeed`), substituindo a nossa ordenação aproximada em
  todo o painel — inclusive no "6º" que aparece ao lado dos times na grade.
- **Tabela e mapa no mesmo bloco**, trocados por um seletor. A troca acontece dentro do
  bloco: a página não rola, não pisca e ninguém perde onde estava. O padrão segue o
  calendário (tabela até existir jogo de playoff definido, mapa depois) e a escolha manual
  é lembrada dentro da fase.
- **Super Bowl deixou de se chamar Pro Bowl.** O rótulo da semana 4 dos playoffs agora é
  confirmado pela manchete da ESPN, não pelo número da semana.

## Pronto — v0.8.2

- **Hero redesenhado como card de transmissão.** O confronto ocupa o centro, que era
  espaço morto, com os escudos grandes em anéis da cor de cada time e a contagem
  regressiva entre os dois — o lugar do "vs" num placar de TV. As cores das duas equipes
  entram pelas laterais do fundo e os escudos aparecem como marca dágua cortada pela
  borda. Os quatro dados (quando, Brasil, EUA, local) saíram da coluna alta à direita e
  viraram uma faixa: o box encolheu de ~360px para 282px e ficou mais cheio.
- **Cor de identidade utilizável.** Metade dos times tem cor principal preta ou quase
  (Pittsburgh é #000000), que não pinta nada num painel escuro. A cor agora é clareada
  até uma faixa visível e, quando não tem matiz nenhum, quem vale é a cor de texto — que
  é justamente o acento da marca.
- **Textos do bloco Playoffs encurtados** para caber em uma linha.
- **Escudos sem recorte.** A moldura do confronto apertava o escudo em 54px dentro de um
  anel de 78px; saiu, e o logo aparece inteiro no tamanho nativo do arquivo. No cabeçalho,
  o `border-radius` comia os cantos do escudo — também saiu. E a marca dágua do fundo
  ganhou máscara: some antes de chegar na borda, em vez de ser cortada num fio vertical.

## Pronto — v0.8.3

- **Escudos com transparência de verdade.** Os 32 herdados do painel v1 eram VP8 sem canal
  alfa: cada um trazia uma plaqueta opaca colada atrás, que no fundo escuro virava um
  retângulo em volta do logo. Agora vêm da CDN da ESPN em PNG RGBA, pela marca oficial de
  cada time, por `scripts/baixar-escudos.mjs`.
- **Nenhum escudo recortado.** Saíram a moldura do confronto no hero (que espremia o logo
  de 72 para 54px) e o `border-radius` do cabeçalho. A marca dágua do fundo ganhou
  máscara: desvanece antes da borda em vez de ser cortada num fio vertical.
- **Visitante à esquerda, mandante à direita** no hero — a ordem com que a NFL escreve todo
  confronto. Ela já diz quem joga em casa, então os selos "casa" e "fora" saíram. O cartão
  da grade e o mapa já seguiam a mesma ordem, de cima para baixo.

## Pronto — v0.8.1

- **Selo de classificação garantida e de eliminação**, lido do campo `clincher` da ESPN —
  os mesmos símbolos da tabela oficial da NFL, por extenso. Nada é calculado pelo painel:
  enquanto a ESPN não declara, não há selo. O cartão de posição do Pittsburgh passa a dizer
  o que foi declarado em vez de "hoje".
- **Branch `develop` aposentada.** Para um repositório de uma pessoa, com publicação
  contínua e um bot commitando dados em `main` a cada 30 minutos, ela não integrava nada —
  só acumulava atraso e arrastava commits de dados a cada volta. Ver docs/GITFLOW.md.

## Próximo — v0.9.0

**Pós-jogo do Steelers.** Box score resumido do último jogo — jardas, turnovers, líderes de
passe, corrida e recepção — a partir do endpoint `summary` da ESPN. É a melhoria que tira o
painel do "onde eu assisto" e o leva para o "como foi". Script novo (`sync-jogo.mjs`)
gravando só o jogo mais recente, para não inflar o repositório com 285 box scores.

## Depois

- **Pré-jogo**: linha, over/under e histórico do confronto. As odds já vêm na mesma resposta
  da API que o sync consome; é só passar a gravá-las.
- **Cenários de classificação** a partir da Semana 10: quais resultados da rodada colocam o
  Pittsburgh em cada seed.
- **Domínio próprio** (`nfl.diegocastilho.me`): um registro CNAME apontando para
  `diego-castilho.github.io`, um arquivo `CNAME` em `site/` e pronto. Está fora do v0.2.0
  só porque depende de mexer no DNS.
- **Histórico entre temporadas**: a estrutura já suporta — `temporada.json` tem o ano no
  nome do campo, não no do arquivo. Quando 2027 começar, vale decidir se arquiva 2026 ou se
  o painel ganha um seletor.

## Decidido que não vai ter

- **Feed `.ics` de calendário.** Foi avaliado e descartado a pedido.
- **Painel da liga inteira.** O escopo é Steelers-first, com a liga como contexto. Standings
  das outras divisões e jogos sem relação com a corrida da AFC ficam de fora de propósito —
  o valor do painel está no foco.
