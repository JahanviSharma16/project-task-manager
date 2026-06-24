import { create } from 'zustand';
import { authApi } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isLoading: false,
  isAuthenticated: false,
  authReady: false,

  login: async (credentials) => {
    set({ isLoading: true });
    try {
      const { data } = await authApi.login(credentials);
      const { user, token } = data.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      connectSocket(token);
      set({ user, token, isAuthenticated: true, isLoading: false, authReady: true });
      return user;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  register: async (userData) => {
    set({ isLoading: true });
    try {
      const { data } = await authApi.register(userData);
      const { user, token } = data.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      connectSocket(token);
      set({ user, token, isAuthenticated: true, isLoading: false, authReady: true });
      return user;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    disconnectSocket();
    set({ user: null, token: null, isAuthenticated: false, authReady: true });
  },

  initAuth: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ authReady: true, isAuthenticated: false });
      return;
    }

    try {
      const { data } = await authApi.getProfile();
      const user = data.data;
      localStorage.setItem('user', JSON.stringify(user));
      connectSocket(token);
      set({ user, token, isAuthenticated: true, authReady: true });
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      disconnectSocket();
      set({ user: null, token: null, isAuthenticated: false, authReady: true });
    }
  },
}));
