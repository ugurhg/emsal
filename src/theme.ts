import { Platform } from 'react-native';

export const C = {
  ink: '#16332D',
  inkSoft: '#2F5249',
  inkFaint: '#DCE6E1',
  paper: '#F4EFE5',
  card: '#FFFDF8',
  line: '#E3DACA',
  copper: '#B0602A',
  copperSoft: '#F4E3D3',
  text: '#1D2320',
  muted: '#6B706A',
  mark: '#F5D67E',
  danger: '#A63A2B',
  ok: '#2F6B4F',
  okSoft: '#DDEDE3',
  white: '#FFFFFF',
};

/** Android'de sistemin Noto Serif yazı tipi. */
export const serif = Platform.select({ android: 'serif', ios: 'Georgia', default: 'serif' });

export const radius = { s: 8, m: 14, l: 22 };
