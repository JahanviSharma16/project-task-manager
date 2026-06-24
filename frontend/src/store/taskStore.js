import { create } from 'zustand';
import { taskApi } from '../services/api';

export const useTaskStore = create((set, get) => ({
  tasks: [],
  searchResults: [],
  isLoading: false,
  isSearching: false,

  fetchTasks: async (projectId, filters = {}) => {
    set({ isLoading: true });
    try {
      const { data } = await taskApi.getByProject(projectId, filters);
      set({ tasks: data.data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  createTask: async (projectId, taskData) => {
    const { data } = await taskApi.create(projectId, taskData);
    set({ tasks: [data.data, ...get().tasks] });
    return data.data;
  },

  updateTask: async (id, updates) => {
    const { data } = await taskApi.update(id, updates);
    set({ tasks: get().tasks.map((t) => (t.id === id ? { ...t, ...data.data } : t)) });
    return data.data;
  },

  deleteTask: async (id) => {
    await taskApi.delete(id);
    set({ tasks: get().tasks.filter((t) => t.id !== id) });
  },

  searchTasks: async (query, filters = {}) => {
    set({ isSearching: true });
    try {
      const { data } = await taskApi.search({ q: query, ...filters });
      set({ searchResults: data.data, isSearching: false });
      return data.data;
    } catch (error) {
      set({ isSearching: false });
      throw error;
    }
  },

  generateSummary: async (id) => {
    const { data } = await taskApi.generateSummary(id);
    set({ tasks: get().tasks.map((t) => (t.id === id ? data.data : t)) });
    return data.data;
  },

  handleRealtimeEvent: (payload) => {
    const { event, data } = payload;
    if (event === 'task:created') {
      const exists = get().tasks.some((t) => t.id === data.id);
      if (!exists) set({ tasks: [data, ...get().tasks] });
    } else if (event === 'task:updated') {
      set({ tasks: get().tasks.map((t) => (t.id === data.task.id ? { ...t, ...data.task } : t)) });
    } else if (event === 'task:deleted') {
      set({ tasks: get().tasks.filter((t) => t.id !== data.id) });
    }
  },

  clearSearch: () => set({ searchResults: [] }),
}));
