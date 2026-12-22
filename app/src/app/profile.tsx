// My details: the facts every new doctor asks for. Goes on the doctor summary.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Button, Card, ErrorNote, Field, Loading, Screen } from '../components/ui';
import { useT } from '../lib/lang';
import { goBack } from '../lib/nav';
import { getProfile, saveProfile, type Profile } from '../lib/queries';

export default function ProfileScreen() {
  const { t } = useT();
  const db = useSQLiteContext();
  const [p, setP] = useState<Profile | null>(null);
  const [birthYear, setBirthYear] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getProfile(db).then((row) => {
      setP(row);
      setBirthYear(row?.birth_year ? String(row.birth_year) : '');
    });
  }, [db]);

  if (!p) return <Loading />;

  const set = (key: keyof Profile) => (v: string) => setP({ ...p, [key]: v });

  async function save() {
    const year = birthYear.trim() ? Number(birthYear) : null;
    const thisYear = new Date().getFullYear();
    if (year !== null && (!Number.isInteger(year) || year < 1900 || year > thisYear)) {
      setError(t.profile.birthYearError(thisYear));
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await saveProfile(db, {
        name: p!.name.trim(),
        birth_year: year,
        blood_group: p!.blood_group.trim(),
        allergies: p!.allergies.trim(),
        conditions: p!.conditions.trim(),
        emergency_contact: p!.emergency_contact.trim(),
      });
      goBack();
    } catch {
      setSaveError(t.common.couldNotSave);
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Field label={t.profile.name} value={p.name} onChangeText={set('name')} autoComplete="name" />
        <Field label={t.profile.birthYear} value={birthYear} onChangeText={setBirthYear} inputMode="numeric" maxLength={4} numeric error={error} />
        <Field label={t.profile.bloodGroup} value={p.blood_group} onChangeText={set('blood_group')} placeholder="B+" autoCapitalize="characters" />
      </Card>
      <Card>
        <Field label={t.profile.allergies} value={p.allergies} onChangeText={set('allergies')} multiline placeholder={t.profile.allergiesExample} hint={t.profile.allergiesHint} />
        <Field label={t.profile.conditions} value={p.conditions} onChangeText={set('conditions')} multiline placeholder={t.profile.conditionsExample} />
        <Field label={t.profile.emergency} value={p.emergency_contact} onChangeText={set('emergency_contact')} placeholder={t.profile.emergencyExample} />
      </Card>
      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label={t.common.save} icon="checkmark" onPress={save} busy={saving} />
    </Screen>
  );
}
