import NetInfo from '@react-native-community/netinfo';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, getFirestore, setDoc, query, orderBy } from 'firebase/firestore';
import { APP_CONFIG } from './config';

export const firebaseConfig = APP_CONFIG.firebaseConfig;

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
const db = getFirestore(app);

export const firebaseStatus = {
  enabled: !!db,
  message: db ? 'Firestore real conectado y listo para sincronizar.' : 'Firebase no configurado.',
  projectId: APP_CONFIG.firebaseConfig.projectId,
};

export const firebaseService = {
  async ping(): Promise<{ ok: boolean; projectId: string; message: string }> {
    try {
      const online = await this.isOnline();
      return {
        ok: online && !!db,
        projectId: firebaseConfig.projectId,
        message: online ? firebaseStatus.message : 'Sin conexión a internet. Se guardará localmente y se sincronizará luego.',
      };
    } catch {
      return {
        ok: false,
        projectId: firebaseConfig.projectId,
        message: 'Firebase no disponible temporalmente.',
      };
    }
  },

  async isOnline(): Promise<boolean> {
    const state = await NetInfo.fetch();
    return !!state.isConnected;
  },

  async syncPedido(pedido: any): Promise<any> {
    if (!db) {
      throw new Error('Firestore no disponible');
    }

    const payload = {
      ...pedido,
      syncedAt: new Date().toISOString(),
    };

    await setDoc(doc(db, APP_CONFIG.firestoreCollection, pedido.id), payload);
    return payload;
  },

  async syncPendingPedidos(pending: Array<{ id: string; action: 'create' | 'update' | 'delete'; payload?: any }>): Promise<void> {
    if (!db) {
      throw new Error('Firestore no disponible');
    }

    for (const item of pending) {
      if (item.action === 'delete') {
        await deleteDoc(doc(db, APP_CONFIG.firestoreCollection, item.id));
      } else if (item.payload) {
        await this.syncPedido(item.payload);
      }
    }
  },

  async fetchPedidos(): Promise<any[]> {
    if (!db) {
      return [];
    }

    const pedidosRef = collection(db, APP_CONFIG.firestoreCollection);
    const q = query(pedidosRef, orderBy('fechaRegistro', 'desc'));
    const snapshot = await getDocs(q);

    return snapshot.docs.map((docSnap) => ({
      ...docSnap.data(),
      id: docSnap.id,
    }));
  },
};
