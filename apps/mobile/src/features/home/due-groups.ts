import type { TFunction } from "i18next";

import type { AssignedTask } from "@/lib/api/types";
import { displayDueDate } from "@/lib/display-due-date";
import { addDays, compareDays, parseDay, today } from "@/lib/format";

import { tasksByDueDate } from "./tasks-by-due-date";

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
  const add = (key: DueBucket, task: AssignedTask) => {
    const bucket = map.get(key);
    if (bucket) bucket.push(task);
    else map.set(key, [task]);
  };
  tasks.forEach((t) => {
    const now = today(t.dueDateTimeZone);
    const weekEnd = addDays(now, 7);
    const day = parseDay(displayDueDate(t));
    if (!day) add("none", t);
    else if (compareDays(day, now) < 0) add("overdue", t);
    else if (compareDays(day, now) === 0) add("today", t);
    else if (compareDays(day, weekEnd) < 0) add("thisWeek", t);
    else add("later", t);
  });
  return DUE_ORDER.filter((k) => map.has(k)).map((k) => [
    k,
    tasksByDueDate(map.get(k)!),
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
