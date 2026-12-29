import type { Json, Language, Problem } from "./problems/types";
import type { SaveReply } from "./snapshots";
import { supabase } from "./supabase";

export type Role = "interviewer" | "candidate";
export type Member = { user_id: string; role: Role; display_name: string };
export type ChatMessage = { id: number; user_id: string; body: string; created_at: string };
export type ProblemInfo = Pick<Problem, "slug" | "title" | "category" | "difficulty"> & { languages: Language[] };
export type Room = {
  id: string; title: string; status: "open" | "ended"; is_demo: boolean; epoch: number;
  expires_at: string; problem: Problem; language: Language; members: Member[];
};

const PROBLEM = "slug, title, category, difficulty, statement, starters, drivers, setup, functionName:function_name, tests";

export async function getRoom(id: string): Promise<Room | null> {
  const { data, error } = await supabase()
    .from("rooms")
    .select(`id, title, status, is_demo, epoch, expires_at, language, problem:problems(${PROBLEM}), members:room_members(user_id, role, display_name)`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as Room | null;
}

export async function listRooms() {
  const { data, error } = await supabase()
    .from("rooms")
    .select("id, title, status, created_at, expires_at, is_demo, problem:problems(title), members:room_members(role, display_name)")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data as unknown as {
    id: string; title: string; status: string; created_at: string; expires_at: string; is_demo: boolean;
    problem: { title: string }; members: { role: Role; display_name: string }[];
  }[];
}

export async function listProblems(): Promise<ProblemInfo[]> {
  const { data, error } = await supabase().from("problems").select("slug, title, category, difficulty, languages").order("position");
  if (error) throw error;
  return data;
}

export async function getMessages(room: string, afterId = 0): Promise<ChatMessage[]> {
  const { data, error } = await supabase()
    .from("messages").select("id, user_id, body, created_at")
    .eq("room_id", room).gt("id", afterId).order("id", { ascending: false }).limit(200);
  if (error) throw error;
  return data.reverse();
}

export async function sendMessage(room: string, body: string): Promise<ChatMessage> {
  const { data, error } = await supabase()
    .from("messages").insert({ room_id: room, body }).select("id, user_id, body, created_at").single();
  if (error) throw error;
  return data;
}

export async function getInvite(room: string): Promise<string | null> {
  const { data } = await supabase().from("room_invites").select("token").eq("room_id", room).maybeSingle();
  return data?.token ?? null;
}

export async function getNotes(room: string): Promise<string> {
  const { data, error } = await supabase().from("interviewer_notes").select("body").eq("room_id", room).maybeSingle();
  if (error) throw error;
  return data?.body ?? "";
}

export async function saveNotes(room: string, body: string) {
  const { error } = await supabase().from("interviewer_notes").update({ body }).eq("room_id", room);
  if (error) throw error;
}

export async function getSnapshot(room: string): Promise<{ state: string; rev: number } | null> {
  const { data, error } = await supabase().from("room_snapshots").select("state, rev").eq("room_id", room).maybeSingle();
  if (error) throw error;
  return data;
}

async function rpc<T>(name: string, args: Record<string, Json>): Promise<T> {
  const { data, error } = await supabase().rpc(name, args);
  if (error) throw error;
  return data as T;
}

export const saveSnapshot = (room: string, state: string, rev: number) =>
  rpc<SaveReply>("save_snapshot", { p_room: room, p_state: state, p_rev: rev });
export const createRoom = (title: string, name: string, problem: string) =>
  rpc<string>("create_room", { p_title: title, p_name: name, p_problem: problem });
export const createDemoRoom = (name: string) => rpc<string>("create_demo_room", { p_name: name });
export const joinRoom = (token: string, name: string) =>
  rpc<{ status: "ok"; room_id: string } | { status: "not_found" | "full" | "ended" | "rate_limited" }>("join_room", { p_token: token, p_name: name });
export const setProblem = (room: string, problem: string) => rpc<void>("set_problem", { p_room: room, p_problem: problem });
export const setLanguage = (room: string, language: Language) => rpc<void>("set_language", { p_room: room, p_language: language });
export const resetInvite = (room: string) => rpc<void>("reset_invite", { p_room: room });
export const endRoom = (room: string) => rpc<void>("end_room", { p_room: room });

export function explainError(error: unknown): string {
  const message = typeof error === "object" && error && "message" in error ? String(error.message) : "";
  if (message.includes("rate_limited") || message.includes("rate limit")) return "Too many attempts. Wait a little and try again.";
  if (message.includes("Anonymous sign-ins are disabled")) return "Guest access is turned off for this site.";
  if (message.includes("fetch")) return "Could not reach the server. Check your connection and try again.";
  return "Something went wrong. Try again.";
}
