import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import About from "./About";

describe("About page", () => {
  it("renders the company values", () => {
    render(<MemoryRouter><About /></MemoryRouter>);
    expect(screen.getByText("Curated experiences")).toBeInTheDocument();
    expect(screen.getByText("Honest pricing")).toBeInTheDocument();
    expect(screen.getByText("Trusted & reliable")).toBeInTheDocument();
  });

  it("has a working call-to-action button", async () => {
    render(
      <MemoryRouter initialEntries={["/about"]}>
        <Routes>
          <Route path="/about" element={<About />} />
          <Route path="*" element={<div>Elsewhere</div>} />
        </Routes>
      </MemoryRouter>
    );
    await userEvent.click(screen.getAllByRole("button")[0]);
    expect(screen.getByText("Elsewhere")).toBeInTheDocument();
  });
});
