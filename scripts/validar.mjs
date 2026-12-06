/**
 * Portão de qualidade dos dados. Roda no CI a cada push e PR, e localmente
 * antes de qualquer commit. Commit que não passa aqui não vai para o painel.
 *
 * As regras existem porque cada uma delas já falhou na versão anterior do
 * painel (ver docs/DADOS.md > "Por que cada regra existe").
 */
import { existsSync } from "node:fs";
import { RAIZ, lerJson } from "./lib/comum.mjs";

const erros = [];
const avisos = [];
const erro = m => erros.push(m);
const aviso = m => avisos.push(m);

const temporada = lerJson("dados/temporada.json");
const times = lerJson("dados/times.json");
const canais = lerJson("dados/canais.json");
const gradeBr = lerJson("dados/canais-br.json");
const emissoras = lerJson("dados/emissoras-eua.json");
const pacotes = lerJson("dados/pacotes.json");
const conferencias = lerJson("dados/conferencias.json");
const playoffs = lerJson("dados/playoffs.json", null);

if (!temporada) erro("dados/temporada.json não existe ou não é JSON válido");
if (!times) erro("dados/times.json não existe ou não é JSON válido");
if (!canais) erro("dados/canais.json não existe ou não é JSON válido");
if (!gradeBr) erro("dados/canais-br.json não existe ou não é JSON válido");
if (!emissoras) erro("dados/emissoras-eua.json não existe ou não é JSON válido");
if (erros.length) { console.error(erros.map(e => `ERRO  ${e}`).join("\n")); process.exit(1); }

// ---- temporada ---------------------------------------------------------
const ids = new Set();
const chavesJogo = new Set();
let finais = 0, agendados = 0, andamento = 0;

for (const s of temporada.semanas) {
  for (const j of s.jogos) {
    const ref = j.aDefinir ? `${j.rotulo} (confronto a definir)` : `${j.rotulo} ${j.visitante} @ ${j.mandante}`;

    if (ids.has(j.id)) erro(`id de jogo duplicado: ${j.id} (${ref})`);
    ids.add(j.id);
    chavesJogo.add(`${j.fase}:${j.semana}:${j.visitante}@${j.mandante}`);

    if (!j.aDefinir) {
      if (!times[j.visitante]) erro(`sigla desconhecida "${j.visitante}" em ${ref}`);
      if (!times[j.mandante]) erro(`sigla desconhecida "${j.mandante}" em ${ref}`);
    } else if (j.estado !== "agendado") {
      erro(`${ref} está sem times mas o estado é "${j.estado}"`);
    }
    if (Number.isNaN(Date.parse(j.kickoff))) erro(`kickoff inválido em ${ref}: ${j.kickoff}`);
    if (!["agendado", "andamento", "final", "adiado"].includes(j.estado)) erro(`estado inválido em ${ref}: ${j.estado}`);

    // A regra que mais importa: placar é privilégio de jogo encerrado.
    if (j.placar && j.estado !== "final") erro(`${ref} tem placar mas o estado é "${j.estado}"`);
    if (!j.placar && j.estado === "final") erro(`${ref} está encerrado e não tem placar`);
    if (j.placar && j.parcial) erro(`${ref} tem placar e parcial ao mesmo tempo`);
    if (j.parcial && j.estado !== "andamento") erro(`${ref} tem parcial mas o estado é "${j.estado}"`);
    if (j.placar && (!Number.isInteger(j.placar.visitante) || !Number.isInteger(j.placar.mandante)))
      erro(`placar não inteiro em ${ref}`);

    for (const e of j.emissoras || []) if (!emissoras[e]) erro(`emissora americana desconhecida "${e}" em ${ref}`);
    if (j.pacote && !["TNF", "SNF", "MNF"].includes(j.pacote)) erro(`pacote inválido em ${ref}: ${j.pacote}`);

    if (j.estado === "final") finais++;
    else if (j.estado === "andamento") andamento++;
    else agendados++;
  }
}

if (Number.isNaN(Date.parse(temporada.atualizadoEm))) erro("temporada.atualizadoEm não é uma data válida");
if (temporada.totalJogos !== ids.size) erro(`totalJogos (${temporada.totalJogos}) não bate com os jogos presentes (${ids.size})`);
if (ids.size < 270) aviso(`só ${ids.size} jogos na temporada — esperado ~285 com playoffs`);

if (!temporada.verificadoEm) erro("temporada.json não tem verificadoEm — de que execução do sync veio?");
const idadeDias = (Date.now() - Date.parse(temporada.verificadoEm + "T12:00:00-03:00")) / 864e5;
if (idadeDias > 2) aviso(`o sync não roda há ${Math.round(idadeDias)} dia(s) — verificar o workflow`);

