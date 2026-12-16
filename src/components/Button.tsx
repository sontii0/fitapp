import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { c } from '../theme';
import { Press, T } from '../ui';

export function PrimaryButton({ label, onPress, loading, disabled }: { label: string; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  const off = !!loading || !!disabled;
  return (
    <Press label={label} onPress={onPress} disabled={off} style={[s.primary, off && { opacity: 0.55 }]}>
      {loading ? <ActivityIndicator color={c.onLime} /> : <T medium style={{ color: c.onLime, fontSize: 17 }}>{label}</T>}
    </Press>
  );
}

export function SecondaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Press label={label} onPress={onPress} disabled={disabled} style={[s.secondary, disabled && { opacity: 0.55 }]}>
      <T medium style={{ fontSize: 16 }}>{label}</T>
    </Press>
  );
}

export function TextButton({ label, onPress, color = c.muted, disabled }: { label: string; onPress: () => void; color?: string; disabled?: boolean }) {
  return (
    <Press label={label} onPress={onPress} disabled={disabled} style={s.text}>
      <T style={{ color, fontSize: 15, textAlign: 'center' }}>{label}</T>
    </Press>
  );
}

/** Круглая/квадратная стеклянная кнопка-иконка — размеры как у кнопок на главном экране. */
export const IconSlot = ({ children }: { children: React.ReactNode }) => <View style={s.slot}>{children}</View>;

const s = StyleSheet.create({
  primary: { height: 56, borderRadius: 28, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 24px rgba(212,245,106,0.25)' },
  secondary: { height: 52, borderRadius: 26, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  text: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  slot: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
