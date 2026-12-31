/**
 * Pretendard is bundled in android/app/src/main/assets/fonts; each weight is
 * registered under its own family name, so styles pick the family that matches
 * their role instead of relying on synthetic weights.
 */
export const FONT = {
  regular: 'Pretendard',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;
