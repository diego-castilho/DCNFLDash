/**
 * Lê a classificação oficial da ESPN e grava os seeds de playoff.
 *
 * POR QUE EXISTE: o painel já sabia ordenar os times pela campanha, mas ordenar
 * não é semear. A NFL desempata por confronto direto, campanha na divisão,
 * campanha na conferência e mais uma dúzia de critérios que a nossa ordenação
 * não reproduz — e o seed errado desenha o chaveamento errado. A ESPN publica o
 * campo `playoffSeed` já resolvido, então a regra aqui é simples: nós não
 * calculamos seed, nós copiamos o oficial. Ver docs/FONTES.md.
 *
 * O QUE NÃO FAZ: não monta o chaveamento. Os confrontos saem da aritmética da
 * NFL (2x7, 3x6, 4x5, o 1º descansa) e, assim que existirem jogos de playoff
 * reais em temporada.json, dos jogos de verdade. Isso é decisão de exibição e
 * mora no painel, não aqui — duplicar a regra nos dois lados é como elas se
 * desencontram.
 */
import { RAIZ, TEMPORADA, sigla, lerJson, gravarJson, agoraIso, diaBrasilia, buscarJson } from "./lib/comum.mjs";

const URL = `https://site.api.espn.com/apis/v2/sports/football/nfl/standings?season=${TEMPORADA}`;
const VAGAS = 7; // classificados por conferência desde 2020

const times = lerJson("dados/times.json", {});
const anterior = lerJson("dados/playoffs.json", null);

const dados = await buscarJson(URL);

/** A resposta vem em árvore (conferência → entradas). Só as conferências têm seed. */
function achatar(no, conf = null) {
  const c = no.isConference ? (no.abbreviation || no.shortName) : conf;
  const linhas = (no.standings?.entries || []).map(e => {
    const n = nome => e.stats.find(s => s.name === nome)?.value;
    const d = nome => e.stats.find(s => s.name === nome)?.displayValue;
    const sig = sigla(e.team.abbreviation);
    return {
      sigla: sig,
      conferencia: c,
      divisao: times[sig]?.divisao || null,
      seed: n("playoffSeed"),
      vitorias: n("wins"), derrotas: n("losses"), empates: n("ties"),
      aproveitamento: Math.round((n("winPercent") ?? 0) * 1000) / 1000,
      atras: n("gamesBehind"),
      naConferencia: d("vs. Conf.") || null,
      naDivisao: d("vs. Div.") || null,
      sequencia: n("streak") ?? 0,
      // A própria ESPN marca quem já garantiu e quem já caiu, com os mesmos símbolos da
      // tabela impressa: * melhor campanha, z divisão, y wild card, x vaga, e eliminado.
      // O campo só existe depois que há algo a declarar — até lá vem undefined, e o
      // painel não mostra selo nenhum. Nada aqui é calculado por nós; ver docs/FONTES.md.
      situacao: e.stats.find(s => s.name === "clincher")?.displayValue || null
    };
  });
  return [...linhas, ...(no.children || []).flatMap(f => achatar(f, c))];
}

const tabela = achatar(dados);

// Uma resposta truncada é pior do que nenhuma: sobrescreveria o arquivo bom com
// meia conferência e o painel desenharia um chaveamento incompleto sem reclamar.
if (tabela.length < 32) {
  console.error(`abortado: a ESPN devolveu ${tabela.length} times, esperava 32`);
  process.exit(1);
}
const semSeed = tabela.filter(t => !Number.isInteger(t.seed));
if (semSeed.length) {
  console.error(`abortado: ${semSeed.length} time(s) sem playoffSeed (${semSeed.map(t => t.sigla).join(", ")})`);
  process.exit(1);
}

// Guardamos a conferência inteira, não só os sete classificados: o painel usa a
// mesma lista para dizer "6º da AFC" ao lado de qualquer time, inclusive dos que
// estão fora. Cortar aqui obrigaria o painel a ter uma segunda ordenação, e seria
// a nossa, aproximada — exatamente o que este arquivo existe para evitar.
const conferencias = {};
for (const conf of ["AFC", "NFC"])
  conferencias[conf] = tabela.filter(t => t.conferencia === conf).sort((a, b) => a.seed - b.seed);

// Mesma lógica de carimbo dos outros syncs: `atualizadoEm` só anda quando o
// conteúdo muda, senão o bot commitaria a cada 30 minutos sem novidade nenhuma.
const corpo = { temporada: TEMPORADA, vagasPorConferencia: VAGAS, conferencias };
const mudou = JSON.stringify(corpo) !== JSON.stringify(anterior && {
  temporada: anterior.temporada, vagasPorConferencia: anterior.vagasPorConferencia, conferencias: anterior.conferencias
});

gravarJson("dados/playoffs.json", {
  ...corpo,
  fonte: "ESPN · campo playoffSeed da classificação oficial",
  atualizadoEm: mudou || !anterior ? agoraIso() : anterior.atualizadoEm,
  verificadoEm: diaBrasilia(agoraIso())
});

for (const conf of ["AFC", "NFC"]) {
  const c = conferencias[conf];
  console.log(`${conf}: ${c.slice(0, VAGAS).map(t => `${t.seed}.${t.sigla}`).join(" ")}` +
              ` | de fora: ${c.slice(VAGAS, VAGAS + 2).map(t => `${t.seed}.${t.sigla}`).join(" ")}`);
}
console.log(mudou ? "seeds alterados" : "seeds sem mudança");
