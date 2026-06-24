import { create } from 'zustand';
import { projectApi } from '../services/api';

export const useProjectStore = create((set, get) => ({
  projects: [],
  currentProject: null,
  isLoading: false,

  fetchProjects: async () => {
    set({ isLoading: true });
    try {
      const { data } = await projectApi.getAll();
      set({ projects: data.data, isLoading: false });
      return data.data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  fetchProject: async (id) => {
    set({ isLoading: true });
    try {
      const { data } = await projectApi.getById(id);
      set({ currentProject: data.data, isLoading: false });
      return data.data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  createProject: async (projectData) => {
    const { data } = await projectApi.create(projectData);
    await get().fetchProjects();
    return data.data;
  },

  updateProject: async (id, updates) => {
    const { data } = await projectApi.update(id, updates);
    set({
      projects: get().projects.map((p) => (p.id === id ? data.data : p)),
      currentProject: get().currentProject?.id === id ? data.data : get().currentProject,
    });
    return data.data;
  },

  deleteProject: async (id) => {
    await projectApi.delete(id);
    set({ projects: get().projects.filter((p) => p.id !== id) });
  },
}));
