// Builds the one-page doctor summary as HTML, then turns it into a PDF.
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';
import { isoDate } from './format';
import { currentMedicines, getProfile, recentReadings, recordsOfKind } from './queries';
import { summaryHtml } from './summaryHtml';

export async function loadSummary(db: SQLiteDatabase) {
  const today = isoDate();
  const [profile, medicines, readings, diagnoses, tests, visits] = await Promise.all([
    getProfile(db),
    currentMedicines(db, today),
    recentReadings(db, 8),
    recordsOfKind(db, 'diagnosis', 10),
    recordsOfKind(db, 'test', 6),
    recordsOfKind(db, 'visit', 5),
  ]);
  return { today, profile, medicines, readings, diagnoses, tests, visits };
}

export type Summary = Awaited<ReturnType<typeof loadSummary>>;

export async function shareSummary(s: Summary) {
  const html = summaryHtml(s);
  if (Platform.OS === 'web') {
    // On web, expo-print would print the whole app, so open the summary alone and print that.
    const w = window.open('', '_blank');
    if (!w) throw new Error('popup-blocked'); // the screen shows the sentence in the chosen language
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Share health summary' });
  } else {
    await Print.printAsync({ uri });
  }
}
