export interface Package {
    id: string;
    title: string;
    destination: string;
    price: number;
    description: string;
    availableSeats: number;
    duration: string;
    imageUrl: string;
    startDate: string;
    isFavorite: boolean;
    images: string[];
}