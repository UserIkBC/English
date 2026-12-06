import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const signInEmail = vi.fn();
const signUpEmail = vi.fn();
let session: { user: { name: string; email: string } } | null = null;

vi.mock("./client", async (orig) => ({
  ...(await orig<typeof import("./client")>()),
  authClient: {
    useSession: () => ({ data: session, isPending: false }),
    signIn: { email: (...a: unknown[]) => signInEmail(...a) },
    signUp: { email: (...a: unknown[]) => signUpEmail(...a) },
    signOut: vi.fn(),
  },
}));

import { AccountPanel } from "./AccountPanel";

describe("AccountPanel", () => {
  beforeEach(() => {
    session = null;
    signInEmail.mockReset();
    signUpEmail.mockReset();
  });

  it("sin sesión muestra el formulario de entrar", () => {
    render(<AccountPanel />);
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
  });

  it("al crear cuenta pide también el nombre", async () => {
    render(<AccountPanel />);
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });

  it("no envía con campos vacíos y lo explica", async () => {
    render(<AccountPanel />);
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter your email and your password.");
    expect(signInEmail).not.toHaveBeenCalled();
  });

  it("muestra en español el error de credenciales", async () => {
    signInEmail.mockResolvedValue({ error: { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid" } });
    render(<AccountPanel />);
    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Password"), "12345678");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The email or password is incorrect.");
  });

  it("con sesión muestra el nombre y permite cerrar sesión", () => {
    session = { user: { name: "Iker", email: "a@b.com" } };
    render(<AccountPanel />);
    expect(screen.getByText("Iker")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });
});
