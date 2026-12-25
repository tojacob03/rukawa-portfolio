import { marked } from "marked";

/**
 * A case study's markdown as HTML, for the page and for the prerendered copy.
 *
 * The title of an image can hold its size: ![alt](/shot.jpg "1920x1200"). It becomes width and
 * height, so the browser keeps the space free and the text does not jump when the image arrives.
 * "1920x1200 left" also tells the viewer to start at the left edge on a phone, for tables and text.
 *
 * An image on its own line links to its file. The page opens it in the viewer; without JavaScript,
 * or in a new tab, the link still shows the picture in full size.
 */
export function renderCaseStudy(markdown: string): string {
  return (marked.parse(markdown, { async: false }) as string)
    .replace(/ title="(\d+)x(\d+)( left)?"/g, (_, width, height, left) => ` width="${width}" height="${height}"${left ? ' data-start="left"' : ""}`)
    .replace(/<img /g, '<img loading="lazy" decoding="async" ')
    .replace(/<p>(<img [^>]*\bsrc="([^"]+)"[^>]*>)<\/p>/g, '<p class="case-shot case-wide"><a href="$2">$1</a></p>');
}

export interface CaseStudyLead {
  /** The <video> element. */
  video: string;
  /** The line in italics right under it, if there is one. */
  caption: string;
  /** Its running time as written in data-length, e.g. "1:29". */
  length: string;
}

/**
 * A study that starts with a video shows it straight under the summary, before the numbers.
 * Returns that video and the rest of the text.
 */
export function splitLead(html: string): { lead: CaseStudyLead | null; body: string } {
  const match = html.match(/^\s*(?:<p>)?(<video[\s\S]*?<\/video>)(?:<\/p>)?\s*(?:<p><em>([\s\S]*?)<\/em><\/p>)?/);
  if (!match) return { lead: null, body: html };
  const [all, video, caption = ""] = match;
  return {
    lead: { video, caption, length: video.match(/\bdata-length="([^"]+)"/)?.[1] ?? "" },
    body: html.slice(all.length),
  };
}
