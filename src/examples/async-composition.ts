/**
 * Async Composition Example
 *
 * Demonstrates how Promises form a monad and how to compose
 * asynchronous operations using categorical patterns.
 *
 * Promise in JavaScript is *almost* a proper monad:
 * - Promise.resolve is pure/return
 * - Promise.then is flatMap/bind
 * - Auto-flattening makes Promise<Promise<A>> = Promise<A>
 */

import { PromiseMonad } from '../core/monad';
import { Either, left, right, isRight, EitherMonad } from '../instances/either';

// ============================================================
// Example 1: Basic Promise Composition
// ============================================================

/**
 * Simulate fetching user data
 */
const fetchUser = async (id: number): Promise<{ id: number; name: string }> => {
  // Simulated API call
  await delay(100);
  if (id <= 0) throw new Error('Invalid user ID');
  return { id, name: `User ${id}` };
};

/**
 * Simulate fetching user's posts
 */
const fetchPosts = async (
  userId: number
): Promise<{ id: number; title: string }[]> => {
  await delay(100);
  return [
    { id: 1, title: `Post 1 by user ${userId}` },
    { id: 2, title: `Post 2 by user ${userId}` },
  ];
};

/**
 * Simulate fetching comments for a post
 */
const fetchComments = async (
  postId: number
): Promise<{ id: number; text: string }[]> => {
  await delay(50);
  return [
    { id: 1, text: `Comment 1 on post ${postId}` },
    { id: 2, text: `Comment 2 on post ${postId}` },
  ];
};

/**
 * Compose async operations using Promise monad
 *
 * This chains: fetchUser → fetchPosts → fetchComments for first post
 */
export const getUserFirstPostComments = async (
  userId: number
): Promise<{ id: number; text: string }[]> =>
  PromiseMonad.flatMap(fetchUser(userId), (user) =>
    PromiseMonad.flatMap(fetchPosts(user.id), (posts) => {
      const firstPost = posts[0];
      return firstPost ? fetchComments(firstPost.id) : Promise.resolve([]);
    })
  );

// ============================================================
// Example 2: Kleisli Composition with Promises
// ============================================================

/**
 * Kleisli arrows for async operations
 */
const validateId = async (id: number): Promise<number> => {
  if (id <= 0) throw new Error('Invalid ID');
  return id;
};

const doubleAsync = async (n: number): Promise<number> => {
  await delay(10);
  return n * 2;
};

const toStringAsync = async (n: number): Promise<string> => {
  await delay(10);
  return `Result: ${n}`;
};

/**
 * Kleisli composition helper for Promises
 */
const kleisliPromise = <A, B, C>(
  f: (a: A) => Promise<B>,
  g: (b: B) => Promise<C>
): ((a: A) => Promise<C>) => (a: A) => PromiseMonad.flatMap(f(a), g);

/**
 * Compose Kleisli arrows using the fish operator
 *
 * validateId >=> doubleAsync >=> toStringAsync
 */
export const processId = kleisliPromise(
  kleisliPromise(validateId, doubleAsync),
  toStringAsync
);

// ============================================================
// Example 3: Error Handling with Either + Promise
// ============================================================

/**
 * TaskEither - Async computation that can fail with typed errors
 *
 * This is essentially Promise<Either<E, A>>
 */
type TaskEither<E, A> = () => Promise<Either<E, A>>;

/**
 * TaskEither monad operations
 */
const TaskEitherMonad = {
  pure: <E, A>(a: A): TaskEither<E, A> => () => Promise.resolve(right(a)),

  fromEither: <E, A>(ea: Either<E, A>): TaskEither<E, A> => () =>
    Promise.resolve(ea),

  fromPromise: <E, A>(
    p: Promise<A>,
    onError: (e: unknown) => E
  ): TaskEither<E, A> => () =>
    p.then((a) => right<A, E>(a)).catch((e) => left<E, A>(onError(e))),

  map: <E, A, B>(
    ta: TaskEither<E, A>,
    f: (a: A) => B
  ): TaskEither<E, B> => () => ta().then((ea) => EitherMonad.map(ea, f)),

  flatMap: <E, A, B>(
    ta: TaskEither<E, A>,
    f: (a: A) => TaskEither<E, B>
  ): TaskEither<E, B> => async () => {
    const ea = await ta();
    if (isRight(ea)) {
      return f(ea.right)();
    }
    return ea;
  },
};

/**
 * Example: Safe API calls with typed errors
 */
interface ApiError {
  code: string;
  message: string;
}