// ---- grade brasileira --------------------------------------------------
for (const [chave, g] of Object.entries(gradeBr.jogos || {})) {
  const ref = `grade br ${chave}`;
  const fase = g.fase || "regular";
  if (!chavesJogo.has(`${fase}:${g.semana}:${g.visitante}@${g.mandante}`))
    erro(`${ref} aponta para um confronto que não existe na temporada (${g.visitante} @ ${g.mandante}, semana ${g.semana})`);
  for (const c of g.canais || []) if (!canais[c]) erro(`${ref} usa canal desconhecido "${c}"`);
  if (!g.canais?.length) erro(`${ref} não tem nenhum canal`);
  if (!["confirmado", "provavel"].includes(g.confianca)) erro(`${ref} tem confianca inválida "${g.confianca}"`);
  if (Number.isNaN(Date.parse(g.checadoEm))) erro(`${ref} tem checadoEm inválido "${g.checadoEm}"`);
  if (g.confianca === "confirmado" && !g.fonte) erro(`${ref} está confirmado mas não diz a fonte`);
  if (g.confianca === "provavel") aviso(`${ref} está marcado como provável — revisar antes da rodada`);
}

// ---- arquivos de logo --------------------------------------------------
// Logo que falta não é erro: o painel desenha a marca tipográfica no lugar. Mas é
// bom saber, porque quase sempre significa que alguém mexeu no caminho sem querer.
for (const [nome, catalogo] of [["emissora", emissoras], ["pacote", pacotes], ["conferência", conferencias]]) {
  for (const [chave, item] of Object.entries(catalogo || {})) {
    if (chave.startsWith("_") || !item?.logo) continue;
    if (!existsSync(`${RAIZ}/site/${item.logo}`)) aviso(`${nome} ${chave}: arquivo ${item.logo} não existe — segue com a marca tipográfica`);
    else if (!item.licenca) aviso(`${nome} ${chave}: logo sem licença registrada no catálogo`);
  }
}

// ---- seeds de playoff --------------------------------------------------
// O chaveamento inteiro é desenhado a partir deste arquivo. Um seed repetido ou
// faltando não quebra nada visivelmente: desenha um confronto errado com cara de
// certo, que é o pior tipo de defeito num painel. Por isso as regras são duras.
// A ausência do arquivo é aviso, não erro — o painel cai no cálculo local.
if (!playoffs) {
  aviso("dados/playoffs.json não existe — o painel vai usar a ordenação local, aproximada");
} else {
  const VAGAS = playoffs.vagasPorConferencia;
  if (VAGAS !== 7) erro(`playoffs.json diz ${VAGAS} vagas por conferência, esperava 7`);
  if (!playoffs.verificadoEm) erro("playoffs.json sem verificadoEm");

  for (const conf of ["AFC", "NFC"]) {
    const lista = playoffs.conferencias?.[conf];
    if (!Array.isArray(lista) || lista.length !== 16) {
      erro(`playoffs.json: ${conf} tem ${lista?.length ?? 0} times, esperava 16`);
      continue;
    }
    const seeds = lista.map(t => t.seed);
    const esperado = Array.from({ length: 16 }, (_, i) => i + 1);
    if (seeds.join(",") !== esperado.join(",")) {
      erro(`playoffs.json: seeds da ${conf} não são 1..16 em ordem (${seeds.join(",")})`);
    }
    for (const t of lista) {
      if (!times[t.sigla]) erro(`playoffs.json: ${conf} traz sigla desconhecida "${t.sigla}"`);
      else if (times[t.sigla].conferencia !== conf) {
        erro(`playoffs.json: ${t.sigla} está listado na ${conf} mas é da ${times[t.sigla].conferencia}`);
      }
      if (!Number.isInteger(t.vitorias) || !Number.isInteger(t.derrotas)) {
        erro(`playoffs.json: ${t.sigla} sem campanha válida`);
      }
    }
  }

  // Dois dias sem verificar na reta final da temporada quer dizer que o sync parou.
  const diasParado = Math.floor((Date.now() - Date.parse(playoffs.verificadoEm)) / 864e5);
  if (diasParado > 2) aviso(`playoffs.json sem verificar há ${diasParado} dias`);
}

// ---- catálogos ---------------------------------------------------------
for (const [sig, t] of Object.entries(times)) {
  if (!t.conferencia || !t.divisao) erro(`time ${sig} sem conferência/divisão`);
  if (!t.escudo) aviso(`time ${sig} sem escudo`);
}

// ---- resultado ---------------------------------------------------------
console.log(`jogos: ${ids.size} (${finais} encerrados, ${andamento} em andamento, ${agendados} agendados)`);
console.log(`grade br: ${Object.keys(gradeBr.jogos || {}).length} jogos com canal definido`);
if (playoffs) console.log(`seeds: AFC ${playoffs.conferencias.AFC.slice(0, 7).map(t => t.sigla).join(" ")} | NFC ${playoffs.conferencias.NFC.slice(0, 7).map(t => t.sigla).join(" ")}`);
for (const a of avisos) console.log(`AVISO ${a}`);
for (const e of erros) console.error(`ERRO  ${e}`);
if (erros.length) { console.error(`\n${erros.length} erro(s) — dados rejeitados`); process.exit(1); }
console.log("\ndados validados");
