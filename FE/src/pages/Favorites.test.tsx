import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Favorites from "./Favorites";
import { getBookedPackageIds } from "../services/booking";
import { getFavorites, removeFavorite } from "../services/favorite";

vi.mock("../services/booking");
vi.mock("../services/favorite");
vi.mock("../components/BookingDialog", () => ({
  default: ({ open, packageTitle }: { open: boolean; packageTitle?: string }) =>
    open ? <div>Dialog for {packageTitle}</div> : null,
}));

const pkg = (over = {}) => ({
  id: "1", title: "Rome", destination: "Italy", price: 100, description: "d",
  availableSeats: 3, duration: "3d", imageUrl: "u", startDate: "2026-01-01", isFavorite: true, images: [], ...over,
});

function setup() {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Favorites />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Favorites page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getBookedPackageIds).mockResolvedValue(new Set());
  });

  it("shows the empty state", async () => {
    vi.mocked(getFavorites).mockResolvedValue([]);
    setup();
    expect(await screen.findByText("You have no favorites yet.")).toBeInTheDocument();
  });

  it("lists favourites with booking state", async () => {
    vi.mocked(getBookedPackageIds).mockResolvedValue(new Set(["2"]));
    vi.mocked(getFavorites).mockResolvedValue([pkg(), pkg({ id: "2", title: "Paris" }), pkg({ id: "3", title: "Sold", availableSeats: 0 })]);
    setup();
    expect(await screen.findByText("Rome")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Booked" })).toBeDisabled();
    const book = screen.getAllByRole("button", { name: "Book now" });
    expect(book[0]).toBeEnabled();
    expect(book[1]).toBeDisabled();
  });

  it("removes a favourite", async () => {
    vi.mocked(getFavorites).mockResolvedValue([pkg()]);
    vi.mocked(removeFavorite).mockResolvedValue();
    setup();
    await userEvent.click(await screen.findByLabelText("Remove from favorites"));
    expect(removeFavorite).toHaveBeenCalledWith("1");
    expect(await screen.findByText("You have no favorites yet.")).toBeInTheDocument();
  });

  it("keeps the favourite when removal fails", async () => {
    vi.mocked(getFavorites).mockResolvedValue([pkg()]);
    vi.mocked(removeFavorite).mockRejectedValue(new Error("500"));
    setup();
    await userEvent.click(await screen.findByLabelText("Remove from favorites"));
    expect(screen.getByText("Rome")).toBeInTheDocument();
  });

  it("opens the booking dialog", async () => {
    vi.mocked(getFavorites).mockResolvedValue([pkg()]);
    setup();
    await userEvent.click(await screen.findByRole("button", { name: "Book now" }));
    expect(screen.getByText("Dialog for Rome")).toBeInTheDocument();
  });
});
