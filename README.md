# P.2.3 — Fatorial recursivo: análise de desempenho com e sem cache (memoização)

**Disciplina:** Estrutura de Dados — 2º período, Desenvolvimento de Software Multiplataforma (FATEC)\
**Professor:** Fabrício Galende Marques de Carvalho, DSc\
**Tema:** Algoritmos recursivos e *memory caching* (capítulo 2 das notas de aula)\
**Data da execução de referência:** 28 de setembro de 2026

---

## Resumo

Este trabalho resolve o exercício P.2.3, que pede um programa recursivo para calcular o fatorial de um número e uma análise de desempenho da versão com cache em memória (memoização). Implementou-se em TypeScript a classe `Factorial`, com duas versões recursivas do cálculo de *n*!: uma sem cache e outra que guarda cada resultado intermediário. Com *n* = 1000 fixo, mediu-se o tempo total de *k* chamadas repetidas, com *k* variando de 1 a 10.000. Sem cache, o tempo cresceu linearmente com *k* (≈ 0,16 ms por chamada) e chegou a 1.577 ms. Com cache, o tempo ficou praticamente constante (≈ 0,2 ms), o que dá um ganho de cerca de 6.400× para 10.000 chamadas. A discussão trata também do limite do tipo `number`, do custo real das multiplicações com `BigInt`, da memória consumida pelo cache e do limite da pilha de execução.

**Palavras-chave:** recursão; memoização; fatorial; complexidade de algoritmos; pilha de execução; TypeScript.

---

## Sumário

