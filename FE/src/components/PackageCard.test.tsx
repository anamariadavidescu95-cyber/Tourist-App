import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import PackageCard from "./PackageCard";
import getPackages from "../services/packageService";
import { getBookedPackageIds } from "../services/booking";
import { getFavorites, addFavorite } from "../services/favorite";

vi.mock("../services/packageService");
vi.mock("../services/booking");
vi.mock("../services/favorite");
vi.mock("./BookingDialog", () => ({ default: () => null }));

const pkg = (over = {}) => ({
  id: "1", title: "Rome Trip", destination: "Italy", price: 100,
  description: "d", availableSeats: 3, duration: "3d", imageUrl: "u",
  startDate: "2026-01-01", isFavorite: false, images: [], ...over,
});

const data = [
  pkg(),
  pkg({ id: "2", title: "Paris Trip", destination: "France", price: 300 }),
  pkg({ id: "3", title: "Sold Trip", destination: "Italy", price: 50, availableSeats: 0 }),
];

function renderCards(props = {}) {
  return render(<MemoryRouter><PackageCard {...props} /></MemoryRouter>);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(getPackages).mockResolvedValue(data);
  vi.mocked(getBookedPackageIds).mockResolvedValue(new Set(["2"]));
  vi.mocked(getFavorites).mockResolvedValue([]);
});

describe("PackageCard", () => {
  it("renders packages and calls onLoaded", async () => {
    const onLoaded = vi.fn();
    renderCards({ onLoaded });
    expect(await screen.findByText("Rome Trip")).toBeInTheDocument();
    expect(screen.getByText("Paris Trip")).toBeInTheDocument();
    expect(screen.getByText("Sold out")).toBeInTheDocument();
    expect(onLoaded).toHaveBeenCalledWith(data);
  });

  it("filters by destination and price", async () => {
    renderCards({ filters: { destination: "Italy", minPrice: 60, maxPrice: null } });
    expect(await screen.findByText("Rome Trip")).toBeInTheDocument();
    expect(screen.queryByText("Paris Trip")).not.toBeInTheDocument();
    expect(screen.queryByText("Sold Trip")).not.toBeInTheDocument();
  });

  it("shows empty message when nothing matches", async () => {
    renderCards({ filters: { destination: "Spain", minPrice: null, maxPrice: null } });
    expect(await screen.findByText(/No packages match/)).toBeInTheDocument();
  });

  it("disables booking for sold out and already booked packages", async () => {
    localStorage.setItem("access_token", "tok");
    renderCards();
    await screen.findByText("Rome Trip");
    await waitFor(() => expect(screen.getByRole("button", { name: "Booked" })).toBeDisabled());
    const bookButtons = screen.getAllByRole("button", { name: "Book Now" });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
  });

  it("marks favourites from the server for authenticated users", async () => {
    localStorage.setItem("access_token", "tok");
    vi.mocked(getFavorites).mockResolvedValue([pkg()]);
    renderCards();
    await screen.findByText("Rome Trip");
    expect(screen.getAllByTestId("FavoriteIcon")).toHaveLength(1);
  });

  it("toggling favourite while authenticated calls addFavorite", async () => {
    localStorage.setItem("access_token", "tok");
    vi.mocked(addFavorite).mockResolvedValue();
    renderCards();
    await screen.findByText("Rome Trip");
    await userEvent.click(screen.getAllByLabelText("Toggle favorite")[0]);
    expect(addFavorite).toHaveBeenCalledWith("1");
    await waitFor(() => expect(screen.getAllByTestId("FavoriteIcon")).toHaveLength(1));
  });

  it("does not call the favourites API when unauthenticated", async () => {
    renderCards();
    await screen.findByText("Rome Trip");
    await userEvent.click(screen.getAllByLabelText("Toggle favorite")[0]);
    expect(addFavorite).not.toHaveBeenCalled();
    expect(getFavorites).not.toHaveBeenCalled();
  });
});
