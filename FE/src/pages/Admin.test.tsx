import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Admin from "./Admin";
import * as api from "../services/admin";
import getPackages from "../services/packageService";

vi.mock("../services/admin");
vi.mock("../services/packageService");

const stats = {
  users: 7, packages: 3, bookings: 5, messages: 2, revenue: 1500,
  bookings_by_status: { pending: 2, confirmed: 2, cancelled: 1 },
};
const booking = {
  id: 9, username: "alice", package_title: "Rome", destination: "Italy",
  start_date: "2026-01-01", booking_date: "", number_of_people: 2, status: "pending" as const,
};
const pkg = {
  id: "4", title: "Paris Trip", destination: "France", price: 300, description: "d",
  availableSeats: 5, duration: "3 days", imageUrl: "u", startDate: "2026-02-02",
  isFavorite: false, images: [],
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.getStats).mockResolvedValue(stats);
  vi.mocked(api.getAdminBookings).mockResolvedValue([booking]);
  vi.mocked(api.getAdminUsers).mockResolvedValue([
    { id: 1, username: "root", first_name: "R", last_name: "T", email: "r@x.com", is_admin: true, bookings: 0 },
    { id: 2, username: "alice", first_name: "A", last_name: "L", email: "a@x.com", is_admin: false, bookings: 1 },
  ]);
  vi.mocked(getPackages).mockResolvedValue([pkg]);
  vi.mocked(api.deletePackage).mockResolvedValue(undefined);
  vi.mocked(api.createPackage).mockResolvedValue(undefined);
  vi.mocked(api.setBookingStatus).mockResolvedValue(undefined);
  vi.mocked(api.setUserAdmin).mockResolvedValue(undefined);
});

describe("Backoffice", () => {
  it("shows dashboard statistics", async () => {
    render(<Admin />);
    expect(await screen.findByTestId("stat-Users")).toHaveTextContent("7");
    expect(screen.getByTestId("stat-Pending")).toHaveTextContent("2");
    expect(screen.getByTestId("stat-Revenue")).toHaveTextContent("1,500");
  });

  it("changes a booking status", async () => {
    render(<Admin />);
    await userEvent.click(screen.getByRole("tab", { name: "Bookings" }));
    await screen.findByText("alice");
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "confirmed" }));
    expect(api.setBookingStatus).toHaveBeenCalledWith(9, "confirmed");
  });

  it("toggles admin rights and shows API errors", async () => {
    render(<Admin />);
    await userEvent.click(screen.getByRole("tab", { name: "Users" }));
    await screen.findByText("root");
    await userEvent.click(screen.getByRole("button", { name: "Make admin" }));
    expect(api.setUserAdmin).toHaveBeenCalledWith(2, true);

    vi.mocked(api.setUserAdmin).mockRejectedValue(new Error("You cannot remove your own admin rights"));
    await userEvent.click(screen.getByRole("button", { name: "Remove admin" }));
    expect(await screen.findByText(/cannot remove your own/)).toBeInTheDocument();
  });

  it("deletes a package after confirmation only", async () => {
    vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<Admin />);
    await userEvent.click(screen.getByRole("tab", { name: "Packages" }));
    await screen.findByText("Paris Trip");
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(api.deletePackage).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(api.deletePackage).toHaveBeenCalledWith("4");
  });

  it("creates a package with numeric fields converted", async () => {
    render(<Admin />);
    await userEvent.click(screen.getByRole("tab", { name: "Packages" }));
    await userEvent.click(await screen.findByRole("button", { name: "Add package" }));
    const dialog = await screen.findByRole("dialog");
    const type = (label: string, value: string) =>
      userEvent.type(within(dialog).getByLabelText(label), value);
    await type("Title", "New");
    await type("Destination", "Spain");
    await type("Price", "99");
    await type("Available seats", "0");
    await type("Duration (e.g. 7 days)", "2 days");
    await type("Image URL", "u");
    await type("Description", "d");
    await userEvent.type(within(dialog).getByLabelText("Start date"), "2026-03-03");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.createPackage).toHaveBeenCalled());
    expect(vi.mocked(api.createPackage).mock.calls[0][0]).toMatchObject({
      title: "New", price: 99, available_seats: 0, start_date: "2026-03-03",
    });
  });
});
