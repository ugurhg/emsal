import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { KararOzet } from './api';
import { esasNo, kararNo, kunye, trDate } from './text';
import { sourceUrlFor } from './config';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Kararı künye, üst bilgi ve (varsa) notla birlikte A4 PDF'e çevirip paylaşım menüsünü açar. */
export async function shareKararPdf(k: KararOzet, paragraphs: string[], note?: string) {
  const rows: [string, string][] = [
    ['Daire', k.daireAdi || 'Yargıtay'],
    ['Esas', esasNo(k)],
    ['Karar', kararNo(k)],
    ['Karar tarihi', trDate(k.kararTarihi)],
    ['Karar sonucu', k.ustKararTuruTitle || ''],
    ['Dava türü', k.davaTuruTitle || ''],
    ['İlk derece', [k.mahkemeAdi, k.ilTitle].filter(Boolean).join(' · ')],
  ].filter(([, v]) => v) as [string, string][];

  const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<style>
  @page { margin: 22mm 20mm; }
  body { font-family: "Noto Serif", Georgia, serif; color: #1D2320; font-size: 11.5pt; line-height: 1.55; }
  .kunye { font-weight: 700; font-size: 12.5pt; color: #16332D; border-bottom: 2px solid #B0602A; padding-bottom: 6px; margin-bottom: 10px; }
  table { border-collapse: collapse; margin-bottom: 14px; font-size: 10pt; }
  td { padding: 2px 10px 2px 0; vertical-align: top; }
  td.k { color: #6B706A; white-space: nowrap; }
  .note { background: #F4E3D3; border-left: 3px solid #B0602A; padding: 8px 10px; margin: 0 0 14px; font-size: 10.5pt; white-space: pre-wrap; }
  p { margin: 0 0 8px; text-align: justify; }
  .foot { margin-top: 18px; font-size: 8.5pt; color: #6B706A; border-top: 1px solid #E3DACA; padding-top: 6px; }
</style></head><body>
<div class="kunye">${esc(kunye(k))}</div>
<table>${rows.map(([a, b]) => `<tr><td class="k">${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>
${note ? `<div class="note"><b>Notum:</b> ${esc(note)}</div>` : ''}
${paragraphs.map((p) => `<p>${esc(p)}</p>`).join('\n')}
<div class="foot">Emsal ile oluşturuldu. Metin Yargıtay Karar Arama hizmetinden alınmıştır ve resmi nitelik taşımaz.
Kaynak: ${esc(sourceUrlFor(k.id))}</div>
</body></html>`;

  // A4: 595 x 842 pt
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: kunye(k), UTI: 'com.adobe.pdf' });
  }
  return uri;
}