1. [Introdução](#1-introdução)
2. [Fundamentação teórica](#2-fundamentação-teórica)
3. [Implementação e metodologia](#3-implementação-e-metodologia)
4. [Resultados](#4-resultados)
5. [Discussão](#5-discussão)
6. [Conclusão](#6-conclusão)
7. [Apêndice A — Como executar](#apêndice-a--como-executar)
8. [Referências](#referências)

---

## 1. Introdução

### 1.1 Enunciado

> **P.2.3.** Desenvolva um programa recursivo que calcule o fatorial do n-ésimo número. Faça a análise de desempenho do programa através da criação do cache para chamadas repetidas à função utilizando o mesmo argumento. Considere que a função é um método de uma classe denominada de `Factorial`. Crie um gráfico que mostre a evolução do tempo de execução para repetidas chamadas à mesma função, comparando a versão com e sem cache, aumentando-se o número de vezes que a função é invocada, fixando-se *n* (preferencialmente um valor alto que não gere estouro de pilha).

### 1.2 Objetivos

**Geral:** avaliar experimentalmente o efeito do cache em memória sobre o tempo de execução de uma função recursiva chamada repetidas vezes com o mesmo argumento.

**Específicos:**

- modelar o fatorial como problema recursivo, identificando o caso base e a redução da instância;
- implementar as versões sem cache (`factorial`) e com cache (`factorial_c`) como métodos da classe `Factorial`;
- medir o tempo total de *k* chamadas para *k* ∈ {1, 10, 100, 1.000, 10.000}, com *n* fixo;
- apresentar os resultados em tabela e gráfico e confrontá-los com a análise de complexidade.

---

## 2. Fundamentação teórica

### 2.1 Problema, instância e recursão

Um **problema computacional** é uma pergunta geral ("qual é o fatorial de um número natural?"). Uma **instância** é um caso particular dela ("qual é o fatorial de 5?"). Um problema é **recursivo** quando uma instância contém uma instância menor do mesmo problema (CARVALHO, s.d.). A resolução segue o esquema:

```
Se a instância do problema é "pequena" Então
    Resolva o problema diretamente e retorne a solução      ← caso base
Senão
    Reduza a instância do problema
    Aplique a resolução à instância menor                   ← chamada recursiva
    Combine o resultado para obter a solução da instância original
Fim-se
```

Uma função recursiva tem, portanto, (i) um **caso base**, com solução direta, e (ii) uma **chamada a si mesma** em uma instância reduzida, que precisa convergir para o caso base.

### 2.2 O fatorial como problema recursivo

O fatorial de um número natural *n* é definido pela recorrência:

$$
n! =
\begin{cases}
1, & \text{se } n \le 1 \quad \text{(caso base)}\\
n \cdot (n-1)!, & \text{se } n > 1 \quad \text{(redução e composição)}
\end{cases}
$$

A instância *n* é reduzida para *n* − 1 e a solução é composta multiplicando-se por *n*. Como *n* diminui 1 a cada chamada, o caso base sempre é atingido para qualquer *n* ≥ 0. A correção decorre diretamente de indução matemática: vale para *n* ≤ 1 e, se `factorial(n−1)` retorna (*n*−1)!, então `n × factorial(n−1)` retorna *n*!.

**Figura 1 — Desenvolvimento de `factorial(4)`.**

```
factorial(4)
└─ 4 × factorial(3)
       └─ 3 × factorial(2)
              └─ 2 × factorial(1)      ← caso base: retorna 1
              ← 2 × 1 = 2
       ← 3 × 2 = 6
← 4 × 6 = 24
```

### 2.3 Pilha de execução e complexidade espacial

Cada chamada recursiva cria um **quadro** (*stack frame*) na **pilha de execução**, com seus parâmetros, variáveis locais e endereço de retorno. Os quadros só são liberados quando a chamada retorna. Para calcular *n*!, há *n* quadros empilhados ao mesmo tempo:

**Figura 2 — Pilha de execução no momento em que o caso base é atingido em `factorial(4)`.**

```
topo →  │ factorial(1) │  caso base: retorna 1
        │ factorial(2) │  aguardando 2 × ...
        │ factorial(3) │  aguardando 3 × ...
base →  │ factorial(4) │  aguardando 4 × ...
```

A complexidade espacial auxiliar é, portanto, **Θ(n)**. Se a profundidade ultrapassar a memória reservada para a pilha, ocorre o **estouro de pilha** (*stack overflow*), que no Node.js aparece como `RangeError: Maximum call stack size exceeded`. Por isso o enunciado pede um *n* alto, mas seguro.

### 2.4 Complexidade temporal

Seja *T*(*n*) o custo de `factorial(n)` no modelo de custo uniforme, em que cada multiplicação e cada comparação custam uma constante:

$$
T(n) = T(n-1) + c,\qquad T(1) = c_0 \;\;\Longrightarrow\;\; T(n) = c\,(n-1) + c_0 = \Theta(n)
$$

Para *k* chamadas repetidas com o mesmo *n*:

| Versão | Custo de *k* chamadas | Explicação |
|:--|:--|:--|
| Sem cache | $T_{sem}(k) = k \cdot T(n) = \Theta(k\,n)$ | toda chamada refaz as *n* − 1 multiplicações |
| Com cache | $T_{com}(k) = T(n) + (k-1)\,t_{hit} = \Theta(n + k)$ | só a 1ª chamada percorre a recursão; as demais leem `cache[n]` em O(1) |

Em um gráfico **log-log**, $T_{sem}$ é uma reta de inclinação 1 (dobrar *k* dobra o tempo), enquanto $T_{com}$ fica praticamente horizontal enquanto $(k-1)\,t_{hit} \ll T(n)$.

### 2.5 Cache em memória (memoização)

**Memoização** é o nome dado por Michie (1968) à técnica de fazer uma função "lembrar" os resultados já calculados. Antes de computar, consulta-se uma tabela indexada pelo argumento. Se o valor existir (*cache hit*), ele é devolvido sem nova chamada recursiva. Caso contrário (*cache miss*), calcula-se o valor, guarda-se na tabela e retorna-se. O pseudocódigo das notas de aula (CARVALHO, s.d.) é:

```
Função recursiva(parâmetro, cache): tipo_retorno
    Se cache[parâmetro] ≠ vazio então
        retorne cache[parâmetro]                            ← cache hit
    Senão
        Se a instância do problema é "pequena" Então
            cache[parâmetro] ← solução do caso base
            retorne solução do caso base
        Senão
            solução ← composição com recursiva(parâmetro_reduzido, cache)
            cache[parâmetro] ← solução
            retorne solução
        Fim-se
    Fim-se
Fim-função
```

Em TypeScript, o cache é um objeto usado como dicionário: a **chave** é o argumento e o **valor** é o resultado. A técnica troca **tempo por memória** (*space-time trade-off*).

As notas destacam **quando** o cache é eficaz, e isso é central para interpretar este exercício:

- **Subproblemas sobrepostos** (ex.: Fibonacci, P.2.6): a própria recursão chama várias vezes o mesmo argumento, e o cache reduz o custo já na primeira chamada (de exponencial para linear).
- **Sem sobreposição** (caso do fatorial): cada subproblema *k*! aparece **uma única vez** em uma chamada. O cache só traz vantagem quando a função é **invocada de novo** com o mesmo argumento, ou com argumentos cujas chamadas recursivas já estejam no cache.

Por isso o enunciado mede *chamadas repetidas*: é nesse cenário que a memoização do fatorial faz diferença.

### 2.6 Representação numérica: `number` × `BigInt`

O tipo `number` do JavaScript é um *double* do padrão IEEE 754 (IEEE, 2019), com 53 bits de mantissa. Isso limita o cálculo do fatorial de duas formas:

| Limite | Valor | Consequência para o fatorial |
|:--|:--|:--|
| `Number.MAX_SAFE_INTEGER` | 2⁵³ − 1 ≈ 9,007 × 10¹⁵ | a partir de 19!, nem todo inteiro é representável. O resultado ainda sai exato até **22!**, porque os fatores 2 viram expoente; **23!** é o primeiro valor inexato |
| `Number.MAX_VALUE` | ≈ 1,798 × 10³⁰⁸ | 170! ≈ 7,257 × 10³⁰⁶ é o último finito; **171! = `Infinity`** |

Como o enunciado pede *n* alto, usou-se `BigInt` (ECMA INTERNATIONAL, 2020), que tem precisão arbitrária. O número de dígitos de *n*! pode ser estimado pela **aproximação de Stirling** (GRAHAM; KNUTH; PATASHNIK, 1994):

$$
\log_{10} n! \approx n \log_{10}\frac{n}{e} + \frac{1}{2}\log_{10}(2\pi n)
\quad\Rightarrow\quad
\log_{10} 1000! \approx 2567{,}6
$$

Isso dá **2.568 dígitos**, exatamente o que o programa imprime.

### 2.7 Modelo de custo uniforme × custo por bit

A análise Θ(*n*) da seção 2.4 conta **operações aritméticas**. Com `BigInt`, porém, o custo de uma multiplicação cresce com o tamanho dos operandos. Multiplicar *k*! (com cerca de *k* log *k* bits) por *k* custa O(*k* log *k*), então o custo total em operações de bit é:

$$
\sum_{k=2}^{n} O(k \log k) = O(n^2 \log n)
$$

Para *n* fixo isso não altera o experimento, que varia *k* e não *n*. Mas mostra que "O(*n*)" depende do modelo de custo adotado (CORMEN *et al.*, 2012).

---

## 3. Implementação e metodologia

### 3.1 Organização dos arquivos

O código segue o padrão *model/view* dos exemplos da disciplina (`recursao/serie_recursiva_model.ts` e `serie_recursiva_view.ts`):

| Arquivo | Papel |
|:--|:--|
| [`fatorial_model.ts`](fatorial_model.ts) | Classe `Factorial` com os métodos `factorial(n)` (sem cache) e `factorial_c(n)` (com cache). |
| [`fatorial_view.ts`](fatorial_view.ts) | Programa principal: confere os resultados, executa o *benchmark*, imprime a tabela e grava o gráfico. |
| [`fatorial_grafico.ts`](fatorial_grafico.ts) | Gera a página HTML autocontida (sem bibliotecas) com gráfico, tabela e análise. |
| `grafico_fatorial.html` | Saída gerada a cada execução (abrir no navegador); fica fora do versionamento. |
| [`grafico_fatorial.png`](grafico_fatorial.png) | Imagem do gráfico da execução de referência (Figura 3). |

### 3.2 A classe `Factorial`

As duas versões implementam a recorrência da seção 2.2. A versão com cache segue o pseudocódigo da seção 2.5:

```typescript
factorial(n: number): bigint {
    if (n == 0 || n == 1)
        return 1n;                                  // caso base
    else
        return BigInt(n) * this.factorial(n - 1);   // redução + composição
}

factorial_c(n: number): bigint {
    if (this.cache[n] != undefined) {
        return this.cache[n];                       // cache hit!
    } else {
        if (n == 0 || n == 1) {
            this.cache[n] = 1n;
            return 1n;
        } else {
            this.cache[n] = BigInt(n) * this.factorial_c(n - 1);
            return this.cache[n];
        }
    }
}
```

Um efeito colateral útil: ao calcular `factorial_c(1000)`, o cache guarda **todos** os intermediários 1!, 2!, …, 1000! (1.000 entradas). Depois disso, qualquer `factorial_c(m)` com *m* ≤ 1000 é O(1), e `factorial_c(1001)` custa uma única multiplicação.

### 3.3 Protocolo experimental

| Decisão | Justificativa |
|:--|:--|
| ***n* = 1000 fixo** | Valor alto com margem de segurança: no ambiente de testes a pilha estourou por volta de 11.350 níveis em `factorial` e 9.600 em `factorial_c`. |
| ***k* ∈ {1, 10, 100, 1.000, 10.000}** | Potências de 10, adequadas ao eixo logarítmico. A lista é editável no início da *view*. |
| **Instância nova por medição** | O cache começa vazio em cada linha da tabela, então a 1ª chamada com cache também paga a recursão completa. Sem isso, as linhas seguintes mediriam só leituras do cache. |
| **`performance.now()`** | Resolução abaixo de 1 ms. `Date.now()` (usado no exemplo da disciplina) tem resolução de 1 ms e registraria 0 para a versão com cache. |
| **Aquecimento do JIT** | Antes de medir, as duas versões são executadas 20 × 10 vezes, inclusive com o cache vazio. Sem isso, o compilador JIT do V8 distorcia a 1ª linha: observou-se 4,7 ms com cache contra 0,2 ms sem cache. |
| **Verificação de corretude** | O programa confirma que `factorial(1000) == factorial_c(1000)` antes das medições. |

**Ambiente:** AMD Ryzen 7 2700X (8 núcleos), 32 GB de RAM, Windows 10 Pro (build 19045), Node.js v24.14.0, execução via `tsx`.

### 3.4 Visualização

O gráfico usa **escala logarítmica nos dois eixos**. Como *k* cresce em potências de 10 e os tempos das duas versões diferem em até quatro ordens de grandeza, numa escala linear a curva com cache ficaria colada no zero. A página gerada traz também a tabela com os mesmos valores e mostra os valores de cada ponto ao passar o mouse (ou com as setas do teclado).

---

## 4. Resultados

**Tabela 1 — Tempo total de *k* chamadas a `factorial(1000)` (execução de referência de 28/09/2026).**

| Número de vezes que a função é chamada (*n* = 1000 fixo) | Recursiva (tempo ms) | Recursiva com cache (tempo ms) | Ganho (sem ÷ com) | Tempo médio por chamada sem cache (ms) |
|--:|--:|--:|--:|--:|
| 1 | 0,182 | 0,176 | 1,0× | 0,182 |
| 10 | 1,772 | 0,165 | 10,7× | 0,177 |
| 100 | 14,838 | 0,175 | 84,8× | 0,148 |
| 1.000 | 158,721 | 0,425 | 373,5× | 0,159 |
| 10.000 | 1.577,349 | 0,245 | 6.438,2× | 0,158 |

**Figura 3 — Tempo total × número de chamadas, em escala log-log.**

![Gráfico log-log do tempo total pelo número de chamadas: a versão sem cache cresce em linha reta de 0,18 ms a 1.577 ms, e a versão com cache permanece perto de 0,2 ms](grafico_fatorial.png)

> Os valores variam a cada execução e de máquina para máquina. Rodando `fatorial_view.ts`, o `grafico_fatorial.html` é regenerado com as medições atuais.

---

## 5. Discussão

### 5.1 Versão sem cache: crescimento linear

O tempo médio por chamada ficou estável, entre 0,15 e 0,18 ms (última coluna da Tabela 1), e o tempo total cresceu na mesma proporção que *k*: 10× mais chamadas custaram ≈ 10× mais tempo. No gráfico log-log isso aparece como uma reta de inclinação ≈ 1, como previsto por $T_{sem}(k) = \Theta(k\,n)$. Cada chamada refaz 999 multiplicações de `BigInt` e empilha 1.000 quadros.

### 5.2 Versão com cache: custo praticamente constante

Com uma única chamada, as duas versões **empatam** (0,182 ms contra 0,176 ms). Isso confirma, na prática, o ponto das notas de aula: em uma chamada isolada do fatorial não há subproblemas repetidos, e o cache não tem o que reaproveitar. Da 2ª chamada em diante, cada acesso é uma leitura de `cache[1000]`. Medido à parte, um acerto de cache custou **≈ 3 ns**, dezenas de milhares de vezes menos que uma chamada completa (≈ 0,17 ms). Por isso a curva fica plana: somar 10.000 leituras de poucos nanossegundos quase não altera o custo da primeira chamada.

O ponto *k* = 1.000 (0,425 ms) ficou acima do ponto *k* = 10.000 (0,245 ms). Isso é **ruído de medição**, não um efeito do algoritmo. Nessa escala (frações de milissegundo), coleta de lixo, recompilação pelo JIT e escalonamento do sistema operacional pesam tanto quanto o próprio trabalho medido.

### 5.3 O ganho cresce com *k*, mas é limitado

Dividindo os dois custos da seção 2.4, com $T_1 = T(n)$:

$$
G(k) = \frac{T_{sem}(k)}{T_{com}(k)} = \frac{k\,T_1}{T_1 + (k-1)\,t_{hit}}
\;\;\xrightarrow{\;k\to\infty\;}\;\; \frac{T_1}{t_{hit}}
$$

- Enquanto $(k-1)\,t_{hit} \ll T_1$, vale $G(k) \approx k$. É o que se observa em *k* = 10 (10,7×) e *k* = 100 (84,8×).
- Para *k* muito grande, o ganho satura em $T_1 / t_{hit} \approx 0{,}17\ \text{ms} / 3\ \text{ns}$, da ordem de **10⁴ a 10⁵**. A partir daí, as duas curvas crescem linearmente e a razão entre elas deixa de aumentar.

### 5.4 O custo em memória do cache

A memoização não é gratuita. Depois de `factorial_c(1000)`, o cache guarda 1.000 números que somam **1.177.743 dígitos decimais (≈ 477 KiB)** só de conteúdo numérico, contra 2.568 dígitos (≈ 1 KiB) do resultado final: cerca de 460× mais memória. Em geral, $\sum_{k=1}^{n} \log k! = \Theta(n^2 \log n)$ bits. Esse é o lado "espaço" da troca espaço-tempo. Se só *n*! interessasse, bastaria guardar esse valor. Guardar todos os intermediários só se justifica se outros argumentos também forem consultados.

### 5.5 Limites da pilha

- **Profundidade máxima.** No ambiente de testes, `factorial` estourou por volta de **11.350** níveis e `factorial_c` por volta de **9.600**. A versão com cache suporta menos níveis, o que indica que cada quadro dela ocupa mais espaço na pilha (a função faz mais trabalho por chamada: consulta e escrita no cache). Esses limites variam com a versão do Node.js, o estado do JIT e a opção `--stack-size`.
- **Recursão de cauda não resolve no Node.js.** O ECMAScript 2015 prevê *proper tail calls*, mas o V8 (motor do Node.js e do Chrome) não as implementa; apenas o JavaScriptCore, do Safari, o faz. Reescrever o fatorial com um acumulador, `fat(n, acc)`, continuaria estourando a pilha. A alternativa que usa pilha O(1) é a versão **iterativa** (um laço `for`).
- **O cache permite contornar o limite.** `new Factorial().factorial_c(20000)` falha com `RangeError`. Já chamar `factorial_c(5000)`, `factorial_c(10000)`, `factorial_c(15000)` e `factorial_c(20000)` em sequência funciona (≈ 225 ms), porque cada chamada só desce até encontrar um valor no cache (profundidade ≤ 5.000). É a mesma ideia da **programação dinâmica *bottom-up*** (tabulação): preencher a tabela dos menores para os maiores argumentos, em vez de descer recursivamente a partir do maior, que é a memoização *top-down*.

### 5.6 Limitações do experimento

- Cada linha da tabela é **uma única medição**. Um protocolo mais robusto repetiria cada medição (por exemplo, 30 vezes) e reportaria mediana e dispersão, ou isolaria cada medição em um processo separado.
- Tempos na casa de décimos de milissegundo ficam próximos da variação natural do ambiente (seção 5.2).
- Os valores absolutos dependem do processador, da versão do Node.js e da carga da máquina. **As tendências** (linear × constante) são o resultado reprodutível.

---

## 6. Conclusão

O experimento confirmou a análise teórica. Sem cache, *k* chamadas custam Θ(*k*·*n*) e o tempo cresce linearmente, de 0,18 ms para 1.577 ms entre 1 e 10.000 chamadas. Com cache, só a primeira chamada percorre a recursão, as demais custam O(1), e o tempo total ficou próximo de 0,2 ms em todos os casos: um ganho de ≈ 6.400× para 10.000 chamadas.

Três observações vão além da medição de tempo:

1. No fatorial, a memoização **não acelera uma chamada isolada**, pois não há subproblemas sobrepostos. Ela compensa quando o mesmo argumento, ou um menor, é pedido de novo.
2. O ganho é pago com **memória** (≈ 477 KiB para *n* = 1000) e com uma **pilha um pouco mais profunda por nível**.
3. Um *n* alto exige `BigInt`, porque `number` perde exatidão a partir de 23! e vira `Infinity` em 171!. Com `BigInt`, o custo real por chamada cresce mais rápido que *n*, pois cada multiplicação fica mais cara à medida que os números crescem.

---

## Apêndice A — Como executar

**Pré-requisitos:** Node.js 18 ou superior. O `npm install` instala as dependências de desenvolvimento (`tsx`, `typescript`, `@types/node`).

```bash
npm install       # apenas na primeira vez
npm start         # equivale a npx tsx fatorial_view.ts
```

Para apenas verificar a tipagem: `npm run typecheck`.

Saída esperada no console (os tempos variam):

```
1000! tem 2568 dígitos e começa com 40238726007709377354...
Resultados com e sem cache são iguais? true

Avaliando o desempenho para n = 1000:
┌─────────┬────────────────┬────────────────┬──────────────────────────┐
│ (index) │ Nº de chamadas │ Recursiva (ms) │ Recursiva com cache (ms) │
├─────────┼────────────────┼────────────────┼──────────────────────────┤
│ 0       │ 1              │ 0.182          │ 0.176                    │
│ ...     │ ...            │ ...            │ ...                      │
└─────────┴────────────────┴────────────────┴──────────────────────────┘
Gráfico gerado em: .../grafico_fatorial.html
```

Em seguida, abra `grafico_fatorial.html` no navegador.

**Parâmetros ajustáveis** (início de [`fatorial_view.ts`](fatorial_view.ts)):

- `n`: argumento fixo. Mantenha bem abaixo de ≈ 9.000 para não estourar a pilha.
- `quantidades`: lista de *k*. Cada fator 10 multiplica por 10 o tempo sem cache: *k* = 100.000 leva ≈ 15 s com *n* = 1000.

---

## Referências

CARVALHO, Fabrício Galende Marques de. **Estruturas de dados**: notas de aula. Cap. 2 — Algoritmos recursivos. [S. l.]: FATEC, [s.d.].

CORMEN, Thomas H.; LEISERSON, Charles E.; RIVEST, Ronald L.; STEIN, Clifford. **Algoritmos**: teoria e prática. Tradução da 3. ed. Rio de Janeiro: Elsevier, 2012.

ECMA INTERNATIONAL. **ECMA-262**: ECMAScript 2020 language specification. 11. ed. Genebra: Ecma International, 2020.

GRAHAM, Ronald L.; KNUTH, Donald E.; PATASHNIK, Oren. **Concrete mathematics**: a foundation for computer science. 2. ed. Reading: Addison-Wesley, 1994.

IEEE. **IEEE 754-2019**: IEEE standard for floating-point arithmetic. New York: IEEE, 2019.

MICHIE, Donald. "Memo" functions and machine learning. **Nature**, v. 218, p. 19-22, 1968.

NODE.JS. **Performance measurement APIs** (`perf_hooks`). Disponível em: https://nodejs.org/api/perf_hooks.html. Acesso em: 28 set. 2026.
