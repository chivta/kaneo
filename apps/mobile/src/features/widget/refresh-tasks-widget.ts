import * as BackgroundTask from "expo-background-task";
import * as Linking from "expo-linking";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import { PRIORITY_MARKS, statusIconName } from "@/components/icons";
import { api } from "@/lib/api/endpoints";
import type { AssignedTasks } from "@/lib/api/types";
import { i18n, loadDeviceLocale } from "@/lib/i18n";
import { currentWorkspaceId, queryClient } from "@/lib/query";
import { sessionStore } from "@/lib/session";
import { dark, light, type Palette, priorityTint } from "@/theme";

import {
  type TasksWidgetColors,
  type TasksWidgetProps,
  tasksWidget,
} from "./tasks-widget";
import { toWidgetList } from "./widget-tasks";

const WIDGET_REFRESH_TASK = "kaneo-tasks-widget";
const WIDGET_REFRESH_MINUTES = 30;

function widgetColors(c: Palette): TasksWidgetColors {
  return {
    surface: c.surface,
    ground: c.ground,
    ink: c.ink,
    body: c.body,
    muted: c.muted,
    faint: c.faint,
    danger: c.danger,
    hairline: c.hairline,
    divider: c.divider,
    priorityEmpty: c.priorityEmpty,
  };
}

async function fetchTasks(): Promise<AssignedTasks | null> {
  if (!sessionStore.get().ready) await sessionStore.hydrate();
  const { session, prefs } = sessionStore.get();
  if (!session) return null;
  const workspaces = await api.workspaces();
  const workspace =
    workspaces.find((w) => w.id === prefs.lastWorkspaceId) ?? workspaces[0];
  if (!workspace) return { tasks: [] };
  return api.assignedTasks(workspace.id);
}

function drawTasksWidget(data: AssignedTasks | null) {
  const list = toWidgetList(data?.tasks ?? [], data?.total, i18n.t);
  const props: TasksWidgetProps = {
    title: i18n.t("mobile:myTasks.title"),
    appUrl: Linking.createURL(""),
    tasksUrl: Linking.createURL("", { queryParams: { tab: "tasks" } }),
    signedOut: data ? null : i18n.t("mobile:widget.signedOut"),
    assigned: list.assigned,
    footer: list.footer,
    items: list.items.map((item) => {
      if (item.kind === "group") return item;
      const { status, statusIcon, ...task } = item;
      return {
        ...task,
        url: Linking.createURL(`task/${item.id}`),
        statusDrawable: `status_${(statusIconName(status, statusIcon) ?? "Circle").toLowerCase()}`,
        priorityMarks: (item.priority && PRIORITY_MARKS[item.priority]) || 0,
        priorityTint: {
          light: priorityTint(item.priority, light),
          dark: priorityTint(item.priority, dark),
        },
      };
    }),
    colors: { light: widgetColors(light), dark: widgetColors(dark) },
  };
  tasksWidget.updateSnapshot(props);
}

export async function refreshTasksWidget() {
  if (Platform.OS !== "android") return;
  await loadDeviceLocale();
  drawTasksWidget(await fetchTasks());
}

export function watchAssignedTasks() {
  return queryClient.getQueryCache().subscribe((event) => {
    const { query } = event;
    if (event.type !== "updated" || event.action.type !== "success") return;
    const [scope, workspaceId] = query.queryKey;
    if (scope !== "assigned" || workspaceId !== currentWorkspaceId()) return;
    drawTasksWidget(query.state.data as AssignedTasks);
  });
}

TaskManager.defineTask(WIDGET_REFRESH_TASK, async () => {
  try {
    await refreshTasksWidget();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function scheduleTasksWidgetRefresh() {
  if (Platform.OS !== "android") return;
  if (await TaskManager.isTaskRegisteredAsync(WIDGET_REFRESH_TASK)) return;
  await BackgroundTask.registerTaskAsync(WIDGET_REFRESH_TASK, {
    minimumInterval: WIDGET_REFRESH_MINUTES,
  });
}
