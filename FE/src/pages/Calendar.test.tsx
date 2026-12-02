import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Calendar from "./Calendar";
import { getBookings } from "../services/booking";

vi.mock("../services/booking");

const pad = (n: number) => String(n).padStart(2, "0");
const today = new Date();
const todayKey = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
const monthLabel = (d: Date) => d.toLocaleString("en", { month: "long", year: "numeric" });

const booking = (over = {}) => ({
  id: 1, packageId: 1, bookingDate: new Date(), numberOfPeople: 2, status: "pending",
  packageTitle: "Rome Tour", destination: "Italy", startDate: todayKey, duration: "2 days", ...over,
});

describe("Calendar page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("shows the current month and navigates months", async () => {
    vi.mocked(getBookings).mockResolvedValue([]);
    render(<Calendar />);
    expect(screen.getByText(monthLabel(new Date(today.getFullYear(), today.getMonth(), 1)))).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Next month"));
    expect(screen.getByText(monthLabel(new Date(today.getFullYear(), today.getMonth() + 1, 1)))).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByText(monthLabel(new Date(today.getFullYear(), today.getMonth(), 1)))).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Previous month"));
    expect(screen.getByText(monthLabel(new Date(today.getFullYear(), today.getMonth() - 1, 1)))).toBeInTheDocument();
  });

  it("shows the empty upcoming state", async () => {
    vi.mocked(getBookings).mockResolvedValue([]);
    render(<Calendar />);
    expect(await screen.findByText("No upcoming bookings.")).toBeInTheDocument();
  });

  it("lists an ongoing trip as upcoming", async () => {
    vi.mocked(getBookings).mockResolvedValue([booking()]);
    render(<Calendar />);
    expect(await screen.findByText("2 person(s) · pending")).toBeInTheDocument();
    expect(screen.getAllByText("Rome Tour").length).toBeGreaterThanOrEqual(2);
  });

  it("ignores past trips and bookings without a valid start date", async () => {
    vi.mocked(getBookings).mockResolvedValue([
      booking({ id: 1, startDate: "2000-01-01", packageTitle: "Old" }),
      booking({ id: 2, startDate: undefined, packageTitle: "NoDate" }),
      booking({ id: 3, startDate: "garbage", packageTitle: "Bad" }),
    ]);
    render(<Calendar />);
    expect(await screen.findByText("No upcoming bookings.")).toBeInTheDocument();
    expect(screen.queryByText("NoDate")).not.toBeInTheDocument();
  });
});
