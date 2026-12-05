import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { OpenGapText } from "./OpenGapText";
import { SlotPicker, shuffledOrder } from "./SlotPicker";
import { FIVE_GAPS } from "@/test/readingFixtures";

describe("OpenGapText", () => {
  it("desactiva mayúsculas, autocorrección y corrector en los huecos", () => {
    render(<OpenGapText text={FIVE_GAPS} value={["", "", "", "", ""]} onChange={() => {}} />);
    const inputs = screen.getAllByRole("textbox");
    expect(inputs).toHaveLength(5);
    for (const i of inputs) {
      expect(i).toHaveAttribute("autocapitalize", "off");
      expect(i).toHaveAttribute("autocorrect", "off");
      expect(i).toHaveAttribute("spellcheck", "false");
      expect(i).toHaveAttribute("inputmode", "text");
    }
  });
});

function Harness() {
  const [v, setV] = useState<(number | null)[]>([null, null, null, null, null]);
  return (
    <>
      <SlotPicker seed="x" text={FIVE_GAPS} options={["p0", "p1", "p2", "p3", "p4", "p5"]} value={v} onChange={setV} />
      <output data-testid="value">{JSON.stringify(v)}</output>
    </>
  );
}

describe("SlotPicker", () => {
  it("asigna una opción al hueco seleccionado tocando primero el hueco", async () => {
    const u = userEvent.setup();
    render(<Harness />);
    await u.click(screen.getByRole("button", { name: /Hueco 1/ }));
    await u.click(screen.getByRole("button", { name: /p2/ }));
    expect(screen.getByTestId("value")).toHaveTextContent("[2,null,null,null,null]");
  });

  it("no permite usar una opción ya asignada sin liberarla antes", async () => {
    const u = userEvent.setup();
    render(<Harness />);
    await u.click(screen.getByRole("button", { name: /Hueco 1/ }));
    await u.click(screen.getByRole("button", { name: /p2/ }));
    await u.click(screen.getByRole("button", { name: /Hueco 2/ }));
    expect(screen.getByRole("button", { name: /p2/ })).toHaveAttribute("aria-disabled", "true");
    await u.click(screen.getByRole("button", { name: /p2/ }));
    expect(screen.getByTestId("value")).toHaveTextContent("[2,null,null,null,null]");
    await u.click(screen.getByRole("button", { name: /Hueco 1/ }));
    await u.click(screen.getByRole("button", { name: "Quitar" }));
    expect(screen.getByTestId("value")).toHaveTextContent("[null,null,null,null,null]");
  });

  it("baraja las opciones de forma estable según la semilla", () => {
    const a = shuffledOrder("mp-1", 6);
    expect(a).toEqual(shuffledOrder("mp-1", 6));
    expect([...a].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(a).not.toEqual([0, 1, 2, 3, 4, 5]);
  });
});
