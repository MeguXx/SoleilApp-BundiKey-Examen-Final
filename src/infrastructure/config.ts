export const APP_CONFIG = {
  apiBaseUrl: 'http://10.0.2.2:3001',
  firebaseConfig: {
    apiKey: 'AIzaSyBqRVkMpIJxKo7eb5lYNCKNotwhA5opxNM',
    authDomain: 'la-soleil-app.firebaseapp.com',
    projectId: 'la-soleil-app',
    storageBucket: 'la-soleil-app.firebasestorage.app',
    messagingSenderId: '960163889074',
    appId: '1:960163889074:web:ee52d74e311715454d2eab',
    measurementId: 'G-Q1SPXYJLJG',
  },
  firestoreCollection: 'pedidos',
};

export const getApiBaseUrl = () => APP_CONFIG.apiBaseUrl;
