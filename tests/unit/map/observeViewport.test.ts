/** @jest-environment jsdom */
import { describe, expect, it, jest } from '@jest/globals';
import { observeViewport } from '../../../src/map/observeViewport';

/**
 * Change the size jsdom reports for a local scroll surface. Tests deliver
 * resize notifications separately, as a browser may combine several changes.
 * @param view - Element standing in for a map or directory.
 * @param width - Visible width without the vertical scrollbar.
 * @param height - Visible height without the horizontal scrollbar.
 * @returns Nothing. Subsequent reads use these dimensions.
 */
function resize(view: HTMLElement, width: number, height: number): void {
  Object.defineProperties(view, {
    clientWidth: { configurable: true, value: width },
    clientHeight: { configurable: true, value: height },
  });
}

describe('Viewport alignment', () => {
  it('reacts to panel dimensions without requiring a window resize', () => {
    const view = document.createElement('div');
    resize(view, 360, 240);
    const observer = { observe: jest.fn(), disconnect: jest.fn(), unobserve: jest.fn() };
    const construct = jest.fn((_callback: ResizeObserverCallback) => observer);
    Object.defineProperty(window, 'ResizeObserver', { configurable: true, value: construct });
    try {
      const reveal = jest.fn();
      const stop = observeViewport(view, () => true, reveal);
      const notify = construct.mock.calls[0]![0];
      expect(observer.observe).toHaveBeenCalledWith(view);
      notify([], observer);
      expect(reveal).not.toHaveBeenCalled();
      resize(view, 640, 240);
      notify([], observer);
      notify([], observer);
      expect(reveal).toHaveBeenCalledTimes(1);
      resize(view, 640, 120);
      notify([], observer);
      expect(reveal).toHaveBeenCalledTimes(2);
      stop();
      expect(observer.disconnect).toHaveBeenCalledTimes(1);
    } finally {
      Reflect.deleteProperty(window, 'ResizeObserver');
    }
  });

  it('leaves a manually explored area alone until the user returns to the selection', () => {
    const view = document.createElement('div');
    const reveal = jest.fn();
    const visible = jest.fn(() => view.scrollTop < 50);
    resize(view, 300, 240);
    const stop = observeViewport(view, visible, reveal);
    view.scrollTop = 90;
    view.dispatchEvent(new Event('scroll'));
    resize(view, 300, 200);
    window.dispatchEvent(new Event('resize'));
    expect(reveal).not.toHaveBeenCalled();

    view.scrollTop = 0;
    view.dispatchEvent(new Event('scroll'));
    resize(view, 280, 200);
    window.dispatchEvent(new Event('resize'));
    expect(reveal).toHaveBeenCalledTimes(1);
    stop();
    visible.mockClear();
    view.dispatchEvent(new Event('scroll'));
    resize(view, 400, 200);
    window.dispatchEvent(new Event('resize'));
    expect(visible).not.toHaveBeenCalled();
    expect(reveal).toHaveBeenCalledTimes(1);
  });

  it('distinguishes browser scroll clamping during reflow from a deliberate pan', () => {
    const view = document.createElement('div');
    resize(view, 360, 240);
    const reveal = jest.fn();
    const stop = observeViewport(view, () => view.scrollLeft === 0, reveal);
    resize(view, 360, 140);
    view.scrollLeft = 100;
    view.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
    expect(reveal).toHaveBeenCalledTimes(1);
    stop();
  });
});
