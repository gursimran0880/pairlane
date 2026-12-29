import type { Metadata } from "next";
import Link from "next/link";
import { languagesOf, PROBLEMS } from "@/lib/problems";
import { PracticeList } from "./practice-list";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12">
      <Link href="/" className="text-sm text-mute hover:text-fg">Pairlane</Link>
      <h1 className="mt-6 text-2xl font-semibold">Practice</h1>
      <p className="mt-2 mb-6 text-mute">Solve a problem on your own. Your code stays in this browser.</p>
      <PracticeList problems={PROBLEMS.map((p) => ({ slug: p.slug, title: p.title, category: p.category, difficulty: p.difficulty, languages: languagesOf(p) }))} />
    </main>
  );
}
