import React, {createContext, useContext, useEffect, useReducer, type ReactNode} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from './firebase';

type AuthUser = {
  identificador: string;
  email: string;
  password?: string;
  nombre?: string;
  telefono?: string;
  direccion?: string;
  uid?: string;
};

type AuthState = {
  isAuthenticated: boolean;
  user: AuthUser | null;
};

type AuthAction = {type: 'LOGIN'; payload: AuthUser} | {type: 'LOGOUT'};

type AuthResult = {
  success: boolean;
  message?: string;
};

type AuthContextValue = AuthState & {
  login: (identificador: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  register: (userData: Omit<AuthUser, 'identificador' | 'uid'>) => Promise<AuthResult>;
  recoverPassword: (email: string) => Promise<AuthResult>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGIN': return {isAuthenticated: true, user: action.payload};
    case 'LOGOUT': return {isAuthenticated: false, user: null};
    default: return state;
  }
}

export function AuthProvider({children}: {children: ReactNode}) {
  const [state, dispatch] = useReducer(authReducer, { isAuthenticated: false, user: null });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        dispatch({
          type: 'LOGIN',
          payload: {
            identificador: firebaseUser.email ?? firebaseUser.uid,
            email: firebaseUser.email ?? '',
            nombre: firebaseUser.displayName ?? '',
            uid: firebaseUser.uid,
          },
        });
        return;
      }

      dispatch({type: 'LOGOUT'});
    });

    return unsubscribe;
  }, []);

  const getFirebaseMessage = (error: unknown, fallback: string) => {
    if (error && typeof error === 'object' && 'code' in error) {
      const code = String((error as {code?: string}).code ?? '');
      if (code === 'auth/invalid-email') return 'El correo no es válido.';
      if (code === 'auth/user-disabled') return 'Esta cuenta está deshabilitada.';
      if (code === 'auth/user-not-found') return 'No existe una cuenta con ese correo.';
      if (code === 'auth/wrong-password') return 'La contraseña es incorrecta.';
      if (code === 'auth/email-already-in-use') return 'Este correo ya está registrado.';
      if (code === 'auth/weak-password') return 'La contraseña debe tener al menos 6 caracteres.';
      if (code === 'auth/too-many-requests') return 'Demasiados intentos. Intenta más tarde.';
      if (code === 'auth/network-request-failed') return 'Falta conexión a Internet.';
    }

    return fallback;
  };

  const login = async (identificador: string, password: string): Promise<AuthResult> => {
    const normalizedEmail = identificador.trim().toLowerCase();

    if (!normalizedEmail.includes('@')) {
      return { success: false, message: 'Ingresa un correo válido.' };
    }

    try {
      const result = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      dispatch({
        type: 'LOGIN',
        payload: {
          identificador: result.user.email ?? result.user.uid,
          email: result.user.email ?? '',
          nombre: result.user.displayName ?? '',
          uid: result.user.uid,
        },
      });
      return { success: true };
    } catch (error) {
      console.error('Error al iniciar sesión con Firebase:', error);
      return {
        success: false,
        message: getFirebaseMessage(error, 'Correo o contraseña incorrectos.'),
      };
    }
  };

  const register = async (userData: Omit<AuthUser, 'identificador' | 'uid'>): Promise<AuthResult> => {
    const normalizedEmail = userData.email.trim().toLowerCase();

    if (!normalizedEmail.includes('@')) {
      return { success: false, message: 'Ingresa un correo válido.' };
    }

    if (!userData.password || userData.password.length < 6) {
      return { success: false, message: 'La contraseña debe tener al menos 6 caracteres.' };
    }

    try {
      const result = await createUserWithEmailAndPassword(auth, normalizedEmail, userData.password);

      if (userData.nombre) {
        await updateProfile(result.user, { displayName: userData.nombre });
      }

      dispatch({
        type: 'LOGIN',
        payload: {
          identificador: result.user.email ?? result.user.uid,
          email: result.user.email ?? '',
          nombre: userData.nombre ?? result.user.displayName ?? '',
          telefono: userData.telefono,
          direccion: userData.direccion,
          uid: result.user.uid,
        },
      });

      return { success: true };
    } catch (error) {
      console.error('Error al registrar usuario en Firebase:', error);
      return {
        success: false,
        message: getFirebaseMessage(error, 'No se pudo crear la cuenta. Verifica el correo y la contraseña.'),
      };
    }
  };

  const recoverPassword = async (email: string): Promise<AuthResult> => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail.includes('@')) {
      return { success: false, message: 'Ingresa un correo válido.' };
    }

    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
      return { success: true };
    } catch (error) {
      console.error('Error al recuperar contraseña:', error);
      return {
        success: false,
        message: getFirebaseMessage(error, 'No se pudo enviar el correo de recuperación.'),
      };
    }
  };

  const logout = async () => {
    await signOut(auth);
    dispatch({type: 'LOGOUT'});
  };

  return (
    <AuthContext.Provider value={{...state, login, logout, register, recoverPassword}}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}