import { describe, expect, it } from "vite-plus/test";

import type { AssignedTask } from "@/lib/api/types";
import { addDays, toIsoDay, today } from "@/lib/format";

import { WIDGET_TASK_LIMIT, toWidgetRows } from "./widget-tasks";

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

describe("toWidgetRows", () => {
  it("keeps the first 10 assigned tasks in server order", () => {
    const tasks = Array.from({ length: 12 }, (_, i) =>
      task(i + 1, dayOffset(i + 2)),
    );

    const rows = toWidgetRows(tasks);

    expect(WIDGET_TASK_LIMIT).toBe(10);
    expect(rows.map((r) => r.id)).toEqual(
      tasks.slice(0, WIDGET_TASK_LIMIT).map((t) => t.id),
    );
    expect(rows[0]?.title).toBe("Task 1");
    expect(rows[0]?.ticket).toBe("KAN-1");
    expect(rows[0]?.project).toBe("Kaneo");
    expect(rows[0]?.due).not.toBe("");
  });

  it("marks overdue and due-today rows", () => {
    const rows = toWidgetRows([
      task(1, dayOffset(-1)),
      task(2, dayOffset(0)),
      task(3, dayOffset(3)),
      task(4, null),
    ]);

    expect(rows.map((r) => r.overdue)).toEqual([true, false, false, false]);
    expect(rows.map((r) => r.dueToday)).toEqual([false, true, false, false]);
  });
});
