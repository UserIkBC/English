import "fake-indexeddb/auto";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dexie from "dexie";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/progress/db";
import { createNote, getNotes } from "./notes";
import { NotesApp } from "./NotesApp";
import { AddToNotes } from "./AddToNotes";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/notes" }));

afterEach(async () => {
  push.mockReset();
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

describe("NotesApp", () => {
  it("New note creates a note that saves as you type, with tags", async () => {
    const user = userEvent.setup();
    render(<NotesApp />);
    await user.click(await screen.findByRole("button", { name: "New note" }));
    await user.type(await screen.findByLabelText("Title"), "Linking words");
    await user.type(screen.getByLabelText("Tags"), "writing, essay");
    await user.type(screen.getByLabelText("Note"), "However, moreover");
    await waitFor(async () => expect((await getNotes())[0]).toMatchObject({ title: "Linking words", body: "However, moreover", tags: ["writing", "essay"] }), { timeout: 3000 });
  });

  it("search and tag filter the list", async () => {
    await createNote({ title: "Phrasal verbs", body: "run out of", tags: ["vocab"] }, 1);
    await createNote({ title: "Essay plan", body: "two views", tags: ["writing"] }, 2);
    const user = userEvent.setup();
    render(<NotesApp />);
    const list = await screen.findByRole("list", { name: "Notes" });
    await waitFor(() => expect(list.children).toHaveLength(2));
    await user.type(screen.getByRole("searchbox", { name: "Search notes" }), "run out");
    expect(within(list).getAllByRole("button").map((b) => b.textContent)).toEqual([expect.stringContaining("Phrasal verbs")]);
    await user.clear(screen.getByRole("searchbox", { name: "Search notes" }));
    await user.click(screen.getByRole("button", { name: "#writing" }));
    expect(within(list).getAllByRole("button").map((b) => b.textContent)).toEqual([expect.stringContaining("Essay plan")]);
  });

  it("deleting asks first", async () => {
    await createNote({ title: "Old", body: "" }, 1);
    const user = userEvent.setup();
    render(<NotesApp />);
    await user.click(await screen.findByRole("button", { name: /Old/ }));
    await user.click(screen.getByRole("button", { name: "Delete note" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(async () => expect(await getNotes()).toEqual([]));
  });

  it("words added to a note are listed and can be practised", async () => {
    await createNote({ title: "Week 3", body: "" }, 1);
    const user = userEvent.setup();
    render(<NotesApp />);
    await user.click(await screen.findByRole("button", { name: /Week 3/ }));
    const words = screen.getByRole("region", { name: "Words to practise" });
    await user.type(within(words).getByLabelText("Word or expression"), "zzqx thing");
    await user.type(within(words).getByLabelText("Spanish translation"), "una cosa");
    await user.click(within(words).getByRole("button", { name: "Add word" }));
    expect(await within(words).findByText("zzqx thing")).toBeInTheDocument();
    expect(within(words).getByText("una cosa")).toBeInTheDocument();
    const id = (await getNotes())[0].words![0];
    expect(within(words).getByRole("link", { name: "Practise these words" })).toHaveAttribute("href", `/vocab/practice?ids=${encodeURIComponent(id)}`);
  });

  it("says what is missing when a new word has no translation", async () => {
    await createNote({ title: "Week 4", body: "" }, 1);
    const user = userEvent.setup();
    render(<NotesApp />);
    await user.click(await screen.findByRole("button", { name: /Week 4/ }));
    const words = screen.getByRole("region", { name: "Words to practise" });
    await user.type(within(words).getByLabelText("Word or expression"), "zzqx other");
    await user.click(within(words).getByRole("button", { name: "Add word" }));
    expect(await within(words).findByText("Add the Spanish translation.")).toBeInTheDocument();
  });
});

describe("AddToNotes", () => {
  it("creates a note linked to the item and opens it", async () => {
    render(<AddToNotes link={{ kind: "word", href: "/vocab/item/rather", label: "rather" }} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Add to notes" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    const [n] = await getNotes();
    expect(n).toMatchObject({ title: "rather", link: { kind: "word", href: "/vocab/item/rather" } });
    expect(push).toHaveBeenCalledWith(`/notes?open=${n.id}`);
  });
});
