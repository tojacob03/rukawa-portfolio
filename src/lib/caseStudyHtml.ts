import { marked } from "marked";

/**
 * A case study's markdown as HTML, for the page and for the prerendered copy.
 *
 * The title of an image can hold its size: ![alt](/shot.jpg "1920x1200"). It becomes width and
 * height, so the browser keeps the space free and the text does not jump when the image arrives.
 */
export function renderCaseStudy(markdown: string): string {
  return (marked.parse(markdown, { async: false }) as string)
    .replace(/ title="(\d+)x(\d+)"/g, ' width="$1" height="$2"')
    .replace(/<img /g, '<img loading="lazy" decoding="async" ');
}
