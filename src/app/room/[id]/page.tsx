import type { Metadata } from "next";
import { RoomView } from "./room-view";

export const metadata: Metadata = { title: "Interview room", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RoomView key={id} id={id} />;
}
