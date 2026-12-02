export interface UserRegisterRequest {
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface UserResponse {
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  isAdmin?: boolean;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}
