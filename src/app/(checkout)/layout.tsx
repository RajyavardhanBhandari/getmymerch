import { ChevronLeft } from "lucide-react";
import Link from "next/link";

// Paying has its own quiet frame: a way back, the logo, and nothing else to tap by accident.
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="wrap grid h-[60px] grid-cols-[1fr_auto_1fr] items-center md:h-[68px]">
          <Link href="/cart/" className="-ml-2 inline-flex min-h-11 items-center gap-1 justify-self-start pr-3 font-medium"><ChevronLeft size={22} aria-hidden /> Cart</Link>
          <Link href="/" aria-label="GetMyMerch home">
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
            <img src="/brand/logo/getmymerch-logo-compact.webp" alt="GetMyMerch" width="513" height="168" className="h-[48px] w-auto md:h-[56px]" />
          </Link>
        </div>
      </header>
      <main id="main">{children}</main>
    </>
  );
}
