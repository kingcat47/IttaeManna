import type { User } from "firebase/auth";
import { firebaseApp } from "../auth/firebase";
import type { Course } from "../courses/catalog";
import { anyAudience, categoryAudiences, hasValidWishPeriod, isSlot, slotKey, type Demand, type Slot } from "./model";
import { mockDemandAccounts } from "./mockDemand";
import { summarize, type Responses } from "./summarize";

/** Firestore collection: one document per Google account, keyed by Firebase uid. */
const demandCollection = "demand";
/** Mirrors the limit in firestore.rules. */
export const maxSlotsPerAccount = 50;

/**
 * `npm run dev:mock`: show demo responses and keep the viewer's own wishes in localStorage,
 * so demo submissions never reach the real Firestore database.
 */
const mockMode = import.meta.env.MODE === "mock";
const mockStorageKey = "ittaemanna:mock-demand";

function readMockStore(): Responses {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(mockStorageKey) ?? "{}");
    return data && typeof data === "object" ? data as Responses : {};
  } catch {
    return {};
  }
}

function withMock(responses: Responses, accountId?: string): Demand {
  const demand = summarize(mockMode ? { ...mockDemandAccounts(), ...responses } : responses, accountId);
  return mockMode ? { ...demand, isMock: true } : demand;
}

/** Firestore is loaded on first use so the course list does not pay for it. */
async function connect() {
  if (!firebaseApp) throw new Error("구글 로그인 설정이 필요해요.");
  const store = await import("firebase/firestore/lite");
  return { store, db: store.getFirestore(firebaseApp) };
}

async function readAll(): Promise<Responses> {
  if (mockMode) return readMockStore();
  const { store, db } = await connect();
  const snapshot = await store.getDocs(store.collection(db, demandCollection));
  const responses: Responses = {};
  for (const item of snapshot.docs) {
    const slots: unknown = item.get("slots");
    if (Array.isArray(slots)) responses[item.id] = slots.filter(isSlot);
  }
  return responses;
}

function validate(slot: Slot, courses: Course[]) {
  if (!isSlot(slot)) return "종목, 요일, 시간을 확인해 주세요.";
  if (!hasValidWishPeriod(slot)) return "06:00~22:00 사이에서 시작과 종료 시간을 30분 단위로 골라 주세요.";
  if (!courses.some((course) => course.category === slot.category)) return "현재 종목 목록에서 선택해 주세요.";
  const { audience } = slot;
  if (audience !== undefined && audience !== anyAudience && !categoryAudiences(courses, slot.category).includes(audience)) {
    return "이 종목의 반 유형을 선택해 주세요.";
  }
}

/** Loads every account's wishes and aggregates them, marking the signed-in account's own wishes. */
export async function loadDemand(user: User | null, signal?: AbortSignal): Promise<Demand> {
  let responses: Responses;
  try {
    responses = await readAll();
  } catch (error) {
    if (error instanceof Error && !("code" in error)) throw error;
    console.error(error);
    throw new Error("희망 시간 분포를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  signal?.throwIfAborted();
  return withMock(responses, user?.uid);
}

/** Adds (PUT) or removes (DELETE) one wish for the signed-in account, then returns the new aggregate. */
export async function changeDemand(user: User, method: "PUT" | "DELETE", input: Slot, courses: Course[]): Promise<Demand> {
  if (method === "PUT") {
    const message = validate(input, courses);
    if (message) throw new Error(message);
  }
  const { category, days, time, audience } = input;
  const slot: Slot = { category, days, time };
  if (audience !== undefined) slot.audience = audience;
  if (method === "PUT") slot.endTime = input.endTime;

  try {
    const responses = await readAll();
    const key = slotKey(slot);
    const slots = (responses[user.uid] ?? []).filter((item) => slotKey(item) !== key);
    if (method === "PUT") slots.push(slot);
    if (slots.length > maxSlotsPerAccount) throw new Error(`희망 시간은 ${maxSlotsPerAccount}개까지 남길 수 있어요.`);

    if (slots.length) responses[user.uid] = slots;
    else delete responses[user.uid];

    if (mockMode) {
      localStorage.setItem(mockStorageKey, JSON.stringify(responses));
    } else {
      const { store, db } = await connect();
      const ref = store.doc(db, demandCollection, user.uid);
      if (slots.length) await store.setDoc(ref, { slots, updatedAt: store.serverTimestamp() });
      else await store.deleteDoc(ref);
    }
    return withMock(responses, user.uid);
  } catch (error) {
    if (error instanceof Error && !("code" in error)) throw error;
    console.error(error);
    throw new Error("저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
}
