import { Morphism, morphism } from '../core/morphism';
import { Option, isSome } from '../core/functor';

/**
 * Either - A type representing a value of one of two possible types
 *
 * Either<E, A> is:
 * - Left<E>: Contains an error/left value
 * - Right<A>: Contains a success/right value
 *
 * Categorically, Either is:
 * - A bifunctor (functor in both type parameters)
 * - A monad (when the left type is fixed)
 * - The coproduct (sum type) in the category of types
 *
 * Convention: Right is the "success" case, Left is the "error" case
 * (Right is right, Left is wrong)
 */
export type Either<E, A> =
  | { readonly _tag: 'Left'; readonly left: E }
  | { readonly _tag: 'Right'; readonly right: A };

/**
 * Constructors
 */
export const left = <E, A = never>(e: E): Either<E, A> => ({
  _tag: 'Left',
  left: e,
});

export const right = <A, E = never>(a: A): Either<E, A> => ({
  _tag: 'Right',
  right: a,
});

/**
 * Type guards
 */
export const isLeft = <E, A>(ea: Either<E, A>): ea is { readonly _tag: 'Left'; readonly left: E } =>
  ea._tag === 'Left';

export const isRight = <E, A>(ea: Either<E, A>): ea is { readonly _tag: 'Right'; readonly right: A } =>
  ea._tag === 'Right';

/**
 * Either Functor (over the Right value)
 *
 * The functor instance maps over the Right value, leaving Left unchanged.
 * This is the standard "right-biased" functor.
 */
export const EitherFunctor = {
  URI: 'Either' as const,
  map: <E, A, B>(ea: Either<E, A>, f: (a: A) => B): Either<E, B> =>
    isRight(ea) ? right<B, E>(f(ea.right)) : left<E, B>(ea.left),
};

/**
 * Either Bifunctor
 *
 * Maps over both sides simultaneously.
 */
export const EitherBifunctor = {
  bimap: <E, A, F, B>(
    ea: Either<E, A>,
    f: (e: E) => F,
    g: (a: A) => B
  ): Either<F, B> =>
    isLeft(ea) ? left<F, B>(f(ea.left)) : right<B, F>(g(ea.right)),

  mapLeft: <E, A, F>(ea: Either<E, A>, f: (e: E) => F): Either<F, A> =>
    isLeft(ea) ? left<F, A>(f(ea.left)) : right<A, F>(ea.right),
};

/**
 * Either Monad
 *
 * The Either monad captures computations that might fail with an error.
 * Unlike Option which only knows "something failed", Either tells you
 * what went wrong via the Left value.
 *
 * This is also known as:
 * - Result monad (Rust)
 * - Validation (when used for error accumulation)
 * - Error monad (conceptually)
 */
export const EitherMonad = {
  /**
   * Lift a value into Either (as Right)
   */
  pure: <A, E = never>(a: A): Either<E, A> => right(a),

  /**
   * Flatten nested Either
   */
  join: <E, A>(eea: Either<E, Either<E, A>>): Either<E, A> =>
    isRight(eea) ? eea.right : left<E, A>(eea.left),

  /**
   * Map then flatten
   */
  flatMap: <E, A, B>(
    ea: Either<E, A>,
    f: (a: A) => Either<E, B>
  ): Either<E, B> =>
    isRight(ea) ? f(ea.right) : left<E, B>(ea.left),

  /**
   * Functor map
   */
  map: <E, A, B>(ea: Either<E, A>, f: (a: A) => B): Either<E, B> =>
    isRight(ea) ? right<B, E>(f(ea.right)) : left<E, B>(ea.left),
};

/**
 * Create a morphism-aware Either map
 */
export const eitherFmap = <E, A, B>(
  f: Morphism<A, B>
): Morphism<Either<E, A>, Either<E, B>> =>
  morphism(
    `Either<E, ${f.source}>`,
    `Either<E, ${f.target}>`,
    (ea) => EitherMonad.map(ea, f.apply)
  );

/**
 * Applicative instance for Either
 *
 * Allows applying functions wrapped in Either to values wrapped in Either.
 */
export const EitherApplicative = {
  pure: EitherMonad.pure,

  /**
   * Apply a wrapped function to a wrapped value
   */
  ap: <E, A, B>(
    ef: Either<E, (a: A) => B>,
    ea: Either<E, A>
  ): Either<E, B> =>
    isRight(ef) ? EitherMonad.map(ea, ef.right) : left<E, B>(ef.left),
};

/**
 * Utility functions
 */

/**
 * Fold/match an Either to a single value
 */
export const fold = <E, A, B>(
  ea: Either<E, A>,
  onLeft: (e: E) => B,
  onRight: (a: A) => B
): B => (isLeft(ea) ? onLeft(ea.left) : onRight(ea.right));

/**
 * Get the Right value or a default
 */
export const getOrElse = <E, A>(ea: Either<E, A>, defaultValue: A): A =>
  isRight(ea) ? ea.right : defaultValue;

/**
 * Get the Right value or compute a default from the Left
 */
export const getOrElseW = <E, A, B>(
  ea: Either<E, A>,
  onLeft: (e: E) => B
): A | B => (isRight(ea) ? ea.right : onLeft(ea.left));

/**
 * Swap Left and Right
 */
export const swap = <E, A>(ea: Either<E, A>): Either<A, E> =>
  isLeft(ea) ? right<E, A>(ea.left) : left<A, E>(ea.right);

/**
 * Convert Option to Either with a default error
 */
export const fromOption = <E, A>(
  opt: Option<A>,
  onNone: () => E
): Either<E, A> => (isSome(opt) ? right(opt.value) : left(onNone()));

/**
 * Convert Either to Option (discarding Left value)
 */
export const toOption = <E, A>(ea: Either<E, A>): Option<A> =>
  isRight(ea) ? { _tag: 'Some', value: ea.right } : { _tag: 'None' };

/**
 * Try-catch as Either
 */
export const tryCatch = <E, A>(
  f: () => A,
  onError: (error: unknown) => E
): Either<E, A> => {
  try {
    return right(f());
  } catch (e) {
    return left(onError(e));
  }
};

/**
 * Sequence an array of Eithers (fail on first Left)
 */
export const sequence = <E, A>(eithers: Either<E, A>[]): Either<E, A[]> => {
  const results: A[] = [];
  for (const ea of eithers) {
    if (isLeft(ea)) return left<E, A[]>(ea.left);
    results.push(ea.right);
  }
  return right(results);
};

/**
 * Traverse an array with an Either-returning function
 */
export const traverse = <E, A, B>(
  arr: A[],
  f: (a: A) => Either<E, B>
): Either<E, B[]> => sequence(arr.map(f));
