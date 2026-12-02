import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import * as chatbot from "../services/chatbot";
import { buildBookingReply, detectIntent } from "../services/chatbot";
import Chatbot from "./Chatbot";
import { getBookings } from "../services/booking";
import { getStats } from "../services/admin";
import type { BookingResponse } from "../types/Booking";

vi.mock("../services/booking");
vi.mock("../services/admin");
vi.mock("../services/chatbot", async (orig) => ({
  ...(await orig<typeof import("../services/chatbot")>()),
  askAssistant: vi.fn(),
}));

const bookings: BookingResponse[] = [
  { id: 1, packageId: 1, bookingDate: new Date(), numberOfPeople: 2, status: "pending",
    packageTitle: "Paris Escape", destination: "Paris", startDate: "2999-01-10", duration: "3 days" },
  { id: 2, packageId: 2, bookingDate: new Date(), numberOfPeople: 1, status: "confirmed",
    packageTitle: "Rome Tour", destination: "Rome", startDate: "2999-03-01", duration: "5 days" },
];

describe("chatbot logic", () => {
  it("detects intents", () => {
    expect(detectIntent("Show my bookings")).toBe("bookings");
    expect(detectIntent("hello")).toBe("greeting");
    expect(detectIntent("weather?")).toBe("help");
  });

  it("lists all bookings", () => {
    const r = buildBookingReply("show my bookings", bookings);
    expect(r).toHaveLength(3);
    expect(r[0]).toContain("2 bookings");
  });

  it("filters by destination, status, id and upcoming", () => {
    expect(buildBookingReply("my booking to rome", bookings)[1]).toContain("Rome Tour");
    expect(buildBookingReply("pending bookings", bookings)[1]).toContain("#1");
    expect(buildBookingReply("booking #2", bookings)[1]).toContain("#2");
    expect(buildBookingReply("my next trip", bookings)[1]).toContain("#1");
  });

  it("handles no bookings and no match", () => {
    expect(buildBookingReply("my bookings", [])[0]).toMatch(/don't have any/);
    expect(buildBookingReply("booking #99", bookings)[0]).toMatch(/couldn't find/);
  });
});

describe("Chatbot component", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(chatbot.askAssistant).mockRejectedValue(new Error("down"));
  });

  const ask = async (text: string) => {
    render(<MemoryRouter><Chatbot /></MemoryRouter>);
    await userEvent.click(screen.getByLabelText("Open chat"));
    await userEvent.type(screen.getByLabelText("Chat message"), text);
    await userEvent.click(screen.getByLabelText("Send"));
  };

  it("asks unauthenticated users to log in", async () => {
    await ask("my bookings");
    expect(await screen.findByText(/Please log in first/)).toBeInTheDocument();
    expect(getBookings).not.toHaveBeenCalled();
  });

  it("shows booking info for authenticated users", async () => {
    localStorage.setItem("access_token", "tok");
    vi.mocked(getBookings).mockResolvedValue(bookings);
    await ask("my booking to Paris");
    expect(await screen.findByText(/Paris Escape/)).toBeInTheDocument();
  });

  it("uses the LLM reply when available", async () => {
    vi.mocked(chatbot.askAssistant).mockResolvedValue("LLM says hi");
    await ask("anything");
    expect(await screen.findByText("LLM says hi")).toBeInTheDocument();
    const history = vi.mocked(chatbot.askAssistant).mock.calls[0][0];
    expect(history.at(-1)).toEqual({ role: "user", content: "anything" });
  });

  const askAdmin = async (text: string) => {
    render(<MemoryRouter><Chatbot admin /></MemoryRouter>);
    await userEvent.click(screen.getByLabelText("Open chat"));
    await userEvent.type(screen.getByLabelText("Chat message"), text);
    await userEvent.click(screen.getByLabelText("Send"));
  };

  it("admin mode calls the admin endpoint", async () => {
    vi.mocked(chatbot.askAssistant).mockResolvedValue("Revenue is 10");
    await askAdmin("revenue?");
    expect(await screen.findByText("Revenue is 10")).toBeInTheDocument();
    expect(screen.getByText("Admin Assistant")).toBeInTheDocument();
    expect(vi.mocked(chatbot.askAssistant).mock.calls[0][1]).toBe(true);
  });

  it("admin mode falls back to a stats summary", async () => {
    vi.mocked(getStats).mockResolvedValue({
      users: 3, packages: 2, bookings: 4, messages: 1, revenue: 900,
      bookings_by_status: { pending: 1, confirmed: 2, cancelled: 1 },
    });
    await askAdmin("anything");
    expect(await screen.findByText(/Users: 3/)).toBeInTheDocument();
    expect(screen.getByText(/Revenue: €900/)).toBeInTheDocument();
  });
});
