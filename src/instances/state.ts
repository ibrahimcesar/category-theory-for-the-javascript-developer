import { Morphism, morphism } from '../core/morphism';

/**
 * State - A computation that carries mutable state
 *
 * State<S, A> is a function S → [A, S] that:
 * - Takes an initial state of type S
 * - Produces a value A and an updated state S
 *
 * Categorically, State is:
 * - A monad that threads state through computations
 * - The composition of Reader and Writer: State = Reader S × Writer S
 * - Part of the adjunction between "indexed" and "coindexed" categories
 *
 * Common uses:
 * - Random number generation (state = seed)
 * - Parsers (state = remaining input)
 * - Game state
 * - Any computation with hidden mutable state
 */
export interface State<S, A> {
  readonly run: (s: S) => [A, S];
}

/**
 * Create a State from a function
 */
export const state = <S, A>(run: (s: S) => [A, S]): State<S, A> => ({ run });

/**
 * Run a State computation with an initial state
 */
export const runState = <S, A>(sa: State<S, A>, initial: S): [A, S] =>
  sa.run(initial);

/**
 * Run and extract just the result value
 */
export const evalState = <S, A>(sa: State<S, A>, initial: S): A =>
  sa.run(initial)[0];

/**
 * Run and extract just the final state
 */
export const execState = <S, A>(sa: State<S, A>, initial: S): S =>
  sa.run(initial)[1];

/**
 * Get the current state
 */
export const get = <S>(): State<S, S> => state((s) => [s, s]);

/**
 * Set a new state
 */
export const put = <S>(s: S): State<S, void> => state((_) => [undefined, s]);

/**
 * Modify the state with a function
 */
export const modify = <S>(f: (s: S) => S): State<S, void> =>
  state((s) => [undefined, f(s)]);

/**
 * Get a value derived from the state
 */
export const gets = <S, A>(f: (s: S) => A): State<S, A> =>
  state((s) => [f(s), s]);

/**
 * State Functor
 *
 * Maps over the result value, leaving state unchanged.
 */
export const StateFunctor = {
  URI: 'State' as const,
  map: <S, A, B>(sa: State<S, A>, f: (a: A) => B): State<S, B> =>
    state((s) => {
      const [a, s1] = sa.run(s);
      return [f(a), s1];
    }),
};

/**
 * State Monad
 *
 * The State monad threads state through a sequence of computations.
 *
 * Intuition:
 * - pure(a) returns a without changing state
 * - flatMap chains stateful computations, threading state through
 * - Each computation sees the state left by the previous one
 */
export const StateMonad = {
  /**
   * Lift a value into State (state unchanged)
   */
  pure: <S, A>(a: A): State<S, A> => state((s) => [a, s]),

  /**
   * Flatten nested State
   *
   * State<S, State<S, A>> → State<S, A>
   * Run the outer state to get an inner state computation,
   * then run that with the updated state.
   */
  join: <S, A>(ssa: State<S, State<S, A>>): State<S, A> =>
    state((s) => {
      const [sa, s1] = ssa.run(s);
      return sa.run(s1);
    }),

  /**
   * Map then flatten (Kleisli composition in State monad)
   */
  flatMap: <S, A, B>(
    sa: State<S, A>,
    f: (a: A) => State<S, B>
  ): State<S, B> =>
    state((s) => {
      const [a, s1] = sa.run(s);
      return f(a).run(s1);
    }),

  /**
   * Functor map
   */
  map: <S, A, B>(sa: State<S, A>, f: (a: A) => B): State<S, B> =>
    state((s) => {
      const [a, s1] = sa.run(s);
      return [f(a), s1];
    }),
};

/**
 * Create a morphism-aware State map
 */
export const stateFmap = <S, A, B>(
  f: Morphism<A, B>
): Morphism<State<S, A>, State<S, B>> =>
  morphism(
    `State<S, ${f.source}>`,
    `State<S, ${f.target}>`,
    (sa) => StateMonad.map(sa, f.apply)
  );

/**
 * Applicative instance for State
 */
export const StateApplicative = {
  pure: StateMonad.pure,

  /**
   * Apply a stateful function to a stateful value
   */
  ap: <S, A, B>(
    sf: State<S, (a: A) => B>,
    sa: State<S, A>
  ): State<S, B> =>
    state((s) => {
      const [f, s1] = sf.run(s);
      const [a, s2] = sa.run(s1);
      return [f(a), s2];
    }),
};

/**
 * Combine two State computations into one that produces a tuple
 */
export const zip = <S, A, B>(
  sa: State<S, A>,
  sb: State<S, B>
): State<S, [A, B]> =>
  state((s) => {
    const [a, s1] = sa.run(s);
    const [b, s2] = sb.run(s1);
    return [[a, b], s2];
  });

/**
 * Combine State computations using a function
 */
export const zipWith = <S, A, B, C>(
  sa: State<S, A>,
  sb: State<S, B>,
  f: (a: A, b: B) => C
): State<S, C> =>
  state((s) => {
    const [a, s1] = sa.run(s);
    const [b, s2] = sb.run(s1);
    return [f(a, b), s2];
  });

/**
 * Sequence an array of State computations
 */
export const sequence = <S, A>(states: State<S, A>[]): State<S, A[]> =>
  state((s) => {
    const results: A[] = [];
    let currentState = s;
    for (const sa of states) {
      const [a, newState] = sa.run(currentState);
      results.push(a);
      currentState = newState;
    }
    return [results, currentState];
  });

/**
 * Traverse an array with a State-returning function
 */
export const traverse = <S, A, B>(
  arr: A[],
  f: (a: A) => State<S, B>
): State<S, B[]> => sequence(arr.map(f));

/**
 * Run a state computation n times, collecting results
 */
export const replicateM = <S, A>(n: number, sa: State<S, A>): State<S, A[]> =>
  sequence(Array(n).fill(sa));

/**
 * Example: Counter
 *
 * ```typescript
 * const increment: State<number, void> = modify(n => n + 1);
 * const decrement: State<number, void> = modify(n => n - 1);
 * const getCount: State<number, number> = get();
 *
 * const program = StateMonad.flatMap(increment, () =>
 *   StateMonad.flatMap(increment, () =>
 *     StateMonad.flatMap(increment, () =>
 *       StateMonad.flatMap(decrement, () =>
 *         getCount
 *       )
 *     )
 *   )
 * );
 *
 * console.log(evalState(program, 0)); // 2
 * ```
 */

/**
 * Example: Stack Operations
 *
 * ```typescript
 * type Stack<A> = A[];
 *
 * const push = <A>(a: A): State<Stack<A>, void> =>
 *   modify(stack => [a, ...stack]);
 *
 * const pop = <A>(): State<Stack<A>, A | undefined> =>
 *   state(([head, ...tail]) => [head, tail]);
 *
 * const peek = <A>(): State<Stack<A>, A | undefined> =>
 *   gets(stack => stack[0]);
 * ```
 */
