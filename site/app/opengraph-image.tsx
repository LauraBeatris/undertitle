import { SHARE_CARD_SIZE, shareCard } from "@/lib/share-card";

export const alt = "Undertitle: a Liquid Glass subtitle strip under a picture-in-picture video on a Mac";
export const size = SHARE_CARD_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return shareCard("I left the light on, in case you came back.");
}
