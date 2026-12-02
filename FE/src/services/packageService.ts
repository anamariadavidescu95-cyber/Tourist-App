import type { Package } from "../types/Package";

const API_URL = "http://localhost:8080";

export function mapPackage(pkg: any): Package {
  return {
    id: pkg.id,
    title: pkg.title,
    destination: pkg.destination,
    price: pkg.price,
    description: pkg.description,
    availableSeats: pkg.available_seats,
    duration: pkg.duration,
    imageUrl: pkg.image_url,
    startDate: pkg.start_date,
    isFavorite: false,
    images: pkg.images ?? (pkg.image_url ? [pkg.image_url] : []),
  };
}

export default async function getPackages(): Promise<Package[]> {
  try {
    const response = await fetch(
      `${API_URL}/packages`
    );

    if (!response.ok) {
      throw new Error(
        `HTTP error! Status: ${response.status}`
      );
    }

    const data = await response.json();

    return data.map(mapPackage);
  } catch (error) {
    console.error(
      "Failed to fetch packages:",
      error
    );

    throw error;
  }
}

export async function getPackage(id: string): Promise<Package> {
  const response = await fetch(`${API_URL}/packages/${id}`);

  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }

  return mapPackage(await response.json());
}


export interface PopularDestination {
  destination: string;
  imageUrl: string;
  bookings: number;
}

export async function getPopularDestinations(): Promise<PopularDestination[]> {
  const response = await fetch(`${API_URL}/destinations/popular`);

  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }

  const data = await response.json();
  return data.map((d: any) => ({
    destination: d.destination,
    imageUrl: d.image_url,
    bookings: d.bookings,
  }));
}
