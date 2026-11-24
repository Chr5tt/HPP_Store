import { Ionicons } from '@expo/vector-icons';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Muted } from './ui';

export default function AuthShell({ title, subtitle, children }) {
  const c = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 22, flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 28 }}>
            <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="restaurant" size={22} color={c.onPrimary} />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: c.text }}>WarungKu HPP</Text>
          </View>
          <Text style={{ fontSize: 26, fontWeight: '800', color: c.text }}>{title}</Text>
          <Muted style={{ marginTop: 4, marginBottom: 22 }} size={14}>{subtitle}</Muted>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
