import { PageEffects } from "@/components/page-effects";
import { CtaStrip, MenuBar, SiteFooter } from "@/components/site-chrome";

/** The full site: home, manifesto and guides share the menu bar, footer and call-to-action strip.
 *  /waitlist sits outside this group on purpose; it is a focused landing page with its own small header. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <PageEffects />
      <MenuBar />
      {children}
      <SiteFooter />
      <CtaStrip />
    </>
  );
}
