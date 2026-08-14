import React, {useEffect, useState} from 'react';
import {Alert, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useAuth} from '../../infrastructure/AuthContext';
import {api} from '../../infrastructure/api';
import {firebaseService} from '../../infrastructure/firebase';

export default function PerfilScreen({navigation}: {navigation: any}) {
  const {user, logout} = useAuth();
  const [apiStatus, setApiStatus] = useState('Verificando...');
  const [firebaseStatusText, setFirebaseStatusText] = useState('Verificando...');

  useEffect(() => {
    const loadStatuses = async () => {
      try {
        const health = await api.health();
        setApiStatus(`${health.service} OK`);
      } catch {
        setApiStatus('API local no disponible');
      }

      try {
        const firebase = await firebaseService.ping();
        setFirebaseStatusText(`${firebase.projectId} (${firebase.message})`);
      } catch {
        setFirebaseStatusText('Firebase no configurado');
      }
    };

    loadStatuses();
  }, []);

  const handleLogout = () => {
    Alert.alert('Cerrar sesión', '¿Deseas salir de la aplicación?', [
      {text: 'Cancelar', style: 'cancel'},
      {text: 'Salir', style: 'destructive', onPress: logout},
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Perfil</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Usuario</Text>
        <Text style={styles.value}>{user?.nombre || user?.email || 'Sin nombre'}</Text>
        <Text style={styles.label}>Correo</Text>
        <Text style={styles.value}>{user?.email}</Text>
        <Text style={styles.label}>API REST</Text>
        <Text style={styles.value}>{apiStatus}</Text>
        <Text style={styles.label}>Firebase</Text>
        <Text style={styles.value}>{firebaseStatusText}</Text>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Cerrar sesión</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFAF2',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backText: {
    color: '#8B4513',
    fontWeight: '700',
    marginRight: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#412C27',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E3C9B3',
    marginBottom: 16,
  },
  label: {
    color: '#A67B5B',
    fontWeight: '700',
    marginBottom: 4,
  },
  value: {
    color: '#412C27',
    fontSize: 16,
    marginBottom: 10,
  },
  logoutButton: {
    backgroundColor: '#C85A5A',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
