import { getAuthHeaders } from "./auth";
import { mapPackage } from "./packageService";
import type { Package } from "../types/Package";

const API_URL = "http://localhost:8080";

export async function addFavorite(packageId: string): Promise<void> {
  try {
    const response = await fetch(`${API_URL}/favorites`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ package_id: packageId }),
    });

    if (!response.ok) {
      throw new Error(`Failed to add favorite (${response.status})`);
    }
  } catch (error) {
    console.error("Error adding favorite:", error);
    throw error;
  }
}

export async function removeFavorite(packageId: string): Promise<void> {
  const response = await fetch(`${API_URL}/favorites/${packageId}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Failed to remove favorite (${response.status})`);
  }
}

export async function getFavorites(): Promise<Package[]> {
  const response = await fetch(`${API_URL}/favorites`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Failed to load favorites (${response.status})`);
  }

  const data = await response.json();
  return data.map(mapPackage);
}
