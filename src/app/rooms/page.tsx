import type { Metadata } from "next";
import { Rooms } from "./rooms";

export const metadata: Metadata = { title: "Your interviews" };
export default function Page() {
  return <Rooms />;
}
