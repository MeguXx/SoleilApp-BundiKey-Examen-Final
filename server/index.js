const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const pedidos = [
  {
    id: 'demo-1',
    tipoAtencion: 'MESA',
    clienteNombre: 'Cliente Demo',
    telefono: '999888777',
    numeroMesa: '3',
    direccionEntrega: '',
    metodoEntregaEvento: 'RECOJO',
    personalServicio: 'Chocola',
    producto: '1 x Tarta de Fresas',
    descripcion: 'Pedido de demostración para API REST',
    prioridad: 'NORMAL',
    estado: 'PENDIENTE',
    fechaRegistro: new Date().toISOString(),
    cantidad: 1,
    precio: 35,
  },
];

const catalogo = [
  { id: 1, title: 'Club Sándwich', price: 25.0, category: 'Sándwiches' },
  { id: 2, title: 'Mixto Caliente', price: 5.0, category: 'Sándwiches' },
  { id: 3, title: 'Mixto Completo', price: 6.0, category: 'Sándwiches' },
  { id: 4, title: 'Pan con Pollo', price: 6.0, category: 'Sándwiches' },
  { id: 5, title: 'Tamal de Pollo (Solo)', price: 5.0, category: 'Sándwiches' },
  { id: 6, title: 'Tamal de Pollo', price: 6.0, category: 'Sándwiches' },
  { id: 7, title: 'Pan con Chicharrón', price: 12.0, category: 'Sándwiches' },
  { id: 8, title: 'Pan con Butifarra', price: 6.0, category: 'Sándwiches' },
  { id: 9, title: 'Pan con Salchicha Huachana', price: 5.0, category: 'Sándwiches' },
  { id: 10, title: 'Mixto Súper', price: 8.0, category: 'Sándwiches' },
  { id: 11, title: 'Omelette', price: 7.0, category: 'Sándwiches' },
  { id: 12, title: 'Salchipapa', price: 10.0, category: 'Sándwiches' },
  { id: 13, title: 'Empanada de pollo', price: 5.0, category: 'Pasteles Salados' },
  { id: 14, title: 'Empanada de carne', price: 5.0, category: 'Pasteles Salados' },
  { id: 15, title: 'Pastel de acelga', price: 5.0, category: 'Pasteles Salados' },
  { id: 16, title: 'Fresa', price: 6.5, category: 'Jugos' },
  { id: 17, title: 'Fresa con leche', price: 8.0, category: 'Jugos' },
  { id: 18, title: 'Papaya', price: 6.0, category: 'Jugos' },
  { id: 19, title: 'Papaya con leche', price: 7.5, category: 'Jugos' },
  { id: 20, title: 'Piña', price: 6.0, category: 'Jugos' },
  { id: 21, title: 'Naranja', price: 7.0, category: 'Jugos' },
  { id: 22, title: 'Limonada', price: 5.0, category: 'Jugos' },
  { id: 23, title: 'Surtido', price: 7.0, category: 'Jugos' },
  { id: 24, title: 'Café', price: 4.0, category: 'Bebidas Calientes' },
  { id: 25, title: 'Café con leche', price: 5.0, category: 'Bebidas Calientes' },
  { id: 26, title: 'Infusiones', price: 3.0, category: 'Bebidas Calientes' },
  { id: 27, title: 'Café Big', price: 5.5, category: 'Bebidas Calientes' },
  { id: 28, title: 'Café con leche Big', price: 6.5, category: 'Bebidas Calientes' },
  { id: 29, title: 'Capuccino', price: 6.0, category: 'Bebidas Calientes' },
  { id: 30, title: 'Capuccino con crema', price: 7.0, category: 'Bebidas Calientes' },
  { id: 31, title: 'Frapuccino', price: 7.0, category: 'Bebidas Calientes' },
  { id: 32, title: 'Chocolate caliente', price: 5.5, category: 'Bebidas Calientes' },
  { id: 33, title: 'Tartaleta de Fresa', price: 6.0, category: 'Postres' },
  { id: 34, title: 'Crema volteada', price: 4.0, category: 'Postres' },
  { id: 35, title: 'Torta de pecanas', price: 6.0, category: 'Postres' },
  { id: 36, title: 'Pie de manzana', price: 5.5, category: 'Postres' },
  { id: 37, title: 'Torta de chocolate', price: 6.0, category: 'Postres' },
  { id: 38, title: 'Mil hojas de fresa con chantillí', price: 6.0, category: 'Postres' },
  { id: 39, title: 'Torta helada', price: 6.0, category: 'Postres' },
  { id: 40, title: 'Tiramisú', price: 7.0, category: 'Postres' },
  { id: 41, title: 'Tres leches', price: 6.0, category: 'Postres' },
  { id: 42, title: 'Pie de limón', price: 5.5, category: 'Postres' },
  { id: 43, title: 'Selva negra', price: 6.0, category: 'Postres' },
  { id: 44, title: 'Tres leches de lúcuma', price: 6.0, category: 'Postres' },
  { id: 45, title: 'Trufa de chocolate', price: 4.0, category: 'Postres' },
  { id: 46, title: 'Pudin de chocolate y vainilla', price: 4.5, category: 'Postres' },
  { id: 47, title: 'Gelatina', price: 3.0, category: 'Postres' },
  { id: 48, title: 'Cheesecake de maracuyá', price: 8.0, category: 'Postres' },
  { id: 49, title: 'Machu Picchu', price: 16.0, category: 'Cocktails' },
  { id: 50, title: 'Pisco Sour', price: 15.0, category: 'Cocktails' },
  { id: 51, title: 'Cocktail de Algarrobina', price: 15.0, category: 'Cocktails' },
  { id: 52, title: 'Piña Colada', price: 15.0, category: 'Cocktails' },
  { id: 53, title: 'Chilcano', price: 13.0, category: 'Cocktails' },
  { id: 54, title: 'Cuba Libre', price: 13.0, category: 'Cocktails' },
  { id: 55, title: 'Perú Libre', price: 13.0, category: 'Cocktails' },
];

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'bundikey-api', timestamp: new Date().toISOString() });
});

app.get('/api/catalogo', (req, res) => {
  res.json(catalogo);
});

app.get('/api/pedidos', (req, res) => {
  res.json(pedidos);
});

app.post('/api/pedidos', (req, res) => {
  const pedido = { ...req.body, id: String(Date.now()) };
  pedidos.unshift(pedido);
  res.status(201).json(pedido);
});

app.put('/api/pedidos/:id', (req, res) => {
  const index = pedidos.findIndex((p) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Pedido no encontrado' });
  }

  pedidos[index] = { ...pedidos[index], ...req.body };
  res.json(pedidos[index]);
});

app.delete('/api/pedidos/:id', (req, res) => {
  const index = pedidos.findIndex((p) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Pedido no encontrado' });
  }

  const [removed] = pedidos.splice(index, 1);
  res.json({ deleted: true, pedido: removed });
});

app.listen(PORT, () => {
  console.log(`Bundikey API running on http://localhost:${PORT}`);
});
