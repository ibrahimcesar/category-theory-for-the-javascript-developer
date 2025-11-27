import { Morphism, morphism } from './morphism';

/**
 * Adjunction - A pair of functors with a special relationship
 *
 * An adjunction F ⊣ G (read "F is left adjoint to G") consists of:
 * - F: C → D (the left adjoint)
 * - G: D → C (the right adjoint)
 * - unit η: Id_C → G∘F (natural transformation)
 * - counit ε: F∘G → Id_D (natural transformation)
 *
 * The unit and counit must satisfy the triangle identities:
 * - (ε_F) ∘ (F η) = id_F
 * - (G ε) ∘ (η_G) = id_G
 */
export interface Adjunction<F, G, A, B> {
  /**
   * Left adjoint functor F: C → D
   * Lifts objects from C to D
   */
  leftMap: (a: A) => F;

  /**
   * Right adjoint functor G: D → C
   * Brings objects from D back to C
   */
  rightMap: (fa: F) => G;

  /**
   * Unit η: A → G(F(A))
   * "Embed a value into the round-trip"
   *
   * This is the "return" or "pure" operation when G∘F forms a monad
   */
  unit: (a: A) => G;

  /**
   * Counit ε: F(G(B)) → B
   * "Collapse the round-trip back down"
   *
   * This is what allows "join" in the derived monad
   */
  counit: (fgb: F) => B;
}

/**
 * The canonical adjunction: Free ⊣ Forgetful
 *
 * For arrays (free monoid) and elements:
 * - F (Free): takes an element to a singleton array
 * - G (Forgetful): forgets the array structure (conceptually)
 * - Unit: a → [a]
 * - Counit: [[a]] → [a] (flatten, using the monoid operation)
 */
export const ArrayAdjunction = {
  // F: Element → Array (singleton)
  leftMap: <A>(a: A): A[] => [a],

  // G: Array → Array (identity in this simplified view)
  rightMap: <A>(arr: A[]): A[] => arr,

  // unit: A → Array<A>
  unit: <A>(a: A): A[] => [a],

  // counit: Array<Array<A>> → Array<A> (flatten)
  counit: <A>(arr: A[][]): A[] => arr.flat(),
};

/**
 * Create a morphism representing the unit
 */
export const unitMorphism = <A, G>(
  adj: { unit: (a: A) => G },
  sourceLabel: string
): Morphism<A, G> =>
  morphism(sourceLabel, `G(F(${sourceLabel}))`, adj.unit);

/**
 * Create a morphism representing the counit
 */
export const counitMorphism = <F, B>(
  adj: { counit: (fgb: F) => B },
  targetLabel: string
): Morphism<F, B> =>
  morphism(`F(G(${targetLabel}))`, targetLabel, adj.counit);

/**
 * Verify triangle identity: (ε_F) ∘ (F η) = id_F
 *
 * In words: lift to G∘F, then apply F to get F∘G∘F, then counit back to F.
 * The result should be the same as doing nothing.
 */
export const verifyLeftTriangle = <A>(
  adj: typeof ArrayAdjunction,
  testValue: A
): boolean => {
  // Start with F(a) = [a]
  const fa = adj.leftMap(testValue);

  // Apply unit inside F: F(unit(a)) = [[a]]
  const fUnitA = fa.map((x) => adj.unit(x));

  // Apply counit: [[a]] → [a]
  const result = adj.counit(fUnitA);

  // Should equal original fa = [a]
  return JSON.stringify(result) === JSON.stringify(fa);
};

/**
 * Verify triangle identity: (G ε) ∘ (η_G) = id_G
 *
 * In words: Starting with G(B), apply η to get G(F(G(B))),
 * then apply G(ε) to get back to G(B).
 * The result should be the same as doing nothing.
 *
 * For the Array adjunction (Free ⊣ Forgetful):
 * - G(B) = B (forgetful functor, just the array itself)
 * - η_{G(B)}: G(B) → G(F(G(B))) wraps in singleton: arr → [arr]
 * - ε_B: F(G(B)) → B flattens: [[a]] → [a]
 * - G(ε): applies ε inside G, which for arrays means mapping counit
 *
 * The key insight: η wraps the array in another array,
 * and G(ε) = map(counit) = map(flatten) flattens each element.
 * But since our element is already an array, flatten([arr]) = arr.
 */
export const verifyRightTriangle = <A>(
  adj: typeof ArrayAdjunction,
  testValue: A[]
): boolean => {
  // Start with G(B) = B (the array itself, since G is forgetful)
  const gb = testValue;

  // Apply η_{G(B)}: wrap in singleton array
  // G(B) → G(F(G(B))) which is: A[] → (A[])[]
  const etaGb: A[][] = [gb];

  // Apply G(ε_B): Since G is the identity on arrays and ε is flatten,
  // G(ε) on [gb] means we apply counit to the structure.
  // For the array model, this is simply flattening [gb] back to gb.
  // Conceptually: G(ε)([[a,b,c]]) = [a,b,c]
  const result = adj.counit(etaGb);

  // Should equal original gb
  return JSON.stringify(result) === JSON.stringify(gb);
};
