import { Morphism, compose, identity } from '../core/morphism';

/**
 * Functor Laws
 *
 * A functor F must satisfy two laws:
 *
 * 1. Identity: F(id) = id
 *    Mapping the identity function should give back the same value
 *
 * 2. Composition: F(g ∘ f) = F(g) ∘ F(f)
 *    Mapping a composition should equal composing the mapped functions
 */

/**
 * Verify the identity law: map(id)(fa) === fa
 *
 * @param map - The functor's map function
 * @param fa - A value in the functor context
 * @param equals - Equality function (default: JSON.stringify comparison)
 * @returns true if the identity law holds
 */
export const verifyFunctorIdentity = <F, A>(
  map: (fa: F, f: (a: A) => A) => F,
  fa: F,
  equals: (a: F, b: F) => boolean = (a, b) =>
    JSON.stringify(a) === JSON.stringify(b)
): boolean => {
  const id = (x: A): A => x;
  const result = map(fa, id);
  return equals(result, fa);
};

/**
 * Verify the composition law: map(g ∘ f)(fa) === map(g)(map(f)(fa))
 *
 * @param map - The functor's map function
 * @param fa - A value in the functor context
 * @param f - First function to compose
 * @param g - Second function to compose
 * @param equals - Equality function
 * @returns true if the composition law holds
 */
export const verifyFunctorComposition = <F, A, B, C>(
  map: (fa: F, f: (a: any) => any) => F,
  fa: F,
  f: (a: A) => B,
  g: (b: B) => C,
  equals: (a: F, b: F) => boolean = (a, b) =>
    JSON.stringify(a) === JSON.stringify(b)
): boolean => {
  // map(g ∘ f)
  const composed = (x: A): C => g(f(x));
  const left = map(fa, composed);

  // map(g) ∘ map(f)
  const right = map(map(fa, f), g);

  return equals(left, right);
};

/**
 * Run all functor laws against an implementation
 *
 * @param name - Name of the functor (for error messages)
 * @param map - The functor's map function
 * @param testCases - Array of test values to check
 * @returns Object containing results and any failures
 */
export const checkFunctorLaws = <F, A, B, C>(
  name: string,
  map: (fa: F, f: (a: any) => any) => F,
  testCases: {
    value: F;
    f: (a: A) => B;
    g: (b: B) => C;
  }[],
  equals?: (a: F, b: F) => boolean
): { passed: boolean; results: { law: string; passed: boolean }[] } => {
  const results: { law: string; passed: boolean }[] = [];

  for (const { value, f, g } of testCases) {
    // Check identity law
    const identityPassed = verifyFunctorIdentity(map, value, equals);
    results.push({
      law: `${name} Identity Law`,
      passed: identityPassed,
    });

    // Check composition law
    const compositionPassed = verifyFunctorComposition(map, value, f, g, equals);
    results.push({
      law: `${name} Composition Law`,
      passed: compositionPassed,
    });
  }

  return {
    passed: results.every((r) => r.passed),
    results,
  };
};

/**
 * Verify functor laws using morphism-aware operations
 * This version works with explicit Morphism objects
 */
export const verifyFunctorLawsWithMorphisms = <F, A, B, C>(
  fmap: (m: Morphism<any, any>) => Morphism<F, F>,
  fa: F,
  f: Morphism<A, B>,
  g: Morphism<B, C>,
  equals: (a: F, b: F) => boolean = (a, b) =>
    JSON.stringify(a) === JSON.stringify(b)
): { identity: boolean; composition: boolean } => {
  // Identity law: fmap(id) = id
  const idMorphism = identity<A>(f.source);
  const fmapId = fmap(idMorphism);
  const identityResult = fmapId.apply(fa);
  const identityLaw = equals(identityResult, fa);

  // Composition law: fmap(g ∘ f) = fmap(g) ∘ fmap(f)
  const composed = compose(g, f);
  const fmapComposed = fmap(composed);
  const left = fmapComposed.apply(fa);

  const fmapF = fmap(f);
  const fmapG = fmap(g as Morphism<any, any>);
  const composedMaps = compose(fmapG, fmapF);
  const right = composedMaps.apply(fa);

  const compositionLaw = equals(left, right);

  return { identity: identityLaw, composition: compositionLaw };
};
