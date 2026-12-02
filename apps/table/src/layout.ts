// The table's layout (#114): two windows, the coding space left and the canvas space right, and
// four fixed corners, in table mm, in a work area centred in the picture (#207). The vision service
// gives positions in table mm from the picture's top-left, and every table state says how
// many mm the picture's height covers, so everything here is offset by the work area's left edge.
import type { Layout, Rect } from "@snapscript/table-reader";

/** 1U on the table, in mm. */
export const U_MM = 30;
/** 1U in the app's own px, whatever the projector's resolution: a sketch's 500 px canvas is 10U. */
export const APP_PX_PER_U = 50;

/** The layout's settings: the decided starting values (#114), for the settings menu. */
export interface LayoutSettings {
  /** The coding space's share of the work area's width, in %. */
  splitPercent: number;
  /** The work area's share of the picture's width, in sixteenths (12 to 16), centred (#207). */
  workAreaSixteenths: number;
  /** A corner's quarter circle radius, in U. */
  cornerU: number;
  /** The canvas over the whole work area, like a browser's full screen; cards still count by the windows. */
  fullScreen: boolean;
}

export const defaultLayoutSettings: LayoutSettings = {
  splitPercent: 50,
  workAreaSixteenths: 16,
  cornerU: 3.5,
  fullScreen: false,
};

/** Where things are, in table mm for the reader and the table view, and in projector px for the sketch view. */
export interface TableGeometry {
  layout: Layout;
  /** The work area, in mm from the image's top-left: centred, the picture's full depth. Outside it is black. */
  workArea: { x: number; width: number; height: number };
  /** Projector px per table mm. */
  pxPerMm: number;
  /** Projector px per app px: the sketch view's zoom. */
  zoom: number;
  /** The canvas space (the whole work area in full screen), in whole projector px: the sketch view's bounds. */
  canvasPx: Rect;
  /** Full screen: the table view leaves the whole work area clear, but for the corners and what's above them. */
  fullScreen: boolean;
}

/** The work area's edges, in projector heights from the picture's left edge. */
export interface WorkAreaEdges {
  left: number;
  right: number;
}

/** The work area's edges for a picture `aspect` projector heights wide: its `sixteenths` of the width, centred. */
export function workAreaEdges(aspect: number, sixteenths: number): WorkAreaEdges {
  const width = (aspect * sixteenths) / 16;
  const left = (aspect - width) / 2;
  return { left, right: left + width };
}

export function tableGeometry(
  screen: { width: number; height: number },
  mmPerProjectorHeight: number,
  settings: Partial<LayoutSettings> = {},
): TableGeometry {
  const s = { ...defaultLayoutSettings, ...settings };
  const pxPerMm = screen.height / mmPerProjectorHeight;
  const height = mmPerProjectorHeight;
  const edges = workAreaEdges(screen.width / screen.height, s.workAreaSixteenths);
  const x = edges.left * height;
  const width = (edges.right - edges.left) * height;
  const split = (width * s.splitPercent) / 100;
  const radius = s.cornerU * U_MM;
  const left = Math.round(x * pxPerMm);
  const middle = Math.round((x + split) * pxPerMm);
  const right = Math.round((x + width) * pxPerMm);
  return {
    layout: {
      codingSpace: { x, y: 0, width: split, height },
      canvasSpace: { x: x + split, y: 0, width: width - split, height },
      corners: [
        { name: "top-left", x, y: 0, radius },
        { name: "top-right", x: x + width, y: 0, radius },
        { name: "bottom-left", x, y: height, radius },
        { name: "bottom-right", x: x + width, y: height, radius },
      ],
    },
    workArea: { x, width, height },
    pxPerMm,
    zoom: (U_MM * pxPerMm) / APP_PX_PER_U,
    canvasPx: { x: s.fullScreen ? left : middle, y: 0, width: right - (s.fullScreen ? left : middle), height: screen.height },
    fullScreen: s.fullScreen,
  };
}

/** The sketch's size in app px, for the session's layout event: its view's bounds over its zoom. */
export function sketchSizeOf(geometry: TableGeometry): { width: number; height: number } {
  return { width: geometry.canvasPx.width / geometry.zoom, height: geometry.canvasPx.height / geometry.zoom };
}
