import {
  Box,
  Column,
  Image,
  LazyColumn,
  Row,
  Text,
} from "@expo/ui/jetpack-compose";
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

import type { WidgetGroupItem, WidgetTaskItem } from "./widget-tasks";

export type TasksWidgetColors = {
  surface: string;
  ground: string;
  ink: string;
  body: string;
  muted: string;
  faint: string;
  danger: string;
  hairline: string;
  divider: string;
  priorityEmpty: string;
};

export type TasksWidgetTask = Omit<WidgetTaskItem, "status" | "statusIcon"> & {
  url: string;
  statusDrawable: string;
  priorityMarks: number;
  priorityTint: { light: string; dark: string };
};

export type TasksWidgetProps = {
  title: string;
  appUrl: string;
  tasksUrl: string;
  /** Shown instead of the list when nobody is signed in. */
  signedOut: string | null;
  assigned: string;
  items: (WidgetGroupItem | TasksWidgetTask)[];
  footer: string | null;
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
      <Row
        verticalAlignment="center"
        modifiers={[
          fillMaxWidth(),
          padding(inset, 14, inset, 10),
          openURL(props.tasksUrl),
        ]}
      >
        <Text
          color={c.ink}
          maxLines={1}
          style={{ fontSize: 16, fontWeight: "bold" }}
          modifiers={[padding(0, 0, 8, 0)]}
        >
          {props.title}
        </Text>
        <Text color={c.muted} maxLines={1} style={{ fontSize: 13 }}>
          {props.assigned}
        </Text>
      </Row>
      <Box modifiers={[fillMaxWidth(), height(1), background(c.hairline)]} />
      <LazyColumn modifiers={[fillMaxSize()]}>
        {props.items.map((item) =>
          item.kind === "group" ? (
            <Column key={item.key} modifiers={[fillMaxWidth()]}>
              <Row
                verticalAlignment="center"
                modifiers={[
                  fillMaxWidth(),
                  height(36),
                  padding(inset, 0, inset, 0),
                  background(c.ground),
                ]}
              >
                <Text
                  color={item.danger ? c.danger : c.ink}
                  style={{ fontSize: 13, fontWeight: "bold" }}
                  modifiers={[padding(0, 0, 8, 0)]}
                >
                  {item.title}
                </Text>
                <Text color={c.faint} style={{ fontSize: 12 }}>
                  {String(item.count)}
                </Text>
              </Row>
              <Box
                modifiers={[fillMaxWidth(), height(1), background(c.divider)]}
              />
            </Column>
          ) : (
            <Column
              key={item.key}
              modifiers={[fillMaxWidth(), openURL(item.url)]}
            >
              <Row modifiers={[fillMaxWidth(), padding(inset, 12, inset, 12)]}>
                <Box modifiers={[padding(0, 0, 10, 0)]}>
                  <Image
                    source={{ uri: item.statusDrawable }}
                    tint={c.muted}
                    modifiers={[size(22, 22)]}
                  />
                </Box>
                <Column modifiers={[fillMaxWidth()]}>
                  <Text color={c.ink} maxLines={3} style={{ fontSize: 15 }}>
                    {item.title}
                  </Text>
                  <Row
                    verticalAlignment="center"
                    modifiers={[fillMaxWidth(), padding(0, 4, 0, 0)]}
                  >
                    {item.priorityMarks > 0 ? (
                      <Box modifiers={[padding(0, 0, 10, 0)]}>
                        {item.priorityMarks < 3 ? (
                          <Image
                            source={{
                              uri: `priority_empty_${item.priorityMarks}`,
                            }}
                            tint={c.priorityEmpty}
                            modifiers={[size(18, 18)]}
                          />
                        ) : null}
                        <Image
                          source={{
                            uri: `priority_filled_${item.priorityMarks}`,
                          }}
                          tint={
                            dark
                              ? item.priorityTint.dark
                              : item.priorityTint.light
                          }
                          modifiers={[size(18, 18)]}
                        />
                      </Box>
                    ) : null}
                    {item.due ? (
                      <Text
                        color={
                          item.overdue
                            ? c.danger
                            : item.dueToday
                              ? c.ink
                              : c.muted
                        }
                        style={{ fontSize: 12 }}
                        modifiers={[padding(0, 0, 10, 0)]}
                      >
                        {item.due}
                      </Text>
                    ) : null}
                    {item.ticket ? (
                      <Text
                        color={c.muted}
                        style={{ fontSize: 11, fontFamily: "monospace" }}
                        modifiers={[padding(0, 0, 10, 0)]}
                      >
                        {item.ticket}
                      </Text>
                    ) : null}
                    <Text
                      color={c.faint}
                      maxLines={1}
                      style={{ fontSize: 12 }}
                      modifiers={[padding(0, 0, 10, 0)]}
                    >
                      {item.project}
                    </Text>
                    {item.labels.map((label) => (
                      <Row
                        key={label.name}
                        verticalAlignment="center"
                        modifiers={[padding(0, 0, 10, 0)]}
                      >
                        <Box
                          modifiers={[
                            size(6, 6),
                            cornerRadius(3),
                            background(label.color),
                          ]}
                        />
                        <Text
                          color={c.ink}
                          style={{ fontSize: 12 }}
                          modifiers={[padding(5, 0, 0, 0)]}
                        >
                          {label.name}
                        </Text>
                      </Row>
                    ))}
                  </Row>
                </Column>
              </Row>
              <Box
                modifiers={[fillMaxWidth(), height(1), background(c.divider)]}
              />
            </Column>
          ),
        )}
        {props.footer !== null ? (
          <Text
            color={c.muted}
            style={{ fontSize: 12 }}
            modifiers={[padding(inset, inset, inset, inset)]}
          >
            {props.footer}
          </Text>
        ) : null}
      </LazyColumn>
    </Column>
  );
}

export const tasksWidget = createWidget<TasksWidgetProps>(
  "TasksWidget",
  TasksWidgetLayout,
);
