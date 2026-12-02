import { getAuthHeaders } from "./auth";

const API_URL = "http://localhost:8080";

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export interface AdminStats {
  users: number;
  packages: number;
  bookings: number;
  messages: number;
  bookings_by_status: Record<BookingStatus, number>;
  revenue: number;
}

export interface AdminUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  is_admin: boolean;
  bookings: number;
}

export interface AdminBooking {
  id: number;
  username: string | null;
  package_title: string | null;
  destination: string | null;
  start_date: string | null;
  booking_date: string;
  number_of_people: number;
  status: BookingStatus;
}

export interface AdminMessage {
  id: number;
  name: string;
  email: string;
  message: string;
  created_at: string;
}

export interface PackageInput {
  title: string;
  destination: string;
  price: number;
  description: string;
  available_seats: number;
  duration: string;
  image_url: string;
  start_date: string;
}

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...getAuthHeaders(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data.detail === "string") detail = data.detail;
    } catch {
      /* keep default message */
    }
    throw new Error(detail);
  }
  return response.json();
}

export const getStats = () => request<AdminStats>("/admin/stats");
export const getAdminUsers = () => request<AdminUser[]>("/admin/users");
export const setUserAdmin = (id: number, isAdmin: boolean) =>
  request(`/admin/users/${id}`, "PATCH", { is_admin: isAdmin });
export const getAdminBookings = () => request<AdminBooking[]>("/admin/bookings");
export const setBookingStatus = (id: number, status: BookingStatus) =>
  request(`/admin/bookings/${id}`, "PATCH", { status });
export const getAdminMessages = () => request<AdminMessage[]>("/admin/messages");
export const createPackage = (pkg: PackageInput) => request("/packages", "POST", pkg);
export const updatePackage = (id: string | number, pkg: PackageInput) =>
  request(`/packages/${id}`, "PUT", pkg);
export const deletePackage = (id: string | number) => request(`/packages/${id}`, "DELETE");
