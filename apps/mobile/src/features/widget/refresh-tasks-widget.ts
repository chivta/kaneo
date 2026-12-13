import * as BackgroundTask from "expo-background-task";
import * as Linking from "expo-linking";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import { PRIORITY_MARKS } from "@/components/icons";
import { api } from "@/lib/api/endpoints";
import type { AssignedTask } from "@/lib/api/types";
import { i18n, loadDeviceLocale } from "@/lib/i18n";
import { sessionStore } from "@/lib/session";
import { dark, light, type Palette, priorityTint } from "@/theme";

import {
  type TasksWidgetColors,
  type TasksWidgetProps,
  tasksWidget,
} from "./tasks-widget";
import { toWidgetRows } from "./widget-tasks";

const WIDGET_REFRESH_TASK = "kaneo-tasks-widget";
const WIDGET_REFRESH_MINUTES = 30;

function widgetColors(c: Palette): TasksWidgetColors {
  return {
    surface: c.surface,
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

async function fetchTasks(): Promise<AssignedTask[] | null> {
  if (!sessionStore.get().ready) await sessionStore.hydrate();
  const { session, prefs } = sessionStore.get();
  if (!session) return null;
  const workspaces = await api.workspaces();
  const workspace =
    workspaces.find((w) => w.id === prefs.lastWorkspaceId) ?? workspaces[0];
  if (!workspace) return [];
  const { tasks } = await api.assignedTasks(workspace.id);
  return tasks;
}

export async function refreshTasksWidget() {
  if (Platform.OS !== "android") return;
  await loadDeviceLocale();
  const tasks = await fetchTasks();
  const props: TasksWidgetProps = {
    title: i18n.t("mobile:myTasks.title"),
    appUrl: Linking.createURL(""),
    signedOut: tasks ? null : i18n.t("mobile:widget.signedOut"),
    rows: toWidgetRows(tasks ?? []).map((row) => ({
      ...row,
      url: Linking.createURL(`task/${row.id}`),
      priorityMarks: (row.priority && PRIORITY_MARKS[row.priority]) || 0,
      priorityTint: {
        light: priorityTint(row.priority, light),
        dark: priorityTint(row.priority, dark),
      },
    })),
    colors: { light: widgetColors(light), dark: widgetColors(dark) },
  };
  tasksWidget.updateSnapshot(props);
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
