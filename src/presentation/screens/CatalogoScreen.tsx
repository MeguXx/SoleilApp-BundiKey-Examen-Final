import React, {useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useCatalog} from '../../infrastructure/CatalogContext';
import type {CatalogItem} from '../../domain/models/catalog'; // Asegúrate de tener exportado el tipo si lo necesitas, o usa any si te da error

export default function CatalogoScreen({navigation}: {navigation: any}) {
  const { products, updatePrice } = useCatalog();
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Estados para la edición individual
  const [editingId, setEditingId] = useState<number | null>(null);
  const [tempPrice, setTempPrice] = useState<string>('');

  const categories = useMemo(() => {
    return products.reduce<Record<string, typeof products>>((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {});
  }, [products]);

  const toggleCategory = (category: string) => {
    setOpenCategories((prev) => ({ ...prev, [category]: prev[category] === false }));
  };

  const startEditing = (id: number, currentPrice: number) => {
    setEditingId(id);
    setTempPrice(currentPrice.toFixed(2));
  };

  const handleSavePrice = (item: CatalogItem) => {
    const price = Number(tempPrice.replace(',', '.'));
    
    if (isNaN(price) || price < 0) {
      Alert.alert('Error', 'Ingresa un precio válido mayor o igual a 0.');
      return;
    }

    if (price === item.price) {
      setEditingId(null); // No hubo cambios
      return;
    }

    Alert.alert(
      'Confirmar Cambio',
      `¿Actualizar el precio de "${item.title}"?\n\nPrecio anterior: S/ ${item.price.toFixed(2)}\nNuevo precio: S/ ${price.toFixed(2)}`,
      [
        { text: 'Cancelar', style: 'cancel', onPress: () => setEditingId(null) },
        { 
          text: 'Guardar', 
          onPress: () => {
            updatePrice(item.id, price);
            setEditingId(null);
          } 
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Volver</Text>
        </TouchableOpacity>
        <Image 
          source={require('../../assets/Logo Amplio BundiKey.png')} 
          style={styles.logo}
          resizeMode="contain"
        />
        <View style={{width: 60}} />
      </View>

      <Text style={styles.subtitle}>Gestiona los precios de tus productos. Los cambios se reflejarán en los nuevos pedidos.</Text>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#8B4513" />
          <Text style={styles.loadingText}>Cargando catálogo...</Text>
        </View>
      ) : (
        <FlatList
          data={Object.keys(categories)}
          keyExtractor={(category) => category}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          renderItem={({item: category}) => {
            const isOpen = openCategories[category] !== false;
            const categoryProducts = categories[category];
            return (
              <View style={styles.section}>
                <TouchableOpacity style={styles.sectionHeader} onPress={() => toggleCategory(category)}>
                  <Text style={styles.sectionTitle}>{category}</Text>
                  <View style={styles.sectionBadge}>
                    <Text style={styles.sectionBadgeText}>{categoryProducts.length}</Text>
                  </View>
                </TouchableOpacity>
                
                {isOpen && categoryProducts.map((product) => {
                  const isEditing = editingId === product.id;
                  
                  return (
                    <View key={product.id} style={styles.card}>
                      <View style={styles.cardInfo}>
                        <Text style={styles.cardTitle}>{product.title}</Text>
                        {product.description ? <Text style={styles.cardDescription}>{product.description}</Text> : null}
                      </View>
                      
                      <View style={styles.priceContainer}>
                        {isEditing ? (
                          <View style={styles.editModeRow}>
                            <Text style={styles.currencySymbol}>S/</Text>
                            <TextInput
                              style={styles.priceInput}
                              value={tempPrice}
                              onChangeText={setTempPrice}
                              keyboardType="numeric"
                              autoFocus
                            />
                            <TouchableOpacity style={styles.saveAction} onPress={() => handleSavePrice(product)}>
                              <Text style={styles.saveActionText}>✓</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.cancelAction} onPress={() => setEditingId(null)}>
                              <Text style={styles.cancelActionText}>✕</Text>
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <View style={styles.viewModeRow}>
                            <Text style={styles.priceText}>S/ {product.price.toFixed(2)}</Text>
                            <TouchableOpacity style={styles.editAction} onPress={() => startEditing(product.id, product.price)}>
                              <Text style={styles.editActionText}>Editar</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            );
          }}
        />
      )}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFAF2', paddingHorizontal: 20, paddingTop: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 },
  backButton: { width: 60 },
  backText: { color: '#8B4513', fontWeight: '700', fontSize: 14 },
  logo: { width: 140, height: 50 },
  subtitle: { color: '#8A5F4C', fontSize: 13, textAlign: 'center', marginBottom: 20, paddingHorizontal: 10 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#8B4513' },
  errorText: { color: '#C85A5A', textAlign: 'center', marginTop: 10 },
  list: { paddingBottom: 40 },
  section: { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: '#FFF3D8', borderRadius: 8, borderWidth: 1, borderColor: '#E3C9B3' },
  sectionTitle: { fontSize: 16, color: '#5A2D22', fontWeight: '800', textTransform: 'uppercase' },
  sectionBadge: { backgroundColor: '#8B4513', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  sectionBadgeText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 8, borderWidth: 1, borderColor: '#EAE0D5', flexDirection: 'column' },
  cardInfo: { marginBottom: 10 },
  cardTitle: { fontSize: 17, fontWeight: '800', color: '#412C27' },
  cardDescription: { color: '#8A5F4C', fontSize: 13, marginTop: 4, lineHeight: 18 },
  priceContainer: { alignSelf: 'flex-start', backgroundColor: '#F9F5F0', padding: 8, borderRadius: 8, width: '100%' },
  viewModeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceText: { fontSize: 16, fontWeight: '700', color: '#5A2D22' },
  editAction: { backgroundColor: '#E3C9B3', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  editActionText: { color: '#5A2D22', fontSize: 12, fontWeight: '700' },
  editModeRow: { flexDirection: 'row', alignItems: 'center' },
  currencySymbol: { fontSize: 16, fontWeight: '700', color: '#5A2D22', marginRight: 5 },
  priceInput: { flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#8B4513', borderRadius: 6, paddingVertical: 4, paddingHorizontal: 10, fontSize: 16, color: '#412C27', fontWeight: '700' },
  saveAction: { backgroundColor: '#5B8A5A', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, marginLeft: 8 },
  saveActionText: { color: '#FFF', fontWeight: '900', fontSize: 14 },
  cancelAction: { backgroundColor: '#C85A5A', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, marginLeft: 8 },
  cancelActionText: { color: '#FFF', fontWeight: '900', fontSize: 14 },
});