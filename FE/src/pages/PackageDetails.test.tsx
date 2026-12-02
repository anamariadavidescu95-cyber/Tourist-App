import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PackageDetails from "./PackageDetails";
import { getPackage } from "../services/packageService";
import { getBookedPackageIds } from "../services/booking";
import { addFavorite, getFavorites, removeFavorite } from "../services/favorite";

vi.mock("../services/packageService");
vi.mock("../services/booking");
vi.mock("../services/favorite");
vi.mock("../components/BookingDialog", () => ({
  default: ({ open }: { open: boolean }) => (open ? <div>Booking dialog</div> : null),
}));

const pkg = (over = {}) => ({
  id: "5", title: "Rome Tour", destination: "Italy", price: 250, description: "Lovely trip",
  availableSeats: 4, duration: "3 days", imageUrl: "u", startDate: "2026-05-01",
  isFavorite: false, images: ["u"], ...over,
});

function setup() {
  render(
    <MemoryRouter initialEntries={["/packages/5"]}>
      <Routes>
        <Route path="/packages/:id" element={<PackageDetails />} />
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/" element={<div>Home page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("PackageDetails page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getBookedPackageIds).mockResolvedValue(new Set());
    vi.mocked(getFavorites).mockResolvedValue([]);
  });

  it("shows package information", async () => {
    vi.mocked(getPackage).mockResolvedValue(pkg());
    setup();
    expect(await screen.findByRole("heading", { name: "Rome Tour" })).toBeInTheDocument();
    expect(screen.getByText("Lovely trip")).toBeInTheDocument();
    expect(screen.getByText("4 seats left")).toBeInTheDocument();
    expect(screen.getByText("3 days")).toBeInTheDocument();
  });

  it("shows a not-found state", async () => {
    vi.mocked(getPackage).mockRejectedValue(new Error("404"));
    setup();
    expect(await screen.findByText("Package not found")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Back to Home" }));
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });

  it("shows sold out and disables booking", async () => {
    vi.mocked(getPackage).mockResolvedValue(pkg({ availableSeats: 0 }));
    setup();
    expect(await screen.findByText("Sold out")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Book Now" })).toBeDisabled();
  });

  it("redirects visitors to login when booking or favouriting", async () => {
    vi.mocked(getPackage).mockResolvedValue(pkg());
    setup();
    await userEvent.click(await screen.findByRole("button", { name: "Book Now" }));
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("redirects visitors to login when favouriting", async () => {
    vi.mocked(getPackage).mockResolvedValue(pkg());
    setup();
    await userEvent.click(await screen.findByLabelText("Toggle favorite"));
    expect(screen.getByText("Login page")).toBeInTheDocument();
    expect(addFavorite).not.toHaveBeenCalled();
  });

  it("opens the booking dialog for authenticated users", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getPackage).mockResolvedValue(pkg());
    setup();
    await userEvent.click(await screen.findByRole("button", { name: "Book Now" }));
    expect(screen.getByText("Booking dialog")).toBeInTheDocument();
  });

  it("shows Booked when already booked", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getPackage).mockResolvedValue(pkg());
    vi.mocked(getBookedPackageIds).mockResolvedValue(new Set(["5"]));
    setup();
    expect(await screen.findByRole("button", { name: "Booked" })).toBeDisabled();
  });

  it("adds and removes favourites", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getPackage).mockResolvedValue(pkg());
    vi.mocked(addFavorite).mockResolvedValue();
    vi.mocked(removeFavorite).mockResolvedValue();
    setup();
    await userEvent.click(await screen.findByLabelText("Toggle favorite"));
    expect(addFavorite).toHaveBeenCalledWith("5");
    expect(await screen.findByTestId("FavoriteIcon")).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Toggle favorite"));
    expect(removeFavorite).toHaveBeenCalledWith("5");
  });

  it("starts as favourite when the user already saved it", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getPackage).mockResolvedValue(pkg());
    vi.mocked(getFavorites).mockResolvedValue([pkg()]);
    setup();
    expect(await screen.findByTestId("FavoriteIcon")).toBeInTheDocument();
  });
});
