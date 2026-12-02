import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MyBookings from "./Booking";
import { getBookings } from "../services/booking";

vi.mock("../services/booking");

const booking = (over = {}) => ({
  id: 1, packageId: 1, bookingDate: new Date("2026-01-01") as Date, numberOfPeople: 2,
  status: "pending", packageTitle: "Rome Tour", destination: "Italy",
  startDate: "2026-05-01", duration: "3 days", imageUrl: "u", ...over,
});

const setup = () => render(<MemoryRouter><MyBookings /></MemoryRouter>);

describe("My bookings page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("shows the empty state", async () => {
    vi.mocked(getBookings).mockResolvedValue([]);
    setup();
    expect(await screen.findByText("You have no bookings yet.")).toBeInTheDocument();
  });

  it("renders booking details, status and plural forms", async () => {
    vi.mocked(getBookings).mockResolvedValue([
      booking(),
      booking({ id: 2, numberOfPeople: 1, status: "confirmed", packageTitle: "Solo Trip" }),
    ]);
    setup();
    expect(await screen.findByText("Rome Tour")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(screen.getByText("2 people")).toBeInTheDocument();
    expect(screen.getByText("1 person")).toBeInTheDocument();
    expect(screen.getAllByText("Italy")).toHaveLength(2);
  });

  it("computes the trip date range from start date and duration", async () => {
    vi.mocked(getBookings).mockResolvedValue([booking()]);
    setup();
    const start = new Date(2026, 4, 1).toLocaleDateString();
    const end = new Date(2026, 4, 3).toLocaleDateString();
    expect(await screen.findByText(`${start} – ${end}`)).toBeInTheDocument();
  });

  it("copes with missing package data", async () => {
    vi.mocked(getBookings).mockResolvedValue([
      booking({ packageTitle: undefined, destination: undefined, startDate: undefined, imageUrl: undefined }),
    ]);
    setup();
    expect(await screen.findByText("Trip")).toBeInTheDocument();
  });

  it("does not crash when loading fails", async () => {
    vi.mocked(getBookings).mockRejectedValue(new Error("500"));
    setup();
    expect(await screen.findByText("You have no bookings yet.")).toBeInTheDocument();
  });
});
