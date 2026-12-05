import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

vi.mock("@/account/client", () => ({ authClient: { useSession: () => ({ data: null }) } }));

import { AppNav } from "./AppNav";

describe("AppNav", () => {
  beforeEach(() => {
    pathname = "/";
  });

  it("muestra las seis secciones en orden", () => {
    render(<AppNav />);
    expect(screen.getAllByRole("link").map((l) => l.getAttribute("aria-label"))).toEqual([
      "Hoy",
      "Leer",
      "Vocabulario",
      "Legal English",
      "Examen",
      "Notas",
      "Cuenta",
    ]);
  });

  it("muestra la marca de la app", () => {
    render(<AppNav />);
    expect(screen.getByText("English")).toBeInTheDocument();
  });

  it("marca como actual la sección de la ruta", () => {
    pathname = "/examen/reading/r-mc-5";
    render(<AppNav />);
    expect(screen.getByRole("link", { name: "Examen" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Hoy" })).not.toHaveAttribute("aria-current");
  });

  it("marca Hoy solo en la raíz", () => {
    render(<AppNav />);
    expect(screen.getByRole("link", { name: "Hoy" })).toHaveAttribute("aria-current", "page");
    pathname = "/legal";
    render(<AppNav />);
    expect(screen.getAllByRole("link", { name: "Legal English" }).at(-1)).toHaveAttribute("aria-current", "page");
  });
});
