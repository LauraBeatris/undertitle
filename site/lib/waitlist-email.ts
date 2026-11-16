/** The one email a waitlist signup gets before launch. Plain on purpose: it should read like a note, not a campaign. */
export const WAITLIST_EMAIL_SUBJECT = "You're on the Undertitle list";

const LINES = [
  "You're on the list.",
  "Undertitle is a quiet Mac app that keeps subtitles with the picture when a video pops out into picture-in-picture.",
  "You'll get one more email, on the day it reaches the Mac App Store. Nothing before that.",
  "If you didn't sign up, you can ignore this. The launch email will carry an unsubscribe link.",
];

export const WAITLIST_EMAIL_TEXT = `${LINES.join("\n\n")}\n\nundertitle\nthe words stay, even after the tab is gone.\n`;

export const WAITLIST_EMAIL_HTML = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 20px;background:#eceef0;color:#121315;font:17px/1.55 -apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
    <div style="max-width:520px;margin:0 auto;">
      <p style="margin:0 0 20px;font-size:26px;line-height:1.15;font-weight:500;letter-spacing:-.02em;">${LINES[0]}</p>
      ${LINES.slice(1, 3)
        .map((line) => `<p style="margin:0 0 16px;color:#3a3c40;">${line}</p>`)
        .join("\n      ")}
      <p style="margin:28px 0 0;font-size:14px;line-height:1.5;color:#6a6d73;">${LINES[3]}</p>
      <p style="margin:28px 0 0;padding-top:20px;border-top:1px solid rgba(18,19,21,.1);font-size:14px;line-height:1.5;color:#6a6d73;">
        <b style="color:#121315;font-weight:600;">undertitle</b><br />
        the words stay, even after the tab is gone.
      </p>
    </div>
  </body>
</html>
`;
