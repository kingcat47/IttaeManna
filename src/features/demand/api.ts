import type { User } from "firebase/auth";
import type { Demand, Slot } from "./model";

export async function requestDemand(user: User | null, method = "GET", slot?: Slot, signal?: AbortSignal, referenceDate?: string): Promise<Demand> {
  const headers = new Headers();
  if (user) headers.set("Authorization", `Bearer ${await user.getIdToken()}`);
  if (slot) headers.set("Content-Type", "application/json");
  const query = referenceDate ? `?${new URLSearchParams({ date: referenceDate })}` : "";
  const response = await fetch(`/api/demand${query}`, {
    method,
    headers,
    signal,
    body: slot && JSON.stringify(slot),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || "응답을 불러오지 못했어요. 다시 시도해 주세요.");
  return data;
}
