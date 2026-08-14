import type {Pedido, EstadoPedido} from '../domain/models/Pedido';

export type PedidoAction =
  | {type: 'AGREGAR_PEDIDO'; payload: Pedido}
  | {type: 'ACTUALIZAR_PEDIDO'; payload: Pedido}
  | {type: 'ELIMINAR_PEDIDO'; payload: string}
  | {type: 'CAMBIAR_ESTADO'; payload: {id: string; estado: EstadoPedido}};

export function createPedidoDraft(data: Omit<Pedido, 'id' | 'fechaRegistro'>): Pedido {
  return {
    ...data,
    id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
    fechaRegistro: new Date().toISOString(),
  };
}

export function pedidoReducer(state: Pedido[], action: PedidoAction): Pedido[] {
  switch (action.type) {
    case 'AGREGAR_PEDIDO': return [action.payload, ...state];
    case 'ACTUALIZAR_PEDIDO': return state.map(item => (item.id === action.payload.id ? action.payload : item));
    case 'ELIMINAR_PEDIDO': return state.filter(item => item.id !== action.payload);
    case 'CAMBIAR_ESTADO': return state.map(item => item.id === action.payload.id ? {...item, estado: action.payload.estado} : item);
    default: return state;
  }
}

export const initialPedidos: Pedido[] = [
  createPedidoDraft({
    tipoAtencion: 'MESA',
    clienteNombre: 'Cliente',
    numeroMesa: '4',
    personalServicio: 'Chocola',
    producto: 'Strawberry Shortcake',
    descripcion: 'Con extra fresas',
    prioridad: 'ALTA',
    estado: 'PENDIENTE',
    cantidad: 1,
    precio: 20,
  }),
  createPedidoDraft({
    tipoAtencion: 'PARA_LLEVAR',
    clienteNombre: 'Ana Gómez',
    telefono: '911222333',
    personalServicio: 'Azuki',
    producto: 'Matcha Frappé',
    descripcion: 'Leche de almendras, bien frío.',
    prioridad: 'NORMAL',
    estado: 'EN_PROCESO',
    cantidad: 2,
    precio: 18,
  }),
  createPedidoDraft({
    tipoAtencion: 'MESA',
    clienteNombre: 'Cliente',
    numeroMesa: '1',
    personalServicio: 'Vanilla',
    producto: 'Chocolate Cake',
    descripcion: 'Dos cucharitas, es para compartir.',
    prioridad: 'NORMAL',
    estado: 'PENDIENTE',
    cantidad: 1,
    precio: 25,
  }),
  createPedidoDraft({
    tipoAtencion: 'DELIVERY',
    clienteNombre: 'Ricardo Pérez',
    telefono: '987654321',
    direccionEntrega: 'Av. Larco 123, Miraflores',
    personalServicio: 'Coconut',
    producto: 'Macarons',
    descripcion: 'Empaque de regalo.',
    prioridad: 'NORMAL',
    estado: 'EN_CAMINO',
    cantidad: 6,
    precio: 3,
  }),
  createPedidoDraft({
    tipoAtencion: 'EVENTO',
    clienteNombre: 'Corporación Arca',
    telefono: '999888777',
    metodoEntregaEvento: 'ENVIO',
    direccionEntrega: 'Av. Javier Prado Este 456, San Isidro',
    personalServicio: 'Maple',
    producto: 'Tarta de Frutas',
    descripcion: 'Llegar por la puerta posterior.',
    prioridad: 'ALTA',
    estado: 'EN_CAMINO',
    cantidad: 1,
    precio: 45,
  }),
  createPedidoDraft({
    tipoAtencion: 'DELIVERY',
    clienteNombre: 'Lucía Fernández',
    telefono: '933444555',
    direccionEntrega: 'Calle Las Camelias 789, Lince',
    personalServicio: 'Cinnamon',
    producto: 'Cupcakes',
    descripcion: 'Dejar en recepción.',
    prioridad: 'NORMAL',
    estado: 'EN_PROCESO',
    cantidad: 4,
    precio: 8,
  }),
  createPedidoDraft({
    tipoAtencion: 'MESA',
    clienteNombre: 'Cliente',
    numeroMesa: '12',
    personalServicio: 'Chocola',
    producto: 'Chocolate Cake',
    descripcion: 'Mesa de cumpleaños.',
    prioridad: 'NORMAL',
    estado: 'ENTREGADO',
    cantidad: 1,
    precio: 30,
  }),
  createPedidoDraft({
    tipoAtencion: 'DELIVERY',
    clienteNombre: 'Marcos Ruiz',
    telefono: '922111000',
    direccionEntrega: 'Malecón Cisneros 101, Miraflores',
    personalServicio: 'Vanilla',
    producto: 'Té Darjeeling',
    descripcion: '',
    prioridad: 'BAJA',
    estado: 'ENTREGADO',
    cantidad: 2,
    precio: 10,
  }),
  createPedidoDraft({
    tipoAtencion: 'PARA_LLEVAR',
    clienteNombre: 'Elena Torres',
    telefono: '966555444',
    personalServicio: 'Azuki',
    producto: 'Croissant Clásico',
    descripcion: 'Caliente por favor.',
    prioridad: 'NORMAL',
    estado: 'ENTREGADO',
    cantidad: 3,
    precio: 7,
  }),
  createPedidoDraft({
    tipoAtencion: 'MESA',
    clienteNombre: 'Cliente',
    numeroMesa: '7',
    personalServicio: 'Maple',
    producto: 'Parfait de Vainilla',
    descripcion: 'Sin jalea.',
    prioridad: 'NORMAL',
    estado: 'ENTREGADO',
    cantidad: 1,
    precio: 18,
  }),
];