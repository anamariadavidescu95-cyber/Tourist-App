import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminRoute from "./AdminRoute";
import { getCurrentUser } from "../services/userService";

vi.mock("../services/userService");

function renderRoute() {
  render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/" element={<div>Home page</div>} />
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/admin" element={<AdminRoute><div>Backoffice</div></AdminRoute>} />
      </Routes>
    </MemoryRouter>
  );
}

const user = (isAdmin: boolean) => ({ username: "u", firstName: "", lastName: "", email: "", isAdmin });

describe("AdminRoute", () => {
  beforeEach(() => vi.resetAllMocks());

  it("sends anonymous visitors to login", () => {
    renderRoute();
    expect(screen.getByText("Login page")).toBeInTheDocument();
    expect(getCurrentUser).not.toHaveBeenCalled();
  });

  it("sends non-admins home", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getCurrentUser).mockResolvedValue(user(false));
    renderRoute();
    expect(await screen.findByText("Home page")).toBeInTheDocument();
  });

  it("sends home when the user lookup fails", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getCurrentUser).mockRejectedValue(new Error("401"));
    renderRoute();
    expect(await screen.findByText("Home page")).toBeInTheDocument();
  });

  it("renders the backoffice for admins", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getCurrentUser).mockResolvedValue(user(true));
    renderRoute();
    expect(await screen.findByText("Backoffice")).toBeInTheDocument();
  });
});
