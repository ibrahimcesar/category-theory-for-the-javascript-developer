/**
 * Category Theory Instances
 *
 * Concrete implementations of categorical structures for common types.
 */

// Either type exports
export type { Either } from './either';

// Either value exports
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
} from './either';

// Reader type exports
export type { Reader } from './reader';

// Reader value exports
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
} from './reader';

// State type exports
export type { State } from './state';

// State value exports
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
} from './state';

// Writer type exports
export type { Writer, Monoid } from './writer';

// Writer value exports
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
} from './writer';

// IO type exports
export type { IO } from './io';

// IO value exports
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
} from './io';
