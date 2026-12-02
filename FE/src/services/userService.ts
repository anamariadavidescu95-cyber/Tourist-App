import type {
  UserRegisterRequest,
  UserResponse,
  LoginRequest,
  LoginResponse,
} from "../types/User";
import { getAuthHeaders } from "./auth";

const API_URL = "http://localhost:8080";

function mapUser(user: any): UserResponse {
  return {
    username: user.username,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
  };
}

export default async function registerUser(userData: UserRegisterRequest): Promise<UserResponse> {
  try {
    const response = await fetch(
      `${API_URL}/register`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: userData.username,
          first_name: userData.firstName,
          last_name: userData.lastName,
          email: userData.email,
          password: userData.password,
        }),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Registration failed (${response.status})`
      );
    }

    const data = await response.json();

    return mapUser(data);
  } catch (error) {
    console.error(
      "Failed to register user:",
      error
    );
    throw error;
  }
}

export async function login(loginRequest: LoginRequest) : Promise<LoginResponse> {
  try {
    const response = await fetch(
      `${API_URL}/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(loginRequest),
      }
    );

    if (!response.ok) {
      throw new Error(
        "Login failed"
      );
    }

  return response.json();
  } catch (error) {
    console.error(
      "Failed to login:",
      error
    );
    throw error;
  } 
}

export async function getCurrentUser(): Promise<UserResponse> {
  const response = await fetch("http://localhost:8080/me", {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch user (${response.status})`);
  }
  const u = await response.json();
  return {
    username: u.username,
    firstName: u.first_name,
    lastName: u.last_name,
    email: u.email,
    isAdmin: !!u.is_admin,
  };
}