const safeFetchUser = (id: number): TaskEither<ApiError, { id: number; name: string }> =>
  TaskEitherMonad.fromPromise(
    fetchUser(id),
    (e): ApiError => ({
      code: 'USER_FETCH_ERROR',
      message: e instanceof Error ? e.message : 'Unknown error',
    })
  );

const safeFetchPosts = (
  userId: number
): TaskEither<ApiError, { id: number; title: string }[]> =>
  TaskEitherMonad.fromPromise(
    fetchPosts(userId),
    (e): ApiError => ({
      code: 'POSTS_FETCH_ERROR',
      message: e instanceof Error ? e.message : 'Unknown error',
    })
  );

/**
 * Compose safe async operations
 */
export const safeGetUserPosts = (
  userId: number
): TaskEither<ApiError, { id: number; title: string }[]> =>
  TaskEitherMonad.flatMap(safeFetchUser(userId), (user) =>
    safeFetchPosts(user.id)
  );

// ============================================================
// Example 4: Parallel Composition
// ============================================================

/**
 * Run promises in parallel and collect results
 * This is the "traverse" operation for Promise
 */
export const parallel = async <A, B>(
  items: A[],
  f: (a: A) => Promise<B>
): Promise<B[]> => Promise.all(items.map(f));

/**
 * Run promises in sequence (when order matters)
 */
export const sequence = async <A, B>(
  items: A[],
  f: (a: A) => Promise<B>
): Promise<B[]> => {
  const results: B[] = [];
  for (const item of items) {
    results.push(await f(item));
  }
  return results;
};

/**
 * Fetch all users' posts in parallel
 */
export const fetchAllUserPosts = async (
  userIds: number[]
): Promise<{ userId: number; posts: { id: number; title: string }[] }[]> =>
  parallel(userIds, async (id) => ({
    userId: id,
    posts: await fetchPosts(id),
  }));

// ============================================================
// Example 5: Retry Pattern
// ============================================================

/**
 * Retry a failing Promise with exponential backoff
 */
export const retry = async <A>(
  operation: () => Promise<A>,
  maxAttempts: number,
  delayMs: number = 100
): Promise<A> => {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (attempt < maxAttempts) {
        await delay(delayMs * Math.pow(2, attempt - 1));
      }
    }
  }

  throw lastError;
};

// ============================================================
// Example 6: Async Pipeline with Morphisms
// ============================================================

/**
 * Create an async morphism
 */
export const asyncMorphism = <A, B>(
  source: string,
  target: string,
  f: (a: A) => Promise<B>
) => ({
  source,
  target,
  apply: f,
});

/**
 * Compose async morphisms
 */
export const composeAsync = <A, B, C>(
  g: { apply: (b: B) => Promise<C>; source: string; target: string },
  f: { apply: (a: A) => Promise<B>; source: string; target: string }
) => ({
  source: f.source,
  target: g.target,
  apply: async (a: A) => g.apply(await f.apply(a)),
});

// Example morphisms
const fetchUserMorphism = asyncMorphism(
  'UserId',
  'User',
  (id: number) => fetchUser(id)
);

const fetchPostsMorphism = asyncMorphism(
  'User',
  'Posts',
  (user: { id: number; name: string }) => fetchPosts(user.id)
);

// Composed morphism
export const fetchUserPostsMorphism = composeAsync(
  fetchPostsMorphism,
  fetchUserMorphism
);

// ============================================================
// Utility
// ============================================================

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================================
// Demo Runner
// ============================================================

export const runAsyncExamples = async () => {
  console.log('=== Async Composition Examples ===\n');

  console.log('--- Basic Composition ---');
  const comments = await getUserFirstPostComments(1);
  console.log('User 1 first post comments:', comments);

  console.log('\n--- Kleisli Composition ---');
  try {
    console.log('processId(5):', await processId(5));
    console.log('processId(-1):', await processId(-1));
  } catch (e) {
    console.log('processId(-1) threw:', (e as Error).message);
  }

  console.log('\n--- TaskEither (Safe Async) ---');
  const safeResult = await safeGetUserPosts(1)();
  console.log('Safe fetch user 1 posts:', safeResult);

  const safeErrorResult = await safeGetUserPosts(-1)();
  console.log('Safe fetch user -1 posts:', safeErrorResult);

  console.log('\n--- Parallel Fetch ---');
  const allPosts = await fetchAllUserPosts([1, 2, 3]);
  console.log('All users posts:', allPosts);

  console.log('\n--- Async Morphism ---');
  const morphismResult = await fetchUserPostsMorphism.apply(1);
  console.log('Morphism result:', morphismResult);
  console.log(
    'Morphism signature:',
    `${fetchUserPostsMorphism.source} → ${fetchUserPostsMorphism.target}`
  );
};
