import { describe, expect, it } from "vitest";
import { csvCell, csvRow } from "./csv";

describe("safe CSV exports", () => {
  it.each(["=1+1", "+SUM(A1:A2)", "-2+3", "@cmd", "\t=1+1", "\r=1+1"])("neutralizes formula prefix %j", value => {
    expect(csvCell(value)).toBe(`"'${value}"`);
  });
  it("escapes quotes without changing ordinary text", () => {
    expect(csvCell('Carl "Tagex"')).toBe('"Carl ""Tagex"""');
  });
  it("applies protection to every cell in a row", () => {
    expect(csvRow(["=1+1", "Tagex", 3])).toBe('"' + "'=1+1" + '","Tagex","3"');
  });
});
