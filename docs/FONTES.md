# Fontes

## Placares, horários e confrontos

**ESPN scoreboard API** — `site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard`

```
?dates=2026&seasontype=2&week=N     temporada regular, semanas 1 a 18
?dates=2026&seasontype=3&week=N     playoffs (1 Wild Card … 5 Super Bowl)
?dates=AAAAMMDD                     todos os jogos de um dia
```

Pública, sem chave, sem limite documentado. Devolve confronto, kickoff em UTC, estádio,
emissora nos EUA, odds, status e placar. É a única fonte usada para esses campos, e o
script nunca "interpreta" nada: copia o que veio.

Campos que importam e não são óbvios:

- `competitions[0].status.type.completed` — **o único critério para gravar placar.**
  Não confie em `shortDetail` nem em o horário já ter passado.
- `competitions[0].timeValid` — `false` nos jogos de fim de temporada que ainda podem ser
  remanejados. Quando é `false`, a ESPN devolve um horário de fachada e a nota explica
  ("Flex Game: 1/9 or 1/10"). O painel mostra "data a definir", nunca o horário falso.
- `competitions[0].notes[0].headline` — jogos internacionais, Black Friday, flex.
- `competitors[].team.abbreviation` — vem `"TBD"` nos dois lados nos jogos de playoff
  antes de haver classificados. Vira `aDefinir: true`.
- Washington aparece como `WSH`; o painel usa `WAS`. O alias está em `scripts/lib/comum.mjs`.
- `competitions[0].broadcasts[0].names` — a emissora nos EUA. Vira chave do catálogo em
  `dados/emissoras-eua.json` e também alimenta a detecção de TNF/SNF/MNF.

## Seeds de playoff

**ESPN standings API** — `site.api.espn.com/apis/v2/sports/football/nfl/standings?season=2026`

Devolve as duas conferências com 16 times cada e, em `stats`, o campo **`playoffSeed`**
já resolvido — ou seja, com os desempates da NFL aplicados. É por isso que este arquivo
existe: o painel sabe ordenar por aproveitamento, mas não sabe desempatar por confronto
direto, jogos em comum e campanha na conferência. Seed errado desenha chaveamento errado
com cara de certo.

A regra aqui é a mesma da ingestão de placares: **copiamos, não calculamos.** O que o
painel ainda faz sozinho é a aritmética do chaveamento (2x7, 3x6, 4x5, o 1º descansa),
que é regra pública e não tem desempate.

Outros campos aproveitados: `gamesBehind`, `vs. Conf.`, `vs. Div.` e `streak`.

### Classificação garantida e eliminação

O mesmo endpoint traz o stat **`clincher`**, com os símbolos da tabela oficial da NFL:

| Símbolo | Significa |
|---|---|
| `*` | melhor campanha da conferência garantida |
| `z` | divisão garantida |
| `y` | wild card garantido |
| `x` | vaga nos playoffs garantida |
| `e` | eliminado |

O stat **só existe depois que há algo a declarar** — até lá ele simplesmente não vem na
lista, e o painel não mostra selo nenhum. Por isso o campo aparece vazio em novembro e se
preenche sozinho no fim de dezembro.

Vale o registro de como isso quase virou trabalho à toa: a primeira leitura procurou um
campo `note` nas entradas, viu nulo e concluiu que a ESPN não publicava clinch. A
conclusão seria calcular eliminação matemática por conta própria — conservadora, sempre
atrasada em relação à oficial e sujeita a errar em empate. O campo existia, com outro nome.
**Antes de calcular, procurar.**

### A armadilha da numeração dos playoffs

O `seasontype=3` numera as semanas sem reservar lugar para o Pro Bowl, e a numeração já
mudou entre temporadas. Em 2026 a semana 4 é o **Super Bowl LXI** (14/02, SoFi Stadium) —
o painel chamou de "Pro Bowl" por um tempo porque confiava só no número. Hoje o rótulo é
confirmado pela manchete que a própria ESPN manda em `notes[0].headline`, e o mapa por
número é só o palpite inicial. São 13 jogos de playoff e nenhum Pro Bowl no feed.

## Grade brasileira

**Agenda do ge** — `https://ge.globo.com/agenda/`

A página traz, embutido no HTML, o JSON que alimenta a agenda esportiva. Para cada jogo
da NFL ele tem os dois times (com a sigla no nome do arquivo do escudo), a rodada, data e
hora de Brasília, e — o que importa — `liveWatchSources`: a lista de onde assistir, com
SporTV, ge TV e Disney+ (que é como a ESPN Brasil aparece ali).

É a grade dos próprios detentores, publicada de forma estruturada. Nada de interpretar
texto de notícia, nada de modelo adivinhando: `scripts/sync-grade-br.mjs` lê, confere cada
confronto contra `temporada.json` e grava. Um jogo que ainda não foi anunciado
simplesmente não tem `liveWatchSources` — que é exatamente o "a definir" do painel.

**Limite:** a agenda cobre uma janela de cinco dias a partir de hoje. Como a escolha dos
jogos de domingo à tarde sai entre terça e quinta, rodar todo dia pega tudo com folga.
Fora dessa janela quem responde são as regras fixas da temporada.

**Precedência ao gravar:** confirmação manual > agenda do ge > regra fixa. O script nunca
sobrescreve o que uma pessoa confirmou à mão.

### Se a agenda do ge sair do ar

O que vem abaixo era o plano original — pesquisa manual em notícia — e continua valendo
como recurso de emergência. A armadilha descrita aqui é real e foi o motivo de procurar
uma fonte estruturada em primeiro lugar.

### A regra que não pode ser quebrada

