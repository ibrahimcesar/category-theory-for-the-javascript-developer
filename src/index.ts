/**
 * Category Theory for the JavaScript Developer
 *
 * An embedded DSL that makes categorical structure explicit and manipulable.
 *
 * @example
 * ```typescript
 * import { morphism, compose, ArrayMonad, OptionMonad, some, none } from 'category-theory-js';
 *
 * // Create explicit morphisms
 * const double = morphism('number', 'number', (x: number) => x * 2);
 * const toString = morphism('number', 'string', (x: number) => `Value: ${x}`);
 *
 * // Compose them (right-to-left, mathematical style)
 * const doubleAndShow = compose(toString, double);
 *
 * console.log(doubleAndShow.apply(21)); // "Value: 42"
 *
 * // Use monadic composition
 * const safeDivide = (a: number, b: number) =>
 *   b === 0 ? none : some(a / b);
 *
 * const result = OptionMonad.flatMap(
 *   OptionMonad.flatMap(some(10), x => safeDivide(x, 2)),
 *   x => safeDivide(x, 5)
 * );
 * // result = some(1)
 * ```
 */

// ============================================================
// Core Abstractions
// ============================================================

// Type exports
export type { Morphism } from './core/morphism';
export type { SimpleFunctor, URIS, Kind, Option } from './core/functor';
export type { NaturalTransformation } from './core/natural';
export type { Adjunction } from './core/adjunction';
export type { Monad } from './core/monad';

// Value exports
export {
  morphism,
  compose,
  identity,
  pipe,
  pipe2,
  pipe3,
  showMorphism,
} from './core/morphism';

export {
  ArrayFunctor,
  OptionFunctor,
  IdentityFunctor,
  arrayFmap,
  optionFmap,
  identityFmap,
  some,
  none,
  isSome,
  isNone,
} from './core/functor';

export {
  head,
  headTransformation,
  last,
  lastTransformation,
  singleton,
  singletonTransformation,
  flatten,
  flattenTransformation,
  optionToArray,
  optionToArrayTransformation,
  composeNatural,
  identityNatural,
  naturalMorphism,
} from './core/natural';

export {
  ArrayAdjunction,
  unitMorphism,
  counitMorphism,
  verifyLeftTriangle,
  verifyRightTriangle,
} from './core/adjunction';

export {
  ArrayMonad,
  OptionMonad,
  PromiseMonad,
  monadMorphisms,
  kleisli,
  flatMapFromJoin,
  joinFromFlatMap,
} from './core/monad';

// Yoneda lemma
export type { Yoneda, Coyoneda, Cont } from './core/yoneda';

export {
  toYoneda,
  fromYoneda,
  yonedaMap,
  YonedaFunctor,
  demonstrateYonedaIsomorphism,
  demonstrateFusion,
  toCoyoneda,
  fromCoyoneda,
  coyonedaMap,
  CoyonedaFunctor,
  cont,
  contMap,
  contFlatMap,
  runCont,
  ContMonad,
  callCC,
  earlyReturnExample,
} from './core/yoneda';

// ============================================================
// Instances (Additional Monads and Structures)
// ============================================================

// Either type exports
export type { Either } from './instances/either';

export {
  left,
  right,
  isLeft,
  isRight,
  EitherFunctor,
  EitherBifunctor,
  EitherMonad,
  EitherApplicative,
  eitherFmap,
  fold,
  getOrElse as eitherGetOrElse,
  getOrElseW,
  swap,
  fromOption,
  toOption,
  tryCatch,
  sequence as eitherSequence,
  traverse as eitherTraverse,
} from './instances/either';

// Reader type exports
export type { Reader } from './instances/reader';

export {
  reader,
  ask,
  asks,
  runReader,
  ReaderFunctor,
  ReaderMonad,
  ReaderApplicative,
  readerFmap,
  local,
  contramap,
  zip as readerZip,
  zipWith as readerZipWith,
  sequence as readerSequence,
  traverse as readerTraverse,
} from './instances/reader';

// State type exports
export type { State } from './instances/state';

export {
  state,
  runState,
  evalState,
  execState,
  get,
  put,
  modify,
  gets,
  StateFunctor,
  StateMonad,
  StateApplicative,
  stateFmap,
  zip as stateZip,
  zipWith as stateZipWith,
  sequence as stateSequence,
  traverse as stateTraverse,
  replicateM as stateReplicateM,
} from './instances/state';

// Writer type exports
export type { Writer, Monoid } from './instances/writer';

export {
  StringMonoid,
  ArrayMonoid,
  NumberSumMonoid,
  NumberProductMonoid,
  writer,
  runWriter,
  execWriter,
  evalWriter,
  tell,
  listen,
  pass,
  censor,
  WriterFunctor,
  createWriterMonad,
  StringWriterMonad,
  createArrayWriterMonad,
  writerFmap,
  createWriterApplicative,
  sequence as writerSequence,
  traverse as writerTraverse,
} from './instances/writer';

// IO type exports
export type { IO } from './instances/io';

export {
  io,
  pure as ioPure,
  of as ioOf,
  unsafeRunSync,
  IOFunctor,
  IOMonad,
  IOApplicative,
  ioFmap,
  getLine,
  putStrLn,
  putStr,
  getCurrentTime,
  random,
  randomInt,
  delay,
  sequence as ioSequence,
  traverse as ioTraverse,
  sequenceActions,
  replicateM as ioReplicateM,
  void_ as ioVoid,
  unit as ioUnit,
  when,
  ifM,
  forever,
  bracket,
} from './instances/io';

// ============================================================
// Laws (Verification Functions)
// ============================================================

export {
  // Functor laws
  verifyFunctorIdentity,
  verifyFunctorComposition,
  checkFunctorLaws,
  verifyFunctorLawsWithMorphisms,
} from './laws/functor-laws';

export {
  // Monad laws
  verifyMonadLeftIdentity,
  verifyMonadRightIdentity,
  verifyMonadAssociativity,
  checkMonadLaws,
  verifyMonadLawsCategorical,
} from './laws/monad-laws';

export {
  // Natural transformation laws
  verifyNaturality,
  checkArrayNaturality,
  verifyVerticalCompositionNaturality,
  checkNaturalTransformationLaws,
} from './laws/natural-laws';

export {
  // Adjunction laws
  verifyLeftTriangleIdentity,
  verifyRightTriangleIdentity,
  checkAdjunctionLaws,
  verifyHomSetIsomorphism,
} from './laws/adjunction-laws';

// ============================================================
// Examples (Runnable Demonstrations)
// ============================================================

export {
  // Option chaining examples
  getUserZipCode,
  getFormattedAddress,
  parseNumber,
  safeDivide,
  safeSqrt,
  compute,
  composedComputation,
  demonstrateFunctorLaws,
  getConfigValue,
  getPort,
  getDatabaseHost,
  firstSome,
  getOrElse as optionGetOrElse,
  getOrElseLazy,
  map2,
  map3,
  validateUser,
  runOptionExamples,
} from './examples/option-chaining';

export {
  // Async composition examples
  getUserFirstPostComments,
  processId,
  safeGetUserPosts,
  parallel,
  sequence as asyncSequence,
  fetchAllUserPosts,
  retry,
  asyncMorphism,
  composeAsync,
  fetchUserPostsMorphism,
  runAsyncExamples,
} from './examples/async-composition';

export {
  // State monad examples
  counterProgram,
  stackProgram,
  gameTurn,
  runStateExamples,
} from './examples/state-monad';
