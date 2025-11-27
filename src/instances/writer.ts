import { Morphism, morphism } from '../core/morphism';

/**
 * Writer - A computation that produces a value along with accumulated output
 *
 * Writer<W, A> is a pair (A, W) where:
 * - A is the computed value
 * - W is the accumulated log/output (must form a Monoid)
 *
 * Categorically, Writer is:
 * - A monad that accumulates output using a monoid
 * - The left adjoint to Reader: Writer W ⊣ Reader W
 * - Also known as the "traced" monad
 *
 * Common uses:
 * - Logging
 * - Accumulating errors/warnings
 * - Tracing execution
 * - Building up a result (like a string or list)
 */
export interface Writer<W, A> {
  readonly run: () => [A, W];
}

/**
 * Monoid - A type with an associative binary operation and identity
 *
 * Laws:
 * - Left identity: empty `combine` x === x
 * - Right identity: x `combine` empty === x
 * - Associativity: (x `combine` y) `combine` z === x `combine` (y `combine` z)
 */
export interface Monoid<W> {
  readonly empty: W;
  readonly combine: (a: W, b: W) => W;
}

/**
 * Common monoids
 */
export const StringMonoid: Monoid<string> = {
  empty: '',
  combine: (a, b) => a + b,
};

export const ArrayMonoid = <A>(): Monoid<A[]> => ({
  empty: [],
  combine: (a, b) => [...a, ...b],
});

export const NumberSumMonoid: Monoid<number> = {
  empty: 0,
  combine: (a, b) => a + b,
};

export const NumberProductMonoid: Monoid<number> = {
  empty: 1,
  combine: (a, b) => a * b,
};

/**
 * Create a Writer from a value and log
 */
export const writer = <W, A>(a: A, w: W): Writer<W, A> => ({
  run: () => [a, w],
});

/**
 * Run a Writer to get the value and log
 */
export const runWriter = <W, A>(wa: Writer<W, A>): [A, W] => wa.run();

/**
 * Extract just the value
 */
export const execWriter = <W, A>(wa: Writer<W, A>): A => wa.run()[0];

/**
 * Extract just the log
 */
export const evalWriter = <W, A>(wa: Writer<W, A>): W => wa.run()[1];

/**
 * Add to the log without producing a meaningful value
 */
export const tell = <W>(w: W): Writer<W, void> => writer(undefined, w);

/**
 * Listen to the log alongside the value
 */
export const listen = <W, A>(wa: Writer<W, A>): Writer<W, [A, W]> => {
  const [a, w] = wa.run();
  return writer([a, w], w);
};

/**
 * Modify the log after the computation
 */
export const pass = <W, A>(
  wa: Writer<W, [A, (w: W) => W]>
): Writer<W, A> => {
  const [[a, f], w] = wa.run();
  return writer(a, f(w));
};

/**
 * Transform the log
 */
export const censor = <W, A>(
  f: (w: W) => W,
  wa: Writer<W, A>
): Writer<W, A> => {
  const [a, w] = wa.run();
  return writer(a, f(w));
};

/**
 * Writer Functor
 *
 * Maps over the value, leaving the log unchanged.
 */
export const WriterFunctor = {
  URI: 'Writer' as const,
  map: <W, A, B>(wa: Writer<W, A>, f: (a: A) => B): Writer<W, B> => {
    const [a, w] = wa.run();
    return writer(f(a), w);
  },
};

/**
 * Create a Writer Monad for a specific Monoid
 *
 * The Writer monad accumulates logs using the monoid's combine operation.
 */
