 import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, Modal, Alert,
  StyleSheet, KeyboardAvoidingView, Platform, StatusBar, SafeAreaView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts, Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';

// ---------- Cores (mesmas variáveis do protótipo no Figma) ----------
const C = {
  bg: '#F2F5F7', ink: '#16303B', muted: '#5F7480', line: '#D9E2E8',
  primary: '#0F5C73', onPrimary: '#FFFFFF',
  taken: '#2E7D5B', takenBg: '#E3F2EA',
  pending: '#B9760F', pendingBg: '#FCF1DC',
  danger: '#B3372F', card: '#FFFFFF',
};

const KEY_MEDS = '@meds';
const KEY_HOOK = '@makeWebhook';
const EMPTY = { id: null, name: '', dose: '', time: '', notes: '', taken: false };

export default function App() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  const [meds, setMeds] = useState([]);
  const [webhook, setWebhook] = useState('');
  const [form, setForm] = useState(null);      // medicamento em edição/criação
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState('');

  // ---------- READ: carrega os dados salvos no aparelho ----------
  useEffect(() => {
    (async () => {
      try {
        const m = await AsyncStorage.getItem(KEY_MEDS);
        const h = await AsyncStorage.getItem(KEY_HOOK);
        if (m) setMeds(JSON.parse(m));
        if (h) setWebhook(h);
      } catch (e) {}
    })();
  }, []);

  const persist = async (list) => {
    setMeds(list);
    try { await AsyncStorage.setItem(KEY_MEDS, JSON.stringify(list)); } catch (e) {}
  };

  // ---------- Integração Make (webhook opcional) ----------
  const notifyMake = async (event, med) => {
    if (!webhook) return;
    try {
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event, ...med, sentAt: new Date().toISOString() }),
      });
    } catch (e) {}
  };

  // ---------- CREATE / UPDATE ----------
  const save = async () => {
    const f = form;
    if (!f.name.trim()) return setError('Informe o nome do remédio.');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time)) return setError('Use o horário no formato 08:30.');
    setError('');
    if (f.id) {
      const updated = { ...f, name: f.name.trim() };
      await persist(meds.map((m) => (m.id === f.id ? updated : m)));
      notifyMake('updated', updated);
    } else {
      const created = { ...f, id: Date.now().toString(), name: f.name.trim() };
      await persist([...meds, created]);
      notifyMake('created', created);
    }
    setForm(null);
  };

  // ---------- UPDATE: marcar como tomado ----------
  const toggleTaken = async (med) => {
    const updated = { ...med, taken: !med.taken };
    await persist(meds.map((m) => (m.id === med.id ? updated : m)));
    notifyMake(updated.taken ? 'taken' : 'untaken', updated);
  };

  // ---------- DELETE ----------
  const remove = (med) => {
    Alert.alert('Excluir remédio', `Deseja excluir "${med.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir', style: 'destructive',
        onPress: async () => {
          await persist(meds.filter((m) => m.id !== med.id));
          notifyMake('deleted', med);
          setForm(null);
        },
      },
    ]);
  };

  const resetDay = () =>
    persist(meds.map((m) => ({ ...m, taken: false })));

  const sorted = useMemo(() => [...meds].sort((a, b) => a.time.localeCompare(b.time)), [meds]);
  const done = meds.filter((m) => m.taken).length;

  if (!fontsLoaded) return null;

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={[s.card, item.taken && { backgroundColor: C.takenBg, borderColor: '#B7DCC8' }]}
      onPress={() => { setError(''); setForm(item); }}
      accessibilityLabel={`${item.name}, ${item.time}. Toque para editar`}
    >
      <View style={{ flex: 1 }}>
        <Text style={s.time}>{item.time}</Text>
        <Text style={[s.name, item.taken && s.strike]}>{item.name}</Text>
        {!!item.dose && <Text style={s.meta}>{item.dose}</Text>}
        {!!item.notes && <Text style={s.meta}>{item.notes}</Text>}
      </View>
      <TouchableOpacity
        style={[s.check, item.taken ? { backgroundColor: C.taken } : { borderColor: C.pending, borderWidth: 3 }]}
        onPress={() => toggleTaken(item)}
        accessibilityLabel={item.taken ? 'Desmarcar como tomado' : 'Marcar como tomado'}
      >
        {item.taken
          ? <Text style={{ fontSize: 30, color: '#fff' }}>✓</Text>
          : <View style={s.ring} />}
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Hora do Remédio</Text>
          <Text style={s.sub}>
            {meds.length === 0 ? 'Nenhum remédio cadastrado' : `${done} de ${meds.length} tomados hoje`}
          </Text>
        </View>
        <TouchableOpacity onPress={() => setShowSettings(true)} style={s.iconBtn} accessibilityLabel="Configurar Make">
          <Text style={{ fontSize: 24 }}>⚙︎</Text>
        </TouchableOpacity>
      </View>

      {meds.length > 0 && (
        <View style={s.bar}><View style={[s.barFill, { width: `${(done / meds.length) * 100}%` }]} /></View>
      )}

      <FlatList
        data={sorted}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 20, paddingBottom: 140 }}
        ListEmptyComponent={
          <Text style={s.empty}>Cadastre o primeiro remédio para receber a lista do dia, em ordem de horário.</Text>
        }
        ListFooterComponent={meds.length > 0 ? (
          <TouchableOpacity onPress={resetDay} style={s.secondaryBtn}>
            <Text style={s.secondaryText}>Começar um novo dia</Text>
          </TouchableOpacity>
        ) : null}
      />

      <TouchableOpacity style={s.fab} onPress={() => { setError(''); setForm({ ...EMPTY }); }}>
        <Text style={s.fabText}>+ Adicionar remédio</Text>
      </TouchableOpacity>

      {/* Formulário de criar / editar */}
      <Modal visible={!!form} animationType="slide" onRequestClose={() => setForm(null)}>
        <SafeAreaView style={s.safe}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, padding: 20 }}>
            <Text style={s.title}>{form?.id ? 'Editar remédio' : 'Novo remédio'}</Text>

            <Text style={s.label}>Nome</Text>
            <TextInput placeholderTextColor={C.muted} style={s.input} value={form?.name} placeholder="Ex.: Losartana"
              onChangeText={(t) => setForm({ ...form, name: t })} />

            <Text style={s.label}>Dose</Text>
            <TextInput placeholderTextColor={C.muted} style={s.input} value={form?.dose} placeholder="Ex.: 1 comprimido de 50 mg"
              onChangeText={(t) => setForm({ ...form, dose: t })} />

            <Text style={s.label}>Horário</Text>
            <TextInput placeholderTextColor={C.muted} style={s.input} value={form?.time} placeholder="08:30" keyboardType="numbers-and-punctuation"
              maxLength={5} onChangeText={(t) => setForm({ ...form, time: t })} />

            <Text style={s.label}>Observações</Text>
            <TextInput placeholderTextColor={C.muted} style={s.input} value={form?.notes} placeholder="Ex.: tomar após o café"
              onChangeText={(t) => setForm({ ...form, notes: t })} />

            {!!error && <Text style={s.error}>{error}</Text>}

            <TouchableOpacity style={s.primaryBtn} onPress={save}>
              <Text style={s.primaryText}>Salvar</Text>
            </TouchableOpacity>
            {form?.id && (
              <TouchableOpacity style={s.linkBtn} onPress={() => remove(form)}>
                <Text style={[s.link, { color: C.danger }]}>Excluir remédio</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={s.linkBtn} onPress={() => setForm(null)}>
              <Text style={s.link}>Cancelar</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Configuração do webhook do Make */}
      <Modal visible={showSettings} animationType="slide" onRequestClose={() => setShowSettings(false)}>
        <SafeAreaView style={s.safe}>
          <View style={{ flex: 1, padding: 20 }}>
            <Text style={s.title}>Avisar cuidador</Text>
            <Text style={[s.meta, { marginTop: 8 }]}>
              Cole o link do webhook criado no Make. A cada remédio criado, tomado, editado ou excluído,
              o app envia um aviso para o seu cenário (e-mail, WhatsApp, planilha etc.).
            </Text>
            <Text style={s.label}>URL do webhook</Text>
            <TextInput placeholderTextColor={C.muted} style={s.input} value={webhook} autoCapitalize="none" autoCorrect={false}
              placeholder="https://hook.make.com/..." onChangeText={setWebhook} />
            <TouchableOpacity style={s.primaryBtn} onPress={async () => {
              try { await AsyncStorage.setItem(KEY_HOOK, webhook.trim()); } catch (e) {}
              setWebhook(webhook.trim());
              setShowSettings(false);
            }}>
              <Text style={s.primaryText}>Salvar</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 30, fontFamily: 'Inter_700Bold', color: C.ink },
  sub: { fontFamily: 'Inter_400Regular', fontSize: 18, color: C.muted, marginTop: 2 },
  iconBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  bar: { height: 8, marginHorizontal: 20, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: C.taken },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 18,
    padding: 18, marginBottom: 12, borderWidth: 1, borderColor: C.line,
  },
  time: { fontSize: 20, fontFamily: 'Inter_700Bold', color: C.primary },
  name: { fontSize: 24, fontFamily: 'Inter_700Bold', color: C.ink, marginTop: 2 },
  strike: { textDecorationLine: 'line-through', color: C.muted },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 17, color: C.muted, marginTop: 2 },
  check: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  ring: { width: 24, height: 24, borderRadius: 12, borderWidth: 3, borderColor: C.pending },
  empty: { fontFamily: 'Inter_400Regular', fontSize: 19, color: C.muted, textAlign: 'center', marginTop: 60, lineHeight: 28 },
  fab: {
    position: 'absolute', left: 20, right: 20, bottom: 28, height: 64, borderRadius: 32,
    backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', elevation: 4,
  },
  fabText: { color: C.onPrimary, fontSize: 21, fontFamily: 'Inter_700Bold' },
  label: { fontSize: 18, fontFamily: 'Inter_600SemiBold', color: C.ink, marginTop: 18, marginBottom: 6 },
  input: {
    minHeight: 56, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card,
    paddingHorizontal: 16, fontSize: 20, color: C.ink, fontFamily: 'Inter_400Regular',
  },
  error: { color: C.danger, fontSize: 18, marginTop: 14, fontFamily: 'Inter_600SemiBold' },
  primaryBtn: { height: 60, borderRadius: 30, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  primaryText: { color: C.onPrimary, fontSize: 21, fontFamily: 'Inter_700Bold' },
  secondaryBtn: { height: 60, borderRadius: 30, borderWidth: 2, borderColor: C.primary, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  secondaryText: { color: C.primary, fontSize: 21, fontFamily: 'Inter_700Bold' },
  linkBtn: { height: 52, alignItems: 'center', justifyContent: 'center' },
  link: { fontSize: 19, color: C.primary, fontFamily: 'Inter_600SemiBold' },
});