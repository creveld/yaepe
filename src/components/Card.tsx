import React from 'react';
import { StyleSheet, View } from 'react-native';
import styled from 'styled-components/native';

import CardFace from './CardFace';
import { useCardUid } from '../hooks/useCardUid';
import { CARD_RADIUS } from './cardLayout';
import type { Card as CardModel } from '../types';

interface CardProps {
  card: CardModel;
  /** Short status line rendered under the card number. */
  hint?: string;
}

const Surface = styled.View`
  flex: 1;
  border-radius: ${CARD_RADIUS}px;
  overflow: hidden;
  background-color: ${props => props.theme.colors.card};
`;

/**
 * Flat, non-interactive card used as a live preview (e.g. on the edit screen).
 * Depth comes from the hairline and the surface step, not from shadows.
 */
const Card = ({ card, hint }: CardProps) => {
  const { display, copy } = useCardUid(card.sid);

  return (
    <View style={styles.container}>
      <Surface>
        <CardFace card={card} uid={display} hint={hint} onCopyUid={copy} />
      </Surface>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default Card;
