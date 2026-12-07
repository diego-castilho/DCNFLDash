# Fluxo de trabalho

## Por que não tem `develop`

O projeto nasceu com gitflow completo: `main`, `develop`, e toda feature nascendo e
voltando para `develop`. Isso foi aposentado na v0.8.1, por um motivo concreto.

Gitflow existe para coordenar **várias pessoas** entregando em **janelas de release**.
Aqui é uma pessoa, a publicação é contínua (todo push em `main` vai ao ar em dois minutos)
e um bot commita dados em `main` a cada 30 minutos. Nesse arranjo `develop` não integrava
nada: ela só acumulava o atraso em relação a `main` e, a cada merge de volta, arrastava
dezenas de commits de dados que não tinham nada a ver com o código.

Foi assim que a branch travou de vez: a ruleset exige assinatura verificada e um commit
antigo do bot — anterior ao PR #1, que fez o bot commitar pela API — não tinha assinatura.
Ele já estava em `main` havia semanas, mas era novo para `develop`, e o push era recusado.
Em vez de abrir exceção na regra de assinatura para contornar uma branch que não servia
para nada, a branch saiu.

## O fluxo

```
main ──────●───────────────●──────────────●────────  publica a cada push
            \             /\             /
             ●──●──●─────●  ●──●────────●
             feature/mapa-playoffs  fix/rotulo-super-bowl
```

| Prefixo | Para quê |
|---|---|
| `feature/` | funcionalidade nova |
| `fix/` | correção |
| `hotfix/` | painel publicado quebrado — mesma coisa, nome só para achar no histórico |

Sai de `main`, volta para `main` com `--no-ff`, para que o histórico continue mostrando
onde cada trabalho começou e terminou:

```bash
git checkout main && git pull
git checkout -b feature/radar-de-transmissao
# ... trabalho ...
npm run validar                      # tem que passar
git checkout main
git merge --no-ff feature/radar-de-transmissao
git tag -a v0.9.0 -m "..."
git push origin main --tags
```

Para trabalho que vale revisão antes de ir ao ar, o mesmo caminho via PR:
`gh pr create --base main`. O validador roda no PR.

## Assinatura e transporte — regra sem exceção

**Todo commit é assinado. Todo push vai por SSH, com a chave no 1Password.**

```
remote            git@github.com:diego-castilho/DCNFLDash.git   (SSH, nunca HTTPS)
commit.gpgsign    true
tag.gpgsign       true
gpg.format        ssh
gpg.ssh.program   /Applications/1Password.app/Contents/MacOS/op-ssh-sign
```

Não é preferência de estilo: a ruleset de `main` exige assinatura verificada, e foi
justamente um commit do bot sem assinatura que travou a antiga `develop` por semanas.

**Quando o 1Password está bloqueado**, o `git commit` falha com
`1Password: failed to fill whole buffer` e o `git push` com
`signing failed … communication with agent failed` — o agente chega a listar as chaves,
mas não assina, porque há um pedido de aprovação esperando na tela do Mac.

A resposta certa é **esperar o desbloqueio**. Não é:

- trocar para HTTPS com o token do `gh` — autentica, mas contorna a cadeia que a regra
  existe para garantir;
- desligar `commit.gpgsign` para destravar — o push seria recusado pela ruleset de
  qualquer forma, e com sorte: sem ela, entraria commit não assinado no histórico.

O trabalho não se perde enquanto se espera: fica no diretório de trabalho, ou já em
`staging`, e o commit é refeito igual depois.

## A exceção: commits de dados

O sync automático commita **direto em `main`**, sem branch e sem PR.

Isso é deliberado. `dados/temporada.json` é conteúdo, não código: não tem revisão humana
possível (é transcrição de API) e precisa chegar ao painel em minutos. A proteção contra
dado ruim não é o PR, é o `scripts/validar.mjs` que roda antes do commit — se reprova,
nada é commitado.

Esses commits são identificáveis pelo autor `dcnfldash-bot` e pelo assunto
`dados: sync ESPN — …`, e são assinados porque o bot grava pela API do GitHub, não pelo
`git push` (ver PR #1 — foi a correção que fez a ruleset parar de recusá-los).

Mudança de **código** nunca segue esse caminho, nem quando é de uma linha.

## Mensagens de commit

`tipo: assunto no imperativo, em minúscula`

Tipos em uso: `feat`, `fix`, `docs`, `dados`, `chore`, `refactor`.

O corpo explica **por quê**, não o quê — o diff já mostra o quê. Exemplo real deste
repositório:

```
fix: trata confrontos de playoff sem times e horários não fechados

A ESPN devolve TBD nos dois lados dos jogos de playoff e um horário de fachada
nos jogos de fim de temporada ainda sujeitos a flex. Os dois casos passavam pela
validação como dado bom. Agora viram aDefinir e horarioAConfirmar.
```

## Versões

`vMAJOR.MINOR.PATCH`, com tag anotada no merge para `main`.

- **MINOR** — bloco novo no painel, script novo, mudança na forma dos dados
- **PATCH** — correção de comportamento ou de apresentação
- **MAJOR** — reservado para uma mudança que quebre o formato de `dados/`

## Antes de qualquer merge para `main`

```bash
npm run validar    # tem que passar
npm run servir     # abrir e olhar: o painel ainda faz sentido?
```

O CI roda o validador em todo push e PR, mas rodar antes evita descobrir no vermelho.
