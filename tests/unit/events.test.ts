import { describe, expect, it } from "vitest";
import { EventCollector } from "../../src/core/events";
import { DEFAULT_CONFIG, type BrowserEvent } from "../../src/core/types";

const ev = (url: string) => ({ type: "tab_switch", url }) as unknown as BrowserEvent;

describe("EventCollector.requeue", () => {
  it("keeps events that could not be sent ahead of newer ones", () => {
    const c = new EventCollector(DEFAULT_CONFIG);
    c.requeue([ev("a"), ev("b")]);
    expect(c.drain().map((e) => (e as unknown as { url: string }).url)).toEqual(["a", "b"]);
    expect(c.drain()).toHaveLength(0);
  });

  it("keeps only the newest 5,000 while the app is unreachable", () => {
    const c = new EventCollector(DEFAULT_CONFIG);
    c.requeue(Array.from({ length: 6_000 }, (_, i) => ev(`u${i}`)));
    const out = c.drain();
    expect(out).toHaveLength(5_000);
    expect((out[0] as unknown as { url: string }).url).toBe("u1000");
  });
});
