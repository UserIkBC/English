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
    expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nombre")).not.toBeInTheDocument();
  });

  it("al crear cuenta pide también el nombre", async () => {
    render(<AccountPanel />);
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByLabelText("Nombre")).toBeInTheDocument();
  });

  it("no envía con campos vacíos y lo explica", async () => {
    render(<AccountPanel />);
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe tu email y tu contraseña.");
    expect(signInEmail).not.toHaveBeenCalled();
  });

  it("muestra en español el error de credenciales", async () => {
    signInEmail.mockResolvedValue({ error: { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid" } });
    render(<AccountPanel />);
    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Contraseña"), "12345678");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("El email o la contraseña no son correctos.");
  });

  it("con sesión muestra el nombre y permite cerrar sesión", () => {
    session = { user: { name: "Iker", email: "a@b.com" } };
    render(<AccountPanel />);
    expect(screen.getByText("Iker")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeInTheDocument();
  });
});
