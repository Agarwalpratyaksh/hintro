export interface User {
  _id?: string;
  id?: string;
  username: string;
  email: string;
  avatarUrl?: string;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
