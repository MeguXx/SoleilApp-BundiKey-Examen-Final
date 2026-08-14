import {APP_CONFIG, getApiBaseUrl} from '../src/infrastructure/config';

describe('remote integration config', () => {
  it('uses a default local backend url for Android emulators', () => {
    expect(APP_CONFIG.apiBaseUrl).toBeTruthy();
    expect(getApiBaseUrl()).toBe('http://10.0.2.2:3001');
  });
});
