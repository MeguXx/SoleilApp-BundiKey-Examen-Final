import SQLite from 'react-native-sqlite-storage';

SQLite.enablePromise(true);

export type PendingSyncAction = 'create' | 'update' | 'delete';

export const getDBConnection = async () => {
  return SQLite.openDatabase({
    name: 'bundikey.db',
    location: 'default',
  });
};

export const createTable = async (db: any) => {
  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id TEXT PRIMARY KEY NOT NULL,
      tipoAtencion TEXT,
      clienteNombre TEXT,
      telefono TEXT,
      numeroMesa TEXT,
      direccionEntrega TEXT,
      metodoEntregaEvento TEXT,
      personalServicio TEXT,
      producto TEXT,
      descripcion TEXT,
      prioridad TEXT,
      estado TEXT,
      fechaRegistro TEXT,
      cantidad INTEGER,
      precio REAL,
      distrito TEXT
    )
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS pending_sync (
      id TEXT PRIMARY KEY NOT NULL,
      action TEXT NOT NULL,
      payload TEXT NOT NULL,
      createdAt TEXT NOT NULL
    )
  `);
};

export const selectPedidos = async (db: any) => {
  const result = await db.executeSql('SELECT * FROM pedidos ORDER BY fechaRegistro DESC');
  const rows: any[] = [];

  result.forEach((res: any) => {
    for (let i = 0; i < res.rows.length; i += 1) {
      rows.push(res.rows.item(i));
    }
  });

  return rows;
};

export const insertPedidoLocal = async (db: any, pedido: any) => {
  await db.executeSql(
    `INSERT OR REPLACE INTO pedidos (
      id, tipoAtencion, clienteNombre, telefono, numeroMesa, direccionEntrega, metodoEntregaEvento,
      personalServicio, producto, descripcion, prioridad, estado, fechaRegistro, cantidad, precio, distrito
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      pedido.id,
      pedido.tipoAtencion ?? 'MESA',
      pedido.clienteNombre ?? '',
      pedido.telefono ?? '',
      pedido.numeroMesa ?? '',
      pedido.direccionEntrega ?? '',
      pedido.metodoEntregaEvento ?? '',
      pedido.personalServicio ?? '',
      pedido.producto ?? '',
      pedido.descripcion ?? '',
      pedido.prioridad ?? 'NORMAL',
      pedido.estado ?? 'PENDIENTE',
      pedido.fechaRegistro ?? new Date().toISOString(),
      pedido.cantidad ?? 1,
      pedido.precio ?? 0,
      pedido.distrito ?? '',
    ],
  );
};

export const deletePedidoLocal = async (db: any, id: string) => {
  await db.executeSql('DELETE FROM pedidos WHERE id = ?', [id]);
};

export const queuePendingSync = async (db: any, id: string, action: PendingSyncAction, payload: any) => {
  await db.executeSql(
    'INSERT OR REPLACE INTO pending_sync (id, action, payload, createdAt) VALUES (?, ?, ?, ?)',
    [id, action, JSON.stringify(payload), new Date().toISOString()],
  );
};

export const fetchPendingSync = async (db: any) => {
  const result = await db.executeSql('SELECT * FROM pending_sync ORDER BY createdAt ASC');
  const rows: Array<{ id: string; action: PendingSyncAction; payload: any }> = [];

  result.forEach((res: any) => {
    for (let i = 0; i < res.rows.length; i += 1) {
      const row = res.rows.item(i);
      rows.push({
        id: row.id,
        action: row.action,
        payload: JSON.parse(row.payload),
      });
    }
  });

  return rows;
};

export const clearPendingSync = async (db: any, id: string) => {
  await db.executeSql('DELETE FROM pending_sync WHERE id = ?', [id]);
};