**Todo anúncio precisa ser datado e conferido contra a rodada corrente.**

Isso não é zelo excessivo. Ao montar este projeto, a busca `NFL semana 2 onde assistir
Brasil SporTV ESPN` devolveu como primeiro resultado um texto da CNN Brasil publicado em
**11 de setembro de 2025** — a grade da temporada anterior, com Steelers x Seahawks na ge TV
e Packers x Commanders no SporTV. Nenhum dos dois confrontos existe em 2026. Uma automação
desatenta teria gravado a grade de 2025 no painel de 2026, com total confiança e nenhum
sinal de erro.

Por isso, antes de gravar qualquer canal:

1. O texto cita a **data exata** do jogo (ex.: "20 de setembro") ou o **confronto exato**?
2. Essa data/confronto batem com `dados/temporada.json`?
3. A publicação é de 2026?

Se qualquer resposta for não, o anúncio é descartado e o jogo fica sem canal. **"A definir"
é informação correta; canal errado não é.**

### Fontes, em ordem de confiabilidade

1. **Programação oficial dos canais** — `sportv.globo.com/agenda`, programação da ESPN Brasil
   no Disney+, canal da ge TV no YouTube. É a fonte primária: se o jogo está na grade
   publicada do canal, está confirmado.
2. **ge.globo.com/futebol-americano/nfl** — cobre SporTV e ge TV, que são do mesmo grupo.
3. **Contas oficiais no X/Instagram** — @NFLBrasil, @sportv, @ESPNBrasil anunciam a escolha
   da rodada, em geral entre terça e quinta.
4. **Imprensa esportiva** — CNN Brasil, Lance, Máquina do Esporte, Olympics.com. Úteis, mas
   é exatamente aqui que mora a armadilha do artigo da temporada passada. Só valem com a
   verificação de data acima, e sempre como confirmação de uma das fontes acima.

Não use agregadores genéricos de "onde assistir" nem sites que republicam programação sem
data de publicação visível.

### Quando a informação costuma sair

| Janela | Quando é anunciada |
|---|---|
| Domingo à tarde (SporTV, ESPN ×2, ge TV) | terça a quinta da mesma semana |
| Thursday Night, Sunday Night, Monday Night | regra fixa da temporada, já aplicada automaticamente |
| Jogos internacionais e Black Friday | caso a caso, às vezes sem detentor no Brasil |
| Playoffs | dezembro/janeiro, junto com a definição dos classificados |

## Logos

Baixados do **Wikimedia Commons** por `scripts/baixar-logos.mjs`, e não de uma busca de
imagens qualquer, por um motivo prático: o Commons publica a licença de cada arquivo de
forma legível por máquina. O script lê essa licença, só aceita domínio público ou licença
livre, e grava licença e URL de origem no catálogo. Quem abrir o repositório consegue
verificar a procedência de cada arquivo sem depender de memória de ninguém.

Doze arquivos vieram por esse caminho: oito emissoras americanas, os logos do Sunday Night
e do Monday Night, e os escudos da AFC e da NFC. O que não tem licença livre no Commons —
NFL Network, NFL+ e o Thursday Night — continua como marca tipográfica desenhada no painel.

Os logos dos canais brasileiros vieram do painel v1, extraídos do base64 embutido nele.

**Os escudos dos 32 times vêm da CDN da ESPN** (`a.espncdn.com/i/teamlogos/nfl/500/<sigla>.png`),
baixados por `scripts/baixar-escudos.mjs`. São PNG RGBA com a marca oficial de cada time e
fundo transparente, convertidos para webp de 160px.

A procedência aqui é diferente da dos logos de emissora, e a diferença é proposital: os do
Commons têm licença livre verificável, estes são marcas registradas dos clubes, usadas para
identificação num painel pessoal sem fins comerciais. Registrado assim para que ninguém
confunda as duas situações depois.

O motivo da troca: os escudos antigos, herdados do v1, eram VP8 **sem canal alfa** — cada
logo trazia uma plaqueta opaca colada atrás, que num painel escuro aparecia como um
retângulo branco ou azul-marinho em volta do escudo. Não havia CSS que resolvesse; o fundo
estava dentro do arquivo. O script recusa qualquer PNG que venha sem alfa, justamente para
o defeito não voltar sem ninguém notar.

O script não roda no sync: escudo não muda de semana para semana. É manutenção, chamada à
mão quando um time muda de identidade visual. Precisa de `cwebp` e do `sips` do macOS.

**Por que arquivo e não base64:** o navegador cacheia o arquivo entre visitas, os JSONs
continuam legíveis, o diff do git continua pequeno e trocar um logo é substituir um arquivo.
Foi justamente o base64 dentro do HTML que fez o painel v1 pesar 154 KB, dos quais ~95% eram
imagem que ninguém conseguia editar.

## O que é regra fixa e não precisa de pesquisa

Aplicado automaticamente por `scripts/aplicar-regras-br.mjs`:

- **SporTV** — todo Thursday Night e todo Sunday Night
- **ESPN** — todo Monday Night
- **Netflix** — os jogos que a própria Netflix transmite globalmente

Isso cobre 44 jogos da temporada sem nenhuma busca. Sobra a escolha de domingo à tarde, que
é o trabalho real de cada rodada.

Atenção a um detalhe que já enganou: **Prime Video nos EUA não significa SporTV no Brasil
automaticamente.** O pacote do Thursday Night é do Prime lá e do SporTV aqui, mas o jogo de
Black Friday também é do Prime e **não** tem detentor definido no Brasil. Por isso a regra
exige que o jogo seja numa quinta-feira, e não apenas que a emissora americana seja o Prime.
