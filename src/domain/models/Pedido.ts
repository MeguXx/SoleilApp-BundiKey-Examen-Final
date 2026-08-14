export type TipoAtencion = 'MESA' | 'DELIVERY' | 'EVENTO' | 'PARA_LLEVAR';
export type Prioridad = 'BAJA' | 'NORMAL' | 'ALTA';
export type EstadoPedido = 'PENDIENTE' | 'EN_PROCESO' | 'EN_CAMINO' | 'ENTREGADO' | 'CANCELADO';

export interface Pedido {
  id: string;
  tipoAtencion: TipoAtencion;
  clienteNombre: string;
  telefono?: string;
  numeroMesa?: string;
  direccionEntrega?: string;
  distrito?: string;
  metodoEntregaEvento?: 'RECOJO' | 'ENVIO';
  personalServicio: string;
  producto: string;
  descripcion: string;
  prioridad: Prioridad;
  estado: EstadoPedido;
  fechaRegistro: string;
  cantidad: number;
  precio: number;
}