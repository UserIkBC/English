import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import { TabBar } from "./TabBar";

describe("TabBar", () => {
  beforeEach(() => {
    pathname = "/";
  });

  it("muestra las cinco pestañas en orden", () => {
    render(<TabBar />);
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual([
      "Hoy",
      "Leer",
      "Vocab",
      "Examen",
      "Notas",
    ]);
  });

  it("marca como actual la pestaña de la ruta", () => {
    pathname = "/examen/reading/r-mc-5";
    render(<TabBar />);
    expect(screen.getByRole("link", { name: "Examen" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Hoy" })).not.toHaveAttribute("aria-current");
  });

  it("marca Hoy solo en la raíz", () => {
    render(<TabBar />);
    expect(screen.getByRole("link", { name: "Hoy" })).toHaveAttribute("aria-current", "page");
  });
});
