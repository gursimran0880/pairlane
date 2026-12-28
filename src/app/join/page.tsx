import type { Metadata } from "next";
import { Join } from "./join";

export const metadata: Metadata = { title: "Join interview", robots: { index: false } };
export default function Page() {
  return <Join />;
}
