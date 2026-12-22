// Form fields that know about this app: dates and photos.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDays, isoDate, isValidIso } from '../lib/format';
import type { Dict } from '../lib/i18n';
import { useT } from '../lib/lang';
import { pickPhoto, type PickedPhoto } from '../lib/photos';
import { space } from '../lib/theme';
import { Button, ErrorNote, Field, PhotoBox, Row } from './ui';

export function DateField({
  label,
  value,
  onChange,
  error,
  allowEmpty,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  allowEmpty?: boolean;
}) {
  const { t } = useT();
  const today = isoDate();
  return (
    <View style={styles.gap}>
      <Field
        label={label}
        value={value}
        onChangeText={onChange}
        placeholder="YYYY-MM-DD"
        numeric
        maxLength={10}
        inputMode="numeric"
        error={error}
        hint={allowEmpty ? t.dateField.emptyHint : t.dateField.hint(today)}
      />
      <Row>
        <Button small kind="soft" label={t.common.today} onPress={() => onChange(today)} />
        <Button small kind="soft" label={t.common.yesterday} onPress={() => onChange(addDays(today, -1))} />
        {allowEmpty && value ? <Button small kind="quiet" label={t.common.clear} onPress={() => onChange('')} /> : null}
      </Row>
    </View>
  );
}

// Returns an error message, or null when the date is fine.
export function checkDate(t: Dict, value: string, allowEmpty = false): string | null {
  if (!value) return allowEmpty ? null : t.dateField.required;
  return isValidIso(value) ? null : t.dateField.invalid;
}

export function PhotoField({
  photo,
  onChange,
  label,
}: {
  photo: string | null;
  onChange: (p: PickedPhoto | null) => void;
  label: string;
}) {
  const { t } = useT();
  const [error, setError] = useState<string | null>(null);

  async function choose(source: 'camera' | 'library') {
    setError(null);
    try {
      const picked = await pickPhoto(source);
      if (picked) onChange(picked);
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      setError(code === 'camera-denied' ? t.photo.cameraDenied : code === 'library-denied' ? t.photo.libraryDenied : t.photo.failed);
    }
  }

  return (
    <View style={styles.gap}>
      {photo ? <PhotoBox uri={photo} label={label} /> : null}
      <Row>
        <Button small kind="soft" icon="camera-outline" label={photo ? t.photo.retake : t.photo.take} onPress={() => choose('camera')} />
        <Button small kind="soft" icon="image-outline" label={t.photo.choose} onPress={() => choose('library')} />
        {photo ? <Button small kind="quiet" label={t.common.remove} onPress={() => onChange(null)} /> : null}
      </Row>
      {error ? <ErrorNote message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ gap: { gap: space.sm } });
