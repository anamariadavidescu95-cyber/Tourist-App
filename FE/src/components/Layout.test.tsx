import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Layout from "./Layout";
import { getCurrentUser } from "../services/userService";

vi.mock("../services/userService");
vi.mock("./Chatbot", () => ({ default: ({ admin }: { admin?: boolean }) => <div>{admin ? "Admin chatbot" : "Chatbot"}</div> }));

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<div>Home page</div>} />
          <Route path="/admin" element={<div>Admin page</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

const user = (isAdmin: boolean) => ({ username: "u", firstName: "", lastName: "", email: "", isAdmin });

describe("Layout", () => {
  beforeEach(() => vi.resetAllMocks());

  it("shows the regular site to visitors", () => {
    renderAt("/");
    expect(screen.getByText("Home page")).toBeInTheDocument();
    expect(screen.getByText("Chatbot")).toBeInTheDocument();
  });

  it("restricts admins to the backoffice", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getCurrentUser).mockResolvedValue(user(true));
    renderAt("/");
    expect(await screen.findByText("Admin page")).toBeInTheDocument();
    expect(screen.getByText("Admin chatbot")).toBeInTheDocument();
    expect(screen.queryByText("Home page")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /logout/i })).toBeInTheDocument();
    expect(screen.queryByText("Calendar")).not.toBeInTheDocument();
  });

  it("keeps the regular site for non-admin users", async () => {
    localStorage.setItem("access_token", "t");
    vi.mocked(getCurrentUser).mockResolvedValue(user(false));
    renderAt("/");
    expect(await screen.findByText("Home page")).toBeInTheDocument();
    expect(screen.getByText("Chatbot")).toBeInTheDocument();
  });
});
