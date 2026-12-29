import Link from "next/link";
import { Lockup } from "./icons";
import { ViewMenu } from "./view-menu";

/** The top of every page without code. Children sit after the theme button. */
export function SiteHeader({ children, className = "px-5 md:px-14" }: { children?: React.ReactNode; className?: string }) {
  return (
    <header className={`relative z-10 flex min-h-16 items-center justify-between gap-2 md:min-h-18 ${className}`}>
      <Link href="/"><Lockup /></Link>
      <div className="flex items-center gap-2 md:gap-4"><ViewMenu />{children}</div>
    </header>
  );
}
