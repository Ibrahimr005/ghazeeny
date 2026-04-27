import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Button } from './Button';
import { Input } from './Input';
import { Colors } from '@/constants/colors';

type CheckInData = {
  weight_kg: number;
  waist_cm?: number;
  hips_cm?: number;
  arms_cm?: number;
  notes?: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: CheckInData) => Promise<void>;
};

export function CheckInSheet({ visible, onClose, onSubmit }: Props) {
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [hips, setHips] = useState('');
  const [arms, setArms] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErr(null);
    const w = parseFloat(weight);
    if (Number.isNaN(w) || w <= 0) {
      setErr('Please enter a valid weight');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        weight_kg: w,
        waist_cm: waist ? parseFloat(waist) : undefined,
        hips_cm: hips ? parseFloat(hips) : undefined,
        arms_cm: arms ? parseFloat(arms) : undefined,
        notes: notes || undefined,
      });
      setWeight('');
      setWaist('');
      setHips('');
      setArms('');
      setNotes('');
      onClose();
    } catch (e) {
      const error = e as { message?: string };
      setErr(error?.message ?? 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: 'rgba(15,23,42,0.4)',
        }}
      >
        <Pressable onPress={onClose} style={{ flex: 1 }} accessibilityLabel="Close" />
        <View
          style={{
            backgroundColor: Colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            maxHeight: '85%',
          }}
        >
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={{ fontSize: 22, fontWeight: '700', color: Colors.ink, marginBottom: 4 }}>
              Weekly Check-in
            </Text>
            <Text style={{ fontSize: 14, color: Colors.inkSecondary, marginBottom: 20 }}>
              Update your measurements to refresh your plan.
            </Text>
            <Input
              label="Weight (kg)"
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              placeholder="e.g. 78.5"
            />
            <Input
              label="Waist (cm)"
              value={waist}
              onChangeText={setWaist}
              keyboardType="decimal-pad"
              placeholder="optional"
            />
            <Input
              label="Hips (cm)"
              value={hips}
              onChangeText={setHips}
              keyboardType="decimal-pad"
              placeholder="optional"
            />
            <Input
              label="Arms (cm)"
              value={arms}
              onChangeText={setArms}
              keyboardType="decimal-pad"
              placeholder="optional"
            />
            <Input
              label="How are you feeling?"
              value={notes}
              onChangeText={setNotes}
              placeholder="optional"
              multiline
              numberOfLines={3}
              style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: 12 }}
            />
            {err ? <Text style={{ color: Colors.danger, marginBottom: 12 }}>{err}</Text> : null}
            <Button title="Submit Check-in" onPress={handleSubmit} loading={submitting} />
            <Pressable
              onPress={onClose}
              style={{ marginTop: 12, alignItems: 'center' }}
              accessibilityRole="button"
            >
              <Text style={{ color: Colors.inkSecondary }}>Cancel</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
