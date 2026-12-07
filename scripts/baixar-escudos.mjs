/**
 * Baixa os escudos dos 32 times, em PNG com transparência, e grava em webp.
 *
 * POR QUE EXISTE: os escudos antigos vieram do painel v1, extraídos do base64 embutido
 * nele, e eram VP8 sem canal alfa — cada logo trazia uma plaqueta opaca colada atrás.
 * Num painel escuro isso aparece como um retângulo branco (ou azul-marinho, conforme o
 * time) em volta de cada escudo. Não havia CSS que resolvesse: o fundo estava dentro do
 * arquivo.
 *
 * FONTE: a CDN da própria ESPN, que é de onde vem todo o resto do dado deste painel. Os
 * arquivos são PNG RGBA com a marca oficial de cada time e fundo transparente. São marcas
 * registradas dos clubes, usadas aqui para identificação num painel pessoal e sem fins
 * comerciais — diferente dos logos de emissora, que vieram do Commons com licença livre
 * verificável. A distinção está registrada em docs/FONTES.md e é proposital.
 *
 * NÃO roda no sync: escudo não muda de semana para semana. É um script de manutenção,
 * chamado à mão quando algum time muda de identidade visual.
 *
 * Precisa de `cwebp` (brew install webp) e do `sips`, que já vem no macOS.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { RAIZ, lerJson, gravarJson, buscarJson } from "./lib/comum.mjs";

const LADO = 160;            // o maior uso no painel é 72px; 160 cobre telas 2x
const QUALIDADE = 86;
const BASE = "https://a.espncdn.com/i/teamlogos/nfl/500";

/** O painel usa WAS; a ESPN usa WSH. O resto das siglas coincide, em minúscula. */
const ESPN_DE = { WAS: "wsh" };
const slug = sig => ESPN_DE[sig] || sig.toLowerCase();

const times = lerJson("dados/times.json");
const tmp = `${RAIZ}/.tmp-escudos`;
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
mkdirSync(`${RAIZ}/site/assets/escudos`, { recursive: true });

for (const dep of ["cwebp", "sips"]) {
  try { execFileSync("which", [dep], { stdio: "ignore" }); }
  catch { console.error(`falta o ${dep} — instale com: brew install webp`); process.exit(1); }
}

let trocados = 0;
const falhas = [];

for (const sig of Object.keys(times).sort()) {
  const url = `${BASE}/${slug(sig)}.png`;
  const png = `${tmp}/${sig}.png`;
  const destino = `${RAIZ}/site/assets/escudos/${sig.toLowerCase()}.webp`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": "DCNFLDash/1.0 (+github.com/diego-castilho/DCNFLDash)" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    // Sem canal alfa o arquivo não serve: é o defeito que este script existe para corrigir.
    if (buf.readUInt8(25) !== 6 && buf.readUInt8(25) !== 4) throw new Error("PNG sem canal alfa");
    writeFileSync(png, buf);

    execFileSync("sips", ["-Z", String(LADO), png, "--out", png], { stdio: "ignore" });
    // -alpha_q 100 mantém a borda do logo limpa; sem isso a transparência fica serrilhada.
    execFileSync("cwebp", ["-quiet", "-q", String(QUALIDADE), "-alpha_q", "100", png, "-o", destino]);

    times[sig].escudo = `assets/escudos/${sig.toLowerCase()}.webp`;
    times[sig].escudoOrigem = url;
    trocados++;
    process.stdout.write(`${sig} `);
  } catch (e) {
    falhas.push(`${sig}: ${e.message}`);
  }
}

console.log();
if (falhas.length) {
  console.error(`\n${falhas.length} falha(s):\n  ${falhas.join("\n  ")}`);
  console.error("\nNada foi gravado em times.json — corrija e rode de novo.");
  process.exit(1);
}

gravarJson("dados/times.json", times);
rmSync(tmp, { recursive: true, force: true });
console.log(`${trocados} escudos baixados com transparência, ${LADO}px, webp q${QUALIDADE}`);
