import type { BookingResponse, BookingRequest } from "../types/Booking";
import { getAuthHeaders } from "./auth";

const API_URL = "http://localhost:8080";

function mapBooking(booking: any): BookingResponse {
  return {
    id: booking.id,
    packageId: booking.package_id,
    bookingDate: booking.booking_date,
    numberOfPeople: booking.number_of_people,
    status: booking.status,
    packageTitle: booking.package_title,
    destination: booking.destination,
    startDate: booking.start_date,
    duration: booking.duration,
    imageUrl: booking.image_url,
  };
}
export const createBooking = async (booking: BookingRequest): Promise<BookingResponse> => {
    try {
        const response = await fetch(`${API_URL}/bookings`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...getAuthHeaders()
            },
            body: JSON.stringify({
                package_id: booking.packageId,
                number_of_people: booking.numberOfPeople,
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data: BookingResponse = await response.json();
        return mapBooking(data);
    } catch (error) {
        console.error("Failed to create booking:", error);
        throw error;
    }
};


export const getBookings = async (): Promise<BookingResponse[]> => {
    try { 
        const response = await fetch(`${API_URL}/bookings`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                ...getAuthHeaders()
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data: BookingResponse[] = await response.json();
        return data.map(mapBooking);
    } catch (error) {
        console.error("Failed to fetch bookings:", error);
        throw error;
    }
};


export const getBookedPackageIds = async (): Promise<Set<string>> => {
    const bookings = await getBookings();
    return new Set(bookings.map((b) => String(b.packageId)));
};
