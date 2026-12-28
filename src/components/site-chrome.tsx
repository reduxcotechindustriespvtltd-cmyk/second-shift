"use client";

import { usePathname } from "next/navigation";
import { SmoothScroll } from "@/components/ui/smooth-scroll";
import { CustomCursor } from "@/components/ui/custom-cursor";
import { IntroLoader } from "@/components/intro-loader";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { WhatsAppButton } from "@/components/ui/whatsapp-button";
import { CookieConsent } from "@/components/cookie-consent";

/** Routes that render their own full-page shell and opt out of the marketing chrome. */
const BARE_ROUTES = [
  "/admin",
  "/box-cricket-2k26-registrations",
  "/jaipur-jewels-foundation",
  "/kotak-cricket-2027",
];

/** Marketing chrome (navbar, footer, cursor, intro, etc.) is skipped for /admin — it runs its own
 *  sidebar layout — and for standalone campaign pages that ship their own header/footer. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (BARE_ROUTES.some((route) => pathname?.startsWith(route))) {
    return <>{children}</>;
  }

  return (
    <SmoothScroll>
      <IntroLoader />
      <CustomCursor />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppButton />
      <CookieConsent />
    </SmoothScroll>
  );
}
