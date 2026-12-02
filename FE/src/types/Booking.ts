export interface BookingRequest {
  packageId: number;
  numberOfPeople: number;
}

export interface BookingResponse {
  id: number;
  packageId: number;
  bookingDate: Date;
  numberOfPeople: number;
  status: string;
  packageTitle?: string;
  destination?: string;
  startDate?: string;
  duration?: string;
  imageUrl?: string;
}
