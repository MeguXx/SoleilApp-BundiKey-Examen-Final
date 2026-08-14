import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Pedido, EstadoPedido } from '../domain/models/Pedido';
import {
  clearPendingSync,
  createTable,
  deletePedidoLocal,
  fetchPendingSync,
  getDBConnection,
  insertPedidoLocal,
  queuePendingSync,
  selectPedidos,
} from './database';
import { firebaseService } from './firebase';

type PedidoContextValue = {
  pedidos: Pedido[];
  agregarPedido: (pedido: Omit<Pedido, 'id' | 'fechaRegistro'>) => Promise<void>;
  actualizarPedido: (pedido: Pedido) => Promise<void>;
  eliminarPedido: (id: string) => Promise<void>;
  cambiarEstado: (id: string, estado: EstadoPedido) => Promise<void>;
};

const PedidoContext = createContext<PedidoContextValue | undefined>(undefined);

export function PedidoProvider({ children }: { children: ReactNode }) {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);

  const loadPedidos = async () => {
    try {
      const db = await getDBConnection();
      const rows = await selectPedidos(db);
      setPedidos(rows);
    } catch (error) {
      console.error('Error cargando pedidos', error);
    }
  };

  const syncPending = async () => {
    try {
      const online = await firebaseService.isOnline();
      if (!online) {
        return;
      }

      const db = await getDBConnection();
      const pending = await fetchPendingSync(db);
      if (!pending.length) {
        return;
      }

      await firebaseService.syncPendingPedidos(pending);

      for (const item of pending) {
        await clearPendingSync(db, item.id);
      }

      await loadPedidos();
    } catch (error) {
      console.error('Error sincronizando cola local', error);
    }
  };

  const initDB = async () => {
    try {
      const db = await getDBConnection();
      await createTable(db);
      await loadPedidos();
      await syncPending();
    } catch (error) {
      console.error('Error iniciando DB', error);
    }
  };

  useEffect(() => {
    void initDB();
  }, []);

  useEffect(() => {
    let removeListener: (() => void) = () => undefined;

    const listen = async () => {
      try {
        const netinfo = await import('@react-native-community/netinfo');
        const unsubscribe = netinfo.default.addEventListener((state: any) => {
          if (state.isConnected) {
            void syncPending();
          }
        });
        removeListener = unsubscribe;
      } catch (error) {
        console.warn('NetInfo listener not available', error);
      }
    };

    void listen();
    return () => removeListener();
  }, []);

  const savePedidoLocally = async (pedido: Pedido, action: 'create' | 'update' | 'delete') => {
    const db = await getDBConnection();

    if (action === 'delete') {
      await deletePedidoLocal(db, pedido.id);
    } else {
      await insertPedidoLocal(db, pedido);
    }

    await queuePendingSync(db, pedido.id, action, pedido);
    await loadPedidos();

    const online = await firebaseService.isOnline();
    if (!online) {
      return;
    }

    try {
      if (action === 'delete') {
        await firebaseService.syncPendingPedidos([{ id: pedido.id, action: 'delete', payload: pedido }]);
        await clearPendingSync(db, pedido.id);
      } else {
        await firebaseService.syncPedido(pedido);
        await clearPendingSync(db, pedido.id);
      }
    } catch (error) {
      console.error('No se pudo sincronizar con Firebase, se mantiene en cola local.', error);
    }
  };

  const agregarPedido = async (pedidoData: Omit<Pedido, 'id' | 'fechaRegistro'>) => {
    if (!pedidoData || typeof pedidoData !== 'object' || !Object.keys(pedidoData).length) {
      console.error('agregarPedido llamado con pedidoData undefined o vacío');
      return;
    }

    const pedido: Pedido = {
      ...pedidoData,
      id: Date.now().toString(),
      fechaRegistro: new Date().toISOString(),
    };

    await savePedidoLocally(pedido, 'create');
  };

  const actualizarPedido = async (pedido: Pedido) => {
    await savePedidoLocally(pedido, 'update');
  };

  const eliminarPedido = async (id: string) => {
    const pedido = pedidos.find((item) => item.id === id);
    if (!pedido) {
      return;
    }

    await savePedidoLocally({ ...pedido, id }, 'delete');
  };

  const cambiarEstado = async (id: string, estado: EstadoPedido) => {
    const pedidoActual = pedidos.find((item) => item.id === id);
    if (!pedidoActual) {
      return;
    }

    const pedidoActualizado: Pedido = {
      ...pedidoActual,
      estado,
      fechaRegistro: pedidoActual.fechaRegistro ?? new Date().toISOString(),
    };

    await savePedidoLocally(pedidoActualizado, 'update');
  };

  return (
    <PedidoContext.Provider value={{ pedidos, agregarPedido, actualizarPedido, eliminarPedido, cambiarEstado }}>
      {children}
    </PedidoContext.Provider>
  );
}

export function usePedido() {
  const context = useContext(PedidoContext);
  if (!context) throw new Error('usePedido debe usarse dentro de un PedidoProvider');
  return context;
}
