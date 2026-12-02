import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ImageCarousel from "./ImageCarousel";

describe("ImageCarousel", () => {
  it("renders nothing without images", () => {
    const { container } = render(<ImageCarousel images={[]} alt="Trip" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows no controls for a single image", () => {
    render(<ImageCarousel images={["a.jpg"]} alt="Trip" />);
    expect(screen.getByAltText("Trip 1")).toHaveAttribute("src", "a.jpg");
    expect(screen.queryByLabelText("Next image")).not.toBeInTheDocument();
  });

  it("navigates and wraps around", async () => {
    render(<ImageCarousel images={["a.jpg", "b.jpg", "c.jpg"]} alt="Trip" />);
    await userEvent.click(screen.getByLabelText("Next image"));
    expect(screen.getByAltText("Trip 2")).toHaveAttribute("src", "b.jpg");
    await userEvent.click(screen.getByLabelText("Previous image"));
    await userEvent.click(screen.getByLabelText("Previous image"));
    expect(screen.getByAltText("Trip 3")).toHaveAttribute("src", "c.jpg");
    await userEvent.click(screen.getByLabelText("Next image"));
    expect(screen.getByAltText("Trip 1")).toBeInTheDocument();
  });

  it("selects an image from the thumbnails", async () => {
    const { container } = render(<ImageCarousel images={["a.jpg", "b.jpg"]} alt="Trip" />);
    const thumbs = container.querySelectorAll('img[alt=""]');
    await userEvent.click(thumbs[1]);
    expect(screen.getByAltText("Trip 2")).toHaveAttribute("src", "b.jpg");
  });
});
