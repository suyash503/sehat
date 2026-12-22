// Form fields that know about this app: dates and photos.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDays, isoDate, isValidIso } from '../lib/format';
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
  const today = isoDate();
  return (
    <View style={styles.gap}>
      <Field
        label={label}
        value={value}
        onChangeText={onChange}
        placeholder="YYYY-MM-DD"
        mono
        maxLength={10}
        autoCorrect={false}
        inputMode="numeric"
        error={error}
        hint={allowEmpty ? 'Leave empty if there is no end date.' : 'Year-month-day, for example ' + today}
      />
      <Row>
        <Button kind="secondary" label="Today" onPress={() => onChange(today)} />
        <Button kind="secondary" label="Yesterday" onPress={() => onChange(addDays(today, -1))} />
        {allowEmpty && value ? <Button kind="quiet" label="Clear" onPress={() => onChange('')} /> : null}
      </Row>
    </View>
  );
}

// Returns an error message, or null when the date is fine.
export function checkDate(value: string, allowEmpty = false): string | null {
  if (!value) return allowEmpty ? null : 'Enter a date.';
  return isValidIso(value) ? null : 'Use year-month-day, like 2026-12-22.';
}

export function PhotoField({
  photo,
  onChange,
  label = 'Photo',
}: {
  photo: string | null;
  onChange: (p: PickedPhoto | null) => void;
  label?: string;
}) {
  const [error, setError] = useState<string | null>(null);

  async function choose(source: 'camera' | 'library') {
    setError(null);
    try {
      const picked = await pickPhoto(source);
      if (picked) onChange(picked);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open the photo.');
    }
  }

  return (
    <View style={styles.gap}>
      {photo ? <PhotoBox uri={photo} label={label} /> : null}
      <Row>
        <Button kind="secondary" icon="camera-outline" label={photo ? 'Retake' : 'Take photo'} onPress={() => choose('camera')} />
        <Button kind="secondary" icon="image-outline" label="Choose photo" onPress={() => choose('library')} />
        {photo ? <Button kind="quiet" label="Remove" onPress={() => onChange(null)} /> : null}
      </Row>
      {error ? <ErrorNote message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ gap: { gap: space.sm } });
