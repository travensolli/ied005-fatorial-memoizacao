/**
 * @module FatorialView
 * @description P.2.3 — Demonstração e benchmark do fatorial recursivo com e sem cache.
 *
 * Este exemplo:
 * 1. Calcula n! com n = 1000 pelas duas versões e confere se os resultados batem.
 * 2. Para cada quantidade de chamadas (1, 10, 100, 1.000, 10.000), mede o tempo
 *    total de chamar repetidamente `factorial(n)` (sem cache) e `factorial_c(n)`
 *    (com cache), sempre com o mesmo argumento n.
 * 3. Mostra a tabela do exercício no console e gera o gráfico em
 *    `grafico_fatorial.html` (abra no navegador).
 *
 * Cada medição usa uma instância nova de `Factorial`, ou seja, o cache começa
 * vazio: a primeira chamada com cache também paga a recursão completa, e só as
 * chamadas repetidas se beneficiam da memoização.
 *
 * n = 1000 é alto, mas fica longe do estouro de pilha (no Node, a recursão
 * estoura por volta de 10.000 chamadas aninhadas).
 *
 * Para executar: `npm start` (ou `npx tsx fatorial_view.ts`).
 */

import * as fs from "fs";
import * as path from "path";
import { Factorial } from "./fatorial_model";
import { Medicao, gerar_grafico_html } from "./fatorial_grafico";

/** Argumento fixo do fatorial em todas as chamadas */
let n = 1000;

/** Quantidades de chamadas repetidas a medir (linhas da tabela) */
let quantidades: number[] = [1, 10, 100, 1000, 10000];

/** Confere o resultado das duas versões */
let f = new Factorial();
let resultado:bigint = f.factorial(n);
let resultado_c:bigint = f.factorial_c(n);

let sep:string = "\n****************\n";
console.log(sep);
console.log(`${n}! tem ${resultado.toString().length} dígitos e começa com ${resultado.toString().slice(0, 20)}...`);
console.log(`Resultados com e sem cache são iguais? ${resultado == resultado_c}`);
console.log(sep);

/**
 * Mede o tempo total (ms) de `vezes` chamadas seguidas ao fatorial de n.
 *
 * Usa `performance.now()` em vez de `Date.now()` porque a versão com cache
 * leva frações de milissegundo, e `Date.now()` só tem resolução de 1 ms.
 *
 * @param vezes - Quantas vezes a função é chamada.
 * @param calcular - Qual versão chamar (com ou sem cache).
 * @returns O tempo decorrido em milissegundos.
 */
function medir(vezes:number, calcular:(f:Factorial) => bigint):number{
    let f = new Factorial(); // instância nova: o cache começa vazio em toda medição
    let instante_inicial:number = performance.now();
    for(let i:number=0; i<vezes; ++i){
        calcular(f);
    }
    let instante_final:number = performance.now();
    return instante_final - instante_inicial;
}

/* Aquecimento: roda as duas versões (inclusive com o cache vazio) antes de medir,
   para que o compilador JIT do V8 já tenha otimizado o código e não distorça
   as primeiras linhas da tabela. */
for(let i:number=0; i<20; ++i){
    medir(10, f => f.factorial(n));
    medir(10, f => f.factorial_c(n));
}

/* Benchmark: tempo total para cada quantidade de chamadas, com n fixo */
console.log(`Avaliando o desempenho para n = ${n}: `);
let medicoes:Medicao[] = [];
for(let vezes of quantidades){
    medicoes.push({
        vezes: vezes,
        sem_cache: medir(vezes, f => f.factorial(n)),   // ⚠️ SEM cache — O(n) a cada chamada
        com_cache: medir(vezes, f => f.factorial_c(n)), // ✅ COM cache — O(1) após a 1ª chamada
    });
}

console.table(medicoes.map(m => ({
    "Nº de chamadas": m.vezes,
    "Recursiva (ms)": Number(m.sem_cache.toFixed(3)),
    "Recursiva com cache (ms)": Number(m.com_cache.toFixed(3)),
})));

/* Gera o gráfico ao lado deste arquivo */
let arquivo:string = path.join(__dirname, "grafico_fatorial.html");
fs.writeFileSync(arquivo, gerar_grafico_html(n, medicoes));
console.log(`Gráfico gerado em: ${arquivo}`);
