import type { TFunction } from "i18next";

import type { AssignedTask } from "@/lib/api/types";
import { addDays, compareDays, parseDay, today } from "@/lib/format";

export type DueBucket = "overdue" | "today" | "thisWeek" | "later" | "none";

const DUE_ORDER: DueBucket[] = [
  "overdue",
  "today",
  "thisWeek",
  "later",
  "none",
];

export function dueGroups(
  tasks: AssignedTask[],
): [DueBucket, AssignedTask[]][] {
  const map = new Map<DueBucket, AssignedTask[]>();
  const add = (key: DueBucket, t: AssignedTask) =>
    map.set(key, [...(map.get(key) ?? []), t]);
  const now = today();
  const weekEnd = addDays(now, 7);
  tasks.forEach((t) => {
    const day = parseDay(t.dueDate);
    if (!day) add("none", t);
    else if (compareDays(day, now) < 0) add("overdue", t);
    else if (compareDays(day, now) === 0) add("today", t);
    else if (compareDays(day, weekEnd) < 0) add("thisWeek", t);
    else add("later", t);
  });
  return DUE_ORDER.filter((k) => map.has(k)).map((k) => [
    k,
    [...map.get(k)!].sort((a, b) =>
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
    ),
  ]);
}

export function dueLabel(bucket: DueBucket, t: TFunction<["mobile"]>) {
  switch (bucket) {
    case "overdue":
      return t("mobile:myTasks.due.overdue");
    case "today":
      return t("mobile:myTasks.due.today");
    case "thisWeek":
      return t("mobile:myTasks.due.thisWeek");
    case "later":
      return t("mobile:myTasks.due.later");
    case "none":
      return t("mobile:myTasks.due.none");
  }
}
