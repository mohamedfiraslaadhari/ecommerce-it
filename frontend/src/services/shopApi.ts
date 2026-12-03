import api from "./api";
import type { AuthResponse, Cart, CheckoutResponse, Order, Product, User } from "../types";

export const fetchProducts = async (
  filters: { category?: string; search?: string } = {}
): Promise<Product[]> => {
  const params: Record<string, string> = {};
  if (filters.category) params.category = filters.category;
  if (filters.search) params.search = filters.search;

  const { data } = await api.get<Product[]>("/products", { params });
  return data;
};

export const fetchCart = async (): Promise<Cart> => {
  const { data } = await api.get<Cart>("/cart");
  return data;
};

export const addToCart = async (productId: string, quantity = 1): Promise<Cart> => {
  const { data } = await api.post<Cart>("/cart/items", { productId, quantity });
  return data;
};

export const updateCartItem = async (productId: string, quantity: number): Promise<Cart> => {
  const { data } = await api.put<Cart>(`/cart/items/${productId}`, { quantity });
  return data;
};

export const removeCartItem = async (productId: string): Promise<Cart> => {
  const { data } = await api.delete<Cart>(`/cart/items/${productId}`);
  return data;
};

export const clearCartRequest = async (): Promise<Cart> => {
  const { data } = await api.delete<Cart>("/cart");
  return data;
};

export const createCheckout = async (customerEmail: string): Promise<CheckoutResponse> => {
  const { data } = await api.post<CheckoutResponse>("/orders/checkout", { customerEmail });
  return data;
};

export const fetchMyOrders = async (): Promise<Order[]> => {
  const { data } = await api.get<Order[]>("/orders");
  return data;
};

export const fetchOrder = async (orderId: string): Promise<Order> => {
  const { data } = await api.get<Order>(`/orders/${orderId}`);
  return data;
};

export const registerUser = async (
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> => {
  const { data } = await api.post<AuthResponse>("/auth/register", { name, email, password });
  return data;
};

export const loginUser = async (email: string, password: string): Promise<AuthResponse> => {
  const { data } = await api.post<AuthResponse>("/auth/login", { email, password });
  return data;
};

export const fetchMe = async (): Promise<User> => {
  const { data } = await api.get<{ user: User }>("/auth/me");
  return data.user;
};