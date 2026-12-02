// The table's windows and corners (#114), worked out from the projector's size and the table's
// mm per projector height, in a work area centred in the picture (#207). The numbers are worked by
// hand for a 1920 x 1080 projector over a table 781 mm deep: the whole picture is 1388.44 mm wide.
import { describe, expect, test } from "vitest";
import { tableGeometry } from "../src/layout.ts";

const screen = { width: 1920, height: 1080 };

describe("tableGeometry", () => {
  const g = tableGeometry(screen, 781);

  test("the work area is the whole picture by default (16/16)", () => {
    expect(g.workArea).toEqual({ x: 0, width: expect.closeTo(1388.444), height: 781 });
  });

  test("two windows side by side, 50/50: the coding space left, the canvas space right", () => {
    expect(g.layout.codingSpace).toEqual({ x: 0, y: 0, width: expect.closeTo(694.222), height: 781 });
    expect(g.layout.canvasSpace).toEqual({ x: expect.closeTo(694.222), y: 0, width: expect.closeTo(694.222), height: 781 });
  });

  test("four corners, 3.5U (105 mm) quarter circles about the work area's corners", () => {
    expect(g.layout.corners).toEqual([
      { name: "top-left", x: 0, y: 0, radius: 105 },
      { name: "top-right", x: expect.closeTo(1388.444), y: 0, radius: 105 },
      { name: "bottom-left", x: 0, y: 781, radius: 105 },
      { name: "bottom-right", x: expect.closeTo(1388.444), y: 781, radius: 105 },
    ]);
  });

  test("1U (30 mm) is 50 app px: an app px is 0.83 projector px here", () => {
    expect(g.pxPerMm).toBeCloseTo(1080 / 781);
    expect(g.zoom).toBeCloseTo(0.8297, 4);
  });

  test("the sketch view covers the canvas space, in projector px", () => {
    expect(g.canvasPx).toEqual({ x: 960, y: 0, width: 960, height: 1080 });
  });

  test("the split is a setting", () => {
    const wide = tableGeometry(screen, 781, { splitPercent: 60 });
    expect(wide.layout.codingSpace.width).toBeCloseTo(833.067);
    expect(wide.canvasPx).toEqual({ x: 1152, y: 0, width: 768, height: 1080 });
  });

  test("full screen lays the sketch view over the whole work area, and keeps the windows for the cards", () => {
    const full = tableGeometry(screen, 781, { splitPercent: 60, fullScreen: true });
    expect(full.canvasPx).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
    expect(full.fullScreen).toBe(true);
    expect(full.layout).toEqual(tableGeometry(screen, 781, { splitPercent: 60 }).layout);
    expect(tableGeometry(screen, 781).fullScreen).toBe(false);
  });
});

describe("a narrower work area, centred", () => {
  // 12/16 of 1388.44 mm is 1041.33 mm, with 173.56 mm (240 px) black at each end.
  const g = tableGeometry(screen, 781, { workAreaSixteenths: 12 });

  test("its edges are a share of the picture's width, in sixteenths, centred", () => {
    expect(g.workArea).toEqual({ x: expect.closeTo(173.556), width: expect.closeTo(1041.333), height: 781 });
  });

  test("each share from 12/16 to 16/16 is centred: a sixteenth of the picture is 86.78 mm, half of it at each end", () => {
    const edges = [12, 13, 14, 15, 16].map((n) => {
      const { x, width } = tableGeometry(screen, 781, { workAreaSixteenths: n }).workArea;
      return [x, x + width];
    });
    const expected = [
      [173.556, 1214.889],
      [130.167, 1258.278],
      [86.778, 1301.667],
      [43.389, 1345.056],
      [0, 1388.444],
    ];
    edges.forEach(([l, r], i) => {
      expect(l).toBeCloseTo(expected[i]![0]!, 2);
      expect(r).toBeCloseTo(expected[i]![1]!, 2);
    });
  });

  test("the windows split the work area, from its left edge", () => {
    expect(g.layout.codingSpace).toEqual({ x: expect.closeTo(173.556), y: 0, width: expect.closeTo(520.667), height: 781 });
    expect(g.layout.canvasSpace).toEqual({ x: expect.closeTo(694.222), y: 0, width: expect.closeTo(520.667), height: 781 });
  });

  test("the corners are at the work area's corners", () => {
    expect(g.layout.corners.map((c) => [c.name, c.x, c.y])).toEqual([
      ["top-left", expect.closeTo(173.556), 0],
      ["top-right", expect.closeTo(1214.889), 0],
      ["bottom-left", expect.closeTo(173.556), 781],
      ["bottom-right", expect.closeTo(1214.889), 781],
    ]);
  });

  test("the sketch view covers the canvas space, and in full screen the work area, never past it", () => {
    expect(g.canvasPx).toEqual({ x: 960, y: 0, width: 720, height: 1080 });
    const full = tableGeometry(screen, 781, { workAreaSixteenths: 12, fullScreen: true });
    expect(full.canvasPx).toEqual({ x: 240, y: 0, width: 1440, height: 1080 });
    expect(full.layout).toEqual(g.layout);
  });

  test("on the exhibition table, 600 mm deep, 15/16 is its 1000 mm", () => {
    const table = tableGeometry(screen, 600, { workAreaSixteenths: 15 });
    expect(table.workArea).toEqual({ x: expect.closeTo(33.333), width: expect.closeTo(1000), height: 600 });
    expect(table.canvasPx).toEqual({ x: 960, y: 0, width: 900, height: 1080 });
  });
});
