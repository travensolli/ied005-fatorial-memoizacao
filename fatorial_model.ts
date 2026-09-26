/**
 * @module FatorialModel
 * @description P.2.3 — Cálculo recursivo do fatorial do n-ésimo número,
 * com e sem cache (memoização).
 *
 * O **fatorial** de um número natural n é definido por:
 * - `0! = 1` e `1! = 1` (casos base)
 * - `n! = n × (n-1)!` (recorrência)
 *
 * Implementações:
 * - `factorial(n)` — Calcula n! recursivamente, sem cache:
 *   cada chamada refaz as n multiplicações — O(n) por chamada.
 * - `factorial_c(n)` — Versão com **cache (memoização)**:
 *   armazena cada k! já computado. A primeira chamada é O(n) e as chamadas
 *   repetidas com o mesmo argumento passam a ser O(1).
 *
 * O resultado é do tipo `bigint` porque `number` só representa até 170!
 * (a partir de 171! o resultado vira `Infinity`), e a análise de desempenho
 * pede um n alto.
 */


/**
 * Classe que calcula o fatorial de um número natural recursivamente.
 *
 * @example
 * ```typescript
 * const f = new Factorial();
 * f.factorial(5);    // retorna 120n
 * f.factorial_c(5);  // retorna 120n (e guarda 1!..5! no cache)
 * ```
 */
class Factorial{
    /** Cache para memoização: cache[k] guarda k! já calculado. */
    cache: any;

    /**
     * Cria a calculadora de fatorial com o cache vazio.
     */
    constructor(){
        this.cache = {};
    }

    /**
     * Calcula n! recursivamente.
     * Sem cache — recalcula tudo a cada chamada.
     *
     * Recorrência: `n! = n × (n-1)!`
     * Caso base: `0! = 1! = 1`
     *
     * @param n - Número natural cujo fatorial se deseja.
     * @returns O valor de n!.
     */
    factorial(n:number):bigint{
        if (n == 0 || n == 1)
            return 1n;
        else
            return BigInt(n) * this.factorial(n-1);
    }

    /**
     * Calcula n! com **memoização** (cache).
     *
     * Se n! já foi calculado anteriormente, retorna diretamente do cache.
     * Caso contrário, calcula recursivamente e armazena no cache — inclusive
     * os fatoriais intermediários (k! para k < n) obtidos no caminho.
     *
     * Isso transforma chamadas repetidas de O(n) para O(1).
     *
     * @param n - Número natural cujo fatorial se deseja.
     * @returns O valor de n!.
     */
    factorial_c(n:number):bigint{
        if(this.cache[n] != undefined){
            return this.cache[n]; // cache hit!
        } else {
            if (n == 0 || n == 1){
                this.cache[n] = 1n;
                return 1n;
            }
            else{
                this.cache[n] = BigInt(n) * this.factorial_c(n-1);
                return this.cache[n];
            }
        }
    }
}

export {
    Factorial
}
