/**
 * Yoneda Lemma Implementation
 *
 * The Yoneda lemma is one of the most important results in category theory.
 * It states that for any functor F and object A:
 *
 *   Nat(Hom(A, -), F) ≅ F(A)
 *
 * In other words: natural transformations from the hom-functor to F
 * are in one-to-one correspondence with elements of F(A).
 *
 * Practical implications for programming:
 *
 * 1. **CPS is Yoneda**: The type `(A → B) → B` is the Yoneda embedding of A
 *    This explains why continuation-passing style is so powerful!
 *
 * 2. **Free functor mapping**: Yoneda<F, A> gives you fmap for free,
 *    without needing to know F's structure. Maps accumulate as
 *    function composition until you "lower" back to F.
 *
 * 3. **Fusion**: Multiple maps fuse into a single traversal:
 *    yoneda.map(f).map(g).map(h) compiles to yoneda.map(x => h(g(f(x))))
 *
 * The Yoneda type:
 *   Yoneda<F, A> = ∀B. (A → B) → F<B>
 *
 * It's a function that, given any function from A to B,
 * produces an F<B>. The "forall B" is key - it must work
 * for ANY type B the caller chooses.
 */

/**
 * Yoneda functor - wraps F<A> in a way that accumulates maps
 *
 * Instead of storing F<A> directly, we store a function that,
 * given any f: A → B, produces F<B>.
 *
 * This is isomorphic to F<A> (that's the Yoneda lemma!)
 * but allows us to fuse multiple map operations.
 */
export interface Yoneda<F, A> {
  /**
   * Run the Yoneda with a function to extract F<B>
   * This is the "forall B. (A → B) → F<B>" part
   */
  run: <B>(f: (a: A) => B) => F;
}

/**
 * Lift a value F<A> into Yoneda<F, A>
 *
 * This is one direction of the Yoneda isomorphism.
 * Given F<A> and its fmap, we can create Yoneda<F, A>.
 *
 * @param fa - The functor value to lift
 * @param fmap - The functor's map function
 */
export const toYoneda = <F, A>(
  fa: F,
  fmap: <B>(fa: F, f: (a: A) => B) => F
): Yoneda<F, A> => ({
  run: <B>(f: (a: A) => B) => fmap(fa, f),
});

/**
 * Lower Yoneda<F, A> back to F<A>
 *
 * This is the other direction of the Yoneda isomorphism.
 * We simply run the Yoneda with the identity function.
 *
 * @param yoneda - The Yoneda value to lower
 */
export const fromYoneda = <F, A>(yoneda: Yoneda<F, A>): F =>
  yoneda.run((a: A) => a);

/**
 * Map over a Yoneda value - THIS IS FREE!
 *
 * The key insight: we don't need to know anything about F
 * to map over Yoneda<F, A>. We just compose functions!
 *
 * This is why Yoneda enables fusion - multiple maps become
 * a single function composition, executed only when we lower.
 *
 * @param yoneda - The Yoneda value
 * @param f - The function to map
 */
export const yonedaMap = <F, A, B>(
  yoneda: Yoneda<F, A>,
  f: (a: A) => B
): Yoneda<F, B> => ({
  // Instead of running f now, we compose it with whatever
  // function is passed to run later. This is fusion!
  run: <C>(g: (b: B) => C) => yoneda.run((a: A) => g(f(a))),
});

/**
 * Yoneda functor instance
 */
export const YonedaFunctor = {
  map: yonedaMap,
};

/**
 * Demonstrate the Yoneda isomorphism
 *
 * The round-trip toYoneda → fromYoneda should give back
 * the original value (up to structural equality).
 */
export const demonstrateYonedaIsomorphism = <A>(
  value: A[],
): { original: A[]; roundTrip: A[]; isEqual: boolean } => {
  // Create Yoneda directly for arrays
  // TypeScript's type system can't fully express the polymorphism,
  // so we construct it manually
  const yoneda: Yoneda<A[], A> = {
    run: <B>(f: (a: A) => B) => value.map(f) as unknown as A[],
  };

  // Lower back to Array (using identity, which gives us the original)
  const roundTrip = yoneda.run((a: A) => a);

  return {
    original: value,
    roundTrip,
    isEqual: JSON.stringify(value) === JSON.stringify(roundTrip),
  };
};

/**
 * Demonstrate fusion with Yoneda
 *
 * Multiple maps get fused into a single traversal.
 * Without Yoneda: arr.map(f).map(g).map(h) = 3 traversals
 * With Yoneda: single traversal with composed function
 */
export const demonstrateFusion = <A>(
  value: A[],
  f: (a: A) => A,
  g: (a: A) => A,
  h: (a: A) => A
): { withoutFusion: A[]; withFusion: A[]; isEqual: boolean } => {
  // Without Yoneda: 3 separate traversals
  const withoutFusion = value.map(f).map(g).map(h);

  // With Yoneda: maps accumulate as composition
  // Create Yoneda directly for arrays
  const yoneda: Yoneda<A[], A> = {
    run: <B>(fn: (a: A) => B) => value.map(fn) as unknown as A[],
  };

  // Chain the maps - they fuse into function composition
  const mapped = yonedaMap(yonedaMap(yonedaMap(yoneda, f), g), h);

  // Lower back - single traversal with composed (h ∘ g ∘ f)
  const withFusion = fromYoneda(mapped) as A[];

  return {
    withoutFusion,
    withFusion,
    isEqual: JSON.stringify(withoutFusion) === JSON.stringify(withFusion),
  };
};

