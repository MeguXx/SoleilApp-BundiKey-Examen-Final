import {firebaseService, firebaseStatus} from '../src/infrastructure/firebase';

describe('offline sync flow', () => {
  it('exposes an enabled Firebase sync service for real persistence', async () => {
    expect(firebaseStatus.enabled).toBe(true);
    expect(typeof firebaseService.ping).toBe('function');
    expect(typeof firebaseService.syncPedido).toBe('function');
    expect(typeof firebaseService.syncPendingPedidos).toBe('function');
  });
});
