import type { TFunction } from "i18next";

import { dueGroups, dueLabel } from "@/features/home/due-groups";
import type { AssignedTask } from "@/lib/api/types";
import { displayDueDate } from "@/lib/display-due-date";
import {
  formatDueShort,
  isOverdue,
  parseDay,
  sameDay,
  ticketId,
  today,
} from "@/lib/format";
import { labelColor } from "@/lib/style";

export type WidgetGroupItem = {
  kind: "group";
  key: string;
  title: string;
  count: number;
  danger: boolean;
};

export type WidgetTaskItem = {
  kind: "task";
  key: string;
  id: string;
  title: string;
  ticket: string;
  project: string;
  status: string;
  statusIcon?: string | null;
  labels: { name: string; color: string }[];
  priority?: string | null;
  due: string;
  overdue: boolean;
  dueToday: boolean;
};

export type WidgetItem = WidgetGroupItem | WidgetTaskItem;

export type WidgetList = {
  assigned: string;
  items: WidgetItem[];
  footer: string | null;
};

export function toWidgetList(
  tasks: AssignedTask[],
  total: number | undefined,
  t: TFunction<["mobile"]>,
): WidgetList {
  const items = dueGroups(tasks).flatMap(([bucket, group]): WidgetItem[] => [
    {
      kind: "group",
      key: `group-${bucket}`,
      title: dueLabel(bucket, t),
      count: group.length,
      danger: bucket === "overdue",
    },
    ...group.map((task): WidgetTaskItem => {
      const dueDate = displayDueDate(task);
      const reference = today(task.dueDateTimeZone);
      return {
        kind: "task",
        key: task.id,
        id: task.id,
        title: task.title,
        ticket: ticketId(task.projectSlug, task.number),
        project: task.projectName,
        status: task.status,
        statusIcon: task.statusIcon,
        labels: (task.labels ?? []).map((l) => ({
          name: l.name,
          color: labelColor(l.color),
        })),
        priority: task.priority,
        due: formatDueShort(dueDate, reference),
        overdue: isOverdue(dueDate, reference),
        dueToday: sameDay(parseDay(dueDate), reference),
      };
    }),
  ]);
  return {
    assigned: t("mobile:myTasks.assigned", { count: tasks.length }),
    items,
    footer:
      total && total > tasks.length
        ? t("mobile:myTasks.showing", { shown: tasks.length, total })
        : null,
  };
}
