import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Login from "./Login";
import { login, getCurrentUser } from "../services/userService";

vi.mock("../services/userService");

function setup() {
  const { container } = render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<div>Home page</div>} />
        <Route path="/admin" element={<div>Admin page</div>} />
        <Route path="/register" element={<div>Register page</div>} />
      </Routes>
    </MemoryRouter>
  );
  return container;
}

async function fill(container: HTMLElement) {
  await userEvent.type(screen.getAllByRole("textbox")[0], "alice");
  await userEvent.type(container.querySelector('input[type="password"]') as HTMLElement, "pw");
  await userEvent.click(screen.getByRole("button", { name: "Login" }));
}

const user = (isAdmin: boolean) => ({ username: "alice", firstName: "", lastName: "", email: "", isAdmin });

describe("Login page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("stores the token and goes home for regular users", async () => {
    vi.mocked(login).mockResolvedValue({ access_token: "tok", token_type: "bearer" });
    vi.mocked(getCurrentUser).mockResolvedValue(user(false));
    await fill(setup());
    expect(login).toHaveBeenCalledWith({ identifier: "alice", password: "pw" });
    expect(await screen.findByText("Home page")).toBeInTheDocument();
    expect(localStorage.getItem("access_token")).toBe("tok");
  });

  it("sends admins to the backoffice", async () => {
    vi.mocked(login).mockResolvedValue({ access_token: "tok", token_type: "bearer" });
    vi.mocked(getCurrentUser).mockResolvedValue(user(true));
    await fill(setup());
    expect(await screen.findByText("Admin page")).toBeInTheDocument();
  });

  it("goes home if the user lookup fails after login", async () => {
    vi.mocked(login).mockResolvedValue({ access_token: "tok", token_type: "bearer" });
    vi.mocked(getCurrentUser).mockRejectedValue(new Error("x"));
    await fill(setup());
    expect(await screen.findByText("Home page")).toBeInTheDocument();
  });

  it("stays on the page and stores nothing when login fails", async () => {
    vi.mocked(login).mockRejectedValue(new Error("Login failed"));
    await fill(setup());
    await waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(screen.getByText("Login into your account")).toBeInTheDocument();
    expect(localStorage.getItem("access_token")).toBeNull();
  });

  it("toggles password visibility and links to register", async () => {
    const container = setup();
    const input = container.querySelector('input[type="password"]') as HTMLInputElement;
    await userEvent.click(screen.getAllByRole("button")[0]);
    expect(input.type).toBe("text");
    await userEvent.click(screen.getByRole("button", { name: /Register/ }));
    expect(screen.getByText("Register page")).toBeInTheDocument();
  });
});
