import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import BookingDialog from "./BookingDialog";
import { createBooking } from "../services/booking";
import { getCurrentUser } from "../services/userService";

vi.mock("../services/booking");
vi.mock("../services/userService");

const onClose = vi.fn();

function setup(packageId: string | null = "7") {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<BookingDialog open packageId={packageId} packageTitle="Rome" onClose={onClose} />} />
        <Route path="/bookings" element={<div>Bookings page</div>} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("BookingDialog", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getCurrentUser).mockResolvedValue({
      username: "alice", firstName: "Alice", lastName: "L", email: "a@x.com",
    });
  });

  it("prefills the customer name and shows the title", async () => {
    setup();
    expect(await screen.findByDisplayValue("Alice L")).toBeInTheDocument();
    expect(screen.getByText("Create Booking – Rome")).toBeInTheDocument();
  });

  it("falls back to username when no names exist", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ username: "bob", firstName: "", lastName: "", email: "" });
    setup();
    expect(await screen.findByDisplayValue("bob")).toBeInTheDocument();
  });

  it("logs out and redirects when the user cannot be loaded", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getCurrentUser).mockRejectedValue(new Error("401"));
    setup();
    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(localStorage.getItem("access_token")).toBeNull();
  });

  it("creates a booking and navigates to bookings", async () => {
    vi.mocked(createBooking).mockResolvedValue({} as never);
    setup();
    await screen.findByDisplayValue("Alice L");
    const people = screen.getByLabelText("Number of Persons");
    fireEvent.change(people, { target: { value: "3" } });
    await userEvent.click(screen.getByRole("button", { name: "Confirm Booking" }));
    expect(createBooking).toHaveBeenCalledWith({ packageId: 7, numberOfPeople: 3 });
    expect(await screen.findByText("Bookings page")).toBeInTheDocument();
    expect(onClose).toHaveBeenCalled();
  });

  it("never allows fewer than one person", async () => {
    setup();
    await screen.findByDisplayValue("Alice L");
    const people = screen.getByLabelText("Number of Persons");
    fireEvent.change(people, { target: { value: "0" } });
    expect(people).toHaveValue(1);
  });

  it("shows a specific message on duplicate booking (409)", async () => {
    vi.mocked(createBooking).mockRejectedValue(new Error("HTTP error! Status: 409"));
    setup();
    await screen.findByDisplayValue("Alice L");
    await userEvent.click(screen.getByRole("button", { name: "Confirm Booking" }));
    expect(await screen.findByText("You have already booked this package.")).toBeInTheDocument();
  });

  it("shows a generic message on other errors", async () => {
    vi.mocked(createBooking).mockRejectedValue(new Error("HTTP error! Status: 500"));
    setup();
    await screen.findByDisplayValue("Alice L");
    await userEvent.click(screen.getByRole("button", { name: "Confirm Booking" }));
    expect(await screen.findByText(/Could not create booking/)).toBeInTheDocument();
  });

  it("does nothing without a package id and cancel closes", async () => {
    setup(null);
    await screen.findByDisplayValue("Alice L");
    await userEvent.click(screen.getByRole("button", { name: "Confirm Booking" }));
    expect(createBooking).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
