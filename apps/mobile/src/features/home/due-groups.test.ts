import { describe, expect, it } from "vite-plus/test";

import type { AssignedTask } from "@/lib/api/types";
import { addDays, toIsoDay, today } from "@/lib/format";

import { dueGroups } from "./due-groups";

const dayOffset = (days: number) => toIsoDay(addDays(today(), days));

const task = (index: number, dueDate?: string | null): AssignedTask => ({
  id: `task-${index}`,
  projectId: "project-1",
  number: index,
  title: `Task ${index}`,
  status: "to-do",
  dueDate,
  projectName: "Kaneo",
  projectSlug: "kan",
});

describe("dueGroups", () => {
  it("orders buckets overdue, today, this week, later, none", () => {
    const groups = dueGroups([
      task(1, null),
      task(2, dayOffset(30)),
      task(3, dayOffset(3)),
      task(4, dayOffset(0)),
      task(5, dayOffset(-2)),
    ]);

    expect(groups.map(([bucket]) => bucket)).toEqual([
      "overdue",
      "today",
      "thisWeek",
      "later",
      "none",
    ]);
  });

  it("skips empty buckets and sorts by due date inside a bucket", () => {
    const groups = dueGroups([
      task(1, dayOffset(5)),
      task(2, dayOffset(2)),
      task(3, dayOffset(-1)),
    ]);

    expect(groups.map(([bucket]) => bucket)).toEqual(["overdue", "thisWeek"]);
    expect(groups[1]?.[1].map((t) => t.id)).toEqual(["task-2", "task-1"]);
  });
});
