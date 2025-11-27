/**
 * Morphism - A function with explicit source and target labels
 *
 * In category theory, a morphism (or arrow) is a structure-preserving map
 * between objects. By making the source and target explicit, we can:
 * - Debug and visualize compositions
 * - Verify laws programmatically
 * - Build diagrams automatically
 */
export interface Morphism<A, B> {
  /** Label for the source type (for debugging/visualization) */
  source: string;
  /** Label for the target type (for debugging/visualization) */
  target: string;
  /** The actual function */
  apply: (a: A) => B;
}

/**
 * Create a morphism from a function with labels
 */
export const morphism = <A, B>(
  source: string,
  target: string,
  f: (a: A) => B
): Morphism<A, B> => ({
  source,
  target,
  apply: f,
});

/**
 * Compose two morphisms: g ∘ f
 *
 * Given f: A → B and g: B → C, produces g ∘ f: A → C
 *
 * This satisfies the associativity law:
 * (h ∘ g) ∘ f = h ∘ (g ∘ f)
 */
export const compose = <A, B, C>(
  g: Morphism<B, C>,
  f: Morphism<A, B>
): Morphism<A, C> => ({
  source: f.source,
  target: g.target,
  apply: (a) => g.apply(f.apply(a)),
});

/**
 * Identity morphism for a type
 *
 * For any type A, id_A: A → A such that:
 * - f ∘ id = f (right identity)
 * - id ∘ f = f (left identity)
 */
export const identity = <A>(label: string): Morphism<A, A> => ({
  source: label,
  target: label,
  apply: (a) => a,
});

/**
 * Compose multiple morphisms left-to-right
 * pipe(f, g, h) = h ∘ g ∘ f
 */
export const pipe = <A, B>(
  f: Morphism<A, B>
): Morphism<A, B> => f;

export const pipe2 = <A, B, C>(
  f: Morphism<A, B>,
  g: Morphism<B, C>
): Morphism<A, C> => compose(g, f);

export const pipe3 = <A, B, C, D>(
  f: Morphism<A, B>,
  g: Morphism<B, C>,
  h: Morphism<C, D>
): Morphism<A, D> => compose(h, compose(g, f));

/**
 * Debug helper: show the morphism as a string
 */
export const showMorphism = <A, B>(m: Morphism<A, B>): string =>
  `${m.source} → ${m.target}`;
