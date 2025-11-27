import { Morphism, morphism } from './morphism';
import { Option, some, none, isSome } from './functor';

/**
 * Monad - The composition G∘F from an adjunction
 *
 * A monad M on a category C consists of:
 * - A functor M: C → C
 * - A natural transformation η: Id → M (unit/return/pure)
 * - A natural transformation μ: M∘M → M (multiplication/join/flatten)
 *
 * These must satisfy the monad laws:
 * 1. Left identity:  μ ∘ (η ∘ M) = id_M
 * 2. Right identity: μ ∘ (M ∘ η) = id_M
 * 3. Associativity:  μ ∘ (μ ∘ M) = μ ∘ (M ∘ μ)
 *
 * Equivalently, using flatMap (bind):
 * 1. pure(a).flatMap(f) = f(a)           (left identity)
 * 2. m.flatMap(pure) = m                 (right identity)
 * 3. m.flatMap(f).flatMap(g) = m.flatMap(x => f(x).flatMap(g))  (associativity)
 */
export interface Monad<M> {
  /** Lift a value into the monad */
  pure: <A>(a: A) => M;

  /** Flatten nested monad */
  join: (mma: M) => M;

  /** Map then flatten (the Kleisli composition) */
  flatMap: <A>(ma: M, f: (a: A) => M) => M;

  /** Functor map */
  map: <A, B>(ma: M, f: (a: A) => B) => M;
}

/**
 * Array Monad
 *
 * The list monad captures non-determinism:
 * - pure: wrap in singleton list
 * - join: flatten nested lists
 * - flatMap: map and flatten (concatMap)
 */
export const ArrayMonad = {
  pure: <A>(a: A): A[] => [a],

  join: <A>(mma: A[][]): A[] => mma.flat(),

  flatMap: <A, B>(ma: A[], f: (a: A) => B[]): B[] => ma.flatMap(f),

  map: <A, B>(ma: A[], f: (a: A) => B): B[] => ma.map(f),
};

/**
 * Option Monad
 *
 * The Option monad captures computations that might fail:
 * - pure: wrap in Some
 * - join: flatten Option<Option<A>> to Option<A>
 * - flatMap: chain computations that might fail
 */
export const OptionMonad = {
  pure: <A>(a: A): Option<A> => some(a),

  join: <A>(mma: Option<Option<A>>): Option<A> =>
    isSome(mma) ? mma.value : none,

  flatMap: <A, B>(ma: Option<A>, f: (a: A) => Option<B>): Option<B> =>
    isSome(ma) ? f(ma.value) : none,

  map: <A, B>(ma: Option<A>, f: (a: A) => B): Option<B> =>
    isSome(ma) ? some(f(ma.value)) : none,
};

/**
 * Promise Monad (conceptual)
 *
 * Promise in JavaScript is *almost* a monad, but with some quirks:
 * - Promise.resolve is pure
 * - Promise.then with identity is join
 * - Promise.then is flatMap
 *
 * The quirk: Promise auto-flattens, so Promise<Promise<A>> = Promise<A>
 * This actually makes it MORE monad-like in practice!
 */
export const PromiseMonad = {
  pure: <A>(a: A): Promise<A> => Promise.resolve(a),

  join: <A>(mma: Promise<Promise<A>>): Promise<A> => mma.then((x) => x),

  flatMap: <A, B>(ma: Promise<A>, f: (a: A) => Promise<B>): Promise<B> =>
    ma.then(f),

  map: <A, B>(ma: Promise<A>, f: (a: A) => B): Promise<B> => ma.then(f),
};

/**
 * Derive a monad from join + map (the categorical definition)
 */
export const flatMapFromJoin = <M, A>(
  monad: { join: (mma: M) => M; map: <X>(ma: M, f: (a: X) => unknown) => M },
  ma: M,
  f: (a: A) => M
): M => {
  // flatMap m f = join (map f m)
  const mapped = monad.map(ma, f as (a: unknown) => M);
  return monad.join(mapped);
};

/**
 * Derive join from flatMap + pure (the Haskell definition)
 */
export const joinFromFlatMap = <M>(
  monad: { flatMap: <X>(ma: M, f: (a: X) => M) => M },
  mma: M
): M => {
  // join mma = flatMap mma id
  return monad.flatMap(mma, (x: M) => x);
};

/**
 * Create morphism-aware monad operations
 */
export const monadMorphisms = {
  /**
   * Unit as a morphism
   */
  pureM: <A, M>(
    monad: { pure: (a: A) => M },
    label: string
  ): Morphism<A, M> =>
    morphism(label, `M<${label}>`, monad.pure),

  /**
   * Join as a morphism
   */
  joinM: <M>(
    monad: { join: (mma: M) => M },
    label: string
  ): Morphism<M, M> =>
    morphism(`M<M<${label}>>`, `M<${label}>`, monad.join as (m: M) => M),
};

/**
 * Kleisli composition: compose monadic functions
 *
 * Given f: A → M<B> and g: B → M<C>, produce f >=> g: A → M<C>
 * This is the "fish operator" in Haskell
 */
export const kleisli = <A, B, M>(
  monad: { flatMap: <X>(ma: M, f: (x: X) => M) => M },
  f: (a: A) => M,
  g: (b: B) => M
): ((a: A) => M) => {
  return (a: A) => monad.flatMap(f(a), g as (x: unknown) => M);
};
