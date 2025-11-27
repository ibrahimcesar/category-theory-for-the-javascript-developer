import { Morphism, morphism } from '../core/morphism';

/**
 * Reader - A computation that depends on some environment
 *
 * Reader<R, A> is essentially a function R → A that:
 * - Takes an environment/configuration of type R
 * - Produces a value of type A
 *
 * Categorically, Reader is:
 * - The functor (-) → A from the category of environments to values
 * - A monad that allows threading an environment through computations
 * - The right adjoint to the product functor (× R)
 *
 * Common uses:
 * - Dependency injection
 * - Configuration threading
 * - Implicit parameters
 */
export interface Reader<R, A> {
  readonly run: (r: R) => A;
}

/**
 * Create a Reader from a function
 */
export const reader = <R, A>(run: (r: R) => A): Reader<R, A> => ({ run });

/**
 * A Reader that just returns the environment
 */
export const ask = <R>(): Reader<R, R> => reader((r) => r);

/**
 * A Reader that extracts a value from the environment
 */
export const asks = <R, A>(f: (r: R) => A): Reader<R, A> => reader(f);

/**
 * Run a Reader with a given environment
 */
export const runReader = <R, A>(ra: Reader<R, A>, r: R): A => ra.run(r);

/**
 * Reader Functor
 *
 * Maps over the result of the Reader computation.
 */
export const ReaderFunctor = {
  URI: 'Reader' as const,
  map: <R, A, B>(ra: Reader<R, A>, f: (a: A) => B): Reader<R, B> =>
    reader((r) => f(ra.run(r))),
};

/**
 * Reader Monad
 *
 * The Reader monad threads an environment through a computation.
 *
 * Intuition:
 * - pure(a) ignores the environment and returns a
 * - flatMap chains computations that all depend on the same environment
 * - The environment is passed automatically, no need to thread it manually
 */
export const ReaderMonad = {
  /**
   * Lift a value into Reader (ignores environment)
   */
  pure: <R, A>(a: A): Reader<R, A> => reader((_r) => a),

  /**
   * Flatten nested Reader
   *
   * Reader<R, Reader<R, A>> → Reader<R, A>
   * Given an environment R, run the outer Reader to get an inner Reader,
   * then run that with the same environment.
   */
  join: <R, A>(rra: Reader<R, Reader<R, A>>): Reader<R, A> =>
    reader((r) => rra.run(r).run(r)),

  /**
   * Map then flatten (Kleisli composition in the Reader monad)
   */
  flatMap: <R, A, B>(
    ra: Reader<R, A>,
    f: (a: A) => Reader<R, B>
  ): Reader<R, B> =>
    reader((r) => f(ra.run(r)).run(r)),

  /**
   * Functor map
   */
  map: <R, A, B>(ra: Reader<R, A>, f: (a: A) => B): Reader<R, B> =>
    reader((r) => f(ra.run(r))),
};

/**
 * Create a morphism-aware Reader map
 */
export const readerFmap = <R, A, B>(
  f: Morphism<A, B>
): Morphism<Reader<R, A>, Reader<R, B>> =>
  morphism(
    `Reader<R, ${f.source}>`,
    `Reader<R, ${f.target}>`,
    (ra) => ReaderMonad.map(ra, f.apply)
  );

/**
 * Applicative instance for Reader
 */
export const ReaderApplicative = {
  pure: ReaderMonad.pure,

  /**
   * Apply a Reader of a function to a Reader of a value
   */
  ap: <R, A, B>(
    rf: Reader<R, (a: A) => B>,
    ra: Reader<R, A>
  ): Reader<R, B> =>
    reader((r) => rf.run(r)(ra.run(r))),
};

/**
 * Modify the environment before running a Reader
 */
export const local = <R, A>(
  f: (r: R) => R,
  ra: Reader<R, A>
): Reader<R, A> => reader((r) => ra.run(f(r)));

/**
 * Zoom into a smaller piece of the environment
 *
 * Given a Reader that needs environment S, and a way to extract S from R,
 * produce a Reader that works with environment R.
 */
export const contramap = <R, S, A>(
  ra: Reader<S, A>,
  f: (r: R) => S
): Reader<R, A> => reader((r) => ra.run(f(r)));

/**
 * Combine multiple Readers into one that produces a tuple
 */
export const zip = <R, A, B>(
  ra: Reader<R, A>,
  rb: Reader<R, B>
): Reader<R, [A, B]> => reader((r) => [ra.run(r), rb.run(r)]);

/**
 * Combine multiple Readers using a function
 */
export const zipWith = <R, A, B, C>(
  ra: Reader<R, A>,
  rb: Reader<R, B>,
  f: (a: A, b: B) => C
): Reader<R, C> => reader((r) => f(ra.run(r), rb.run(r)));

/**
 * Sequence an array of Readers
 */
export const sequence = <R, A>(readers: Reader<R, A>[]): Reader<R, A[]> =>
  reader((r) => readers.map((ra) => ra.run(r)));

/**
 * Traverse an array with a Reader-returning function
 */
export const traverse = <R, A, B>(
  arr: A[],
  f: (a: A) => Reader<R, B>
): Reader<R, B[]> => sequence(arr.map(f));

/**
 * Example: Dependency Injection Pattern
 *
 * ```typescript
 * interface Config {
 *   apiUrl: string;
 *   timeout: number;
 * }
 *
 * const getApiUrl = asks<Config, string>(c => c.apiUrl);
 * const getTimeout = asks<Config, number>(c => c.timeout);
 *
 * const makeRequest = ReaderMonad.flatMap(getApiUrl, url =>
 *   ReaderMonad.flatMap(getTimeout, timeout =>
 *     ReaderMonad.pure(`Fetching ${url} with timeout ${timeout}ms`)
 *   )
 * );
 *
 * // Run with actual config
 * const result = runReader(makeRequest, { apiUrl: 'https://api.example.com', timeout: 5000 });
 * ```
 */
