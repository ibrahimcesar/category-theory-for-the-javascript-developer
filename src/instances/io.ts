import { Morphism, morphism } from '../core/morphism';

/**
 * IO Monad - Encapsulating Side Effects
 *
 * The IO monad represents computations that perform side effects.
 * An IO<A> is a "recipe" for producing a value of type A through
 * some effectful computation.
 *
 * Key insight: IO is simply a lazy thunk - a function () => A.
 * The effect is NOT performed until you explicitly run it.
 *
 * Categorically, IO is:
 * - A monad that sequences effectful computations
 * - The way to maintain referential transparency with effects
 * - An endofunctor on the category of types
 *
 * Why use IO?
 * - Makes side effects explicit in the type system
 * - Separates description of effects from their execution
 * - Enables pure functional programming with real-world effects
 * - Allows composition of effectful computations
 *
 * Common uses:
 * - Console I/O (reading/writing)
 * - File system operations
 * - Random number generation
 * - Getting current time
 * - Any operation that depends on or modifies external state
 */
export interface IO<A> {
  /**
   * The lazy computation that produces a value.
   * This is NOT executed until you call run() or unsafeRunSync().
   */
  readonly run: () => A;
}

/**
 * Create an IO from a thunk (lazy computation)
 */
export const io = <A>(thunk: () => A): IO<A> => ({
  run: thunk,
});

/**
 * Lift a pure value into IO (no side effects)
 */
export const pure = <A>(a: A): IO<A> => io(() => a);

/**
 * Alias for pure - more idiomatic in some contexts
 */
export const of = pure;

/**
 * Run the IO and get the result.
 * This is the "end of the world" - where effects actually happen.
 */
export const unsafeRunSync = <A>(ioa: IO<A>): A => ioa.run();

/**
 * IO Functor
 *
 * Map a function over the result of an IO computation.
 * The function is applied LAZILY - only when the IO is run.
 */
export const IOFunctor = {
  URI: 'IO' as const,
  map: <A, B>(ioa: IO<A>, f: (a: A) => B): IO<B> =>
    io(() => f(ioa.run())),
};

/**
 * IO Monad
 *
 * The IO monad allows sequencing of effectful computations.
 *
 * Example mental model:
 * - pure(x) is an IO that, when run, immediately returns x
 * - flatMap(ioa, f) is an IO that, when run:
 *   1. Runs ioa to get value a
 *   2. Applies f(a) to get a new IO
 *   3. Runs that new IO
 */
export const IOMonad = {
  /**
   * Lift a pure value into IO
   */
  pure,

  /**
   * Flatten a nested IO
   * IO<IO<A>> → IO<A>
   */
  join: <A>(ioioa: IO<IO<A>>): IO<A> =>
    io(() => ioioa.run().run()),

  /**
   * Chain IO computations
   * This is the key operation - it sequences effects.
   */
  flatMap: <A, B>(ioa: IO<A>, f: (a: A) => IO<B>): IO<B> =>
    io(() => f(ioa.run()).run()),

  /**
   * Map a function over an IO
   */
  map: <A, B>(ioa: IO<A>, f: (a: A) => B): IO<B> =>
    io(() => f(ioa.run())),
};

/**
 * Create a morphism-aware IO map
 */
export const ioFmap = <A, B>(
  f: Morphism<A, B>
): Morphism<IO<A>, IO<B>> =>
  morphism(
    `IO<${f.source}>`,
    `IO<${f.target}>`,
    (ioa) => IOMonad.map(ioa, f.apply)
  );

/**
 * Applicative instance for IO
 */
export const IOApplicative = {
  pure,

  /**
   * Apply an IO of a function to an IO of a value
   */
  ap: <A, B>(iof: IO<(a: A) => B>, ioa: IO<A>): IO<B> =>
    io(() => iof.run()(ioa.run())),
};

// ============================================================
// Common IO Actions
// ============================================================

/**
 * IO that reads from console (simulated in Node.js context)
 * In a real implementation, you'd use readline or similar
 */
export const getLine: IO<string> = io(() => {
  // In a real implementation:
  // return require('readline-sync').question('');
  // For demonstration, we return a placeholder
  return '<simulated input>';
});

/**
 * IO that writes to console
 */
export const putStrLn = (message: string): IO<void> =>
  io(() => console.log(message));

/**
 * IO that writes without newline
 */
export const putStr = (message: string): IO<void> =>
  io(() => process.stdout?.write?.(message));

/**
 * IO that gets the current time
 */
export const getCurrentTime: IO<Date> = io(() => new Date());

