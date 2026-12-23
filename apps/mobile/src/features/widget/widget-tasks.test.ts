import { describe, expect, it } from "vite-plus/test";

import type { AssignedTask } from "@/lib/api/types";
import { addDays, toIsoDay, today } from "@/lib/format";
import { i18n } from "@/lib/i18n";

import { toWidgetList } from "./widget-tasks";

const dayOffset = (days: number) => toIsoDay(addDays(today(), days));

const task = (
  index: number,
  dueDate?: string | null,
  extra: Partial<AssignedTask> = {},
): AssignedTask => ({
  id: `task-${index}`,
  projectId: "project-1",
  number: index,
  title: `Task ${index}`,
  status: "to-do",
  dueDate,
  projectName: "Kaneo",
  projectSlug: "kan",
  ...extra,
});

describe("toWidgetList", () => {
  it("groups every task like the My tasks tab, with counts", () => {
    const tasks = Array.from({ length: 12 }, (_, i) =>
      task(i + 1, dayOffset(i + 8)),
    );
    tasks.push(task(13, dayOffset(-1)), task(14, dayOffset(0)));

    const { items, assigned } = toWidgetList(tasks, undefined, i18n.t);

    const groups = items.filter((i) => i.kind === "group");
    expect(groups.map((g) => [g.key, g.count, g.danger])).toEqual([
      ["group-overdue", 1, true],
      ["group-today", 1, false],
      ["group-later", 12, false],
    ]);
    expect(items.filter((i) => i.kind === "task")).toHaveLength(14);
    expect(items[0]?.kind).toBe("group");
    expect(items[1]?.key).toBe("task-13");
    expect(assigned).toBe(i18n.t("mobile:myTasks.assigned", { count: 14 }));
  });

  it("carries the row fields", () => {
    const { items } = toWidgetList(
      [
        task(1, dayOffset(0), {
          priority: "high",
          labels: [{ id: "l1", name: "Bug", color: "red" }],
        }),
        task(2, dayOffset(-1)),
      ],
      undefined,
      i18n.t,
    );

    const rows = items.filter((i) => i.kind === "task");
    expect(rows[0]).toMatchObject({
      id: "task-2",
      ticket: "KAN-2",
      project: "Kaneo",
      overdue: true,
      dueToday: false,
    });
    expect(rows[1]).toMatchObject({
      priority: "high",
      overdue: false,
      dueToday: true,
      labels: [{ name: "Bug", color: "#E7000B" }],
    });
    expect(rows[0]?.due).not.toBe("");
  });

  it("adds a footer only when the server holds more tasks", () => {
    const tasks = [task(1)];

    expect(toWidgetList(tasks, 1, i18n.t).footer).toBeNull();
    expect(toWidgetList(tasks, 5, i18n.t).footer).toBe(
      i18n.t("mobile:myTasks.showing", { shown: 1, total: 5 }),
    );
  });
});
