import raw from './samples.json';
import type { KararDetay } from './api';

/**
 * Yargıtay Karar Arama servisine ulaşılamadığında (ör. yurt dışından, Google Play incelemesi sırasında)
 * uygulamanın işleyişini göstermek için gömülü, herkese açık üç örnek karar.
 * Metinler 04.12.2026 tarihinde karararama.yargitay.gov.tr'den değiştirilmeden alınmıştır.
 */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

type RawSample = Omit<KararDetay, 'kvtcontent'> & { p: string[] };

export const SAMPLES: KararDetay[] = (raw as RawSample[]).map(({ p, ...k }) => ({
  ...k,
  kvtcontent: p.map(esc).join('<br>'),
}));

export const isSample = (id: string) => SAMPLES.some((s) => s.id === id);
