/**
 * @module FatorialGrafico
 * @description Gera uma página HTML autocontida (sem bibliotecas) com o gráfico
 * de linhas e a tabela do benchmark do fatorial: tempo total × número de
 * chamadas, comparando a versão recursiva com e sem cache.
 *
 * Os dois eixos usam escala logarítmica: o número de chamadas cresce em
 * potências de 10 e os tempos das duas versões diferem em várias ordens
 * de grandeza — numa escala linear a curva com cache ficaria colada no zero.
 */


/** Uma linha da tabela do exercício. */
interface Medicao {
    /** Número de vezes que a função é chamada (com n fixo). */
    vezes: number;
    /** Tempo total, em ms, da versão recursiva sem cache. */
    sem_cache: number;
    /** Tempo total, em ms, da versão recursiva com cache. */
    com_cache: number;
}

/** As duas séries do gráfico, na ordem das cores (azul, laranja). */
const SERIES = [
    { chave: "sem_cache", classe: "s1", nome: "Recursiva (sem cache)", curto: "Sem cache" },
    { chave: "com_cache", classe: "s2", nome: "Recursiva com cache", curto: "Com cache" },
] as const;

/** Dimensões do SVG (unidades do viewBox) e margens da área de plotagem. */
const LARGURA = 760;
const ALTURA = 420;
const MARGEM = { topo: 36, direita: 150, base: 64, esquerda: 64 };

/** log(0) não existe: tempos nulos são desenhados no piso de 0,0001 ms. */
function positivo(v: number): number {
    return Math.max(v, 1e-4);
}

/**
 * Cria uma escala logarítmica que leva [min, max] em [inicio, fim] (pixels).
 */
function escala_log(min: number, max: number, inicio: number, fim: number): (v: number) => number {
    let a = Math.log10(min);
    let b = Math.log10(max);
    if (b == a) b = a + 1; // evita divisão por zero quando só há um valor
    return (v: number) => inicio + (Math.log10(v) - a) / (b - a) * (fim - inicio);
}

function fmt_int(v: number): string {
    return v.toLocaleString("pt-BR");
}

