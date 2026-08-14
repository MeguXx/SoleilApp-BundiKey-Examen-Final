import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type {TipoAtencion, EstadoPedido} from '../../domain/models/Pedido';
import {useCatalog} from '../../infrastructure/CatalogContext';
import {usePedido} from '../../infrastructure/PedidoContext';

const COLORS = { chocolate: '#412C27', crema: '#FFFAF2', caramelo: '#D9A05B', moca: '#A67B5B', fresa: '#E68A8C', blanco: '#FFFFFF', vainilla: '#E3C9B3', rojo: '#C85A5A', gris: '#A0A0A0' };

const tipoAtencionOptions: TipoAtencion[] = ['MESA', 'PARA_LLEVAR', 'DELIVERY', 'EVENTO'];
const estadoOptions: EstadoPedido[] = ['PENDIENTE', 'EN_PROCESO', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO'];
const staffOptions = ['Personal 1', 'Personal 2'];
const mesas = Array.from({length: 12}, (_, i) => (i + 1).toString());

export default function FormularioPedidoScreen({route, navigation}: {route: any; navigation: any}) {
  const {pedido} = route.params ?? {};
  const {products: productos} = useCatalog();
  const {pedidos, agregarPedido, actualizarPedido, eliminarPedido} = usePedido();

  const isReadOnly = pedido?.estado === 'ENTREGADO' || pedido?.estado === 'CANCELADO';
  const isEditing = useMemo(() => Boolean(pedido), [pedido]);

  const [form, setForm] = useState({
    tipoAtencion: pedido?.tipoAtencion || 'MESA',
    clienteNombre: pedido?.clienteNombre || '',
    telefono: pedido?.telefono || '',
    numeroMesa: pedido?.numeroMesa || '', 
    direccionEntrega: pedido?.direccionEntrega || '',
    distrito: pedido?.distrito || 'Lince',
    metodoEntregaEvento: pedido?.metodoEntregaEvento || 'RECOJO',
    personalServicio: pedido?.personalServicio || '', 
    producto: pedido?.producto || '', 
    cantidad: pedido?.cantidad?.toString() || '1',
    precio: pedido?.precio?.toString() || '0.00',
    descripcion: pedido?.descripcion || '',
    prioridad: pedido?.prioridad || 'NORMAL',
    estado: pedido?.estado || 'PENDIENTE',
  });

  const [selectedItems, setSelectedItems] = React.useState<Array<{name:string; qty:number; price:number}>>(
    pedido?.producto
      ? String(pedido.producto).split(',').map(s => {
          const m = String(s).trim().match(/^(\d+)\s*x\s*(.+)$/i);
          if (m) {
            const itemName = m[2].trim();
            const catalogItem = productos.find((prod) => prod.title === itemName);
            return { name: itemName, qty: Number(m[1]), price: (catalogItem?.price ?? Number(pedido.precio)) || 0 };
          }
          const itemName = s.trim();
          const catalogItem = productos.find((prod) => prod.title === itemName);
          return { name: itemName, qty: 1, price: (catalogItem?.price ?? Number(pedido.precio)) || 0 };
        })
      : []
  );

  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});
  const categories = useMemo(() => {
    return productos.reduce<Record<string, typeof productos>>((acc, item) => {
      if (!acc[item.category]) {
        acc[item.category] = [];
      }
      acc[item.category].push(item);
      return acc;
    }, {});
  }, [productos]);

  const isCategoryOpen = (category: string) => openCategories[category] !== false;
  const toggleCategory = (category: string) => setOpenCategories((prev) => ({ ...prev, [category]: !isCategoryOpen(category) }));

  useEffect(() => {
    if (!selectedItems.length) return;
    setSelectedItems((current) =>
      current.map((item) => {
        const catalogItem = productos.find((prod) => prod.title === item.name);
        return catalogItem ? { ...item, price: catalogItem.price } : item;
      }),
    );
  }, [productos, selectedItems.length]);

  const [confirmModalVisible, setConfirmModalVisible] = React.useState(false);
  const [selectedDistrito, setSelectedDistrito] = React.useState<string>(pedido?.distrito || 'Lince');
  const pendingPedidoRef = useRef<any>(null);

  const isEnvio = form.tipoAtencion === 'DELIVERY' || form.tipoAtencion === 'EVENTO';

  const handleSave = () => {
    if (form.tipoAtencion === 'MESA' && !form.numeroMesa) return Alert.alert('Error', 'Selecciona el número de mesa.');
    if (!form.clienteNombre.trim()) return Alert.alert('Error', 'El nombre del cliente es obligatorio para el examen.');
    if (form.tipoAtencion === 'DELIVERY' && !form.direccionEntrega.trim()) return Alert.alert('Error', 'Ingresa la dirección para el Delivery.');
    if (!form.personalServicio) return Alert.alert('Error', 'Selecciona quién atendió el pedido.');
    if (!form.producto) return Alert.alert('Error', 'Selecciona al menos un producto del menú.');
    if (isNaN(Number(form.cantidad)) || Number(form.cantidad) <= 0) return Alert.alert('Error', 'La cantidad debe ser un número mayor a 0.');
    if (isNaN(Number(form.precio)) || Number(form.precio) < 0) return Alert.alert('Error', 'El precio debe ser un número válido.');

    // compute totals
    const items = selectedItems.length ? selectedItems : (form.producto ? [{ name: form.producto, qty: Number(form.cantidad) || 1, price: Number(form.precio) || 0 }] : []);
    const itemsTotal = items.reduce((s, it) => s + (it.qty * it.price), 0);
    const districtFees: Record<string, number> = { Lince: 3, Miraflores: 5, 'San Isidro': 6, Surco: 7, Barranco: 6, 'San Borja': 5, Magdalena: 6 };
    const deliveryFee = form.tipoAtencion === 'DELIVERY' ? (districtFees[form.distrito || selectedDistrito] ?? 6) : 0;

    const productoFinal = items.map(it => `${it.qty} x ${it.name}`).join(', ');

    const pedidoFinal = {
      ...form,
      producto: productoFinal,
      cantidad: items.reduce((s, it) => s + it.qty, 0),
      precio: Number((itemsTotal + deliveryFee).toFixed(2)),
      estado: form.estado as EstadoPedido,
      distrito: form.distrito || selectedDistrito,
    };

    // If it's delivery or para llevar show a confirmation modal before saving
    if (form.tipoAtencion === 'DELIVERY' || form.tipoAtencion === 'PARA_LLEVAR') {
      pendingPedidoRef.current = pedidoFinal;
      setConfirmModalVisible(true);
      return;
    }

    if (isEditing) {
      actualizarPedido({...pedido, ...pedidoFinal});
    } else {
      agregarPedido(pedidoFinal as any);
    }
    
    // Feedback visual exigido por la rúbrica
    Alert.alert('Éxito', isEditing ? 'Pedido actualizado en SQLite' : 'Pedido guardado en SQLite', [
      { text: 'OK', onPress: () => navigation.goBack() }
    ]);
  };

  const handleDelete = () => {
    Alert.alert('Eliminar', '¿Borrar este pedido de la base de datos local?', [
      {text: 'Cancelar', style: 'cancel'},
      {text: 'Eliminar', style: 'destructive', onPress: () => { 
        eliminarPedido(pedido.id); 
        Alert.alert('Eliminado', 'El pedido fue borrado correctamente.');
        navigation.goBack(); 
      }}
    ]);
  };

  const updateField = (field: string, value: any) => {
    if (!isReadOnly) setForm(prev => ({...prev, [field]: value}));
  };

  const findPriceFor = (name: string) => {
    const catalogItem = productos.find((item) => item.title === name);
    return catalogItem ? catalogItem.price : Number(form.precio) || 0;
  };

  const toggleProduct = (name: string) => {
    if (isReadOnly) return;
    setSelectedItems(prev => {
      const exists = prev.find(p => p.name === name);
      if (exists) {
        const next = prev.filter(p => p.name !== name);
        setForm(f => ({...f, producto: next.map(it => `${it.qty} x ${it.name}`).join(', ')}));
        return next;
      }
      const price = findPriceFor(name);
      const next = [...prev, { name, qty: 1, price }];
      setForm(f => ({...f, producto: next.map(it => `${it.qty} x ${it.name}`).join(', ')}));
      return next;
    });
  };

  const changeQty = (name: string, delta: number) => {
    if (isReadOnly) return;
    setSelectedItems(prev => {
      const next = prev.map(it => it.name === name ? {...it, qty: Math.max(1, Math.min(20, it.qty + delta))} : it);
      setForm(f => ({...f, producto: next.map(it => `${it.qty} x ${it.name}`).join(', ')}));
      return next;
    });
  };

  const persistPedido = async (pedidoFinal: any) => {
    if (!pedidoFinal || typeof pedidoFinal !== 'object') {
      Alert.alert('Error', 'No se pudo preparar el pedido. Intenta de nuevo.');
      return;
    }

    try {
      if (isEditing) {
        await actualizarPedido({...pedido, ...pedidoFinal});
      } else {
        await agregarPedido(pedidoFinal as any);
      }
      Alert.alert('Éxito', isEditing ? 'Pedido actualizado en SQLite' : 'Pedido guardado en SQLite', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'No se pudo guardar el pedido.');
    }
  };

  const confirmAndSave = async () => {
    const pedidoFinal = pendingPedidoRef.current;
    pendingPedidoRef.current = null;
    setConfirmModalVisible(false);

    if (!pedidoFinal || typeof pedidoFinal !== 'object') {
      Alert.alert('Error', 'No se pudo preparar el pedido. Intenta de nuevo.');
      return;
    }

    await persistPedido(pedidoFinal);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← Volver</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{isReadOnly ? 'Detalles del Historial' : isEditing ? 'Editar pedido' : 'Nuevo pedido'}</Text>

        {isReadOnly && (
          <View style={styles.readOnlyBanner}>
            <Text style={styles.readOnlyText}>Este pedido ya está finalizado y no puede ser modificado.</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>1. Detalles de Atención</Text>
        <View style={styles.optionRow}>
          {tipoAtencionOptions.map(opt => (
            <TouchableOpacity key={opt} activeOpacity={isReadOnly ? 1 : 0.2} style={[styles.optionChip, form.tipoAtencion === opt && styles.optionChipSelected, isReadOnly && form.tipoAtencion !== opt && styles.optionChipDisabled]} onPress={() => updateField('tipoAtencion', opt)}>
              <Text style={[form.tipoAtencion === opt ? styles.optionChipTextSelected : styles.optionChipText, isReadOnly && form.tipoAtencion !== opt && styles.textDisabled]}>{opt.replace('_', ' ')}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {form.tipoAtencion === 'MESA' && (
          <View style={styles.optionRow}>
            {mesas.map(mesa => (
              <TouchableOpacity key={mesa} activeOpacity={isReadOnly ? 1 : 0.2} style={[styles.optionChip, form.numeroMesa === mesa && styles.optionChipSelected, isReadOnly && form.numeroMesa !== mesa && styles.optionChipDisabled]} onPress={() => updateField('numeroMesa', mesa)}>
                <Text style={[form.numeroMesa === mesa ? styles.optionChipTextSelected : styles.optionChipText, isReadOnly && form.numeroMesa !== mesa && styles.textDisabled]}>Mesa {mesa}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        
        <TextInput style={[styles.input, isReadOnly && styles.inputDisabled]} editable={!isReadOnly} placeholder="Nombre del Cliente (Obligatorio)" value={form.clienteNombre} onChangeText={v => updateField('clienteNombre', v)} />
        <TextInput style={[styles.input, isReadOnly && styles.inputDisabled]} editable={!isReadOnly} placeholder="Celular (Opcional)" value={form.telefono} onChangeText={v => updateField('telefono', v)} keyboardType="phone-pad" maxLength={9} />

        {(form.tipoAtencion === 'DELIVERY' || form.tipoAtencion === 'EVENTO') && (
          <TextInput style={[styles.input, isReadOnly && styles.inputDisabled]} editable={!isReadOnly} placeholder="Dirección de entrega..." value={form.direccionEntrega} onChangeText={v => updateField('direccionEntrega', v)} />
        )}
        {(form.tipoAtencion === 'DELIVERY') && (
          <>
            <Text style={styles.districtLabel}>Selecciona el distrito</Text>
            <View style={styles.optionRow}>
              {['Lince','Miraflores','San Isidro','Surco','Barranco','San Borja','Magdalena'].map(d => (
                <TouchableOpacity key={d} style={[styles.optionChip, (form.distrito || selectedDistrito) === d && styles.optionChipSelected]} onPress={() => { updateField('distrito', d); setSelectedDistrito(d); }}>
                  <Text style={(form.distrito || selectedDistrito) === d ? styles.optionChipTextSelected : styles.optionChipText}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        <Text style={styles.sectionTitle}>2. Personal Asignado</Text>
        <View style={styles.optionRow}>
          {staffOptions.map(opt => {
            const disabled = isReadOnly ? (form.personalServicio !== opt) : false; 
            
            return (
              <TouchableOpacity key={opt} activeOpacity={isReadOnly ? 1 : 0.2} disabled={disabled} style={[styles.optionChip, form.personalServicio === opt && styles.optionChipSelected, disabled && styles.optionChipDisabled]} onPress={() => updateField('personalServicio', opt)}>
                <Text style={[form.personalServicio === opt ? styles.optionChipTextSelected : styles.optionChipText, disabled && styles.textDisabled]}>
                  {opt}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <Text style={styles.sectionTitle}>3. Producto Solicitado</Text>
        <Text style={styles.subLabel}>Selecciona los productos del catálogo</Text>
        {Object.keys(categories).map((category) => {
          const categoryProducts = categories[category];
          const selectedInCategory = selectedItems.filter((item) => categoryProducts.some((prod) => prod.title === item.name));
          const categoryOpen = isCategoryOpen(category);

          return (
            <View key={category} style={styles.categorySection}>
              <TouchableOpacity style={styles.categoryHeader} onPress={() => toggleCategory(category)}>
                <View>
                  <Text style={styles.categoryTitle}>{category}</Text>
                  <Text style={styles.categorySubtitle}>{selectedInCategory.length > 0 ? `${selectedInCategory.length} seleccionados` : `${categoryProducts.length} productos`}</Text>
                </View>
                <Text style={styles.categoryToggle}>{categoryOpen ? '▲' : '▼'}</Text>
              </TouchableOpacity>

              {categoryOpen ? (
                <View style={styles.optionRow}>
                  {categoryProducts.map((opt) => {
                    const sel = selectedItems.find((s) => s.name === opt.title);
                    return (
                      <View key={opt.id} style={styles.productOptionWrapper}>
                        <TouchableOpacity activeOpacity={isReadOnly ? 1 : 0.2} style={[styles.optionChip, sel && styles.optionChipSelected, isReadOnly && !sel && styles.optionChipDisabled]} onPress={() => toggleProduct(opt.title)}>
                          <Text style={[sel ? styles.optionChipTextSelected : styles.optionChipText, isReadOnly && !sel && styles.textDisabled]}>{opt.title}</Text>
                        </TouchableOpacity>
                        {sel && !isReadOnly && (
                          <View style={styles.productSelectedRow}>
                            <TouchableOpacity style={styles.qtyBtn} onPress={() => changeQty(sel.name, -1)}><Text style={styles.qtyText}>−</Text></TouchableOpacity>
                            <Text style={styles.qtyValue}>{sel.qty}</Text>
                            <TouchableOpacity style={styles.qtyBtn} onPress={() => changeQty(sel.name, 1)}><Text style={styles.qtyText}>+</Text></TouchableOpacity>
                            <Text style={styles.productPriceLabel}>{`S/ ${sel.price.toFixed(2)}`}</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.collapsedCategoryBody}>
                  {selectedInCategory.length > 0 ? (
                    selectedInCategory.map((item) => (
                      <View key={item.name} style={styles.productOptionWrapper}>
                        <TouchableOpacity activeOpacity={isReadOnly ? 1 : 0.2} style={[styles.optionChip, styles.optionChipSelected, isReadOnly && styles.optionChipDisabled]} onPress={() => toggleProduct(item.name)}>
                          <Text style={[styles.optionChipTextSelected, isReadOnly && styles.textDisabled]}>{item.name}</Text>
                        </TouchableOpacity>
                        {!isReadOnly && (
                          <View style={styles.productSelectedRow}>
                            <TouchableOpacity style={styles.qtyBtn} onPress={() => changeQty(item.name, -1)}><Text style={styles.qtyText}>−</Text></TouchableOpacity>
                            <Text style={styles.qtyValue}>{item.qty}</Text>
                            <TouchableOpacity style={styles.qtyBtn} onPress={() => changeQty(item.name, 1)}><Text style={styles.qtyText}>+</Text></TouchableOpacity>
                            <Text style={styles.productPriceLabel}>{`S/ ${item.price.toFixed(2)}`}</Text>
                          </View>
                        )}
                      </View>
                    ))
                  ) : (
                    <Text style={styles.collapsedEmptyText}>No hay productos seleccionados.</Text>
                  )}
                </View>
              )}
            </View>
          );
        })}

        {selectedItems.length > 0 && (
          <View style={styles.summaryBox}>
            <Text style={styles.summaryText}>Cantidad total: {selectedItems.reduce((sum, item) => sum + item.qty, 0)}</Text>
            <Text style={styles.summaryText}>Precio total: S/ {selectedItems.reduce((sum, item) => sum + item.qty * item.price, 0).toFixed(2)}</Text>
          </View>
        )}

        {selectedItems.length === 0 && (
          <View style={styles.rowFields}>
            <View style={styles.halfField}>
              <Text style={styles.subLabel}>Cantidad</Text>
              <TextInput style={[styles.input, isReadOnly && styles.inputDisabled]} editable={!isReadOnly} placeholder="Ej: 2" value={form.cantidad} onChangeText={v => updateField('cantidad', v)} keyboardType="numeric" />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.subLabel}>Precio Unitario (S/)</Text>
              <TextInput style={[styles.input, isReadOnly && styles.inputDisabled]} editable={!isReadOnly} placeholder="Ej: 15.50" value={form.precio} onChangeText={v => updateField('precio', v)} keyboardType="numeric" />
            </View>
          </View>
        )}

        <TextInput style={[styles.input, styles.textArea, isReadOnly && styles.inputDisabled]} editable={!isReadOnly} placeholder="Pedidos extras / Notas" multiline value={form.descripcion} onChangeText={v => updateField('descripcion', v)} />

        {isEditing && !isReadOnly && (
          <>
            <Text style={styles.sectionTitle}>4. Estado Operativo</Text>
            <View style={styles.optionRow}>
              {estadoOptions.map(opt => (
                <TouchableOpacity key={opt} style={[styles.optionChip, form.estado === opt && styles.optionChipSelected]} onPress={() => updateField('estado', opt)}>
                  <Text style={form.estado === opt ? styles.optionChipTextSelected : styles.optionChipText}>
                    {opt.replace('_', ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {!isReadOnly && (
          <>
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Guardar Pedido</Text>
            </TouchableOpacity>

            {isEditing && (
              <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
                <Text style={styles.deleteButtonText}>Eliminar Pedido</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      
      {/* Confirmation modal for delivery / para llevar */}
      <Modal visible={confirmModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Confirmar pedido</Text>
            <Text style={styles.modalSubtitle}>Revisa el resumen. Confirma para guardar en SQLite.</Text>
            <View style={styles.modalBody}>
              {(() => {
                const items = selectedItems.length ? selectedItems : (form.producto ? [{ name: form.producto, qty: Number(form.cantidad) || 1, price: Number(form.precio) || 0 }] : []);
                const itemsTotal = items.reduce((s, it) => s + (it.qty * it.price), 0);
                const districtFees: Record<string, number> = { Lince: 3, Miraflores: 5, 'San Isidro': 6, Surco: 7, Barranco: 6, 'San Borja': 5, Magdalena: 6 };
                const deliveryFee = form.tipoAtencion === 'DELIVERY' ? (districtFees[form.distrito || selectedDistrito] ?? 6) : 0;
                return (
                  <>
                    {items.map(it => (
                      <View key={it.name} style={styles.modalItemRow}>
                        <Text style={styles.modalItemText}>{`${it.qty}× ${it.name}`}</Text>
                        <Text style={styles.modalItemText}>S/ {(it.qty * it.price).toFixed(2)}</Text>
                      </View>
                    ))}
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text style={styles.modalRowText}>Subtotal</Text>
                      <Text style={styles.modalRowText}>S/ {itemsTotal.toFixed(2)}</Text>
                    </View>
                    {form.tipoAtencion === 'DELIVERY' && (
                      <View style={styles.modalRowWithMargin}>
                        <Text style={styles.modalRowText}>Delivery ({form.distrito || selectedDistrito})</Text>
                        <Text style={styles.modalRowText}>S/ {deliveryFee.toFixed(2)}</Text>
                      </View>
                    )}
                    <View style={styles.modalTotalRow}>
                      <Text style={styles.modalTotalText}>Total</Text>
                      <Text style={styles.modalTotalText}>S/ {(itemsTotal + deliveryFee).toFixed(2)}</Text>
                    </View>
                  </>
                )
              })()}
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setConfirmModalVisible(false)} style={styles.modalActionButton}>
                <Text style={styles.modalActionButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmAndSave} style={styles.modalConfirmButton}>
                <Text style={styles.modalConfirmText}>Confirmar y pagar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.crema },
  headerBar: { paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 50 : 20, backgroundColor: COLORS.crema },
  backButton: { alignSelf: 'flex-start', paddingVertical: 10, paddingRight: 20 },
  backButtonText: { color: COLORS.chocolate, fontWeight: '800', fontSize: 16 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  rowFields: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  halfField: { flex: 1, marginRight: 10 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.chocolate, marginBottom: 10 },
  readOnlyBanner: { backgroundColor: '#FADBD8', padding: 12, borderRadius: 8, marginBottom: 20 },
  readOnlyText: { color: COLORS.rojo, fontWeight: '700', fontSize: 13, textAlign: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.chocolate, marginBottom: 12, marginTop: 15, borderBottomWidth: 1, borderBottomColor: COLORS.vainilla, paddingBottom: 5 },
  subLabel: { fontSize: 13, fontWeight: '700', color: COLORS.moca, marginBottom: 8 },
  input: { backgroundColor: COLORS.blanco, borderRadius: 12, padding: 14, marginBottom: 15, borderWidth: 1, borderColor: COLORS.vainilla },
  inputDisabled: { backgroundColor: '#F5F5F5', color: COLORS.moca },
  textArea: { height: 80, marginTop: 10 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  optionChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: COLORS.vainilla, marginRight: 8, marginBottom: 8, backgroundColor: COLORS.blanco },
  optionChipSelected: { backgroundColor: COLORS.chocolate, borderColor: COLORS.chocolate },
  optionChipDisabled: { backgroundColor: '#EBEBEB', borderColor: '#D0D0D0' },
  optionChipText: { color: COLORS.moca, fontSize: 13, fontWeight: '700' }, 
  optionChipTextSelected: { color: COLORS.blanco, fontSize: 13, fontWeight: '700' },
  textDisabled: { color: COLORS.gris },
  saveButton: { backgroundColor: COLORS.chocolate, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 25 },
  saveButtonText: { color: COLORS.blanco, fontWeight: '800', fontSize: 16 },
  deleteButton: { backgroundColor: COLORS.rojo, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 15 },
  deleteButtonText: { color: COLORS.blanco, fontWeight: '800', fontSize: 16 },
  productOptionWrapper: { marginRight: 8, marginBottom: 8 },
  productSelectedRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  qtyValue: { minWidth: 28, textAlign: 'center', fontWeight: '700' },
  productPriceLabel: { marginLeft: 8, color: COLORS.moca },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 },
  modalContainer: { backgroundColor: '#FFFAF2', borderRadius: 12, padding: 18 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#412C27', marginBottom: 8 },
  modalSubtitle: { color: '#5A2D22', marginBottom: 12 },
  modalBody: { maxHeight: 240, marginBottom: 12 },
  modalItemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  modalItemText: { color: '#412C27' },
  modalDivider: { height: 1, backgroundColor: '#E9E1D8', marginVertical: 8 },
  modalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  modalRowWithMargin: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  modalRowText: { color: '#5A2D22' },
  modalTotalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  modalTotalText: { fontWeight: '800', color: '#412C27' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  modalActionButton: { paddingVertical: 8, paddingHorizontal: 12 },
  modalActionButtonText: { color: '#8B4513', fontWeight: '700' },
  modalConfirmButton: { backgroundColor: '#8B4513', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  modalConfirmText: { color: '#fff', fontWeight: '800' },
  districtLabel: { fontWeight:'700', color: COLORS.moca, marginBottom: 8 },
  categorySection: { marginBottom: 16 },
  categoryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#FFF3D8', borderWidth: 1, borderColor: '#E3C9B3', marginBottom: 10 },
  categoryTitle: { fontSize: 16, fontWeight: '800', color: COLORS.chocolate },
  categorySubtitle: { color: COLORS.moca, marginTop: 2 },
  categoryToggle: { fontWeight: '800', color: COLORS.chocolate },
  collapsedCategoryBody: { paddingHorizontal: 8 },
  collapsedEmptyText: { color: COLORS.gris, fontStyle: 'italic' },
  summaryBox: {
    backgroundColor: '#FFF3D8',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E3C9B3',
    marginBottom: 16,
  },
  summaryText: {
    fontWeight: '700',
    color: COLORS.chocolate,
    marginBottom: 4,
  },
  qtyBtn: { backgroundColor: '#EFE7E2', paddingHorizontal:8, paddingVertical:4, borderRadius:6, marginHorizontal:6 },
  qtyText: { fontWeight: '800', color: COLORS.chocolate, fontSize: 16 },
});