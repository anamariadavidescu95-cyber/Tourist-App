import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Home from "./Home";
import getPackages, { getPopularDestinations } from "../services/packageService";

vi.mock("../services/packageService");
vi.mock("../components/BookingDialog", () => ({ default: () => null }));

const pkg = (id: string, title: string, destination: string, price: number) => ({
  id, title, destination, price, description: "d", availableSeats: 3, duration: "3d",
  imageUrl: "u", startDate: "2026-01-01", isFavorite: false, images: [],
});

describe("Home page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getPackages).mockResolvedValue([
      pkg("1", "Rome Trip", "Italy", 120), pkg("2", "Madrid Trip", "Spain", 480),
    ]);
    vi.mocked(getPopularDestinations).mockResolvedValue([{ destination: "Spain", imageUrl: "s.jpg", bookings: 5 }]);
  });

  it("renders the hero and all packages with a result count", async () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    expect(screen.getByText("Discover your next adventure")).toBeInTheDocument();
    expect(await screen.findByText("Rome Trip")).toBeInTheDocument();
    expect(await screen.findByText("2 results")).toBeInTheDocument();
    expect(screen.getByText("Price: €100 – €500")).toBeInTheDocument();
  });

  it("filters packages when a popular destination is selected, and unfilters on second click", async () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    await screen.findByText("Rome Trip");
    await userEvent.click(await screen.findByAltText("Spain"));
    expect(screen.queryByText("Rome Trip")).not.toBeInTheDocument();
    expect(screen.getByText("Madrid Trip")).toBeInTheDocument();
    expect(screen.getByText("1 result")).toBeInTheDocument();
    await userEvent.click(screen.getByAltText("Spain"));
    expect(await screen.findByText("Rome Trip")).toBeInTheDocument();
  });
});
