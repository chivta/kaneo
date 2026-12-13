import { Box, Column, LazyColumn, Row, Text } from "@expo/ui/jetpack-compose";
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
  size,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

import type { WidgetRow } from "./widget-tasks";

export type TasksWidgetColors = {
  surface: string;
  ink: string;
  body: string;
  muted: string;
  faint: string;
  danger: string;
  hairline: string;
  divider: string;
  priorityEmpty: string;
};

export type TasksWidgetRow = WidgetRow & {
  url: string;
  priorityMarks: number;
  priorityTint: { light: string; dark: string };
};

export type TasksWidgetProps = {
  title: string;
  appUrl: string;
  /** Shown instead of the list when nobody is signed in. */
  signedOut: string | null;
  rows: TasksWidgetRow[];
  colors: { light: TasksWidgetColors; dark: TasksWidgetColors };
};

function TasksWidgetLayout(
  props: TasksWidgetProps,
  environment: WidgetEnvironment,
) {
  "widget";
  const dark = environment.colorScheme === "dark";
  const c = dark ? props.colors.dark : props.colors.light;
  const inset = 16;
  const root = [fillMaxSize(), cornerRadius(16), background(c.surface)];
  if (props.signedOut !== null)
    return (
      <Box
        contentAlignment="center"
        modifiers={[...root, openURL(props.appUrl)]}
      >
        <Text color={c.body} style={{ fontSize: 14 }}>
          {props.signedOut}
        </Text>
      </Box>
    );
  return (
    <Column modifiers={root}>
      <Box
        modifiers={[
          fillMaxWidth(),
          padding(inset, 14, inset, 10),
          openURL(props.appUrl),
        ]}
      >
        <Text color={c.ink} style={{ fontSize: 16, fontWeight: "bold" }}>
          {props.title}
        </Text>
      </Box>
      <Box modifiers={[fillMaxWidth(), height(1), background(c.hairline)]} />
      <LazyColumn modifiers={[fillMaxSize()]}>
        {props.rows.map((row) => (
          <Column key={row.id} modifiers={[fillMaxWidth(), openURL(row.url)]}>
            <Column modifiers={[fillMaxWidth(), padding(inset, 10, inset, 10)]}>
              <Text color={c.ink} maxLines={2} style={{ fontSize: 14 }}>
                {row.title}
              </Text>
              <Row
                verticalAlignment="center"
                modifiers={[fillMaxWidth(), padding(0, 4, 0, 0)]}
              >
                {row.priorityMarks > 0 ? (
                  <Row
                    verticalAlignment="center"
                    modifiers={[padding(0, 0, 8, 0)]}
                  >
                    {[0, 1, 2].map((mark) => (
                      <Box
                        key={mark}
                        modifiers={[padding(mark === 0 ? 0 : 2, 0, 0, 0)]}
                      >
                        <Box
                          modifiers={[
                            size(3, 10),
                            cornerRadius(2),
                            background(
                              mark < row.priorityMarks
                                ? dark
                                  ? row.priorityTint.dark
                                  : row.priorityTint.light
                                : c.priorityEmpty,
                            ),
                          ]}
                        />
                      </Box>
                    ))}
                  </Row>
                ) : null}
                {row.due ? (
                  <Text
                    color={
                      row.overdue ? c.danger : row.dueToday ? c.ink : c.muted
                    }
                    style={{ fontSize: 12 }}
                    modifiers={[padding(0, 0, 8, 0)]}
                  >
                    {row.due}
                  </Text>
                ) : null}
                {row.ticket ? (
                  <Text
                    color={c.muted}
                    style={{ fontSize: 12, fontFamily: "monospace" }}
                    modifiers={[padding(0, 0, 8, 0)]}
                  >
                    {row.ticket}
                  </Text>
                ) : null}
                <Text color={c.faint} maxLines={1} style={{ fontSize: 12 }}>
                  {row.project}
                </Text>
              </Row>
            </Column>
            <Box
              modifiers={[fillMaxWidth(), height(1), background(c.divider)]}
            />
          </Column>
        ))}
      </LazyColumn>
    </Column>
  );
}

export const tasksWidget = createWidget<TasksWidgetProps>(
  "TasksWidget",
  TasksWidgetLayout,
);
