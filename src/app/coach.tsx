import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loader } from '../art/Ouroboros';
import { Backdrop } from '../backdrop';
import { buildPlan } from '../data/exercises';
import { calcTargets, getFoodEntries, getWorkoutLogs, todayKey } from '../data/store';
import { GOALS, STATUS, useProfile } from '../profile';
import { TabBar } from '../tabbar';
import { c, font, radius, space } from '../theme';
import { Glass, Press, T } from '../ui';

type Msg = { id: string; role: 'user' | 'assistant'; text: string };

const PROMPTS = [
  'Какая у меня норма калорий?',
  'Расскажи про мою программу',
  'Когда повышать рабочие веса?',
];

export default function Coach() {
  const insets = useSafeAreaInsets();
  const { profile, loading } = useProfile();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [input, setInput] = useState('');
  const [workoutsCount, setWorkoutsCount] = useState(0);
  const [kcalToday, setKcalToday] = useState(0);
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 'init',
      role: 'assistant',
      text: 'Привет. Я учитываю ваш профиль, текущую программу Full Body, питание и историю тренировок. Задайте вопрос о прогрессии, восстановлении или питании.',
    },
  ]);

  useEffect(() => {
    getWorkoutLogs().then((l) => setWorkoutsCount(l.length));
    getFoodEntries().then((f) => {
      const today = todayKey();
      setKcalToday(f.filter((e) => e.date === today).reduce((s, e) => s + e.kcal, 0));
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [messages.length]);

  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;

  const target = calcTargets(profile);
  const { days } = buildPlan(profile);

  const buildLocalReply = (q: string): string => {
    const low = q.toLowerCase();
    if (low.includes('калор') || low.includes('питан') || low.includes('бел')) {
      return `По вашему профилю (${profile.weightKg} кг, цель «${GOALS[profile.goal]}») расчётная норма: ${target.kcal} ккал/день (Б ${target.protein} г · Ж ${target.fat} г · У ${target.carbs} г). Сегодня записано ${kcalToday} ккал.`;
    }
    if (low.includes('программ') || low.includes('план') || low.includes('тренир')) {
      const prio = profile.muscles.length ? profile.muscles.join(', ') : 'без акцентов';
      return `Активна программа Full Body (${days.length} дня в неделю, уровень ${STATUS[profile.experience]}). Приоритеты: ${prio}. Выполнено тренировок в журнале: ${workoutsCount}.`;
    }
    if (low.includes('вес') || low.includes('прогресс')) {
      return 'Используйте двойную прогрессию: в диапазоне 6–10 повторений удерживайте вес, пока все рабочие подходы не дойдут до 10 повторений с чистой техникой, затем повышайте вес и возвращайтесь к 6–8 повторениям.';
    }
    return 'Онлайн-модель AI-тренера отвечает по вашим локальным данным о норме калорий, программе Full Body и правилах прогрессии. Спросите о калориях, программе или рабочих весах.';
  };

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: Msg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const botMsg: Msg = { id: `a-${Date.now() + 1}`, role: 'assistant', text: buildLocalReply(trimmed) };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  return (
    <Backdrop>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[s.flex, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 106 }]}
      >
        <Animated.View entering={FadeInDown.duration(400)} style={{ paddingHorizontal: 20, marginBottom: 12 }}>
          <T style={{ fontSize: 34 }}>AI-тренер</T>
          <T style={{ color: c.muted }}>Контекст: {STATUS[profile.experience]} · {target.kcal} ккал · {workoutsCount} тр.</T>
        </Animated.View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 10, paddingBottom: 16 }}
        >
          {messages.map((m) => (
            <Animated.View
              key={m.id}
              entering={FadeInDown.duration(260)}
              style={[s.msgWrap, m.role === 'user' ? s.msgUser : s.msgBot]}
            >
              <Glass style={[s.bubble, m.role === 'user' && s.bubbleUser]}>
                <T style={{ fontSize: 15, color: m.role === 'user' ? '#000' : c.text }}>{m.text}</T>
              </Glass>
            </Animated.View>
          ))}
        </ScrollView>

        <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 8 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {PROMPTS.map((p) => (
              <Press key={p} label={p} style={s.chip} onPress={() => send(p)}>
                <T style={{ fontSize: 12, color: c.secondary }}>{p}</T>
              </Press>
            ))}
          </ScrollView>
          <View style={s.inputRow}>
            <TextInput
              style={s.input}
              placeholder="Спросить тренера..."
              placeholderTextColor={c.muted}
              value={input}
              onChangeText={setInput}
              onSubmitEditing={() => send(input)}
            />
            <Press label="Отправить" style={s.sendBtn} onPress={() => send(input)}>
              <Ionicons name="arrow-up" size={18} color="#000" />
            </Press>
          </View>
        </View>
      </KeyboardAvoidingView>
      <TabBar current="coach" />
    </Backdrop>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, maxWidth: 500, width: '100%', alignSelf: 'center' },
  msgWrap: { maxWidth: '88%' },
  msgUser: { alignSelf: 'flex-end' },
  msgBot: { alignSelf: 'flex-start' },
  bubble: { padding: 14, borderRadius: radius.md },
  bubbleUser: { backgroundColor: c.text, borderColor: c.text },
  chip: {
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  inputRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  input: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: 15,
    color: c.text,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: c.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
