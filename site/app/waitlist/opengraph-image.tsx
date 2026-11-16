import { SHARE_CARD_SIZE, shareCard } from "@/lib/share-card";

export const alt = "Join the Undertitle waitlist: a subtitle strip under a picture-in-picture video on a Mac";
export const size = SHARE_CARD_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return shareCard("Join the waitlist.");
}
