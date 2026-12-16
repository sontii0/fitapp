import AsyncStorage from '@react-native-async-storage/async-storage';
import { screen, cleanup } from 'expo-router/testing-library';
import { be, boot, FULL_PROFILE, has, newBackend, press, settle, type } from './support/harness';

jest.mock('../lib/supabase', () => ({
  ...jest.requireActual('../lib/supabase'),
  supabaseConfigured: true,
  getSupabase: () => global.__backend.client,
}));

beforeEach(async () => { newBackend(); await AsyncStorage.clear(); });
afterEach(() => { cleanup(); jest.clearAllTimers(); });

test('гость видит вход; регистрация проверяет данные и не обращается к серверу при ошибках', async () => {
  await boot();
  expect(has('С возвращением')).toBe(true);
  await press('Нет аккаунта? Зарегистрироваться');
  expect(has('Создай аккаунт')).toBe(true);

  await type('Email', 'не-почта'); await type('Пароль', '123'); await type('Повторите пароль', '321');
  await press('Создать аккаунт');
  expect(has('Проверьте адрес электронной почты')).toBe(true);
  expect(has('Минимум 8 символов')).toBe(true);
  expect(has('Пароли не совпадают')).toBe(true);
  expect(be().users.size).toBe(0);
});

test('регистрация с подтверждением почты → письмо → ссылка → анкета', async () => {
  await boot();
  await press('Нет аккаунта? Зарегистрироваться');
  await type('Email', 'Anna@Example.com'); await type('Пароль', 'secret123'); await type('Повторите пароль', 'secret123');
  await press('Создать аккаунт');
  expect(has('Проверь почту')).toBe(true);
  expect(be().users.size).toBe(1);
  expect([...be().users.values()][0].email).toBe('anna@example.com'); // email нормализуется
});

test('ссылка из письма открывает приложение и ведёт к анкете', async () => {
  const id = be().seedUser('a@b.co', 'secret123'); // профиль пуст
  be().codes.set('CODE1', id);
  await boot('/auth/callback?code=CODE1');
  await settle(2500);
  expect(has('Давай познакомимся')).toBe(true);
});

test('просроченная ссылка показывает понятное сообщение', async () => {
  await boot('/auth/callback?code=BAD');
  await settle(2500);
  expect(has('Почта подтверждена. Войдите с вашим email и паролем.')).toBe(true);
});

test('неверный пароль и неподтверждённая почта', async () => {
  be().seedUser('u@x.co', 'secret123');
  await boot();
  await type('Email', 'u@x.co'); await type('Пароль', 'wrong'); await press('Войти');
  expect(has('Неверная почта или пароль.')).toBe(true);
  be().users.get('user-1')!.confirmed = false;
  await type('Пароль', 'secret123'); await press('Войти');
  expect(has(/Почта ещё не подтверждена/)).toBe(true);
});

test('вход существующего пользователя с готовым профилем открывает главную с именем', async () => {
  be().seedUser('o@x.co', 'secret123', FULL_PROFILE);
  await boot();
  await type('Email', 'o@x.co'); await type('Пароль', 'secret123'); await press('Войти');
  await settle(2500);
  expect(has('Привет, Олег!')).toBe(true);
  expect(has('С возвращением')).toBe(false);
});

test('сессия сохраняется: после «перезапуска» пользователь сразу на главной', async () => {
  const id = be().seedUser('o@x.co', 'secret123', FULL_PROFILE);
  be().signInDirect(id);
  await boot();
  await settle(2500);
  expect(has('Привет, Олег!')).toBe(true);
});

// ---------- Анкета ----------
const startOnboarding = async () => {
  const id = be().seedUser('new@x.co', 'secret123'); // профиль пуст, как после регистрации
  be().signInDirect(id);
  await boot();
  await settle(2500);
  return id;
};
const next = () => press('Далее');

test('анкета: обязательные поля проверяются, шаг не пропустить без данных', async () => {
  await startOnboarding();
  expect(has('Давай познакомимся')).toBe(true);
  expect(has('Шаг 1 из 8')).toBe(true);
  await next();
  expect(has(/Введите имя/)).toBe(true);
  expect(has('Укажите возраст')).toBe(true);
  expect(has('Давай познакомимся')).toBe(true); // остались на шаге
  await type('Имя', 'Анна'); await type('Возраст', '15'); await next();
  expect(has(/Возраст от 16 до 100 лет/)).toBe(true);
  expect(has(/Введите имя/)).toBe(false); // исправленное поле перепроверено «вживую»
});

