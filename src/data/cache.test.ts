import { describe, expect, it } from "vitest";
import { withDefaults } from "./cache";
import type { RentalData, Tenant } from "./types";

const oldTenant = { TenantId: "T1", StayId: "S1", RoomId: "R1", Room: "A", Person: 1, Name: "Old", Phone: "0987654321" } as unknown as Tenant;
const base = { rooms: [], stays: [], tenants: [oldTenant], bills: [], historyStays: [], historyTenants: [oldTenant], historyBills: [], settings: [] } as RentalData;

describe("data saved by an older app version", () => {
  it("gets empty values for fields added later, keeping what it had", () => {
    const [tenant] = withDefaults(base).tenants;
    expect(tenant).toMatchObject({ Name: "Old", Phone: "0987654321", "Phone 3": "", "Phone 4": "", "Phone 5": "", "Mother address": "" });
  });

  it("covers past tenants too, and never mutates the input", () => {
    const filled = withDefaults(base);
    expect(filled.historyTenants[0]["Phone 5"]).toBe("");
    expect("Phone 5" in oldTenant).toBe(false);
  });
});
