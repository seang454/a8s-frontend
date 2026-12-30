import { takeNewLines } from "@/lib/database-logs";

it("shows each line once, in the order of all servers", () => {
  const seen = new Set<string>();
  const first = takeNewLines(
    [
      { name: "ha-1", log: "2026-01-01T00:00:01.5Z one\n2026-01-01T00:00:03Z three\n" },
      { name: "ha-2", log: "2026-01-01T00:00:02Z two\n2026-01-01T00:00:04Z \n" },
    ],
    seen,
  );
  expect(first.map((line) => `${line.server} ${line.text}`)).toEqual(["ha-1 one", "ha-2 two", "ha-1 three"]);
  const second = takeNewLines([{ name: "ha-1", log: "2026-01-01T00:00:03Z three\n2026-01-01T00:00:05Z four" }], seen);
  expect(second.map((line) => line.text)).toEqual(["four"]);
  expect(takeNewLines([{ name: "ha-1", log: "without a time" }], seen)).toEqual([{ server: "ha-1", time: "", text: "without a time" }]);
});
