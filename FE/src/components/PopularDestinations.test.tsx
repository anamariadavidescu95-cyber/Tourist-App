import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PopularDestinations from "./PopularDestinations";
import { getPopularDestinations } from "../services/packageService";

vi.mock("../services/packageService");

const data = [
  { destination: "Italy", imageUrl: "i.jpg", bookings: 1 },
  { destination: "Spain", imageUrl: "s.jpg", bookings: 4 },
];

describe("PopularDestinations", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("renders nothing when there are no destinations", async () => {
    vi.mocked(getPopularDestinations).mockResolvedValue([]);
    const { container } = render(<PopularDestinations selected="" onSelect={() => {}} />);
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when loading fails", async () => {
    vi.mocked(getPopularDestinations).mockRejectedValue(new Error("x"));
    const { container } = render(<PopularDestinations selected="" onSelect={() => {}} />);
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
  });

  it("lists destinations with singular/plural booking labels", async () => {
    vi.mocked(getPopularDestinations).mockResolvedValue(data);
    render(<PopularDestinations selected="" onSelect={() => {}} />);
    expect(await screen.findByText("1 booking")).toBeInTheDocument();
    expect(screen.getByText("4 bookings")).toBeInTheDocument();
  });

  it("selects a destination and toggles it off when clicked again", async () => {
    vi.mocked(getPopularDestinations).mockResolvedValue(data);
    const onSelect = vi.fn();
    const { rerender } = render(<PopularDestinations selected="" onSelect={onSelect} />);
    await userEvent.click(await screen.findByAltText("Spain"));
    expect(onSelect).toHaveBeenLastCalledWith("Spain");
    rerender(<PopularDestinations selected="Spain" onSelect={onSelect} />);
    await userEvent.click(screen.getByAltText("Spain"));
    expect(onSelect).toHaveBeenLastCalledWith("");
  });
});
