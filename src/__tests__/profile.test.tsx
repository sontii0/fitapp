import AsyncStorage from '@react-native-async-storage/async-storage';
import { cleanup, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { be, boot, FULL_PROFILE, has, newBackend, press, settle, type } from './support/harness';

jest.mock('../lib/supabase', () => ({
  ...jest.requireActual('../lib/supabase'),
  supabaseConfigured: true,
  getSupabase: () => global.__backend.client,
}));

beforeEach(async () => { newBackend(); await AsyncStorage.clear(); jest.restoreAllMocks(); });
afterEach(() => { cleanup(); jest.clearAllTimers(); });

const confirmAlert = () => jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
  buttons?.find((b) => b.style === 'destructive')?.onPress?.();
});
const signedInHome = async (extra: Record<string, unknown> = {}) => {
  const id = be().seedUser('o@x.co', 'secret123', { ...FULL_PROFILE, ...extra });
  be().signInDirect(id);
  await boot(); await settle(2500);
  return id;
};
const lastUpsert = () => be().state.calls.upsert.at(-1)!;

test('профиль показывает данные пользователя, загруженные из Supabase', async () => {
  await signedInHome();
  await press('Профиль'); await settle(1500);
  expect(has('Олег')).toBe(true); expect(has('o@x.co')).toBe(true);
  expect(has('183 см')).toBe(true); expect(has('90.5 кг')).toBe(true); expect(has('41')).toBe(true);
  expect(has('Личные данные')).toBe(true); expect(has('Единицы измерения')).toBe(true);
});

test('редактирование раздела сохраняет только его поля и обновляет экран', async () => {
  const id = await signedInHome();
  await press('Профиль'); await settle(1500);
  await press('Параметры тела. Изменить'); await settle(1500);
  expect(screen.getByLabelText('Текущий вес').props.value).toBe('90.5');

  await type('Текущий вес', '29'); await press('Сохранить');
  expect(has(/Вес от 30 до 300 кг/)).toBe(true);
  expect(be().state.calls.upsert.length).toBe(0); // невалидное не отправляется

  await type('Текущий вес', '88,2'); await press('Сохранить'); await settle(2000);
  expect(Object.keys(lastUpsert()).sort()).toEqual(['distance_unit', 'height_cm', 'height_unit', 'id', 'target_weight_kg', 'weight_kg', 'weight_unit']);
  expect(be().profiles.get(id)!.weight_kg).toBe(88.2);
  expect(be().profiles.get(id)!.display_name).toBe('Олег');     // остальное не тронуто
  expect(has('88.2 кг')).toBe(true);                            // вернулись в профиль с новыми данными
});

test('кнопка «Сохранить» неактивна, пока ничего не изменено', async () => {
  await signedInHome();
  await press('Профиль'); await settle(1500);
  await press('Личные данные. Изменить'); await settle(1500);
  await press('Сохранить');
  expect(be().state.calls.upsert.length).toBe(0);
  await type('Имя', 'Олег Иванов'); await press('Сохранить'); await settle(2000);
  expect(lastUpsert()).toMatchObject({ display_name: 'Олег Иванов', age: 41, sex: 'male' });
});

test('единицы измерения: переключение меняет отображение, но не данные', async () => {
  const id = await signedInHome();
  await press('Профиль'); await settle(1500);
  await press('Единицы измерения. Изменить'); await settle(1500);
  await press('Фунты'); await press('Футы и дюймы'); await press('Мили');
  await press('Сохранить'); await settle(2000);
  expect(Object.keys(lastUpsert()).sort()).toEqual(['distance_unit', 'height_unit', 'id', 'weight_unit']);
  const row = be().profiles.get(id)!;
  expect([row.weight_unit, row.height_unit, row.distance_unit]).toEqual(['lb', 'ft', 'mi']);
  expect(row.weight_kg).toBe(90.5); expect(row.height_cm).toBe(183);   // метрика не изменилась
  expect(has('199.5 фунт.')).toBe(true); expect(has('6′ 0″')).toBe(true);
});

test('выход из аккаунта: возвращает ко входу и стирает данные пользователя с устройства', async () => {
  const id = await signedInHome();
  expect(await AsyncStorage.getItem(`fitapp:profile-cache:v1:${id}`)).toBeTruthy();
  confirmAlert();
  await press('Профиль'); await settle(1500);
  await press('Выйти из аккаунта'); await settle(2500);
  expect(has('С возвращением')).toBe(true);
  expect(be().state.session).toBeNull();
  expect(await AsyncStorage.getItem(`fitapp:profile-cache:v1:${id}`)).toBeNull();
});

test('изоляция: другой пользователь на том же устройстве не видит чужой профиль', async () => {
  await signedInHome();                         // входит Олег
  be().seedUser('b@x.co', 'secret123');         // второй аккаунт без профиля
  confirmAlert();
  await press('Профиль'); await settle(1500);
  await press('Выйти из аккаунта'); await settle(2500);
  await type('Email', 'b@x.co'); await type('Пароль', 'secret123'); await press('Войти'); await settle(2500);
  expect(has('Давай познакомимся')).toBe(true);  // анкета нового пользователя
  expect(has('Олег')).toBe(false);
  expect(screen.getByLabelText('Имя').props.value).toBe('');
});

test('нет сети при запуске и нет кэша: показывается ошибка, а не анкета нового пользователя', async () => {
  const id = be().seedUser('o@x.co', 'secret123', FULL_PROFILE); be().signInDirect(id);
  be().state.offline = true;
  await boot(); await settle(2500);
  expect(has('Не удалось загрузить профиль')).toBe(true);
  expect(has('Давай познакомимся')).toBe(false);
  be().state.offline = false;
  await press('Повторить'); await settle(2500);
  expect(has('Привет, Олег!')).toBe(true);
});

test('нет сети при запуске, но профиль уже кэширован: приложение открывается', async () => {
  const id = be().seedUser('o@x.co', 'secret123', FULL_PROFILE); be().signInDirect(id);
  await AsyncStorage.setItem(`fitapp:profile-cache:v1:${id}`, JSON.stringify({ id, ...FULL_PROFILE, created_at: '', updated_at: '' }));
  be().state.offline = true;
  await boot(); await settle(2500);
  expect(has('Привет, Олег!')).toBe(true);
  await press('Профиль'); await settle(1500);
  expect(has(/Нет связи с сервером/)).toBe(true);   // редактирование недоступно офлайн
});
