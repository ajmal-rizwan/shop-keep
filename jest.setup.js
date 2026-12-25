/* eslint-env jest */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: { getCurrentPosition: jest.fn() },
}));
jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { open: jest.fn(() => Promise.resolve({ success: true })) },
}));
jest.mock('react-native-camera-kit', () => ({ Camera: 'Camera' }));
// Tests must never call the real product databases.
global.fetch = jest.fn(() => Promise.resolve({ ok: false }));
