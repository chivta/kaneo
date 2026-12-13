import type { AssignedTask } from "@/lib/api/types";
import {
  formatDueShort,
  isOverdue,
  parseDay,
  sameDay,
  ticketId,
  today,
} from "@/lib/format";

export const WIDGET_TASK_LIMIT = 10;

export type WidgetRow = {
  id: string;
  title: string;
  ticket: string;
  project: string;
  priority?: string | null;
  due: string;
  overdue: boolean;
  dueToday: boolean;
};

export function toWidgetRows(tasks: AssignedTask[]): WidgetRow[] {
  return tasks.slice(0, WIDGET_TASK_LIMIT).map((task) => ({
    id: task.id,
    title: task.title,
    ticket: ticketId(task.projectSlug, task.number),
    project: task.projectName,
    priority: task.priority,
    due: formatDueShort(task.dueDate),
    overdue: isOverdue(task.dueDate),
    dueToday: sameDay(parseDay(task.dueDate), today()),
  }));
}
