import React, {useMemo, useState, useEffect, useRef} from 'react';
import {Animated, Alert, FlatList, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View, Image} from 'react-native';
import type {Pedido} from '../../domain/models/Pedido';
import {usePedido} from '../../infrastructure/PedidoContext';

const COLORS = { chocolate: '#412C27', crema: '#FFFAF2', caramelo: '#D9A05B', moca: '#A67B5B', fresa: '#E68A8C', blanco: '#FFFFFF', vainilla: '#E3C9B3', azul: '#4A7C82', verde: '#5B8A5A', gris: '#A0A0A0', rojo: '#C85A5A' };

function getEstadoColor(estado: Pedido['estado']) {
  switch (estado) {
    case 'ENTREGADO': return COLORS.moca;
    case 'EN_PROCESO': return COLORS.fresa;
    case 'EN_CAMINO': return COLORS.azul;
    case 'CANCELADO': return COLORS.rojo;
    default: return COLORS.caramelo;
  }
}

const getDistrito = (direccion: string) => {
  if (!direccion) return '';
  const partes = direccion.split(',');
  return partes.length > 1 ? partes[partes.length - 1].trim() : 'Lima';
};

let activeTabSaved: 'SALA' | 'ENVIOS' | 'HISTORIAL' = 'SALA';

type DeliveryState = { timeLeft: number, status: 'YENDO' | 'ENTREGANDO' | 'VOLVIENDO', maxTime: number };
const activeDeliveries: Record<string, DeliveryState> = {};

