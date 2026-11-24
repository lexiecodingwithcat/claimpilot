import { describe, expect, it } from "vitest";
import { DOMAIN_PACKAGE } from "./index";

// Placeholder that proves the toolchain works. Replaced by real tests in Sprint 1.
describe("domain package", () => {
  it("is wired into the workspace", () => {
    expect(DOMAIN_PACKAGE).toBe("@claimpilot/domain");
  });
});
