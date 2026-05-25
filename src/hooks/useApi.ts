import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { Book, Exchange, CreateExchangeRequest, User, CreateBookRequest } from '../../shared/types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// 通用的 fetch 包装器
const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('token');
  
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || '请求失败');
  }

  return data;
};

// ==================== 认证相关 Hooks ====================

export const useCurrentUser = () => {
  const setUser = useAuthStore((state) => state.setUser);
  const token = useAuthStore((state) => state.token);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  
  const query = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const data = await apiFetch('/api/auth/me');
      return data.data as User;
    },
    enabled: isAuthenticated && !!token,
  });

  // 使用 useEffect 替代 onSuccess 回调
  useEffect(() => {
    if (query.data) {
      setUser(query.data);
    }
  }, [query.data, setUser]);

  return query;
};

export const useLogin = () => {
  const login = useAuthStore((state) => state.login);
  
  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      return data;
    },
    onSuccess: (data) => {
      login(data.data.token, data.data.user);
    },
  });
};

export const useRegister = () => {
  const register = useAuthStore((state) => state.register);
  
  return useMutation({
    mutationFn: async ({ username, email, password }: { username: string; email: string; password: string }) => {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password }),
      });
      return data;
    },
    onSuccess: (data) => {
      register(data.data.token, data.data.user);
    },
  });
};

export const useUpdateProfile = () => {
  const updateProfileStore = useAuthStore((state) => state.updateProfile);
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (profileData: Partial<User>) => {
      const data = await apiFetch('/api/users/profile', {
        method: 'PUT',
        body: JSON.stringify(profileData),
      });
      return data;
    },
    onSuccess: (data) => {
      updateProfileStore(data.data);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
  });
};

// ==================== 图书相关 Hooks ====================

export const useBooks = (filters?: { category?: string; search?: string; status?: string }) => {
  return useQuery({
    queryKey: ['books', filters], // 包含过滤参数的缓存键
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.category) params.append('category', filters.category);
      if (filters?.search) params.append('search', filters.search);
      if (filters?.status) params.append('status', filters.status);
      
      const data = await apiFetch(`/api/books?${params}`);
      return data.data as Book[];
    },
  });
};

export const useBook = (id: number | string | undefined) => {
  return useQuery({
    queryKey: ['book', id],
    queryFn: async () => {
      const data = await apiFetch(`/api/books/${id}`);
      return data.data as Book;
    },
    enabled: !!id,
  });
};

export const useMyBooks = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  
  return useQuery({
    queryKey: ['myBooks'],
    queryFn: async () => {
      const data = await apiFetch('/api/books/my');
      return data.data as Book[];
    },
    enabled: isAuthenticated,
  });
};

export const useCreateBook = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (bookData: CreateBookRequest) => {
      const data = await apiFetch('/api/books', {
        method: 'POST',
        body: JSON.stringify(bookData),
      });
      return data;
    },
    onSuccess: () => {
      // 使相关查询失效
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['myBooks'] });
    },
  });
};

export const useUpdateBook = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...bookData }: { id: number } & Partial<CreateBookRequest>) => {
      const data = await apiFetch(`/api/books/${id}`, {
        method: 'PUT',
        body: JSON.stringify(bookData),
      });
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['myBooks'] });
      queryClient.invalidateQueries({ queryKey: ['book', variables.id] });
    },
  });
};

export const useDeleteBook = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: number) => {
      const data = await apiFetch(`/api/books/${id}`, {
        method: 'DELETE',
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['myBooks'] });
    },
  });
};

// ==================== 交换请求相关 Hooks ====================

// 关键修复：缓存键包含 status 参数，确保不同状态的请求列表有独立的缓存
export const useExchanges = (status?: string) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  
  return useQuery({
    queryKey: ['exchanges', status], // status 作为缓存键的一部分
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status) params.append('status', status);
      
      const data = await apiFetch(`/api/exchanges?${params}`);
      return data.data as Exchange[];
    },
    enabled: isAuthenticated,
  });
};

export const useCreateExchange = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (exchangeData: CreateExchangeRequest) => {
      const data = await apiFetch('/api/exchanges', {
        method: 'POST',
        body: JSON.stringify(exchangeData),
      });
      return data;
    },
    onSuccess: () => {
      // 使所有交换请求相关的查询失效（无论状态如何）
      queryClient.invalidateQueries({ queryKey: ['exchanges'] });
      // 使图书列表失效，因为图书状态可能已变更
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['myBooks'] });
    },
  });
};

export const useAcceptExchange = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: number) => {
      const data = await apiFetch(`/api/exchanges/${id}/accept`, {
        method: 'PUT',
      });
      return data;
    },
    onSuccess: () => {
      // 使所有交换请求相关的查询失效，因为状态可能已变更
      queryClient.invalidateQueries({ queryKey: ['exchanges'] });
      // 使图书列表失效，因为图书状态已变更
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['myBooks'] });
    },
  });
};

export const useRejectExchange = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: number) => {
      const data = await apiFetch(`/api/exchanges/${id}/reject`, {
        method: 'PUT',
      });
      return data;
    },
    onSuccess: () => {
      // 使所有交换请求相关的查询失效
      queryClient.invalidateQueries({ queryKey: ['exchanges'] });
      // 使图书列表失效，因为图书状态可能已恢复
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['myBooks'] });
    },
  });
};
