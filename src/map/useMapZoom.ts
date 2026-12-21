import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Point } from '../model/Point';
import type { LabelPosition } from './LabelPosition';
import { frame } from './projection';
import { observeViewport } from './observeViewport';

/** Four times the original size keeps three-digit numbers legible on a phone. */
export const maximumZoom = 4;

/**
 * Check the entire marker including its outer selection ring. The viewport can
 * have independent scrollbars, so use its client dimensions on both axes.
 * @param view - Native scrolling container around the scaled SVG.
 * @param label - Selected marker in the unscaled drawing.
 * @returns True if the complete marker is already inside the visible area.
 */
function visible(view: HTMLElement, label: LabelPosition): boolean {
  const x = (label.center.x / frame.width) * view.scrollWidth - view.scrollLeft;
  const y = (label.center.y / frame.height) * view.scrollHeight - view.scrollTop;
  // The outer circle measures 14.8 units around a 12-unit disk. Allow one
  // pixel for rounded scroll extents when the last cell touches the edge.
  const radius = (label.radius * (14.8 / 12) * view.scrollHeight) / frame.height - 1;
  return (
    x >= radius && y >= radius && x + radius <= view.clientWidth && y + radius <= view.clientHeight
  );
}

/**
 * Preserve the area a player has panned to if the selected marker is elsewhere.
 * The next scale can change the scrollbar gutters and the drawing dimensions.
 * @param view - Scrolling container before applying the new magnification.
 * @returns Current viewport center expressed in the original SVG coordinates.
 */
function panCenter(view: HTMLElement): Point {
  return {
    x: ((view.scrollLeft + view.clientWidth / 2) / view.scrollWidth) * frame.width,
    y: ((view.scrollTop + view.clientHeight / 2) / view.scrollHeight) * frame.height,
  };
}

/**
 * Zoom towards the selected marker, or the area currently being explored.
 * Selecting another building reveals it only if necessary. Directly assigning
 * scroll offsets lets the browser clamp both axes without scrolling the page.
 * @param label - Stable position of the selected storage record in SVG units.
 * @returns Viewport ref, current magnification and a bounded scale command.
 * @example const { viewport, scale, zoomTo } = useMapZoom(selectedPosition);
 */
export function useMapZoom(label: LabelPosition) {
  const viewport = useRef<HTMLDivElement>(null);
  const target = useRef<Point | null>(null);
  const [scale, setScale] = useState(1);

  /**
   * Capture the center before the next render changes the SVG dimensions.
   * @param next - Requested scale, with 1 representing the complete map.
   * @returns Nothing. The layout effect restores the center before paint.
   */
  function zoomTo(next: number): void {
    const view = viewport.current!;
    target.current = scale > 1 && !visible(view, label) ? panCenter(view) : label.center;
    setScale(Math.max(1, Math.min(maximumZoom, next)));
  }

  useLayoutEffect(() => {
    const view = viewport.current!;
    /**
     * Keep the selected pin visible after rotation. Explicit zoom targets take priority.
     * @returns Nothing. Only the local scroll offsets may change.
     */
    function alignMap(): void {
      const anchor = target.current;
      target.current = null;
      if (scale === 1) {
        view.scrollLeft = 0;
        view.scrollTop = 0;
      } else if (anchor || !visible(view, label)) {
        const focus = anchor ?? label.center;
        view.scrollLeft = (focus.x / frame.width) * view.scrollWidth - view.clientWidth / 2;
        view.scrollTop = (focus.y / frame.height) * view.scrollHeight - view.clientHeight / 2;
      }
    }
    alignMap();
    // At 100% the drawing always fits and cannot be panned.
    if (scale === 1) return undefined;
    return observeViewport(view, () => visible(view, label), alignMap);
  }, [label, scale]);

  return { viewport, scale, zoomTo };
}
