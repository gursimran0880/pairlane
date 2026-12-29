"use client";

import Link from "next/link";
import { ProblemList } from "@/components/problem-picker";
import type { ProblemInfo } from "@/lib/room-api";

export function PracticeList({ problems }: { problems: ProblemInfo[] }) {
  return (
    <ProblemList problems={problems}>
      {(p, row) => <Link href={`/practice/${p.slug}`} className="block py-3 hover:text-accent">{row}</Link>}
    </ProblemList>
  );
}
