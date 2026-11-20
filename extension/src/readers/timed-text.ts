// Reader for the launch player: it draws each subtitle line as page text
// inside one container that stays mounted for the whole session.

import { normalizeLine, type SubtitleReader } from './reader.ts';

const LINE_ROOT = '.player-timedtext';

export const timedTextReader: SubtitleReader = {
  isPlayerPage: (location) => location.pathname.startsWith('/watch'),

  findVideo(document) {
    const inPip = document.pictureInPictureElement;
    if (inPip instanceof HTMLVideoElement) return inPip;
    let best: HTMLVideoElement | null = null;
    for (const video of document.getElementsByTagName('video')) {
      if (!best || video.videoWidth * video.videoHeight > best.videoWidth * best.videoHeight) best = video;
    }
    return best;
  },

  findLineRoot: (document) => document.querySelector<HTMLElement>(LINE_ROOT),

  readLine: (lineRoot) => normalizeLine(lineRoot.innerText),
};
