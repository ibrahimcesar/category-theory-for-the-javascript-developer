import { Morphism, morphism } from './morphism';

/**
 * Functor - A mapping between categories that preserves structure
 *
 * A functor F consists of:
 * 1. A type constructor F<_> (maps objects to objects)
 * 2. A function fmap that lifts morphisms (maps arrows to arrows)
 *
 * Functors must satisfy two laws:
 * 1. Identity: fmap(id) = id
 * 2. Composition: fmap(g ∘ f) = fmap(g) ∘ fmap(f)
 */
export interface Functor<F extends unknown[]> {
  /** Lift a morphism into the functor context */
  fmap: <A, B>(f: Morphism<A, B>) => Morphism<F[0] extends A ? F : never, F[0] extends B ? F : never>;
}

/**
 * A simpler functor interface for practical use
 * (TypeScript's type system makes higher-kinded types tricky)
 */
export interface SimpleFunctor<URI extends URIS> {
  readonly URI: URI;
  readonly map: <A, B>(fa: Kind<URI, A>, f: (a: A) => B) => Kind<URI, B>;
}

/**
 * Type-level map for "higher-kinded types" in TypeScript
 * This is a common pattern used in fp-ts and similar libraries
 */
export interface URItoKind<A> {
  readonly Array: A[];
  readonly Option: Option<A>;
  readonly Identity: A;
}

export type URIS = keyof URItoKind<unknown>;

export type Kind<URI extends URIS, A> = URItoKind<A>[URI];

/**
 * Option type for demonstration
 */
export type Option<A> = { _tag: 'Some'; value: A } | { _tag: 'None' };

export const some = <A>(a: A): Option<A> => ({ _tag: 'Some', value: a });
export const none: Option<never> = { _tag: 'None' };

export const isSome = <A>(o: Option<A>): o is { _tag: 'Some'; value: A } =>
  o._tag === 'Some';

export const isNone = <A>(o: Option<A>): o is { _tag: 'None' } =>
  o._tag === 'None';

/**
 * Array Functor
 *
 * The Array functor maps:
 * - Types A to Array<A>
 * - Functions f: A → B to functions map(f): Array<A> → Array<B>
 */
export const ArrayFunctor: SimpleFunctor<'Array'> = {
  URI: 'Array',
  map: <A, B>(fa: A[], f: (a: A) => B): B[] => fa.map(f),
};

/**
 * Create a morphism-aware array map
 */
export const arrayFmap = <A, B>(f: Morphism<A, B>): Morphism<A[], B[]> =>
  morphism(
    `Array<${f.source}>`,
    `Array<${f.target}>`,
    (arr) => arr.map(f.apply)
  );

/**
 * Option Functor
 *
 * Maps over the value inside Some, leaves None unchanged
 */
export const OptionFunctor: SimpleFunctor<'Option'> = {
  URI: 'Option',
  map: <A, B>(fa: Option<A>, f: (a: A) => B): Option<B> =>
    isSome(fa) ? some(f(fa.value)) : none,
};

/**
 * Create a morphism-aware option map
 */
export const optionFmap = <A, B>(f: Morphism<A, B>): Morphism<Option<A>, Option<B>> =>
  morphism(
    `Option<${f.source}>`,
    `Option<${f.target}>`,
    (opt) => isSome(opt) ? some(f.apply(opt.value)) : none
  );

/**
 * Identity Functor
 *
 * The trivial functor that maps everything to itself
 */
export const IdentityFunctor: SimpleFunctor<'Identity'> = {
  URI: 'Identity',
  map: <A, B>(fa: A, f: (a: A) => B): B => f(fa),
};

export const identityFmap = <A, B>(f: Morphism<A, B>): Morphism<A, B> =>
  morphism(f.source, f.target, f.apply);