function fmt_ms(v: number): string {
    return v.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

function fmt_ganho(v: number): string {
    return (v < 10 ? v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : fmt_int(Math.round(v))) + "×";
}

/**
 * Monta a página HTML com o gráfico e a tabela.
 *
 * @param n - Argumento fixo passado ao fatorial em todas as chamadas.
 * @param medicoes - Uma medição por quantidade de chamadas, em ordem crescente.
 * @returns O conteúdo HTML, pronto para ser gravado em arquivo.
 */
function gerar_grafico_html(n: number, medicoes: Medicao[]): string {
    const esq = MARGEM.esquerda;
    const dir = LARGURA - MARGEM.direita;
    const topo = MARGEM.topo;
    const base = ALTURA - MARGEM.base;

    /* Eixo x: número de chamadas (recuado 16px para os pontos não colarem nos eixos) */
    const vezes = medicoes.map(m => m.vezes);
    const x = escala_log(Math.min(...vezes), Math.max(...vezes), esq + 16, dir - 16);

    /* Eixo y: tempo, entre as potências de 10 que envolvem todos os valores */
    const tempos = medicoes.flatMap(m => [positivo(m.sem_cache), positivo(m.com_cache)]);
    const p_min = Math.floor(Math.log10(Math.min(...tempos)));
    const p_max = Math.ceil(Math.log10(Math.max(...tempos)));
    const y = escala_log(10 ** p_min, 10 ** p_max, base, topo);

    let svg = `<rect width="${LARGURA}" height="${ALTURA}" fill="transparent"/>`;

    /* Grade horizontal e rótulos do eixo y (uma linha por potência de 10) */
    for (let p = p_min; p <= p_max; ++p) {
        const v = 10 ** p;
        const py = y(v).toFixed(1);
        svg += `<line class="grade" x1="${esq}" x2="${dir}" y1="${py}" y2="${py}"/>`;
        svg += `<text class="eixo" x="${esq - 10}" y="${py}" dy="0.32em" text-anchor="end">${v.toLocaleString("pt-BR", { maximumFractionDigits: 6 })}</text>`;
    }
    svg += `<text class="eixo" x="0" y="${topo - 18}">Tempo total (ms)</text>`;

    /* Linha de base e rótulos do eixo x (um por quantidade medida) */
    svg += `<line class="base" x1="${esq}" x2="${dir}" y1="${base}" y2="${base}"/>`;
    for (const m of medicoes) {
        svg += `<text class="eixo" x="${x(m.vezes).toFixed(1)}" y="${base + 22}" text-anchor="middle">${fmt_int(m.vezes)}</text>`;
    }
    svg += `<text class="eixo" x="${(esq + dir) / 2}" y="${base + 50}" text-anchor="middle">Número de vezes que a função é chamada (n = ${fmt_int(n)} fixo)</text>`;

    /* Mira vertical (posicionada pelo script ao passar o mouse) */
    svg += `<line id="mira" class="mira" x1="0" x2="0" y1="${topo}" y2="${base}"/>`;

    /* Linhas e pontos de cada série */
    for (const s of SERIES) {
        const d = medicoes.map((m, i) => `${i == 0 ? "M" : "L"}${x(m.vezes).toFixed(1)},${y(positivo(m[s.chave])).toFixed(1)}`).join(" ");
        svg += `<path class="linha ${s.classe}" d="${d}"/>`;
    }
    for (const s of SERIES) {
        medicoes.forEach((m, i) => {
            svg += `<circle class="ponto ${s.classe}" data-i="${i}" cx="${x(m.vezes).toFixed(1)}" cy="${y(positivo(m[s.chave])).toFixed(1)}" r="4"/>`;
        });
    }

    /* Rótulos diretos no fim de cada linha — só quando não se sobrepõem;
       caso contrário a legenda e a tabela já identificam as séries. */
    const ultimo = medicoes[medicoes.length - 1];
    const ys_fim = SERIES.map(s => y(positivo(ultimo[s.chave])));
    if (Math.abs(ys_fim[0] - ys_fim[1]) >= 34) {
        SERIES.forEach((s, k) => {
            const lx = x(ultimo.vezes) + 12;
            svg += `<text class="rotulo-nome" x="${lx.toFixed(1)}" y="${(ys_fim[k] - 4).toFixed(1)}">${s.curto}</text>`;
            svg += `<text class="rotulo-valor" x="${lx.toFixed(1)}" y="${(ys_fim[k] + 12).toFixed(1)}">${fmt_ms(ultimo[s.chave])} ms</text>`;
        });
    }

    /* Tabela (o mesmo conteúdo do gráfico, acessível sem passar o mouse) */
    const linhas_tabela = medicoes.map(m => `
            <tr>
              <td>${fmt_int(m.vezes)}</td>
              <td>${fmt_ms(m.sem_cache)}</td>
              <td>${fmt_ms(m.com_cache)}</td>
              <td>${fmt_ganho(m.sem_cache / positivo(m.com_cache))}</td>
            </tr>`).join("");

    /* Leitura do resultado para a maior quantidade de chamadas */
    const ganho = ultimo.sem_cache / positivo(ultimo.com_cache);
    const leitura = ganho >= 1.5
        ? `Com ${fmt_int(ultimo.vezes)} chamadas, a versão com cache levou ${fmt_ms(ultimo.com_cache)} ms contra ${fmt_ms(ultimo.sem_cache)} ms sem cache — cerca de ${fmt_ganho(ganho)} mais rápida.`
        : `Com ${fmt_int(ultimo.vezes)} chamada(s) os tempos são equivalentes: o cache só compensa quando o mesmo argumento se repete.`;

    /* Dados para o tooltip (posições já calculadas e valores já formatados) */
    const dados = {
        largura: LARGURA,
        topo: topo,
        nomes: SERIES.map(s => s.nome),
        pontos: medicoes.map(m => ({
            x: Number(x(m.vezes).toFixed(1)),
            titulo: `${fmt_int(m.vezes)} ${m.vezes == 1 ? "chamada" : "chamadas"}`,
            valores: SERIES.map(s => `${fmt_ms(m[s.chave])} ms`),
        })),
    };

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P.2.3 — Fatorial recursivo com e sem cache</title>
<style>
  :root {
    color-scheme: light;
    --page: #f9f9f7;
    --surface-1: #fcfcfb;
    --text-primary: #0b0b0b;
    --text-secondary: #52514e;
    --muted: #898781;
    --grid: #e1e0d9;
    --axis: #c3c2b7;
    --border: rgba(11, 11, 11, 0.10);
    --series-1: #2a78d6;
    --series-2: #eb6834;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      color-scheme: dark;
      --page: #0d0d0d;
      --surface-1: #1a1a19;
      --text-primary: #ffffff;
      --text-secondary: #c3c2b7;
      --muted: #898781;
      --grid: #2c2c2a;
      --axis: #383835;
      --border: rgba(255, 255, 255, 0.10);
      --series-1: #3987e5;
      --series-2: #d95926;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 32px 16px;
    background: var(--page);
    color: var(--text-primary);
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  .cartao {
    max-width: 860px;
    margin: 0 auto;
    padding: 24px;
    background: var(--surface-1);
    border: 1px solid var(--border);
    border-radius: 12px;
  }
  h1 { margin: 0 0 4px; font-size: 18px; font-weight: 600; }
  h2 { margin: 32px 0 8px; font-size: 15px; font-weight: 600; }
  .subtitulo { margin: 0 0 16px; font-size: 13px; color: var(--text-secondary); line-height: 1.5; }
  .legenda { display: flex; gap: 20px; margin: 0 0 8px; padding: 0; list-style: none; font-size: 13px; color: var(--text-secondary); }
  .legenda li { display: flex; align-items: center; gap: 8px; }
  .chave { display: inline-block; width: 16px; height: 2px; border-radius: 1px; }
  .chave.s1 { background: var(--series-1); }
  .chave.s2 { background: var(--series-2); }

  #caixa-grafico { position: relative; }
  #grafico { display: block; width: 100%; height: auto; }
  #grafico:focus-visible { outline: 2px solid var(--text-secondary); outline-offset: 4px; border-radius: 4px; }
  .grade { stroke: var(--grid); stroke-width: 1; }
  .base { stroke: var(--axis); stroke-width: 1; }
  .eixo { fill: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; }
  .mira { stroke: var(--axis); stroke-width: 1; visibility: hidden; }
  .linha { fill: none; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
  .linha.s1 { stroke: var(--series-1); }
  .linha.s2 { stroke: var(--series-2); }
  .ponto { stroke: var(--surface-1); stroke-width: 2; }
  .ponto.s1 { fill: var(--series-1); }
  .ponto.s2 { fill: var(--series-2); }
  .ponto.ativo { r: 6; }
  .rotulo-nome { fill: var(--text-secondary); font-size: 12px; }
  .rotulo-valor { fill: var(--text-primary); font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }

  .dica {
    position: absolute;
    display: grid;
    gap: 4px;
    padding: 8px 10px;
    background: var(--surface-1);
    border: 1px solid var(--border);
    border-radius: 8px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
    font-size: 12px;
    white-space: nowrap;
    pointer-events: none;
  }
  .dica[hidden] { display: none; }
  .dica-titulo { color: var(--text-secondary); margin-bottom: 2px; }
  .dica-linha { display: flex; align-items: center; gap: 8px; }
  .dica-linha strong { font-weight: 600; font-variant-numeric: tabular-nums; }
  .dica-nome { color: var(--text-secondary); }

  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { padding: 8px 12px; text-align: right; border-bottom: 1px solid var(--grid); }
  th { font-weight: 600; color: var(--text-secondary); vertical-align: bottom; }
  td { font-variant-numeric: tabular-nums; }
  th:first-child, td:first-child { text-align: left; }
  .leitura { font-size: 13px; line-height: 1.6; color: var(--text-secondary); }
  .leitura strong { color: var(--text-primary); font-weight: 600; }
  .rodape { margin: 24px 0 0; font-size: 12px; color: var(--muted); }
</style>
</head>
<body>
<main class="cartao">
  <h1>Fatorial recursivo de n = ${fmt_int(n)}: com e sem cache</h1>
  <p class="subtitulo">Tempo total para chamar a função repetidas vezes com o mesmo argumento.
    Eixos em escala logarítmica; cada medição começa com o cache vazio.</p>

  <ul class="legenda">
    <li><span class="chave s1"></span>${SERIES[0].nome}</li>
    <li><span class="chave s2"></span>${SERIES[1].nome}</li>
  </ul>

  <div id="caixa-grafico">
    <svg id="grafico" viewBox="0 0 ${LARGURA} ${ALTURA}" tabindex="0" role="img"
         aria-label="Gráfico de linhas: tempo total em ms pelo número de chamadas, versões com e sem cache. Use as setas para percorrer os pontos; os valores estão na tabela abaixo.">
      ${svg}
    </svg>
    <div id="dica" class="dica" hidden></div>
  </div>

  <h2>Tabela</h2>
  <table>
    <thead>
      <tr>
        <th>Número de vezes que a função é chamada, para n fixo</th>
        <th>Recursiva (tempo ms)</th>
        <th>Recursiva com cache (tempo ms)</th>
        <th>Ganho do cache</th>
      </tr>
    </thead>
    <tbody>${linhas_tabela}
    </tbody>
  </table>

  <h2>Análise</h2>
  <p class="leitura"><strong>${leitura}</strong></p>
  <p class="leitura">Sem cache, cada chamada refaz as ${fmt_int(n)} multiplicações da recursão — O(n) por chamada —,
    então o tempo total cresce na mesma proporção que o número de chamadas (reta inclinada no gráfico log-log).
    Com cache, só a primeira chamada percorre a recursão; as seguintes apenas leem <code>cache[${n}]</code> — O(1) —,
    por isso a curva fica quase plana e o ganho aumenta junto com o número de chamadas.</p>

  <p class="rodape">Medido em ${new Date().toLocaleString("pt-BR")} · Node ${process.version} · os tempos variam a cada execução e de máquina para máquina.</p>
</main>

<script type="application/json" id="dados">${JSON.stringify(dados).replace(/</g, "\\u003c")}</script>
<script>
(() => {
  const dados = JSON.parse(document.getElementById("dados").textContent);
  const svg = document.getElementById("grafico");
  const mira = document.getElementById("mira");
  const dica = document.getElementById("dica");
  const caixa = document.getElementById("caixa-grafico");
  let atual = -1;

  function mostrar(i) {
    atual = i;
    const p = dados.pontos[i];
    mira.setAttribute("x1", p.x);
    mira.setAttribute("x2", p.x);
    mira.style.visibility = "visible";
    svg.querySelectorAll(".ponto").forEach(c => c.classList.toggle("ativo", Number(c.dataset.i) === i));

    dica.replaceChildren();
    const titulo = document.createElement("div");
    titulo.className = "dica-titulo";
    titulo.textContent = p.titulo;
    dica.append(titulo);
    p.valores.forEach((valor, s) => {
      const linha = document.createElement("div");
      linha.className = "dica-linha";
      const chave = document.createElement("span");
      chave.className = "chave s" + (s + 1);
      const forte = document.createElement("strong");
      forte.textContent = valor;
      const nome = document.createElement("span");
      nome.className = "dica-nome";
      nome.textContent = dados.nomes[s];
      linha.append(chave, forte, nome);
      dica.append(linha);
    });
    dica.hidden = false;

    const escala = svg.getBoundingClientRect().width / dados.largura;
    let esquerda = p.x * escala + 12;
    if (esquerda + dica.offsetWidth > caixa.clientWidth) esquerda = p.x * escala - 12 - dica.offsetWidth;
    dica.style.left = esquerda + "px";
    dica.style.top = dados.topo * escala + "px";
  }

  function esconder() {
    atual = -1;
    mira.style.visibility = "hidden";
    dica.hidden = true;
    svg.querySelectorAll(".ponto.ativo").forEach(c => c.classList.remove("ativo"));
  }

  svg.addEventListener("pointermove", e => {
    const r = svg.getBoundingClientRect();
    const xv = (e.clientX - r.left) * dados.largura / r.width;
    let perto = 0;
    dados.pontos.forEach((p, i) => {
      if (Math.abs(p.x - xv) < Math.abs(dados.pontos[perto].x - xv)) perto = i;
    });
    mostrar(perto);
  });
  svg.addEventListener("pointerleave", esconder);
  svg.addEventListener("focus", () => mostrar(atual < 0 ? dados.pontos.length - 1 : atual));
  svg.addEventListener("blur", esconder);
  svg.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") mostrar(Math.min(atual + 1, dados.pontos.length - 1));
    else if (e.key === "ArrowLeft") mostrar(Math.max(atual - 1, 0));
    else if (e.key === "Escape") esconder();
    else return;
    e.preventDefault();
  });
})();
</script>
</body>
</html>
`;
}

export type {
    Medicao
}

export {
    gerar_grafico_html
}
