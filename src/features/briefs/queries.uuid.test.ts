import { describe, expect, it } from "vitest";
import {
  getBriefForOrg,
  setBriefArchived,
  updateBriefStatus,
} from "@/features/briefs/queries";

// Guard vraća pre getDb() → ne treba DB. Nevalidan UUID = „ne postoji".
describe("queries UUID guard (bez DB)", () => {
  const org = "11111111-1111-1111-1111-111111111111";
  it("getBriefForOrg vraća null za nevalidan briefId", async () => {
    expect(await getBriefForOrg("not-a-uuid", org)).toBeNull();
  });
  it("updateBriefStatus vraća false za nevalidan briefId", async () => {
    expect(await updateBriefStatus("foo", org, "new")).toBe(false);
  });
  it("setBriefArchived vraća false za nevalidan briefId", async () => {
    expect(await setBriefArchived("../etc", org, true)).toBe(false);
  });
});