export default function ListadoScreen({navigation}: {navigation: any}) {
  const {pedidos, cambiarEstado} = usePedido();
  
  const [activeTab, setActiveTab] = useState(activeTabSaved);
  const [query, setQuery] = useState('');
  const [tick, setTick] = useState(0); 
  const [trackingPedido, setTrackingPedido] = useState<Pedido | null>(null);
  const [selectedPedido, setSelectedPedido] = useState<Pedido | null>(null);

  const modalProgress = useRef(new Animated.Value(0)).current;

  const changeTab = (tab: typeof activeTabSaved) => {
    setActiveTab(tab);
    activeTabSaved = tab;
    setQuery(''); // Limpia la búsqueda al cambiar de pestaña
  };

  useEffect(() => {
    const interval = setInterval(() => {
      let changed = false;

      Object.keys(activeDeliveries).forEach(id => {
        const d = activeDeliveries[id];
        
        if (d.timeLeft > 0) {
          d.timeLeft -= 1;
          changed = true;
        } else {
          if (d.status === 'YENDO') {
            d.status = 'ENTREGANDO';
            d.timeLeft = 2;
            d.maxTime = 2;
            changed = true;
          } 
          else if (d.status === 'ENTREGANDO') {
            d.status = 'VOLVIENDO';
            d.timeLeft = 10;
            d.maxTime = 10;
            changed = true;
            cambiarEstado(id, 'ENTREGADO');
          } 
          else if (d.status === 'VOLVIENDO') {
            delete activeDeliveries[id];
            changed = true;
          }
        }
      });

      if (changed) setTick(t => t + 1);
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  useEffect(() => {
    pedidos.forEach(p => {
      if (p.estado === 'EN_CAMINO' && !activeDeliveries[p.id]) {
        activeDeliveries[p.id] = { timeLeft: 15, status: 'YENDO', maxTime: 15 };
      }
    });
  }, [pedidos]);

  useEffect(() => {
    if (trackingPedido && activeDeliveries[trackingPedido.id]) {
      const d = activeDeliveries[trackingPedido.id];
      let targetVal = 1 - (d.timeLeft / d.maxTime);
      
      if (d.status === 'ENTREGANDO') targetVal = 1; 
      if (d.status === 'VOLVIENDO') targetVal = 1 - targetVal; 

      Animated.timing(modalProgress, {
        toValue: targetVal,
        duration: 1000, 
        useNativeDriver: false
      }).start();
    }
  }, [trackingPedido, tick, modalProgress]);

  const filteredPedidos = useMemo(() => {
    let result = pedidos;
    
    if (activeTab === 'SALA') {
      result = result.filter(p => p.estado !== 'ENTREGADO' && (p.tipoAtencion === 'MESA' || p.tipoAtencion === 'PARA_LLEVAR'));
    } 
    else if (activeTab === 'ENVIOS') {
      result = result.filter(p => 
        (p.tipoAtencion === 'DELIVERY' || p.tipoAtencion === 'EVENTO') && 
        (p.estado !== 'ENTREGADO' || activeDeliveries[p.id])
      );
    } 
    else if (activeTab === 'HISTORIAL') {
      result = result.filter(p => p.estado === 'ENTREGADO' && !activeDeliveries[p.id]);
    }

    const normalized = query.trim().toLowerCase();
    if (normalized) {
      result = result.filter(p => 
        (p.clienteNombre && p.clienteNombre.toLowerCase().includes(normalized)) || 
        (p.producto && p.producto.toLowerCase().includes(normalized)) ||
        (p.numeroMesa && p.numeroMesa.includes(normalized)) ||
        (p.direccionEntrega && p.direccionEntrega.toLowerCase().includes(normalized))
      );
    }
    return result;
  }, [pedidos, query, activeTab, tick]);

  const renderItem = ({item}: {item: Pedido}) => {
    const title = item.tipoAtencion === 'MESA' ? `Mesa ${item.numeroMesa}` : item.clienteNombre;
    const isEnvio = item.tipoAtencion === 'DELIVERY' || (item.tipoAtencion === 'EVENTO' && item.metodoEntregaEvento === 'ENVIO');
    const deliveryState = activeDeliveries[item.id];
    
    return (
      <TouchableOpacity style={styles.card} onPress={() => { setSelectedPedido(item); }}>
        <View style={styles.cardHeader}>
          <Text style={styles.clientName}>{title} <Text style={styles.tipoAtencion}>({item.tipoAtencion.replace('_', ' ')})</Text></Text>
          {item.telefono && <Text style={styles.phone}>{item.telefono}</Text>}
        </View>
        
        {isEnvio && item.direccionEntrega && (
          <Text style={styles.distritoText}>📍 Destino: <Text style={styles.boldText}>{getDistrito(item.direccionEntrega)}</Text></Text>
        )}
        
        <Text style={styles.description}>Atendido por: <Text style={styles.boldText}>{item.personalServicio}</Text></Text>
        <Text style={styles.description}>Pedido: {item.producto}</Text>
        <Text style={styles.description}>Cantidad: {item.cantidad} · Precio: S/ {item.precio.toFixed(2)}</Text>

        {isEnvio && deliveryState && (
          <Text style={styles.etaCardText}>
            {deliveryState.status === 'YENDO' ? `⏱ Llegando en ${deliveryState.timeLeft} min` : 
             deliveryState.status === 'ENTREGANDO' ? `📦 Entregando pedido...` : 
             `🔁 Retornando (${deliveryState.timeLeft} min)`}
          </Text>
        )}
        
        <View style={styles.chipRow}>
          <View style={[styles.chip, {backgroundColor: getEstadoColor(item.estado)}]}>
            <Text style={styles.chipText}>{item.estado.replace('_', ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}</Text>
          </View>
          
          {item.tipoAtencion === 'PARA_LLEVAR' && item.estado !== 'ENTREGADO' && (
            <TouchableOpacity style={[styles.actionBtn, {backgroundColor: COLORS.caramelo}]} onPress={() => {
              Alert.alert('Pedido listo', `El pedido de ${item.clienteNombre || 'cliente'} está listo para recoger.`, [
                {text: 'Cancelar', style: 'cancel'},
                {text: 'Confirmar', onPress: async () => { await cambiarEstado(item.id, 'EN_PROCESO'); }}
              ]);
            }}>
              <Text style={{color: COLORS.chocolate, fontWeight:'700', fontSize: 11}}>Listo para recoger</Text>
            </TouchableOpacity>
          )}

          {deliveryState && (
            <TouchableOpacity style={styles.trackButton} onPress={(e) => { e.stopPropagation(); setTrackingPedido(item); }}>
              <Text style={styles.trackButtonText}>📡 Rastreo</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const gpsLeftPosition = modalProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '85%']
  });

  const getStatusText = () => {
    if (!trackingPedido || !activeDeliveries[trackingPedido.id]) return '';
    const st = activeDeliveries[trackingPedido.id].status;
    if (st === 'YENDO') return '🛵 En camino a entregar pedido...';
    if (st === 'ENTREGANDO') return '📦 En la puerta entregando...';
    return '🔁 Pedido finalizado. Volviendo a tienda...';
  };

  // Lógica de Placeholder
  const getSearchPlaceholder = () => {
    if (activeTab === 'SALA') return 'Buscar mesa o pedido...';
    if (activeTab === 'ENVIOS') return 'Buscar delivery o pedido...';
    return 'Buscar en el historial...';
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Image 
          source={require('../../assets/Logo Amplio BundiKey.png')} 
          style={styles.logoTop}
          resizeMode="contain"
        />
        <View style={styles.topActions}>
          <TouchableOpacity style={styles.topActionBtn} onPress={() => navigation.navigate('catalogo')}>
            <Text style={styles.topActionText}>Catálogo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.topActionBtn} onPress={() => navigation.navigate('perfil')}>
            <Text style={styles.topActionText}>Perfil</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.tabWrapper}>
        <View style={styles.mainTabs}>
          <TouchableOpacity style={[styles.tab, activeTab === 'SALA' && styles.activeTab]} onPress={() => changeTab('SALA')}>
            <Text style={[styles.tabText, activeTab === 'SALA' && styles.activeTabText]}>Sala</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tab, activeTab === 'ENVIOS' && styles.activeTab]} onPress={() => changeTab('ENVIOS')}>
            <Text style={[styles.tabText, activeTab === 'ENVIOS' && styles.activeTabText]}>Delivery</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={[styles.historialTab, activeTab === 'HISTORIAL' && styles.activeHistorial]} onPress={() => changeTab('HISTORIAL')}>
          <Text style={styles.historialIcon}>🕒</Text>
        </TouchableOpacity>
      </View>

      <TextInput 
        placeholder={getSearchPlaceholder()} 
        placeholderTextColor={COLORS.moca} 
        value={query} 
        onChangeText={setQuery} 
        style={styles.searchInput} 
      />
      
      <FlatList
        data={filteredPedidos}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={styles.emptyText}>No hay pedidos en esta categoría.</Text>}
      />
      
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('formulario', {pedido: null})}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Modal Detalle Sala */}
      <Modal visible={!!selectedPedido} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Detalle del Pedido</Text>
            <Text style={styles.modalSubtitle}>{selectedPedido?.clienteNombre || `Mesa ${selectedPedido?.numeroMesa}`}</Text>
            <Text style={{color: COLORS.chocolate, fontSize: 16}}>Producto: <Text style={{fontWeight: '700'}}>{selectedPedido?.producto}</Text></Text>
            <Text style={{color: COLORS.chocolate, marginTop: 6}}>Cantidad: {selectedPedido?.cantidad} · Total: S/ {selectedPedido?.precio.toFixed(2)}</Text>
            <Text style={{color: COLORS.moca, marginTop: 8, fontStyle: 'italic'}}>Estado: {selectedPedido?.estado.replace('_', ' ')}</Text>

            <View style={{flexDirection:'row', marginTop: 24}}>
              <TouchableOpacity style={[styles.modalAction, {backgroundColor: COLORS.chocolate, marginRight:10}]} onPress={() => { if (selectedPedido) { navigation.navigate('formulario', {pedido: selectedPedido}); setSelectedPedido(null); } }}>
                <Text style={{color: COLORS.blanco, fontWeight:'800'}}>Editar Pedido</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalAction, {backgroundColor: COLORS.vainilla}]} onPress={() => setSelectedPedido(null)}>
                <Text style={{color: COLORS.chocolate, fontWeight:'800'}}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Rastreo */}
      <Modal visible={!!trackingPedido && !!(trackingPedido && activeDeliveries[trackingPedido.id])} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Rastreo de {trackingPedido?.personalServicio}</Text>
            <Text style={styles.modalSubtitle}>Destino: {trackingPedido?.direccionEntrega}</Text>
            
            <View style={styles.statusBox}>
              <Text style={styles.statusBoxText}>{getStatusText()}</Text>
            </View>

            <View style={styles.mapContainer}>
              <View style={styles.routeLine} />
              <Animated.View style={[
                styles.deliveryVehicle, 
                { left: gpsLeftPosition, transform: [{ scaleX: activeDeliveries[trackingPedido?.id || '']?.status === 'VOLVIENDO' ? -1 : 1 }] } 
              ]}>
                <Text style={styles.vehicleIcon}>🛵</Text>
              </Animated.View>
              <Text style={styles.storeIcon}>🏪</Text>
              <Text style={styles.destinationIcon}>🏠</Text>
            </View>
            
            <Text style={styles.etaText}>
              {activeDeliveries[trackingPedido?.id || '']?.status === 'ENTREGANDO' 
                ? 'Llegó al destino' 
                : `Tiempo restante: ${activeDeliveries[trackingPedido?.id || '']?.timeLeft || 0} min`}
            </Text>
            
            <TouchableOpacity style={styles.closeModalButton} onPress={() => setTrackingPedido(null)}>
              <Text style={styles.closeModalText}>Cerrar Rastreo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.crema, paddingHorizontal: 16, paddingTop: 10 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  logoTop: { width: 130, height: 45 },
  topActions: { flexDirection: 'row', gap: 8 },
  topActionBtn: { backgroundColor: COLORS.chocolate, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  topActionText: { color: COLORS.blanco, fontWeight: '700', fontSize: 11 },
  
  tabWrapper: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 10 },
  mainTabs: { flex: 1, flexDirection: 'row', backgroundColor: COLORS.vainilla, borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  activeTab: { backgroundColor: COLORS.chocolate },
  tabText: { color: COLORS.chocolate, fontWeight: '700', fontSize: 13 },
  activeTabText: { color: COLORS.blanco },
  
  historialTab: { backgroundColor: COLORS.vainilla, padding: 10, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  activeHistorial: { backgroundColor: COLORS.moca },
  historialIcon: { fontSize: 18 },

  searchInput: { borderWidth: 1, borderColor: COLORS.vainilla, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: COLORS.blanco, color: COLORS.chocolate, marginBottom: 15, fontSize: 14 },
  listContent: { paddingBottom: 90 },
  card: { backgroundColor: COLORS.blanco, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#EAE0D5', elevation: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  clientName: { fontSize: 16, fontWeight: '800', color: COLORS.chocolate },
  tipoAtencion: { fontSize: 11, fontWeight: '600', color: COLORS.moca },
  phone: { color: COLORS.moca, fontSize: 12 },
  distritoText: { fontSize: 13, color: COLORS.azul, marginBottom: 6, fontStyle: 'italic' },
  description: { fontSize: 14, color: '#5A2D22', marginBottom: 3 },
  boldText: { fontWeight: '700' },
  etaCardText: { fontSize: 12, color: COLORS.verde, fontWeight: '800', marginTop: 6, fontStyle: 'italic' },
  chipRow: { flexDirection: 'row', marginTop: 12, alignItems: 'center', justifyContent: 'space-between' },
  chip: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { color: COLORS.blanco, fontSize: 11, fontWeight: '800' },
  actionBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  trackButton: { backgroundColor: COLORS.verde, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  trackButtonText: { color: COLORS.blanco, fontSize: 11, fontWeight: '800' },
  emptyText: { textAlign: 'center', color: COLORS.moca, marginTop: 40, fontSize: 15 },
  fab: { position: 'absolute', right: 20, bottom: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.chocolate, justifyContent: 'center', alignItems: 'center', elevation: 5 },
  fabText: { color: COLORS.blanco, fontSize: 30, fontWeight: '300', marginTop: -2 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.crema, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, minHeight: 300, elevation: 10 },
  modalTitle: { fontSize: 22, fontWeight: '800', color: COLORS.chocolate, marginBottom: 4 },
  modalSubtitle: { fontSize: 15, color: COLORS.moca, marginBottom: 20 },
  modalAction: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  statusBox: { backgroundColor: COLORS.vainilla, padding: 12, borderRadius: 10, marginBottom: 20 },
  statusBoxText: { color: COLORS.chocolate, fontWeight: '700', textAlign: 'center', fontSize: 14 },
  mapContainer: { height: 60, justifyContent: 'center', marginVertical: 10, paddingHorizontal: 10 },
  routeLine: { height: 4, backgroundColor: COLORS.vainilla, width: '100%', position: 'absolute', top: 28, left: 10, borderRadius: 2 },
  storeIcon: { position: 'absolute', left: 0, fontSize: 24, top: 15 },
  destinationIcon: { position: 'absolute', right: 0, fontSize: 24, top: 15 },
  deliveryVehicle: { position: 'absolute', top: 10, zIndex: 10 },
  vehicleIcon: { fontSize: 30 },
  etaText: { textAlign: 'center', color: COLORS.moca, fontWeight: '700', fontSize: 14, marginTop: 15 },
  closeModalButton: { backgroundColor: COLORS.chocolate, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 30 },
  closeModalText: { color: COLORS.blanco, fontWeight: '800', fontSize: 16 },
});