/**
 * IO that gets a random number between 0 and 1
 */
export const random: IO<number> = io(() => Math.random());

/**
 * IO that gets a random integer in range [min, max]
 */
export const randomInt = (min: number, max: number): IO<number> =>
  io(() => Math.floor(Math.random() * (max - min + 1)) + min);

/**
 * IO that delays execution
 */
export const delay = (ms: number): IO<void> =>
  io(() => {
    const start = Date.now();
    while (Date.now() - start < ms) {
      // Busy wait (for sync delay)
    }
  });

// ============================================================
// Utility Functions
// ============================================================

/**
 * Sequence an array of IOs into an IO of array
 */
export const sequence = <A>(ios: IO<A>[]): IO<A[]> =>
  io(() => ios.map((ioa) => ioa.run()));

/**
 * Traverse an array with an IO-returning function
 */
export const traverse = <A, B>(arr: A[], f: (a: A) => IO<B>): IO<B[]> =>
  sequence(arr.map(f));

/**
 * Execute IOs in sequence, discarding intermediate results
 * Returns the result of the last IO
 */
export const sequenceActions = <A>(ios: IO<A>[]): IO<A | undefined> =>
  io(() => {
    let result: A | undefined;
    for (const ioa of ios) {
      result = ioa.run();
    }
    return result;
  });

/**
 * Repeat an IO action n times
 */
export const replicateM = <A>(n: number, ioa: IO<A>): IO<A[]> =>
  sequence(Array(n).fill(ioa));

/**
 * Execute an IO only for its side effects, discarding result
 */
export const void_ = <A>(ioa: IO<A>): IO<void> =>
  io(() => { ioa.run(); });

/**
 * Create an IO that does nothing
 */
export const unit: IO<void> = io(() => { });

/**
 * Conditional IO execution
 */
export const when = (condition: boolean, ioa: IO<void>): IO<void> =>
  condition ? ioa : unit;

/**
 * Conditional IO with else branch
 */
export const ifM = <A>(
  condition: IO<boolean>,
  then_: IO<A>,
  else_: IO<A>
): IO<A> =>
  IOMonad.flatMap(condition, (b) => (b ? then_ : else_));

/**
 * Forever loop an IO action (careful - this doesn't terminate!)
 */
export const forever = <A>(ioa: IO<A>): IO<never> =>
  io(() => {
    while (true) {
      ioa.run();
    }
  });

// ============================================================
// Bracket Pattern (Resource Management)
// ============================================================

/**
 * Bracket: acquire a resource, use it, then release it
 * Ensures cleanup happens even if the use throws
 */
export const bracket = <R, A>(
  acquire: IO<R>,
  release: (r: R) => IO<void>,
  use: (r: R) => IO<A>
): IO<A> =>
  io(() => {
    const resource = acquire.run();
    try {
      return use(resource).run();
    } finally {
      release(resource).run();
    }
  });

// ============================================================
// Example Usage
// ============================================================

/**
 * Example: A simple greeting program
 *
 * ```typescript
 * const greet = (name: string): IO<void> =>
 *   putStrLn(`Hello, ${name}!`);
 *
 * const program = IOMonad.flatMap(
 *   putStrLn('What is your name?'),
 *   () => IOMonad.flatMap(
 *     getLine,
 *     (name) => greet(name)
 *   )
 * );
 *
 * // Nothing happens until:
 * unsafeRunSync(program);
 * ```
 */

/**
 * Example: Random dice roll
 *
 * ```typescript
 * const rollDice: IO<number> = randomInt(1, 6);
 *
 * const rollAndPrint = IOMonad.flatMap(
 *   rollDice,
 *   (n) => putStrLn(`You rolled: ${n}`)
 * );
 *
 * // Roll 5 dice
 * const fiveDice = replicateM(5, rollDice);
 *
 * unsafeRunSync(IOMonad.flatMap(
 *   fiveDice,
 *   (rolls) => putStrLn(`Dice: ${rolls.join(', ')}`)
 * ));
 * ```
 */

/**
 * Example: Timing an operation
 *
 * ```typescript
 * const timed = <A>(label: string, ioa: IO<A>): IO<A> =>
 *   IOMonad.flatMap(getCurrentTime, (start) =>
 *     IOMonad.flatMap(ioa, (result) =>
 *       IOMonad.flatMap(getCurrentTime, (end) =>
 *         IOMonad.flatMap(
 *           putStrLn(`${label} took ${end.getTime() - start.getTime()}ms`),
 *           () => pure(result)
 *         )
 *       )
 *     )
 *   );
 * ```
 */
