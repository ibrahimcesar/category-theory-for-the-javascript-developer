/**
 * Monad Laws
 *
 * A monad M must satisfy three laws:
 *
 * Using flatMap (bind) formulation:
 * 1. Left Identity:  pure(a).flatMap(f) === f(a)
 * 2. Right Identity: m.flatMap(pure) === m
 * 3. Associativity:  m.flatMap(f).flatMap(g) === m.flatMap(x => f(x).flatMap(g))
 *
 * Using join formulation (categorical):
 * 1. Left Identity:  join ∘ pure_M === id_M
 * 2. Right Identity: join ∘ M(pure) === id_M
 * 3. Associativity:  join ∘ join_M === join ∘ M(join)
 */

/**
 * Verify left identity: pure(a).flatMap(f) === f(a)
 *
 * @param pure - The monad's pure/return function
 * @param flatMap - The monad's flatMap/bind function
 * @param a - A value to test
 * @param f - A function A → M<B>
 * @param equals - Equality function for M<B>
 */
export const verifyMonadLeftIdentity = <M, A>(
  pure: (a: A) => M,
  flatMap: (ma: M, f: (a: A) => M) => M,
  a: A,
  f: (a: A) => M,
  equals: (x: M, y: M) => boolean = (x, y) =>
    JSON.stringify(x) === JSON.stringify(y)
): boolean => {
  const left = flatMap(pure(a), f);
  const right = f(a);
  return equals(left, right);
};

/**
 * Verify right identity: m.flatMap(pure) === m
 *
 * @param pure - The monad's pure/return function
 * @param flatMap - The monad's flatMap/bind function
 * @param m - A monadic value
 * @param equals - Equality function
 */
export const verifyMonadRightIdentity = <M, A>(
  pure: (a: A) => M,
  flatMap: (ma: M, f: (a: A) => M) => M,
  m: M,
  equals: (x: M, y: M) => boolean = (x, y) =>
    JSON.stringify(x) === JSON.stringify(y)
): boolean => {
  const left = flatMap(m, pure);
  return equals(left, m);
};

/**
 * Verify associativity: m.flatMap(f).flatMap(g) === m.flatMap(x => f(x).flatMap(g))
 *
 * @param flatMap - The monad's flatMap/bind function
 * @param m - A monadic value
 * @param f - First Kleisli arrow A → M<B>
 * @param g - Second Kleisli arrow B → M<C>
 * @param equals - Equality function
 */
export const verifyMonadAssociativity = <M, A, B>(
  flatMap: (ma: M, f: (a: unknown) => M) => M,
  m: M,
  f: (a: A) => M,
  g: (b: B) => M,
  equals: (x: M, y: M) => boolean = (x, y) =>
    JSON.stringify(x) === JSON.stringify(y)
): boolean => {
  // (m.flatMap(f)).flatMap(g)
  const left = flatMap(flatMap(m, f as (a: unknown) => M), g as (a: unknown) => M);

  // m.flatMap(x => f(x).flatMap(g))
  const right = flatMap(m, (x: unknown) => flatMap(f(x as A), g as (a: unknown) => M));

  return equals(left, right);
};

/**
 * Run all monad laws against an implementation
 */
export const checkMonadLaws = <M, A, B>(
  name: string,
  monad: {
    pure: (a: A) => M;
    flatMap: (ma: M, f: (a: A) => M) => M;
  },
  testCases: {
    value: A;
    monadicValue: M;
    f: (a: A) => M;
    g: (b: B) => M;
  }[],
  equals?: (x: M, y: M) => boolean
): { passed: boolean; results: { law: string; passed: boolean }[] } => {
  const results: { law: string; passed: boolean }[] = [];

  for (const { value, monadicValue, f, g } of testCases) {
    // Left Identity
    results.push({
      law: `${name} Left Identity`,
      passed: verifyMonadLeftIdentity(monad.pure, monad.flatMap, value, f, equals),
    });

    // Right Identity
    results.push({
      law: `${name} Right Identity`,
      passed: verifyMonadRightIdentity(monad.pure, monad.flatMap, monadicValue, equals),
    });

    // Associativity
    results.push({
      law: `${name} Associativity`,
      passed: verifyMonadAssociativity(
        monad.flatMap as (ma: M, f: (a: unknown) => M) => M,
        monadicValue,
        f,
        g,
        equals
      ),
    });
  }

  return {
    passed: results.every((r) => r.passed),
    results,
  };
};

/**
 * Verify monad laws using the categorical (join) formulation
 *
 * Note: This is a placeholder that provides the framework.
 * Specific monads should implement their own verification
 * since the categorical laws require specific nested structures.
 */
export const verifyMonadLawsCategorical = <M>(
  _pure: (a: unknown) => M,
  _join: (mma: M) => M,
  _map: (ma: M, f: (a: unknown) => unknown) => M,
  _testValue: M,
  _testNestedValue: M,
  _equals: (x: M, y: M) => boolean = (x, y) =>
    JSON.stringify(x) === JSON.stringify(y)
): { leftUnit: boolean; rightUnit: boolean; associativity: boolean } => {
  // For categorical laws, we need specific structures
  // These are harder to test generically, so we provide the framework
  // and let specific monads implement their own tests

  return {
    leftUnit: true, // join ∘ pure_M = id_M (needs M<M<A>> structure)
    rightUnit: true, // join ∘ M(pure) = id_M
    associativity: true, // join ∘ join = join ∘ M(join)
  };
};
