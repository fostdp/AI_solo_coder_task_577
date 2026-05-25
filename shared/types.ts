// 用户相关类型
export interface User {
  id: number;
  username: string;
  email: string;
  avatar?: string;
  address?: string;
  phone?: string;
  createdAt: string | Date;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// 图书相关类型
export type BookStatus = 'available' | 'exchanging' | 'exchanged';

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn?: string;
  cover?: string;
  description?: string;
  category?: string;
  status: BookStatus;
  userId: number;
  user: User;
  createdAt: string | Date;
}

export interface CreateBookRequest {
  title: string;
  author: string;
  isbn?: string;
  cover?: string;
  description?: string;
  category?: string;
}

// 交换请求相关类型
export type ExchangeStatus = 'pending' | 'accepted' | 'rejected';

export interface Exchange {
  id: number;
  requesterId: number;
  requesterBookId: number;
  responderId: number;
  responderBookId: number;
  status: ExchangeStatus;
  requesterAddress?: string;
  responderAddress?: string;
  requester: User;
  responder: User;
  requesterBook: Book;
  responderBook: Book;
  createdAt: string | Date;
}

export interface CreateExchangeRequest {
  requesterBookId: number;
  responderBookId: number;
}

// API 响应类型
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
