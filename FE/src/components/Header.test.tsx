import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Header from "./Header";

function setup() {
  vi.spyOn(console, "log").mockImplementation(() => {});
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Header />} />
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/register" element={<div>Register page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Header", () => {
  it("shows Login and Register for visitors", async () => {
    setup();
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Register" }));
    expect(screen.getByText("Register page")).toBeInTheDocument();
  });

  it("logs out authenticated users", async () => {
    localStorage.setItem("access_token", "t");
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Logout" }));
    expect(localStorage.getItem("access_token")).toBeNull();
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });
});
