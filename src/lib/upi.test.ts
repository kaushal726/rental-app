import { describe, expect, it } from "vitest";
import { parseUpi, upiPayLink } from "./upi";

describe("parseUpi", () => {
  it("reads a plain UPI ID", () => {
    expect(parseUpi("  9100000000@ybl ")).toEqual({ id: "9100000000@ybl", name: "" });
  });
  it("reads the ID and name out of a UPI link", () => {
    expect(parseUpi("upi://pay?pa=ravi.k@okaxis&pn=Ravi%20Kumar&am=5")).toEqual({ id: "ravi.k@okaxis", name: "Ravi Kumar" });
  });
  it("refuses what is not a UPI ID", () => {
    for (const bad of ["", "ravi", "ravi@", "@okaxis", "a b@okaxis", "upi://pay?pn=Ravi", "https://example.com"]) expect(parseUpi(bad)).toBeNull();
  });
});

describe("upiPayLink", () => {
  it("carries payee, exact amount and note", () => {
    const link = upiPayLink({ id: "ravi@okaxis", name: "Ravi Kumar" }, 6117, "Front Floor-1 Dec 2026");
    expect(link).toBe("upi://pay?pa=ravi@okaxis&pn=Ravi%20Kumar&am=6117.00&cu=INR&tn=Front%20Floor-1%20Dec%202026");
  });
  it("uses the ID as the name when none was given", () => {
    expect(upiPayLink({ id: "ravi@okaxis", name: "" }, 10.5, "x")).toContain("pn=ravi@okaxis&am=10.50");
  });
});
