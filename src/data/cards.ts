import { Card } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'cards';

/**
 * Keeps only entries that look like a valid card, so corrupted or partially
 * written storage degrades to an empty list instead of crashing later code
 * (e.g. `cards.push` on a non-array).
 */
const parseCards = (raw: string | null): Card[] => {
  if (raw === null) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (card): card is Card =>
        typeof card?.sid === 'string' && typeof card?.name === 'string',
    );
  } catch {
    // Corrupted storage should not crash the app; an empty list is recoverable.
    return [];
  }
};

const getCards: () => Promise<Card[]> = async () =>
  parseCards(await AsyncStorage.getItem(STORAGE_KEY));

/**
 * Serialises read-modify-write cycles. Without this, two overlapping mutations
 * (e.g. add while a delete is in flight) could each read the old list and the
 * second write would silently drop the first change.
 */
let writeQueue: Promise<unknown> = Promise.resolve();

const mutateCards = async (change: (cards: Card[]) => void): Promise<void> => {
  const run = writeQueue.then(async () => {
    const cards = parseCards(await AsyncStorage.getItem(STORAGE_KEY));
    change(cards);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  });
  // Keep the chain alive even when a mutation fails.
  writeQueue = run.catch(() => undefined);
  await run;
};

const addCard = async (card: Card) => {
  await mutateCards(cards => {
    cards.push(card);
  });
};

const updateCard = async (idx: number, card: Card) => {
  await mutateCards(cards => {
    if (idx < 0 || idx >= cards.length) {
      throw new Error(`Card index ${idx} is out of range.`);
    }
    cards[idx] = card;
  });
};

const removeCard = async (idx: number) => {
  await mutateCards(cards => {
    if (idx < 0 || idx >= cards.length) {
      throw new Error(`Card index ${idx} is out of range.`);
    }
    cards.splice(idx, 1);
  });
};

export { getCards, addCard, updateCard, removeCard };
