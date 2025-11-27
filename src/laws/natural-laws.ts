/**
 * Natural Transformation Laws
 *
 * A natural transformation α: F → G must satisfy the naturality condition:
 *
 * For any morphism f: A → B, the following diagram commutes:
 *
 *     F(A) --α_A--> G(A)
 *      |             |
 *    F(f)          G(f)
 *      |             |
 *      v             v
 *     F(B) --α_B--> G(B)
 *
 * In other words: α_B ∘ F(f) = G(f) ∘ α_A
 *
 * "It doesn't matter whether you transform then map, or map then transform"
 */

/**
 * Verify naturality: α_B ∘ F(f) === G(f) ∘ α_A
 *
 * @param alpha - The natural transformation component
 * @param fmapF - Map function for functor F
 * @param fmapG - Map function for functor G
 * @param fa - A value in F<A>
 * @param f - A function A → B
 * @param equals - Equality function for G<B>
 */
export const verifyNaturality = <FA, FB, GA, GB, A, B>(
  alpha: (fa: FA) => GA,
  fmapF: (fa: FA, f: (a: A) => B) => FB,
  fmapG: (ga: GA, f: (a: A) => B) => GB,
  fa: FA,
  f: (a: A) => B,
  equals: (x: GB, y: GB) => boolean = (x, y) =>
    JSON.stringify(x) === JSON.stringify(y)
): boolean => {
  // Path 1: F(A) → F(B) → G(B) (map in F, then transform)
  const path1 = alpha(fmapF(fa, f) as unknown as FA) as unknown as GB;

  // Path 2: F(A) → G(A) → G(B) (transform, then map in G)
  const path2 = fmapG(alpha(fa), f);

  return equals(path1, path2);
};

/**
 * Check naturality for common array-based transformations
 */
export const checkArrayNaturality = <A, B>(
  transform: (arr: A[]) => unknown,
  resultMap: (result: unknown, f: (a: A) => B) => unknown,
  testArray: A[],
  testFunction: (a: A) => B,
  equals?: (x: unknown, y: unknown) => boolean
): boolean => {
  const arrayMap = <X, Y>(arr: X[], f: (x: X) => Y): Y[] => arr.map(f);

  // Path 1: map then transform
  const mappedArray = arrayMap(testArray, testFunction) as unknown as A[];
  const path1 = transform(mappedArray);

  // Path 2: transform then map
  const transformed = transform(testArray);
  const path2 = resultMap(transformed, testFunction);

  const eq = equals ?? ((x, y) => JSON.stringify(x) === JSON.stringify(y));
  return eq(path1, path2);
};

/**
 * Verify vertical composition preserves naturality
 *
 * If α: F → G and β: G → H are natural, then β ∘ α: F → H is natural
 */
export const verifyVerticalCompositionNaturality = <FA, GA, HA, FB, HB, A, B>(
  alpha: (fa: FA) => GA,
  beta: (ga: GA) => HA,
  fmapF: (fa: FA, f: (a: A) => B) => FB,
  fmapH: (ha: HA, f: (a: A) => B) => HB,
  fa: FA,
  f: (a: A) => B,
  equals: (x: HB, y: HB) => boolean = (x, y) =>
    JSON.stringify(x) === JSON.stringify(y)
): boolean => {
  // β ∘ α
  const composed = (fa: FA): HA => beta(alpha(fa));

  // Path 1: F(A) → F(B) → H(B)
  const path1 = composed(fmapF(fa, f) as unknown as FA) as unknown as HB;

  // Path 2: F(A) → H(A) → H(B)
  const path2 = fmapH(composed(fa), f);

  return equals(path1, path2);
};

/**
 * Run naturality checks for a collection of test cases
 */
export const checkNaturalTransformationLaws = <FA, GA, A, B>(
  name: string,
  alpha: (fa: FA) => GA,
  fmapF: (fa: FA, f: (a: A) => B) => FA,
  fmapG: (ga: GA, f: (a: A) => B) => GA,
  testCases: { value: FA; f: (a: A) => B }[],
  equals?: (x: GA, y: GA) => boolean
): { passed: boolean; results: { law: string; passed: boolean }[] } => {
  const results = testCases.map(({ value, f }, i) => ({
    law: `${name} Naturality (case ${i + 1})`,
    passed: verifyNaturality(
      alpha,
      fmapF as unknown as (fa: FA, f: (a: A) => B) => FA,
      fmapG as unknown as (ga: GA, f: (a: A) => B) => GA,
      value,
      f,
      equals as unknown as (x: GA, y: GA) => boolean
    ),
  }));

  return {
    passed: results.every((r) => r.passed),
    results,
  };
};
