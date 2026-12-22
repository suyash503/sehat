// About him: the facts every new doctor asks for. Goes on the doctor summary.
import { goBack } from '../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Button, Card, ErrorNote, Field, Loading, Screen } from '../components/ui';
import { getProfile, saveProfile, type Profile } from '../lib/queries';

export default function ProfileScreen() {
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
      setError(`Enter a year between 1900 and ${thisYear}.`);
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
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save.');
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Field label="Name" value={p.name} onChangeText={set('name')} autoComplete="name" />
        <Field label="Year of birth" value={birthYear} onChangeText={setBirthYear} inputMode="numeric" maxLength={4} mono error={error} />
        <Field label="Blood group" value={p.blood_group} onChangeText={set('blood_group')} placeholder="B+" autoCapitalize="characters" />
      </Card>
      <Card>
        <Field label="Allergies" value={p.allergies} onChangeText={set('allergies')} multiline placeholder="Penicillin, sulfa drugs" hint="Write 'None known' if there are none." />
        <Field label="Long-term conditions" value={p.conditions} onChangeText={set('conditions')} multiline placeholder="Diabetes since 2015, high BP" />
        <Field label="Emergency contact" value={p.emergency_contact} onChangeText={set('emergency_contact')} placeholder="Name and phone number" />
      </Card>
      {saveError ? <ErrorNote message={saveError} /> : null}
      <Button label="Save" icon="checkmark" onPress={save} busy={saving} />
    </Screen>
  );
}
