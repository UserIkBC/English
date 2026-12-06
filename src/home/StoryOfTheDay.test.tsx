import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StoryOfTheDay } from "./StoryOfTheDay";
import type { StoryCard } from "@/stories/StoryList";

const card = (id: string, title: string): StoryCard => ({ id, title, level: "C1", theme: "Tema", summary: `Resumen de ${title}`, minutes: 9, scene: "boat" });

afterEach(() => localStorage.clear());

describe("StoryOfTheDay", () => {
  it("enlaza a una historia no leída con sus minutos", async () => {
    localStorage.setItem("english:read-stories", JSON.stringify(["s-a"]));
    render(<StoryOfTheDay stories={[card("s-a", "Alpha"), card("s-b", "Bravo")]} />);
    const link = await screen.findByRole("link", { name: /Bravo/ });
    expect(link.getAttribute("href")).toBe("/leer/s-b");
    expect(screen.getByText(/Historia del día · 9 min/)).toBeTruthy();
  });
});
