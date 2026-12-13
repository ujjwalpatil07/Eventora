import { api } from "./api";
import type { Role } from "./session";

export interface Credentials {
  email: string;
  password: string;
}
export interface Signup extends Credentials {
  name: string;
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}
export interface Session {
  user: User;
  token: string;
  expiresAt: string;
}
interface ResponseData<T> {
  data: T;
}

export async function register(input: Signup) {
  const response = await api.post<ResponseData<User>>("/auth/register", input);
  return response.data.data;
}
export async function login(input: Credentials) {
  const response = await api.post<ResponseData<Session>>("/auth/login", input);
  return response.data.data;
}
