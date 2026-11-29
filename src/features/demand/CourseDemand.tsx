import { Plus, RefreshCw } from "lucide-react";
import type { User } from "firebase/auth";
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Dialog, Typo } from "@/components/ui";
import CourseSchedule from "../courses/CourseSchedule";
import { formatDays, source, type CourseCatalog } from "../courses/catalog";
import { halfHourStarts } from "../courses/scheduleTime";
import AvailabilityForm from "./AvailabilityForm";
import DemandTimetable from "./DemandTimetable";
import {
  anyAudience, categoryAudiences, compareSchedule, slotKey, wishAudienceLabel, wishPeriod,
  type Demand, type Slot,
} from "./model";
import s from "./CourseDemand.module.scss";

interface CourseDemandProps {
  user: User | null | undefined;
  catalog: CourseCatalog;
  category: string;
  time: string;
  timeFilter: ReactNode;
  draft: Slot | null;
  onDraftChange: (draft: Slot | null) => void;
}

async function requestDemand(user: User | null, method = "GET", slot?: Slot, signal?: AbortSignal): Promise<Demand> {
  const headers = new Headers();
  if (user) headers.set("Authorization", `Bearer ${await user.getIdToken()}`);
  if (slot) headers.set("Content-Type", "application/json");
  const response = await fetch("/api/demand", {
    method,
    headers,
    signal,
    body: slot && JSON.stringify(slot),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || "응답을 불러오지 못했어요. 다시 시도해 주세요.");
  return data;
}

export default function CourseDemand({ user, catalog, category, time, timeFilter, draft, onDraftChange }: CourseDemandProps) {
  const navigate = useNavigate();
  const [demand, setDemand] = useState<Demand | null>(null);
  const [revision, setRevision] = useState(0);
  const [refreshing, setRefreshing] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; method: "PUT" | "DELETE"; error?: boolean }>();
  const ready = demand !== null && !refreshing && !loadError;
  const audiences = categoryAudiences(catalog.courses, category).filter((audience) => audience !== anyAudience);
  const selected = draft && { ...draft, audience: draft.audience ?? anyAudience };
  const own = demand?.own.filter((slot) => slot.category === category) ?? [];
  const rows = compareSchedule(category, demand?.counts ?? [], catalog.courses);

  useEffect(() => {
    const controller = new AbortController();
    requestDemand(user ?? null, "GET", undefined, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDemand(result);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setRefreshing(false);
      });
    return () => controller.abort();
  }, [revision, user]);

  useEffect(() => {
    if (feedback?.method === "PUT" && !feedback.error) document.getElementById("saved-wishes-title")?.focus();
  }, [feedback]);

  function refresh() {
    setLoadError("");
    setRefreshing(true);
    setRevision((value) => value + 1);
  }

  async function changeAvailability(method: "PUT" | "DELETE", slot: Slot) {
    if (!user || pending || !ready) return false;
    setPending(true);
    setFeedback(undefined);
    try {
      setDemand(await requestDemand(user, method, slot));
      setFeedback({ text: method === "PUT" ? "희망 시간을 제출했어요." : "희망 시간을 취소했어요.", method });
      return true;
    } catch (error) {
      setFeedback({ text: (error as Error).message, method, error: true });
      return false;
    } finally {
      setPending(false);
    }
  }

  async function submitDraft() {
    if (!selected || user === undefined) return;
    if (!user) {
      navigate("/auth/login", {
        state: {
          availabilityCategory: selected.category,
          availabilityDays: selected.days,
          availabilityTime: selected.time,
          availabilityEndTime: selected.endTime,
          availabilityAudience: selected.audience,
          availabilityFilter: time,
        },
      });
      return;
    }
    if (await changeAvailability("PUT", selected)) onDraftChange(null);
  }

  const editor = selected && (
    <AvailabilityForm draft={selected} audiences={audiences}
      ready={user === null || Boolean(user && ready)} pending={pending} signedIn={Boolean(user)}
      error={feedback?.method === "PUT" && feedback.error ? feedback.text : undefined}
      onDraftChange={onDraftChange}
      onClose={() => onDraftChange(null)}
      onSubmit={() => void submitDraft()} />
  );

  return (
    <>
      <CourseSchedule catalog={catalog} category={category} time={time} timeFilter={timeFilter} />
      <section className={s.panel} aria-labelledby="saved-wishes-title">
        <header className={s.savedHeader}>
          <Typo as="h2" id="saved-wishes-title" variant="headline" tabIndex={-1} className={s.savedHeading}>내 희망 시간</Typo>
          <Button type="button" variant="primary" className={s.requestButton}
            leadingIcon={<Plus aria-hidden="true" />} aria-haspopup="dialog" aria-controls="availability-dialog"
            aria-expanded={Boolean(editor)} onClick={() => {
              if (feedback?.method === "PUT" && feedback.error) setFeedback(undefined);
              onDraftChange({ category, days: "", time: halfHourStarts.includes(time) ? time : "" });
            }}>
            희망 시간 남기기
          </Button>
        </header>
        <Dialog id="availability-dialog" open={Boolean(editor)} labelledBy="availability-title"
          className={s.availabilityDialog} onCancel={(event) => {
            event.preventDefault();
            if (!pending) onDraftChange(null);
          }}>
          {editor}
        </Dialog>
        {feedback && (feedback.method === "DELETE" || !feedback.error) && (
          <Typo as="p" variant="subtext" role={feedback.error ? "alert" : "status"}>{feedback.text}</Typo>
        )}
        {own.length > 0 ? (
          <ul className={s.saved}>
            {own.map((slot) => (
              <li key={slotKey(slot)}>
                <div className={s.savedWish}>
                  <strong>{formatDays(slot.days)} {wishPeriod(slot)}</strong>
                  <span>{wishAudienceLabel(slot.audience)}</span>
                </div>
                <Button type="button" variant="tertiary" disabled={!ready || pending}
                  aria-label={`${formatDays(slot.days)} ${wishPeriod(slot)} ${wishAudienceLabel(slot.audience)} 희망 시간 취소`}
                  onClick={() => void changeAvailability("DELETE", slot)}>취소</Button>
              </li>
            ))}
          </ul>
        ) : (
          <Typo as="p" variant="subtext" className={s.muted}>
            {user === undefined ? "로그인 상태를 확인하고 있어요."
              : !user ? "로그인하면 내가 제출한 시간을 볼 수 있어요."
                : demand ? "이 종목에 아직 제출한 시간이 없어요."
                  : refreshing ? "내 희망 시간을 불러오고 있어요." : "내 희망 시간을 불러오지 못했어요."}
          </Typo>
        )}
      </section>
      <section className={s.distribution} aria-labelledby="demand-timetable-title">
        <DemandTimetable category={category} counts={demand?.dailyCounts} audiences={audiences}
          headingId="demand-timetable-title"
          refreshAction={(
            <Button type="button" variant="secondary" pending={refreshing} disabled={pending}
              leadingIcon={<RefreshCw size={16} aria-hidden="true" />} onClick={refresh}>새로고침</Button>
          )}
          notice={loadError
            ? <Typo as="p" variant="subtext" role="alert">{loadError}</Typo>
            : !demand?.dailyCounts && refreshing
              ? <Typo as="p" variant="subtext" role="status">희망 시간 분포를 불러오고 있어요.</Typo>
              : demand?.isMock
                ? <Typo as="p" variant="subtext" className={s.muted}>시연용 가상 응답</Typo>
                : undefined}
        />
        <details className={s.comparison}>
          <summary>전체 반 요일 조합별 기존 편성 비교</summary>
          <div className={s.comparisonBody}>
            <Typo as="p" variant="subtext" className={s.muted}>기존 편성은 {source.month} 공개 강좌표 기준</Typo>
            <table className={s.table} aria-label={category + " 요일 조합별 희망 응답"}>
              <thead>
                <tr>
                  <th scope="col">요일 · 시작</th>
                  <th scope="col">기존 편성</th>
                  <th scope="col" aria-sort="descending">희망 응답</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={slotKey(row)} className={row.responses > 0 ? s.requested : undefined}>
                    <th scope="row"><span>{formatDays(row.days)}</span> <span>{row.time}</span></th>
                    <td>{row.classes > 0 ? `${row.classes}개 · 정원 ${row.capacity}명` : "편성 없음"}</td>
                    <td>{demand ? <strong>{row.responses}건</strong> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </>
  );
}
