import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Register from "./Register";
import registerUser from "../services/userService";

vi.mock("../services/userService");

function setup() {
  const { container } = render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/" element={<div>Home page</div>} />
      </Routes>
    </MemoryRouter>
  );
  return container;
}

async function fill(container: HTMLElement) {
  const [first, last, username, email] = screen.getAllByRole("textbox");
  await userEvent.type(first, "Ann");
  await userEvent.type(last, "Lee");
  await userEvent.type(username, "ann");
  await userEvent.type(email, "ann@x.com");
  await userEvent.type(container.querySelector('input[type="password"]') as HTMLElement, "secret");
}

describe("Register page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("submits the form and redirects to login", async () => {
    vi.mocked(registerUser).mockResolvedValue({} as never);
    await fill(setup());
    await userEvent.click(screen.getByRole("button", { name: "Register" }));
    expect(registerUser).toHaveBeenCalledWith({
      firstName: "Ann", lastName: "Lee", username: "ann", email: "ann@x.com", password: "secret",
    });
    expect(await screen.findByText("Login page")).toBeInTheDocument();
  });

  it("stays on the page when registration fails", async () => {
    vi.mocked(registerUser).mockRejectedValue(new Error("Registration failed (400)"));
    await fill(setup());
    await userEvent.click(screen.getByRole("button", { name: "Register" }));
    await vi.waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });

  it("toggles password visibility", async () => {
    const container = setup();
    const input = container.querySelector('input[type="password"]') as HTMLInputElement;
    await userEvent.click(screen.getByLabelText("display the password"));
    expect(input.type).toBe("text");
    expect(screen.getByLabelText("hide the password")).toBeInTheDocument();
  });

  it("Back returns home", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });
});
