jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native-url-polyfill/auto', () => ({}));
// Шрифты в тестах не загружаем (нативная загрузка недоступна), приложение считает их готовыми.
jest.mock('@expo-google-fonts/jost', () => ({ Jost_400Regular: 1, Jost_500Medium: 2, useFonts: () => [true, null] }));
