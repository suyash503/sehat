// Taking or choosing a photo of a prescription, bill or report.
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export type PickedPhoto = {
  uri: string; // what we store in the database
  base64: string | null; // what we send to the scan server
};

export async function pickPhoto(source: 'camera' | 'library'): Promise<PickedPhoto | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    // A short code; the screen turns it into a sentence in the chosen language.
    throw new Error(source === 'camera' ? 'camera-denied' : 'library-denied');
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 0.6, // smaller files, still readable
    base64: true,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const base64 = asset.base64 ?? null;

  // Web: there's no app folder to save into, so keep the image itself as a data URL.
  if (Platform.OS === 'web') {
    return { uri: base64 ? `data:image/jpeg;base64,${base64}` : asset.uri, base64 };
  }

  // Phone: the picker's file sits in a cache the system may clear,
  // so copy it into the app's documents folder, which is kept.
  const folder = new Directory(Paths.document, 'photos');
  folder.create({ idempotent: true, intermediates: true });
  const saved = new File(folder, `${Date.now()}.jpg`);
  await new File(asset.uri).copy(saved);
  return { uri: saved.uri, base64 };
}
