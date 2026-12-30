export const NAVI_DESTINY_CARDS = [
  { id: 'heart', label: 'Cuore', symbol: '❤️' },
  { id: 'rose', label: 'Rosa', symbol: '🌹' },
  { id: 'kiss', label: 'Bacio', symbol: '💋' },
  { id: 'ring', label: 'Anello', symbol: '💍' },
  { id: 'crown', label: 'Corona', symbol: '👑' },
  { id: 'star', label: 'Stella', symbol: '⭐' },
];

export const NAVI_LEVEL_THRESHOLDS = [
  0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200,
];

export const NAVI_LEVEL_REWARDS = [
  { level: 2, id: 'rose', label: 'Rosa', symbol: '🌹' },
  { level: 3, id: 'heart', label: 'Cuore', symbol: '❤️' },
  { level: 4, id: 'kiss', label: 'Bacio', symbol: '💋' },
  { level: 5, id: 'vip-glasses', label: 'Occhiali VIP', symbol: '🕶️' },
  { level: 6, id: 'ring', label: 'Anello', symbol: '💍' },
  { level: 7, id: 'hat', label: 'Cappello', symbol: '🎩' },
  { level: 8, id: 'crown', label: 'Corona', symbol: '👑' },
  { level: 9, id: 'gold-frame', label: 'Cornice oro', symbol: '✨' },
  { level: 10, id: 'vip-effect', label: 'Effetto VIP', symbol: '💫' },
];

export const NAVI_POINTS = {
  joinGame: 1,
  mutualKiss: 10,
  matchingCards: 10,
  balloonChallengeWin: 5,
};

export const NAVI_BOTTLES = [
  { id: 'classic', label: 'Classic', multiplier: 1, durationMinutes: null },
  { id: 'royal', label: 'Royal', multiplier: 2, durationMinutes: 10 },
  { id: 'black-diamond', label: 'Black Diamond', multiplier: 3, durationMinutes: 20 },
  { id: 'diamond-gold', label: 'Diamond Gold', multiplier: 5, durationMinutes: 30 },
];

export const NAVI_MUSIC_DEDICATION = {
  mode: 'dedication-only',
  continuousBackgroundMusic: false,
  queueEnabled: true,
  requiresLicensedCatalog: true,
  paymentCurrency: 'NAVICOIN',
  note: 'Do not use YouTube audio as synchronized background playback.',
};

export const NAVI_GIFT_DISPLAY = {
  animationOnDelivery: true,
  attachToAvatarDuringCurrentRoom: true,
  clearWhenPlayerLeavesRoom: true,
  stackCompactly: true,
  noPermanentProfileCollection: true,
};
