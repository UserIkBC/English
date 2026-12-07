import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown } from "./Markdown";

const show = (text: string) => render(<Markdown text={text} />).container;

describe("Markdown", () => {
  it("bold text shows in bold without the asterisks", () => {
    const c = show("Use **either** here.");
    expect(c.querySelector("strong")?.textContent).toBe("either");
    expect(c.textContent).toBe("Use either here.");
  });

  it("a list becomes a real list", () => {
    show("* **Either**: uno u otro.\n* **Neither**: ninguno.");
    const items = screen.getAllByRole("listitem");
    expect(items.map((i) => i.textContent)).toEqual(["Either: uno u otro.", "Neither: ninguno."]);
  });

  it("numbered lists keep their order", () => {
    const c = show("1. Primero\n2. Segundo");
    expect(c.querySelector("ol")?.textContent).toBe("PrimeroSegundo");
  });

  it("headings and --- rules lose their symbols", () => {
    const c = show("### 1. Para elegir entre dos cosas\n\n---\n\nTexto.");
    expect(c.textContent).not.toMatch(/#|---/);
    expect(c.querySelector("strong")?.textContent).toBe("1. Para elegir entre dos cosas");
    expect(c.querySelector("hr")).toBeNull();
  });

  it("an example in italics with a bold word inside renders both", () => {
    const c = show('> *"You can take **either** bus."*');
    const em = c.querySelector("blockquote em");
    expect(em?.textContent).toBe('"You can take either bus."');
    expect(em?.querySelector("strong")?.textContent).toBe("either");
  });

  it("an indented example under a list item stays inside that item", () => {
    const c = show('* **Neither**: ninguno.\n  > *"**Neither** answer was right."*\n* **Either**: uno.');
    const items = c.querySelectorAll("li");
    expect(items).toHaveLength(2);
    expect(items[0].querySelector("blockquote")?.textContent).toBe('"Neither answer was right."');
  });

  it("unfinished markers (still streaming) show as typed", () => {
    expect(show("Esto es **impor").textContent).toBe("Esto es **impor");
    expect(show("2 * 3 = 6").textContent).toBe("2 * 3 = 6");
  });

  it("inline code is shown as code", () => {
    expect(show("Usa `neither … nor`.").querySelector("code")?.textContent).toBe("neither … nor");
  });

  it("separate paragraphs stay separate and single line breaks are kept", () => {
    const c = show("Uno.\nDos.\n\nTres.");
    const ps = c.querySelectorAll("p");
    expect(ps).toHaveLength(2);
    expect(ps[0].querySelector("br")).not.toBeNull();
  });
});
