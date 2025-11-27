/**
 * Option Chaining Example
 *
 * Demonstrates how the Option monad provides safe navigation
 * through potentially missing values, replacing null checks
 * with composable operations.
 */

import {
  Option,
  some,
  none,
  isSome,
} from '../core/functor';
import { morphism } from '../core/morphism';
import { OptionMonad } from '../core/monad';

// ============================================================
// Example 1: Safe Property Access
// ============================================================

interface User {
  id: number;
  name: string;
  email: Option<string>;
  address: Option<{
    street: string;
    city: string;
    zipCode: Option<string>;
  }>;
}

/**
 * Safely get a user's zip code
 *
 * Traditional approach with null checks:
 * ```javascript
 * function getZipCode(user) {
 *   if (user && user.address && user.address.zipCode) {
 *     return user.address.zipCode;
 *   }
 *   return null;
 * }
 * ```
 *
 * With Option monad:
 */
export const getUserZipCode = (user: User): Option<string> =>
  OptionMonad.flatMap(user.address, (addr) => addr.zipCode);

/**
 * Get formatted address or default message
 */
export const getFormattedAddress = (user: User): string =>
  isSome(user.address)
    ? `${user.address.value.street}, ${user.address.value.city}`
    : 'No address on file';

// ============================================================
// Example 2: Chaining Optional Computations
// ============================================================

/**
 * Parse a string to a number, returning None if invalid
 */
export const parseNumber = (s: string): Option<number> => {
  const n = parseFloat(s);
  return isNaN(n) ? none : some(n);
};

/**
 * Safe division that returns None for division by zero
 */
export const safeDivide = (a: number, b: number): Option<number> =>
  b === 0 ? none : some(a / b);

/**
 * Safe square root that returns None for negative numbers
 */
export const safeSqrt = (n: number): Option<number> =>
  n < 0 ? none : some(Math.sqrt(n));

/**
 * Chain multiple optional computations
 *
 * This computes: sqrt(100 / x) where x comes from parsing a string
 * Any step can fail (invalid string, zero, negative result)
 */
export const compute = (input: string): Option<number> =>
  OptionMonad.flatMap(parseNumber(input), (x) =>
    OptionMonad.flatMap(safeDivide(100, x), (y) => safeSqrt(y))
  );

// ============================================================
// Example 3: Kleisli Composition (Fish Operator)
// ============================================================

/**
 * The Option monad enables Kleisli composition:
 * Given f: A → Option<B> and g: B → Option<C>
 * Produce f >=> g: A → Option<C>
 */

// Individual Kleisli arrows
const parsePositive = (s: string): Option<number> => {
  const n = parseFloat(s);
  return isNaN(n) || n <= 0 ? none : some(n);
};

const reciprocal = (n: number): Option<number> =>
  n === 0 ? none : some(1 / n);

const sqrt = (n: number): Option<number> =>
  n < 0 ? none : some(Math.sqrt(n));

/**
 * Kleisli composition helper
 * Given f: A → M<B> and g: B → M<C>, produces h: A → M<C>
 */
const kleisliCompose = <A, B, C>(
  f: (a: A) => Option<B>,
  g: (b: B) => Option<C>
): ((a: A) => Option<C>) => (a: A) => OptionMonad.flatMap(f(a), g);

/**
 * Compose these using the fish operator >=>
 *
 * parsePositive >=> reciprocal >=> sqrt
 * This computes: sqrt(1/x) where x is parsed from string
 */
export const composedComputation = kleisliCompose(
  kleisliCompose(parsePositive, reciprocal),
  sqrt
);

// ============================================================
// Example 4: Option with Morphisms (Functor Laws)
// ============================================================

/**
 * Demonstrate functor laws with Option
 */
export const demonstrateFunctorLaws = () => {
  const value = some(5);

  // Create morphisms
  const double = morphism('number', 'number', (x: number) => x * 2);
  const addOne = morphism('number', 'number', (x: number) => x + 1);

  // Functor Law 1: Identity
  // map(id)(fa) === fa
  const identity = morphism('number', 'number', (x: number) => x);
  const mapped = OptionMonad.map(value, identity.apply);
  const identityHolds = JSON.stringify(mapped) === JSON.stringify(value);

  // Functor Law 2: Composition
  // map(g ∘ f)(fa) === map(g)(map(f)(fa))
  const composed = (x: number) => addOne.apply(double.apply(x));
  const left = OptionMonad.map(value, composed);
  const right = OptionMonad.map(OptionMonad.map(value, double.apply), addOne.apply);
  const compositionHolds = JSON.stringify(left) === JSON.stringify(right);

  return { identityHolds, compositionHolds };
};

