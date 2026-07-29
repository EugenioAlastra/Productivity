import { describe, expect, it } from "vitest";
import { createLocalId } from "./id";

describe("createLocalId", () => {
  it("usa randomUUID cuando está disponible", () => {
    const expected = "00000000-0000-4000-8000-000000000000" as const;
    expect(
      createLocalId({
        randomUUID: () => expected,
        getRandomValues: (array) => array,
      }),
    ).toBe(expected);
  });

  it("genera identificadores válidos sin randomUUID", () => {
    let seed = 0;
    const source = {
      getRandomValues: <T extends ArrayBufferView | null>(array: T) => {
        const bytes = new Uint8Array(array!.buffer);
        bytes.forEach((_, index) => {
          bytes[index] = seed++;
        });
        return array;
      },
    };
    expect(createLocalId(source)).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
