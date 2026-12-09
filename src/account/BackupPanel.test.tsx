import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { getNotes } from "@/notes/notes";
import { BackupPanel } from "./BackupPanel";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

describe("BackupPanel", () => {
  it("restores notes from a backup file and says how many were added", async () => {
    const backup = {
      app: "english",
      version: 1,
      exportedAt: 1,
      tables: { notes: [{ id: "n1", title: "Linkers", body: "", tags: [], link: null, createdAt: 1, updatedAt: 1, deletedAt: null }] },
      readStories: [],
    };
    const user = userEvent.setup();
    render(<BackupPanel />);
    const file = new File([JSON.stringify(backup)], "english-backup.json", { type: "application/json" });
    await user.upload(screen.getByLabelText("Backup file"), file);
    expect(await screen.findByRole("status")).toHaveTextContent("Backup restored: 1 item added or updated.");
    expect((await getNotes()).map((n) => n.title)).toEqual(["Linkers"]);
  });

  it("says so when the file is not a backup", async () => {
    const user = userEvent.setup();
    render(<BackupPanel />);
    await user.upload(screen.getByLabelText("Backup file"), new File(["not json"], "x.json", { type: "application/json" }));
    expect(await screen.findByRole("status")).toHaveTextContent("That file is not a backup of this app.");
  });
});
