import { beforeEach, describe, expect, it } from "vitest";
import { LocalStorageStore } from "./localStorageStore";
import { BackupRejectedError, SCHEMA_VERSION, StoreCorruptError } from "./store";

const resume = {
  basics: { name: "Alex", email: "alex@example.com" },
  work: [{ name: "State University", position: "TA", startDate: "2025-09" }],
};

beforeEach(() => localStorage.clear());

describe("LocalStorageStore", () => {
  it("keeps saved résumé data across a page reload", async () => {
    // A reload = a brand-new store object reading the same localStorage.
    await new LocalStorageStore().save("resume", resume);
    expect(await new LocalStorageStore().load("resume")).toEqual(resume);
  });

  it("returns null when nothing has been saved yet (first visit)", async () => {
    expect(await new LocalStorageStore().load("resume")).toBeNull();
  });

  it("raises on damaged saved data instead of reporting 'nothing saved'", async () => {
    // If load() returned null here, the app would show an empty form and the
    // next save would overwrite whatever was recoverable.
    localStorage.setItem("job-search-harness:resume", "{not json");
    await expect(new LocalStorageStore().load("resume")).rejects.toBeInstanceOf(StoreCorruptError);
  });

  it("restores everything from a backup into a fresh browser", async () => {
    const store = new LocalStorageStore();
    await store.save("resume", resume);
    await store.save("settings", { theme: "dark" });
    const backup = JSON.parse(JSON.stringify(await store.exportAll())); // through a file

    localStorage.clear(); // new laptop / cleared site data
    await new LocalStorageStore().importAll(backup);

    expect(await store.load("resume")).toEqual(resume);
    expect(await store.load("settings")).toEqual({ theme: "dark" });
  });

  it("never exports, overwrites, or deletes other apps' data on the same github.io origin", async () => {
    localStorage.setItem("my-harness:chat", "keep me");
    const store = new LocalStorageStore();
    await store.save("resume", resume);

    const backup = await store.exportAll();
    expect(Object.keys(backup.data)).toEqual(["resume"]);

    await store.importAll({ ...backup, data: {} });
    expect(localStorage.getItem("my-harness:chat")).toBe("keep me");
  });

  it("rejects a file that is not one of our backups, leaving current data untouched", async () => {
    const store = new LocalStorageStore();
    await store.save("resume", resume);

    await expect(store.importAll({ some: "other json" })).rejects.toBeInstanceOf(BackupRejectedError);
    await expect(
      store.importAll({ app: "job-search-harness", schemaVersion: SCHEMA_VERSION + 1, exportedAt: "", data: {} }),
    ).rejects.toThrow(/newer version/);

    expect(await store.load("resume")).toEqual(resume);
  });
});
