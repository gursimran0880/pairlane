import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findProblem } from "@/lib/problems";
import { Practice } from "./practice";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: findProblem((await params).slug)?.title ?? "Not found" };
}

export default async function Page({ params }: Props) {
  const problem = findProblem((await params).slug);
  if (!problem) notFound();
  return <Practice problem={problem} />;
}
