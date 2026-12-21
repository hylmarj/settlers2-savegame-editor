/**
 * Make an isolated image from trusted, static SVG artwork. Encoding the complete
 * document keeps color literals and fragment references out of the URL parser.
 * No document-level SVG identifiers or external requests are needed.
 *
 * @param viewBox - The original pixel grid, including its origin.
 * @param artwork - Locally authored SVG elements, without a root element.
 * @returns A data URL suitable for an image element in the offline build.
 * @example
 * svgImage('0 0 2 2', '<path fill="red" d="M0 0h2v2H0z"/>')
 */
export function svgImage(viewBox: string, artwork: string): string {
  const document = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${viewBox}" shape-rendering="crispEdges">${artwork}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(document.replace(/>\s+</g, '><'));
}
