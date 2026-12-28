import type { Metadata } from "next";
import Link from "next/link";
import { PROBLEMS } from "@/lib/problems";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12">
      <Link href="/" className="text-sm text-mute hover:text-fg">Pairlane</Link>
      <h1 className="mt-6 text-2xl font-semibold">Practice</h1>
      <p className="mt-2 text-mute">Solve a problem on your own. Your code stays in this browser.</p>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {PROBLEMS.map((p) => (
          <li key={p.slug}>
            <Link href={`/practice/${p.slug}`} className="flex items-baseline justify-between py-4 hover:text-accent">
              <span className="font-medium">{p.title}</span>
              <span className="text-sm text-mute">{p.difficulty}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