// ============================================================
// Example 5: Practical Use Case - Config Lookup
// ============================================================

type Config = Record<string, Option<string>>;

const config: Config = {
  DATABASE_URL: some('postgres://localhost:5432/mydb'),
  API_KEY: some('sk_test_12345'),
  DEBUG_MODE: none,
  PORT: some('3000'),
};

/**
 * Get a config value, parse it, and apply a transformation
 */
export const getConfigValue = (key: string): Option<string> =>
  config[key] ?? none;

export const getPort = (): Option<number> =>
  OptionMonad.flatMap(getConfigValue('PORT'), (port) => parseNumber(port));

export const getDatabaseHost = (): Option<string> =>
  OptionMonad.flatMap(getConfigValue('DATABASE_URL'), (url) => {
    const match = url.match(/:\/\/([^:]+)/);
    return match && match[1] ? some(match[1]) : some('unknown');
  });

// ============================================================
// Example 6: First & Default Patterns
// ============================================================

/**
 * Get the first Some value from a list of Options
 */
export const firstSome = <A>(...options: Option<A>[]): Option<A> => {
  for (const opt of options) {
    if (isSome(opt)) return opt;
  }
  return none;
};

/**
 * Get the value or a default
 */
export const getOrElse = <A>(opt: Option<A>, defaultValue: A): A =>
  isSome(opt) ? opt.value : defaultValue;

/**
 * Get the value or compute a default lazily
 */
export const getOrElseLazy = <A>(opt: Option<A>, getDefault: () => A): A =>
  isSome(opt) ? opt.value : getDefault();

// ============================================================
// Example 7: Combining Options (Applicative Style)
// ============================================================

/**
 * Combine two Options using a function
 */
export const map2 = <A, B, C>(
  fa: Option<A>,
  fb: Option<B>,
  f: (a: A, b: B) => C
): Option<C> =>
  OptionMonad.flatMap(fa, (a) => OptionMonad.map(fb, (b) => f(a, b)));

/**
 * Combine three Options
 */
export const map3 = <A, B, C, D>(
  fa: Option<A>,
  fb: Option<B>,
  fc: Option<C>,
  f: (a: A, b: B, c: C) => D
): Option<D> =>
  OptionMonad.flatMap(fa, (a) =>
    OptionMonad.flatMap(fb, (b) => OptionMonad.map(fc, (c) => f(a, b, c)))
  );

/**
 * Example: Building a user from optional fields
 */
interface ValidatedUser {
  name: string;
  age: number;
  email: string;
}

export const validateUser = (
  name: Option<string>,
  age: Option<number>,
  email: Option<string>
): Option<ValidatedUser> =>
  map3(name, age, email, (n, a, e) => ({
    name: n,
    age: a,
    email: e,
  }));

// ============================================================
// Demo Runner
// ============================================================

export const runOptionExamples = () => {
  console.log('=== Option Chaining Examples ===\n');

  // Example 1: User with address
  const userWithAddress: User = {
    id: 1,
    name: 'Alice',
    email: some('alice@example.com'),
    address: some({
      street: '123 Main St',
      city: 'Springfield',
      zipCode: some('12345'),
    }),
  };

  const userWithoutAddress: User = {
    id: 2,
    name: 'Bob',
    email: none,
    address: none,
  };

  console.log('User 1 zip code:', getUserZipCode(userWithAddress));
  console.log('User 2 zip code:', getUserZipCode(userWithoutAddress));
  console.log('User 1 address:', getFormattedAddress(userWithAddress));
  console.log('User 2 address:', getFormattedAddress(userWithoutAddress));

  console.log('\n--- Chained Computations ---');
  console.log('compute("25"):', compute('25')); // some(2)
  console.log('compute("0"):', compute('0')); // none (division by zero)
  console.log('compute("-5"):', compute('-5')); // none (negative sqrt)
  console.log('compute("abc"):', compute('abc')); // none (parse error)

  console.log('\n--- Kleisli Composition ---');
  console.log('sqrt(1/4):', composedComputation('4')); // some(0.5)
  console.log('sqrt(1/0):', composedComputation('0')); // none

  console.log('\n--- Functor Laws ---');
  const laws = demonstrateFunctorLaws();
  console.log('Identity law holds:', laws.identityHolds);
  console.log('Composition law holds:', laws.compositionHolds);

  console.log('\n--- Config Lookup ---');
  console.log('Port:', getPort());
  console.log('Database host:', getDatabaseHost());

  console.log('\n--- Validation ---');
  console.log(
    'Valid user:',
    validateUser(some('Charlie'), some(30), some('charlie@example.com'))
  );
  console.log('Invalid user:', validateUser(some('David'), none, some('david@example.com')));
};
