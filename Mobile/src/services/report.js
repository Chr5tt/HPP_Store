import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { API_URL, tokenStore } from './api';

/** Unduh laporan dari backend lalu buka lembar bagikan bawaan HP (simpan / kirim WhatsApp / dll). */
export async function downloadReport(format) {
  const uri = `${FileSystem.cacheDirectory}laporan-warungku.${format}`;
  const res = await FileSystem.downloadAsync(`${API_URL}/reports/export?format=${format}`, uri, {
    headers: { Authorization: `Bearer ${tokenStore.get()}` },
  });
  if (res.status !== 200) throw new Error('Gagal mengunduh laporan.');
  if (!(await Sharing.isAvailableAsync())) throw new Error('Fitur berbagi file tidak tersedia di perangkat ini.');
  await Sharing.shareAsync(res.uri, { mimeType: format === 'pdf' ? 'application/pdf' : 'text/csv', UTI: format === 'pdf' ? 'com.adobe.pdf' : 'public.comma-separated-values-text' });
}
