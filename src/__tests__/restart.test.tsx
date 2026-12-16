// «Перезапуск» = новый запуск приложения при сохранённых данных устройства/сервера. Тесты идут по порядку и делят состояние.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cleanup, screen } from 'expo-router/testing-library';
import { be, boot, has, newBackend, press, settle, type } from './support/harness';

jest.mock('../lib/supabase', () => ({
  ...jest.requireActual('../lib/supabase'),
  supabaseConfigured: true,
  getSupabase: () => global.__backend.client,
}));

let uid = '';
beforeAll(async () => { newBackend(); await AsyncStorage.clear(); uid = be().seedUser('new@x.co', 'secret123'); be().signInDirect(uid); });
afterEach(() => { cleanup(); jest.clearAllTimers(); });

test('1. пользователь заполняет два шага и «закрывает» приложение', async () => {
  await boot(); await settle(2500);
  await type('Имя', 'Мария'); await type('Возраст', '33'); await press('Далее');
  await type('Текущий вес', '58.5'); await type('Рост', '165');
  await settle(1000); // автосохранение черновика
  expect(await AsyncStorage.getItem(`fitapp:onboarding-draft:v1:${uid}`)).toBeTruthy();
});

test('2. после перезапуска анкета открыта на том же шаге с теми же данными', async () => {
  await boot(); await settle(2500);
  expect(has('Параметры тела')).toBe(true);
  expect(screen.getByLabelText('Текущий вес').props.value).toBe('58.5');
  expect(screen.getByLabelText('Рост').props.value).toBe('165');
  await press('Назад');
  expect(screen.getByLabelText('Имя').props.value).toBe('Мария');
  expect(screen.getByLabelText('Возраст').props.value).toBe('33');
  expect(be().profiles.get(uid)!.display_name).toBe('Мария'); // шаг 1 уже сохранён и в Supabase
});

test('3. «переустановка»: память устройства пуста, прогресс берётся из Supabase', async () => {
  await AsyncStorage.clear();
  await boot(); await settle(2500);
  // Сервер знает завершённый шаг 1 → открывается первый незаполненный шаг; несохранённые данные шага 2 были только на устройстве.
  expect(has('Параметры тела')).toBe(true);
  expect(screen.getByLabelText('Текущий вес').props.value).toBe('');
  await press('Назад');
  expect(screen.getByLabelText('Имя').props.value).toBe('Мария');
  expect(screen.getByLabelText('Возраст').props.value).toBe('33');
});
