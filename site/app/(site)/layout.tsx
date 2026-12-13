import { PageEffects } from "@/components/page-effects";
import { CtaStrip, MenuBar, SiteFooter } from "@/components/site-chrome";

/** The full site: home and the guides share the menu bar, footer and call-to-action strip. */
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
