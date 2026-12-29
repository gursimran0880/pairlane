"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { ProblemList, ROW } from "@/components/problem-picker";
import type { ProblemInfo } from "@/lib/room-api";

export function PracticeList({ problems }: { problems: ProblemInfo[] }) {
  return (
    <ProblemList problems={problems}>
      {(p, row) => <Link href={`/practice/${p.slug}`} className={ROW}>{row}<Icon name="next" className="text-mute max-md:hidden" /></Link>}
    </ProblemList>
  );
}
