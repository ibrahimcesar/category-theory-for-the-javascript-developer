import { Morphism, morphism } from './morphism';
import { Option, some, none, isSome } from './functor';

/**
 * Natural Transformation - A morphism between functors
 *
 * Given functors F, G: C → D, a natural transformation α: F → G
 * assigns to each object A in C a morphism α_A: F(A) → G(A) in D
 * such that for any morphism f: A → B in C, the following diagram commutes:
 *
 *     F(A) --α_A--> G(A)
 *      |             |
 *    F(f)          G(f)
 *      |             |
 *      v             v
 *     F(B) --α_B--> G(B)
 *
 * This means: α_B ∘ F(f) = G(f) ∘ α_A
 * "It doesn't matter whether you transform then map, or map then transform"
 */
export interface NaturalTransformation<F, G> {
  /** The component at a specific type */
  component: (fa: F) => G;
}

/**
 * head: Array → Option
 *
 * Transforms an array into an option by taking the first element.
 * This is a natural transformation because:
 * head(arr.map(f)) = head(arr).map(f)
 */
export const headTransformation: NaturalTransformation<unknown[], Option<unknown>> = {
  component: (arr: unknown[]): Option<unknown> =>
    arr.length > 0 ? some(arr[0]!) : none,
};

export const head = <A>(arr: A[]): Option<A> =>
  arr.length > 0 ? some(arr[0]!) : none;

/**
 * last: Array → Option
 *
 * Transforms an array into an option by taking the last element.
 */
export const lastTransformation: NaturalTransformation<unknown[], Option<unknown>> = {
  component: (arr: unknown[]): Option<unknown> =>
    arr.length > 0 ? some(arr[arr.length - 1]!) : none,
};

export const last = <A>(arr: A[]): Option<A> =>
  arr.length > 0 ? some(arr[arr.length - 1]!) : none;

/**
 * singleton: Identity → Array
 *
 * Transforms a single value into a one-element array.
 * This is the unit of the list monad viewed as a natural transformation.
 */
export const singletonTransformation: NaturalTransformation<unknown, unknown[]> = {
  component: (a: unknown): unknown[] => [a],
};

export const singleton = <A>(a: A): A[] => [a];

/**
 * flatten: Array<Array<A>> → Array<A>
 *
 * The join of the list monad as a natural transformation.
 */
export const flattenTransformation: NaturalTransformation<unknown[][], unknown[]> = {
  component: (arr: unknown[][]): unknown[] => arr.flat(),
};

export const flatten = <A>(arr: A[][]): A[] => arr.flat();

/**
 * optionToArray: Option → Array
 *
 * Transforms an option into an array (empty or singleton).
 */
export const optionToArrayTransformation: NaturalTransformation<Option<unknown>, unknown[]> = {
  component: (opt: Option<unknown>): unknown[] =>
    isSome(opt) ? [opt.value] : [],
};

export const optionToArray = <A>(opt: Option<A>): A[] =>
  isSome(opt) ? [opt.value] : [];

/**
 * Create a morphism representing a natural transformation component
 */
export const naturalMorphism = <F, G>(
  _name: string,
  transform: (fa: F) => G
): ((typeLabel: string) => Morphism<F, G>) => {
  return (typeLabel: string): Morphism<F, G> =>
    morphism(
      `F<${typeLabel}>`,
      `G<${typeLabel}>`,
      transform
    );
};

/**
 * Vertical composition of natural transformations
 *
 * Given α: F → G and β: G → H, produce β ∘ α: F → H
 */
export const composeNatural = <F, G, H>(
  beta: NaturalTransformation<G, H>,
  alpha: NaturalTransformation<F, G>
): NaturalTransformation<F, H> => ({
  component: (fa: F): H => beta.component(alpha.component(fa)),
});

/**
 * Identity natural transformation: F → F
 */
export const identityNatural = <F>(): NaturalTransformation<F, F> => ({
  component: (fa: F): F => fa,
});
