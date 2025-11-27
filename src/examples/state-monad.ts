/**
 * State Monad Example
 *
 * Demonstrates how the State monad encapsulates stateful computations
 * in a pure, composable way.
 *
 * Key insight: Instead of mutating state, we return new states.
 * State<S, A> is a function S → [A, S] that:
 * - Takes an initial state
 * - Returns a result and a new state
 */

import {
  State,
  state,
  runState,
  modify,
  gets,
  StateMonad,
} from '../instances/state';

// ============================================================
// Example 1: Counter
// ============================================================

/**
 * A simple counter using State monad
 */
type CounterState = { count: number };

const increment: State<CounterState, void> = modify((s) => ({
  count: s.count + 1,
}));

const decrement: State<CounterState, void> = modify((s) => ({
  count: s.count - 1,
}));

const getCount: State<CounterState, number> = gets((s) => s.count);

/**
 * A counter program using monadic composition
 */
export const counterProgram: State<CounterState, number> = StateMonad.flatMap(
  increment,
  () =>
    StateMonad.flatMap(increment, () =>
      StateMonad.flatMap(increment, () =>
        StateMonad.flatMap(decrement, () => getCount)
      )
    )
);

// ============================================================
// Example 2: Stack Operations
// ============================================================

type Stack<A> = A[];

const push = <A>(value: A): State<Stack<A>, void> =>
  modify((stack) => [value, ...stack]);

const pop = <A>(): State<Stack<A>, A | undefined> =>
  state((stack) => {
    const [head, ...tail] = stack;
    return [head, tail];
  });

const peek = <A>(): State<Stack<A>, A | undefined> => gets((stack) => stack[0]);

/**
 * Stack manipulation program
 */
export const stackProgram: State<Stack<number>, (number | undefined)[]> =
  StateMonad.flatMap(push(1), () =>
    StateMonad.flatMap(push(2), () =>
      StateMonad.flatMap(push(3), () =>
        StateMonad.flatMap(pop<number>(), (a) =>
          StateMonad.flatMap(pop<number>(), (b) =>
            StateMonad.map(peek<number>(), (c) => [a, b, c])
          )
        )
      )
    )
  );

// ============================================================
// Example 3: Random Number Generator
// ============================================================

/**
 * Linear Congruential Generator state
 */
type RNGState = { seed: number };

const LCG_A = 1103515245;
const LCG_C = 12345;
const LCG_M = Math.pow(2, 31);

/**
 * Generate the next random number
 */
const nextRandom: State<RNGState, number> = state((s) => {
  const newSeed = (LCG_A * s.seed + LCG_C) % LCG_M;
  return [newSeed / LCG_M, { seed: newSeed }];
});

/**
 * Generate a random integer in range [min, max]
 */
const randomInt = (min: number, max: number): State<RNGState, number> =>
  StateMonad.map(nextRandom, (r) => Math.floor(r * (max - min + 1)) + min);

/**
 * Generate n random numbers
 */
const randomList = (n: number): State<RNGState, number[]> => {
  if (n <= 0) return StateMonad.pure([]);
  return StateMonad.flatMap(nextRandom, (x) =>
    StateMonad.map(randomList(n - 1), (xs) => [x, ...xs])
  );
};

/**
 * Shuffle an array using Fisher-Yates
 */
const shuffle = <A>(arr: readonly A[]): State<RNGState, A[]> => {
  if (arr.length <= 1) return StateMonad.pure([...arr]);

  const result = [...arr];
  let shuffleState: State<RNGState, A[]> = StateMonad.pure(result);

  for (let i = result.length - 1; i > 0; i--) {
    const idx = i;
    shuffleState = StateMonad.flatMap(shuffleState, (current) =>
      StateMonad.map(randomInt(0, idx), (j) => {
        const temp = current[idx]!;
        current[idx] = current[j]!;
        current[j] = temp;
        return current;
      })
    );
  }

  return shuffleState;
};

// ============================================================
// Example 4: Game State
// ============================================================

interface GameState {
  player: {
    health: number;
    mana: number;
    position: { x: number; y: number };
  };
  score: number;
  level: number;
}

const initialGameState: GameState = {
  player: {
    health: 100,
    mana: 50,
    position: { x: 0, y: 0 },
  },
  score: 0,
  level: 1,
};

// Game actions as State computations
const takeDamage = (amount: number): State<GameState, boolean> =>
  state((s) => {
    const newHealth = Math.max(0, s.player.health - amount);
    const isDead = newHealth === 0;
    return [
      isDead,
      {
        ...s,
        player: { ...s.player, health: newHealth },
      },
    ];
  });

const useMana = (amount: number): State<GameState, boolean> =>
  state((s) => {
    if (s.player.mana < amount) return [false, s];
    return [
      true,
      {
        ...s,
        player: { ...s.player, mana: s.player.mana - amount },
      },
    ];
  });