// ============================================================
// Coyoneda - The Dual
// ============================================================

/**
 * Coyoneda - the dual of Yoneda
 *
 * While Yoneda wraps F<A> and accumulates maps as function composition,
 * Coyoneda stores an F<X> and a function X → A separately.
 *
 * Coyoneda<F, A> = ∃X. (F<X>, X → A)
 *
 * The existential quantifier (∃X) means "there exists some type X"
 * but we don't know (or care) what it is.
 *
 * Key insight: Coyoneda gives you a Functor for FREE!
 * Even if F is not a functor, Coyoneda<F, _> is always a functor.
 * This is incredibly powerful for building DSLs and interpreters.
 */
export interface Coyoneda<F, A> {
  /** The wrapped functor value F<X> for some unknown X */
  value: F;
  /** The accumulated function X → A */
  transform: (x: unknown) => A;
}

/**
 * Lift any F<A> into Coyoneda<F, A>
 *
 * @param fa - Any value (doesn't need to be a functor!)
 */
export const toCoyoneda = <F, A>(fa: F): Coyoneda<F, A> => ({
  value: fa,
  transform: (x: unknown) => x as A, // identity - no transformation yet
});

/**
 * Lower Coyoneda<F, A> back to F<A>
 *
 * This requires F to actually be a functor, because we need
 * to apply the accumulated transformation.
 *
 * @param coyoneda - The Coyoneda value
 * @param fmap - The functor's map function
 */
export const fromCoyoneda = <F, A>(
  coyoneda: Coyoneda<F, A>,
  fmap: <X, Y>(fx: F, f: (x: X) => Y) => F
): F => fmap(coyoneda.value, coyoneda.transform as (x: unknown) => A);

/**
 * Map over Coyoneda - always works, even if F isn't a functor!
 *
 * We just compose with the existing transformation.
 * The actual functor operation is deferred until lowering.
 *
 * @param coyoneda - The Coyoneda value
 * @param f - The function to map
 */
export const coyonedaMap = <F, A, B>(
  coyoneda: Coyoneda<F, A>,
  f: (a: A) => B
): Coyoneda<F, B> => ({
  value: coyoneda.value,
  transform: (x: unknown) => f(coyoneda.transform(x)),
});

/**
 * Coyoneda functor instance (always a functor!)
 */
export const CoyonedaFunctor = {
  map: coyonedaMap,
};

// ============================================================
// Practical Example: CPS as Yoneda
// ============================================================

/**
 * Continuation type - this IS the Yoneda embedding!
 *
 * Cont<A> = ∀R. (A → R) → R
 *
 * A continuation is a computation that, given a "what to do next"
 * function, produces a result. This is exactly Yoneda applied
 * to the Identity functor!
 */
export type Cont<A> = <R>(k: (a: A) => R) => R;

/**
 * Create a continuation from a value
 */
export const cont = <A>(a: A): Cont<A> => <R>(k: (a: A) => R) => k(a);

/**
 * Map over a continuation (free functor!)
 */
export const contMap = <A, B>(ca: Cont<A>, f: (a: A) => B): Cont<B> =>
  <R>(k: (b: B) => R) => ca((a: A) => k(f(a)));

/**
 * FlatMap for continuations (this makes Cont a monad!)
 */
export const contFlatMap = <A, B>(ca: Cont<A>, f: (a: A) => Cont<B>): Cont<B> =>
  <R>(k: (b: B) => R) => ca((a: A) => f(a)(k));

/**
 * Run a continuation with identity to extract the value
 */
export const runCont = <A>(ca: Cont<A>): A => ca((a: A) => a);

/**
 * Continuation monad
 */
export const ContMonad = {
  pure: cont,
  map: contMap,
  flatMap: contFlatMap,
};

// ============================================================
// Example: callCC (call-with-current-continuation)
// ============================================================

/**
 * Call with current continuation
 *
 * This is the famous callCC from Scheme/Haskell.
 * It captures the current continuation and passes it to f.
 * If f calls the continuation, it aborts the rest of f
 * and returns immediately with that value.
 *
 * @param f - A function that receives the current continuation
 */
export const callCC = <A, B>(
  f: (exit: (a: A) => Cont<B>) => Cont<A>
): Cont<A> =>
  <R>(k: (a: A) => R) => f((a: A) => <R2>(_: (b: B) => R2) => k(a) as unknown as R2)(k);

/**
 * Example: Early return using callCC
 */
export const earlyReturnExample = (): number => {
  const computation = callCC<number, never>((exit) =>
    contFlatMap(cont(10), (x) =>
      contFlatMap(cont(x > 5 ? exit(100) : cont(x)), (_early) =>
        // This never runs if x > 5
        cont(x * 2)
      )
    )
  );

  return runCont(computation); // Returns 100 (early exit)
};
