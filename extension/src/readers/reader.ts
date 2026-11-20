// One reader per streaming service. A reader knows where that service's
// player keeps its video and its subtitle line; everything else (picture-in-
// picture, the port, the socket) is shared and never looks at the page.
//
// To add a service: write a reader, add an entry file like src/content.ts that
// runs it, and give that entry its own content_scripts block in the manifest.

export interface SubtitleReader {
  /** Cheap check: can this page hold a player right now? */
  isPlayerPage(location: Location): boolean;
  /** The player's video element, or null while no player is mounted. */
  findVideo(document: Document): HTMLVideoElement | null;
  /** The element to watch for subtitle changes, or null if it isn't mounted. */
  findLineRoot(document: Document): HTMLElement | null;
  /** The line showing now: rows separated by "\n", "" when nothing shows. */
  readLine(lineRoot: HTMLElement): string;
}

/**
 * Turns rendered text into a line: non-breaking spaces become spaces, runs of
 * spaces collapse, rows are trimmed, empty rows are dropped.
 */
export function normalizeLine(raw: string): string {
  return raw
    .replace(/ /g, ' ')
    .split(/\r?\n/)
    .map((row) => row.replace(/[ \t\f\v]+/g, ' ').trim())
    .filter((row) => row !== '')
    .join('\n');
}