const move = (dx: number, dy: number): State<GameState, { x: number; y: number }> =>
  state((s) => {
    const newPos = {
      x: s.player.position.x + dx,
      y: s.player.position.y + dy,
    };
    return [
      newPos,
      {
        ...s,
        player: { ...s.player, position: newPos },
      },
    ];
  });

const addScore = (points: number): State<GameState, number> =>
  state((s) => [s.score + points, { ...s, score: s.score + points }]);

const getPlayerStats: State<GameState, { health: number; mana: number }> = gets(
  (s) => ({ health: s.player.health, mana: s.player.mana })
);

/**
 * A game turn simulation
 */
export const gameTurn: State<GameState, string> = StateMonad.flatMap(
  move(1, 0),
  () =>
    StateMonad.flatMap(takeDamage(10), (died) => {
      if (died) {
        return StateMonad.pure('Game Over!');
      }
      return StateMonad.flatMap(useMana(20), (hadMana) => {
        if (hadMana) {
          return StateMonad.flatMap(addScore(100), (score) =>
            StateMonad.map(
              getPlayerStats,
              (stats) =>
                `Cast spell! Score: ${score}, Health: ${stats.health}, Mana: ${stats.mana}`
            )
          );
        }
        return StateMonad.pure('Not enough mana!');
      });
    })
);

// ============================================================
// Example 5: Parser State
// ============================================================

interface ParserState {
  input: string;
  position: number;
}

type Parser<A> = State<ParserState, A | null>;

const parseDigits: Parser<string> = {
  run: (s) => {
    let digits = '';
    let currentState = s;

    while (currentState.position < currentState.input.length) {
      const char = currentState.input[currentState.position];
      if (char === undefined || !/\d/.test(char)) break;
      digits += char;
      currentState = { ...currentState, position: currentState.position + 1 };
    }

    return [digits.length > 0 ? digits : null, currentState];
  },
};

const parseNumber: Parser<number> = StateMonad.map(parseDigits, (digits) =>
  digits ? parseInt(digits, 10) : null
);

// ============================================================
// Example 6: Labeling with State
// ============================================================

interface LabelState {
  nextId: number;
}

type Labeled<A> = { id: number; value: A };

const freshId: State<LabelState, number> = state((s) => [
  s.nextId,
  { nextId: s.nextId + 1 },
]);

const label = <A>(value: A): State<LabelState, Labeled<A>> =>
  StateMonad.map(freshId, (id) => ({ id, value }));

const labelAll = <A>(values: readonly A[]): State<LabelState, Labeled<A>[]> => {
  if (values.length === 0) return StateMonad.pure([]);
  const first = values[0]!;
  const rest = values.slice(1);
  return StateMonad.flatMap(label(first), (labeled) =>
    StateMonad.map(labelAll(rest), (labeledRest) => [labeled, ...labeledRest])
  );
};

// ============================================================
// Demo Runner
// ============================================================

export const runStateExamples = () => {
  console.log('=== State Monad Examples ===\n');

  // Example 1: Counter
  console.log('--- Counter ---');
  const [count, finalCounter] = runState(counterProgram, { count: 0 });
  console.log(`Final count: ${count}`);
  console.log(`Final state: ${JSON.stringify(finalCounter)}`);

  // Example 2: Stack
  console.log('\n--- Stack ---');
  const [popped, finalStack] = runState(stackProgram, []);
  console.log(`Popped values: ${popped}`);
  console.log(`Remaining stack: ${JSON.stringify(finalStack)}`);

  // Example 3: Random
  console.log('\n--- Random Number Generator ---');
  const [randoms, _rngState1] = runState(randomList(5), { seed: 42 });
  console.log(`5 random numbers: ${randoms.map((r) => r.toFixed(4)).join(', ')}`);

  const [shuffled, _rngState2] = runState(shuffle([1, 2, 3, 4, 5]), { seed: 123 });
  console.log(`Shuffled [1,2,3,4,5]: ${JSON.stringify(shuffled)}`);

  // Example 4: Game
  console.log('\n--- Game State ---');
  const [turnResult, finalGame] = runState(gameTurn, initialGameState);
  console.log(`Turn result: ${turnResult}`);
  console.log(`Player position: (${finalGame.player.position.x}, ${finalGame.player.position.y})`);
  console.log(`Player health: ${finalGame.player.health}`);

  // Example 5: Parser
  console.log('\n--- Parser ---');
  const [parsed, parserState] = runState(parseNumber, {
    input: '12345abc',
    position: 0,
  });
  console.log(`Parsed number: ${parsed}`);
  console.log(`Remaining input: "${parserState.input.slice(parserState.position)}"`);

  // Example 6: Labeling
  console.log('\n--- Labeling ---');
  const [labeled, labelState] = runState(labelAll(['a', 'b', 'c']), {
    nextId: 1,
  });
  console.log('Labeled values:', labeled);
  console.log(`Next available ID: ${labelState.nextId}`);
};
