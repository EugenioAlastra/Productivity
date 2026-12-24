import { describe, expect, it } from "vitest";
import { coverFrame, coverStyle, DEFAULT_FRAME, MAX_ZOOM, panFrame } from "./coverFrame";

const space = { width: 300, height: 100 };
const square = { width: 1000, height: 1000 };

describe("encuadre de la foto", () => {
  it("usa el centro sin zoom cuando faltan datos o son inválidos", () => {
    expect(coverFrame()).toEqual(DEFAULT_FRAME);
    expect(coverFrame({ x: Number.NaN, y: -20, zoom: 99 })).toEqual({ x: 50, y: 0, zoom: MAX_ZOOM });
    expect(coverFrame({ zoom: 0.2 }).zoom).toBe(1);
  });
  it("la foto sigue al dedo y se detiene en el borde", () => {
    // 300x300 en un espacio de 100 de alto: 200 px ocultos.
    expect(panFrame(DEFAULT_FRAME, 0, 20, space, square)).toEqual({ x: 50, y: 40, zoom: 1 });
    expect(panFrame(DEFAULT_FRAME, 0, -999, space, square).y).toBe(100);
  });
  it("sólo se mueve de costado si hay parte oculta, por ejemplo con zoom", () => {
    expect(panFrame(DEFAULT_FRAME, 30, 0, space, square).x).toBe(50);
    expect(panFrame({ ...DEFAULT_FRAME, zoom: 2 }, 30, 0, space, square).x).toBe(40);
  });
  it("alinea y agranda desde el mismo punto", () => {
    expect(coverStyle({ x: 20, y: 80, zoom: 2 })).toEqual({
      objectPosition: "20% 80%",
      transformOrigin: "20% 80%",
      transform: "scale(2)",
    });
  });
});
