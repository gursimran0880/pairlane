import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { languagesOf, PROBLEMS } from "@/lib/problems";
import { PracticeList } from "./practice-list";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-5 py-4 md:px-6 md:py-8">
        <h1 className="page-title">Practice</h1>
        <p className="mt-2.5 mb-6 text-base text-mute">Solve a problem on your own. Your code stays in this browser.</p>
        <PracticeList problems={PROBLEMS.map((p) => ({ slug: p.slug, title: p.title, category: p.category, difficulty: p.difficulty, languages: languagesOf(p) }))} />
      </main>
    </>
  );
}