export const createWriterMonad = <W>(monoid: Monoid<W>) => ({
  /**
   * Lift a value into Writer (with empty log)
   */
  pure: <A>(a: A): Writer<W, A> => writer(a, monoid.empty),

  /**
   * Flatten nested Writer
   *
   * Writer<W, Writer<W, A>> → Writer<W, A>
   * Combines the logs from both layers.
   */
  join: <A>(wwa: Writer<W, Writer<W, A>>): Writer<W, A> => {
    const [wa, w1] = wwa.run();
    const [a, w2] = wa.run();
    return writer(a, monoid.combine(w1, w2));
  },

  /**
   * Map then flatten
   */
  flatMap: <A, B>(
    wa: Writer<W, A>,
    f: (a: A) => Writer<W, B>
  ): Writer<W, B> => {
    const [a, w1] = wa.run();
    const [b, w2] = f(a).run();
    return writer(b, monoid.combine(w1, w2));
  },

  /**
   * Functor map
   */
  map: <A, B>(wa: Writer<W, A>, f: (a: A) => B): Writer<W, B> => {
    const [a, w] = wa.run();
    return writer(f(a), w);
  },

  /**
   * Append to the log
   */
  tell: (w: W): Writer<W, void> => tell(w),

  /**
   * The underlying monoid
   */
  monoid,
});

/**
 * Pre-built Writer monads for common types
 */
export const StringWriterMonad = createWriterMonad(StringMonoid);

export const createArrayWriterMonad = <A>() =>
  createWriterMonad(ArrayMonoid<A>());

/**
 * Create a morphism-aware Writer map
 */
export const writerFmap = <W, A, B>(
  f: Morphism<A, B>
): Morphism<Writer<W, A>, Writer<W, B>> =>
  morphism(
    `Writer<W, ${f.source}>`,
    `Writer<W, ${f.target}>`,
    (wa) => WriterFunctor.map(wa, f.apply)
  );

/**
 * Applicative instance (requires monoid)
 */
export const createWriterApplicative = <W>(monoid: Monoid<W>) => ({
  pure: <A>(a: A): Writer<W, A> => writer(a, monoid.empty),

  ap: <A, B>(
    wf: Writer<W, (a: A) => B>,
    wa: Writer<W, A>
  ): Writer<W, B> => {
    const [f, w1] = wf.run();
    const [a, w2] = wa.run();
    return writer(f(a), monoid.combine(w1, w2));
  },
});

/**
 * Sequence Writers, combining their logs
 */
export const sequence = <W>(monoid: Monoid<W>) =>
  <A>(writers: Writer<W, A>[]): Writer<W, A[]> => {
    const results: A[] = [];
    let combinedLog = monoid.empty;

    for (const wa of writers) {
      const [a, w] = wa.run();
      results.push(a);
      combinedLog = monoid.combine(combinedLog, w);
    }

    return writer(results, combinedLog);
  };

/**
 * Traverse with a Writer-returning function
 */
export const traverse = <W>(monoid: Monoid<W>) =>
  <A, B>(arr: A[], f: (a: A) => Writer<W, B>): Writer<W, B[]> =>
    sequence(monoid)(arr.map(f));

/**
 * Example: Logging
 *
 * ```typescript
 * const logMonad = createArrayWriterMonad<string>();
 *
 * const computation = logMonad.flatMap(
 *   logMonad.flatMap(
 *     logMonad.tell(['Starting computation']),
 *     () => logMonad.flatMap(
 *       logMonad.pure(42),
 *       (x) => logMonad.flatMap(
 *         logMonad.tell([`Got value: ${x}`]),
 *         () => logMonad.pure(x * 2)
 *       )
 *     )
 *   ),
 *   (result) => logMonad.flatMap(
 *     logMonad.tell([`Final result: ${result}`]),
 *     () => logMonad.pure(result)
 *   )
 * );
 *
 * console.log(runWriter(computation));
 * // [84, ['Starting computation', 'Got value: 42', 'Final result: 84']]
 * ```
 */

/**
 * Example: Accumulating Costs
 *
 * ```typescript
 * const costMonad = createWriterMonad(NumberSumMonoid);
 *
 * const operation1 = costMonad.flatMap(
 *   costMonad.tell(10),
 *   () => costMonad.pure('result1')
 * );
 *
 * const operation2 = costMonad.flatMap(
 *   costMonad.tell(25),
 *   () => costMonad.pure('result2')
 * );
 *
 * const combined = costMonad.flatMap(operation1, (r1) =>
 *   costMonad.flatMap(operation2, (r2) =>
 *     costMonad.pure(`${r1} and ${r2}`)
 *   )
 * );
 *
 * console.log(runWriter(combined));
 * // ['result1 and result2', 35]
 * ```
 */
