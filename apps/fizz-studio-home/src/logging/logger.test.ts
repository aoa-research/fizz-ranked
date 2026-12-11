import { describe, expect, it } from "vitest";
import { logger } from "./logger";

describe("logger", () => {
  it("records ring entries and dump text", () => {
    logger.clear();
    logger.info("test", "hello");
    logger.error("test", "boom", { code: 1 });
    const dump = logger.dump(10);
    expect(dump).toContain("[test] hello");
    expect(dump).toContain("[test] boom");
    expect(logger.entries().length).toBeGreaterThanOrEqual(2);
  });
});
