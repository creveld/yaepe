/**
 * @format
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { addCard, getCards, removeCard, updateCard } from '../src/data/cards';

const removeAll = async () => {
  while ((await getCards()).length > 0) {
    await removeCard(0);
  }
};

beforeEach(removeAll);

it('adds, updates and removes cards in order', async () => {
  await addCard({ sid: '02FE000000000001', name: 'A' });
  await addCard({ sid: '02FE000000000002', name: 'B' });

  expect((await getCards()).map(card => card.name)).toEqual(['A', 'B']);

  await updateCard(0, { sid: '02FE000000000001', name: 'A2' });
  expect((await getCards())[0].name).toBe('A2');

  await removeCard(0);
  expect((await getCards()).map(card => card.name)).toEqual(['B']);
});

it('returns an empty list for corrupted storage instead of throwing', async () => {
  await AsyncStorage.setItem('cards', '{not json');
  expect(await getCards()).toEqual([]);
});

it('returns an empty list when storage holds a non-array value', async () => {
  await AsyncStorage.setItem('cards', JSON.stringify({ sid: '02FE' }));
  expect(await getCards()).toEqual([]);
});

it('drops malformed entries but keeps valid ones', async () => {
  await AsyncStorage.setItem(
    'cards',
    JSON.stringify([
      { sid: '02FE000000000001', name: 'A' },
      { sid: 42, name: 'B' },
      { sid: '02FE000000000003' },
      null,
    ]),
  );

  expect(await getCards()).toEqual([{ sid: '02FE000000000001', name: 'A' }]);
});

it('rejects out-of-range updates and removals', async () => {
  await addCard({ sid: '02FE000000000001', name: 'A' });

  await expect(
    updateCard(5, { sid: '02FE000000000002', name: 'B' }),
  ).rejects.toThrow();
  await expect(removeCard(-1)).rejects.toThrow();

  expect((await getCards()).map(card => card.name)).toEqual(['A']);
});

it('keeps every card when mutations overlap', async () => {
  // Without serialisation the second write could read the pre-add list and
  // drop the first card.
  await Promise.all([
    addCard({ sid: '02FE000000000001', name: 'A' }),
    addCard({ sid: '02FE000000000002', name: 'B' }),
  ]);

  expect((await getCards()).map(card => card.name).sort()).toEqual(['A', 'B']);
});
