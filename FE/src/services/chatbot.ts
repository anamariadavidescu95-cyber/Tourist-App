import type { BookingResponse } from "../types/Booking";
import { getAuthHeaders, isAuthenticated } from "./auth";

export type Intent = "greeting" | "bookings" | "help";

export function detectIntent(message: string): Intent {
  const text = message.toLowerCase();
  if (/\b(book(ing|ings|ed)?|reserv\w*|trips?|tickets?|order\w*)\b/.test(text)) return "bookings";
  if (/\b(hi|hello|hey|good (morning|afternoon|evening))\b/.test(text)) return "greeting";
  return "help";
}

export function formatBooking(b: BookingResponse): string {
  const parts = [
    `#${b.id} ${b.packageTitle ?? `Package ${b.packageId}`}`,
    b.destination ? `Destination: ${b.destination}` : null,
    b.startDate ? `Starts: ${b.startDate}` : null,
    b.duration ? `Duration: ${b.duration}` : null,
    `People: ${b.numberOfPeople}`,
    `Status: ${b.status}`,
  ];
  return parts.filter(Boolean).join(" · ");
}

function filterBookings(message: string, bookings: BookingResponse[]): BookingResponse[] {
  const text = message.toLowerCase();

  const idMatch = text.match(/#\s*(\d+)/) ?? text.match(/\b(?:id|number|booking)\s*(\d+)\b/);
  if (idMatch) {
    return bookings.filter((b) => b.id === Number(idMatch[1]));
  }

  const byStatus = (["pending", "confirmed", "cancelled"] as const).find((s) => text.includes(s));
  if (byStatus) {
    return bookings.filter((b) => b.status === byStatus);
  }

  const byPlace = bookings.filter(
    (b) =>
      (b.destination && text.includes(b.destination.toLowerCase())) ||
      (b.packageTitle && text.includes(b.packageTitle.toLowerCase()))
  );
  if (byPlace.length > 0) return byPlace;

  if (/\b(next|upcoming)\b/.test(text)) {
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = bookings
      .filter((b) => b.startDate && b.startDate >= today)
      .sort((a, b) => (a.startDate! < b.startDate! ? -1 : 1));
    return upcoming.slice(0, 1);
  }

  return bookings;
}

export function buildBookingReply(message: string, bookings: BookingResponse[]): string[] {
  if (bookings.length === 0) {
    return ["You don't have any bookings yet. Browse our packages on the home page to book your first trip!"];
  }
  const matches = filterBookings(message, bookings);
  if (matches.length === 0) {
    return ["I couldn't find a booking matching that. Ask me for \"my bookings\" to see all of them."];
  }
  const header =
    matches.length === 1 ? "Here is the booking I found:" : `I found ${matches.length} bookings:`;
  return [header, ...matches.map(formatBooking)];
}

export const HELP_TEXT =
  'I can look up your bookings. Try "show my bookings", "my booking to Paris", "pending bookings", "next trip" or "booking #3".';
export const GREETING_TEXT = "Hi! 👋 Ask me about your bookings and I'll look them up.";
export const ADMIN_GREETING_TEXT =
  "Hi! 👋 Ask me about bookings, packages, users, revenue or customer messages.";
export const ADMIN_UNAVAILABLE_TEXT =
  "The AI assistant is not available right now (check LLM_API_KEY on the server). Here is a quick summary instead:";

export function summarizeStats(s: {
  users: number; packages: number; bookings: number; messages: number; revenue: number;
  bookings_by_status: { pending: number; confirmed: number; cancelled: number };
}): string[] {
  const b = s.bookings_by_status;
  return [
    `Users: ${s.users} · Packages: ${s.packages} · Messages: ${s.messages}`,
    `Bookings: ${s.bookings} (pending ${b.pending}, confirmed ${b.confirmed}, cancelled ${b.cancelled})`,
    `Revenue: €${s.revenue.toLocaleString()}`,
  ];
}

export const LOGIN_TEXT = "Please log in first so I can look up your bookings.";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

const API_URL = "http://localhost:8080";

export async function askAssistant(history: ChatTurn[], admin = false): Promise<string> {
  const response = await fetch(`${API_URL}${admin ? "/admin" : ""}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(isAuthenticated() ? getAuthHeaders() : {}),
    },
    body: JSON.stringify({ messages: history.slice(-10) }),
  });
  if (!response.ok) {
    throw new Error(`Chat failed (${response.status})`);
  }
  return (await response.json()).reply;
}