test('анкета целиком: данные в метрике попадают в Supabase, затем открывается главная', async () => {
  const id = await startOnboarding();
  // 1. знакомство
  await type('Имя', '  Анна  '); await type('Возраст', '28'); await next();
  expect(has('Параметры тела')).toBe(true); expect(has('Шаг 2 из 8')).toBe(true);
  // 2. тело: фунты и футы — пересчёт в метрику
  await press('Фунты'); await press('Футы и дюймы');
  await type('Рост', '5'); await type('Дюймы', '10'); await type('Текущий вес', '154,5');
  await next();
  // 3-4. цель и уровень
  expect(has('Какая у тебя цель?')).toBe(true);
  await next(); expect(has('Выберите цель')).toBe(true);
  await press('Набор мышечной массы'); await next();
  await press('Новичок'); await next();
  // 5. место
  await press('Дома'); await next();
  // 6. расписание
  await next(); expect(has('Выберите количество тренировок в неделю')).toBe(true);
  await press('3'); await press('45 мин'); await next();
  // 7. оборудование (необязательно): дома по умолчанию пусто → выбрать гантели
  expect(has('Необязательный шаг')).toBe(true);
  await press('Гантели'); await next();
  // 8. итог
  expect(has('Всё готово')).toBe(true); expect(has('Анна')).toBe(true); expect(has('Шаг 8 из 8')).toBe(true);
  await press('Завершить и начать');
  await settle(2500);

  const row = be().profiles.get(id)!;
  expect(row.display_name).toBe('Анна');
  expect(row.age).toBe(28);
  expect(row.weight_unit).toBe('lb'); expect(row.height_unit).toBe('ft');
  expect(row.weight_kg).toBe(70.08);               // 154.5 lb
  expect(row.height_cm).toBe(177.8);                // 5′10″
  expect(row.goal).toBe('muscle'); expect(row.experience).toBe('beginner');
  expect(row.location).toBe('home'); expect(row.workouts_per_week).toBe(3); expect(row.session_minutes).toBe(45);
  expect(row.equipment).toEqual(['dumbbells']);
  expect(row.sex).toBeNull();                        // пол необязателен
  expect(row.onboarding_completed_at).toBeTruthy();
  expect(has('Привет, Анна!')).toBe(true);           // анкета пройдена → главная
  expect(await AsyncStorage.getItem(`fitapp:onboarding-draft:v1:${id}`)).toBeNull(); // черновик очищен
});

test('сеть пропала на последнем шаге: данные остаются, повторное сохранение проходит', async () => {
  const id = await startOnboarding();
  await type('Имя', 'Пётр'); await type('Возраст', '30'); await next();
  await type('Рост', '175'); await type('Текущий вес', '75'); await next();
  await press('Сила'); await next(); await press('Средний'); await next();
  await press('В зале'); await next(); await press('4'); await press('60 мин'); await next();
  await next(); // оборудование (в зале выбрано всё)
  be().state.offline = true;
  await press('Завершить и начать');
  expect(has(/Нет соединения/)).toBe(true);
  expect(be().profiles.get(id)!.onboarding_completed_at).toBeNull();
  be().state.offline = false;
  await press('Завершить и начать'); await settle(2500);
  expect(be().profiles.get(id)!.onboarding_completed_at).toBeTruthy();
  expect(be().profiles.get(id)!.equipment.length).toBe(9);
  expect(has('Привет, Пётр!')).toBe(true);
});

test('регистрация без подтверждения почты сразу ведёт в анкету', async () => {
  be().state.requireConfirmation = false;
  await boot();
  await press('Нет аккаунта? Зарегистрироваться');
  await type('Email', 'quick@x.co'); await type('Пароль', 'secret123'); await type('Повторите пароль', 'secret123');
  await press('Создать аккаунт'); await settle(2500);
  expect(has('Давай познакомимся')).toBe(true);
});

test('регистрация на занятый email сообщает об этом и предлагает войти', async () => {
  be().seedUser('busy@x.co', 'secret123');
  await boot();
  await press('Нет аккаунта? Зарегистрироваться');
  await type('Email', 'busy@x.co'); await type('Пароль', 'secret123'); await type('Повторите пароль', 'secret123');
  await press('Создать аккаунт');
  expect(has('Этот email уже зарегистрирован. Попробуйте войти.')).toBe(true);
  expect(has('Войти в существующий аккаунт')).toBe(true);
});
