import type { Metadata } from "next";
import Link from "next/link";
import { Icon, Level } from "@/components/icons";
import { SiteHeader } from "@/components/site-header";
import { PROBLEMS } from "@/lib/problems";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-5 py-4 md:px-6 md:py-8">
        <h1 className="page-title">Practice</h1>
        <p className="mt-2.5 text-base text-mute">Solve a problem on your own. Your code stays in this browser.</p>
        <ul className="mt-6 border-t border-line">
          {PROBLEMS.map((p) => (
            <li key={p.slug}>
              <Link href={`/practice/${p.slug}`} className="flex min-h-14 items-center gap-4 border-b border-line px-1 py-3 hover:bg-raised">
                <span className="flex-1 text-base font-semibold">{p.title}</span>
                <Level difficulty={p.difficulty} className="md:w-24" />
                <Icon name="next" className="text-mute max-md:hidden" />
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
