import type { Metadata } from "next";
import { NetTest } from "./net-test";

export const metadata: Metadata = { title: "Network test" };

export default function Page() {
  return <NetTest />;
}
