import {APP_CONFIG} from './config';

export type ApiPedido = {
  id: string;
  tipoAtencion: string;
  clienteNombre: string;
  telefono?: string;
  numeroMesa?: string;
  direccionEntrega?: string;
  metodoEntregaEvento?: string;
  personalServicio: string;
  producto: string;
  descripcion: string;
  prioridad: string;
  estado: string;
  fechaRegistro: string;
  cantidad: number;
  precio: number;
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${APP_CONFIG.apiBaseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`API error ${response.status}: ${text}`);
  }

  return (await response.json()) as T;
}

export const api = {
  health: () => request<{ ok: boolean; service: string; timestamp: string }>('/health'),
  getCatalogo: () => request<Array<{ id: number; title: string; price: number; category: string }>>('/api/catalogo'),
  getPedidos: () => request<ApiPedido[]>('/api/pedidos'),
  createPedido: (pedido: Partial<ApiPedido>) => request<ApiPedido>('/api/pedidos', {
    method: 'POST',
    body: JSON.stringify(pedido),
  }),
  updatePedido: (id: string, pedido: Partial<ApiPedido>) => request<ApiPedido>(`/api/pedidos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(pedido),
  }),
  deletePedido: (id: string) => request<{ deleted: boolean; pedido: ApiPedido }>(`/api/pedidos/${id}`, {
    method: 'DELETE',
  }),
};
