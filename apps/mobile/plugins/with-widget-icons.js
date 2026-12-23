const fs = require("node:fs");
const path = require("node:path");
const { withDangerousMod } = require("expo/config-plugins");

/**
 * The widget cannot render react-native-svg or lucide, but it can draw Android drawables by name.
 * Writes the status icons (every name in `NAMED_ICONS` of `src/components/icons.tsx`, as
 * `status_<lowercase name>`) and the priority bars (`priority_filled_<n>` for the first n bars and
 * `priority_empty_<n>` for the remaining ones) as vector drawables, from the same lucide data and the same bar geometry the
 * app draws, so `expo prebuild` keeps them. Black strokes; the widget tints them per theme.
 */
const STATUS_ICON_NAMES = [
  "Layout",
  "Briefcase",
  "FolderKanban",
  "Target",
  "Rocket",
  "Code",
  "Box",
  "Boxes",
  "BookOpen",
  "Bookmark",
  "Building2",
  "Calendar",
  "CircuitBoard",
  "Cog",
  "Database",
  "FileText",
  "Flag",
  "FlaskConical",
  "Folder",
  "GitBranch",
  "Globe",
  "Heart",
  "Home",
  "Image",
  "Layers",
  "Lightbulb",
  "Link2",
  "List",
  "MessageSquare",
  "Music",
  "Package",
  "Palette",
  "PenTool",
  "Phone",
  "PieChart",
  "Puzzle",
  "Radio",
  "ScrollText",
  "Search",
  "Settings",
  "Share2",
  "Shield",
  "ShoppingBag",
  "Smile",
  "Star",
  "Table",
  "Tags",
  "Terminal",
  "ThumbsUp",
  "Timer",
  "Tool",
  "Trash2",
  "Trophy",
  "Tv2",
  "User",
  "Users",
  "Video",
  "Wallet",
  "Wand2",
  "Watch",
  "Zap",
  "Circle",
  "CircleDot",
  "CircleDashed",
  "CheckCircle2",
  "Archive",
];
const ALIASED_ICONS = { Tool: "PenTool" };
const PRIORITY_BAR_X = [3, 7, 11];

const BLACK = "#FF000000";

function iconNode(lucideDir, name) {
  const index = fs.readFileSync(
    path.join(lucideDir, "lucide-react-native.js"),
    "utf8",
  );
  const exported = ALIASED_ICONS[name] ?? name;
  const variable = index.match(
    new RegExp(`^exports\\.${exported} = (\\w+)\\.default;`, "m"),
  )?.[1];
  const file = variable
    ? index.match(
        new RegExp(`^var ${variable} = require\\('(\\./icons/[^']+)'\\);`, "m"),
      )?.[1]
    : undefined;
  if (!file) throw new Error(`lucide icon ${name} not found`);
  const source = fs.readFileSync(path.join(lucideDir, file), "utf8");
  const data = source.match(/const __iconData = (\{[\s\S]*?\n\});/)?.[1];
  if (!data) throw new Error(`lucide icon ${name} has no shapes`);
  return new Function(`return ${data}`)().node;
}

function circlePath(cx, cy, r) {
  return `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
}

function rectPath({ x = 0, y = 0, width, height, rx = 0, ry = rx }) {
  const [w, h] = [Number(width), Number(height)];
  const [rX, rY] = [Math.min(Number(rx), w / 2), Math.min(Number(ry), h / 2)];
  const [x0, y0] = [Number(x), Number(y)];
  return `M${x0 + rX},${y0}h${w - 2 * rX}a${rX},${rY} 0 0,1 ${rX},${rY}v${h - 2 * rY}a${rX},${rY} 0 0,1 ${-rX},${rY}h${-(w - 2 * rX)}a${rX},${rY} 0 0,1 ${-rX},${-rY}v${-(h - 2 * rY)}a${rX},${rY} 0 0,1 ${rX},${-rY}z`;
}

function shapePath(tag, a) {
  switch (tag) {
    case "path":
      return a.d;
    case "circle":
      return circlePath(Number(a.cx), Number(a.cy), Number(a.r));
    case "rect":
      return rectPath(a);
    case "line":
      return `M${a.x1},${a.y1}L${a.x2},${a.y2}`;
    case "polyline":
      return `M${a.points.trim().replace(/\s+/g, "L")}`;
    case "polygon":
      return `M${a.points.trim().replace(/\s+/g, "L")}z`;
    case "ellipse": {
      const [cx, cy, rx, ry] = [a.cx, a.cy, a.rx, a.ry].map(Number);
      return `M${cx - rx},${cy}a${rx},${ry} 0 1,0 ${2 * rx},0a${rx},${ry} 0 1,0 ${-2 * rx},0`;
    }
    default:
      throw new Error(`unsupported lucide shape ${tag}`);
  }
}

function vector(size, viewport, paths) {
  return `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="${size}dp"
    android:height="${size}dp"
    android:viewportWidth="${viewport}"
    android:viewportHeight="${viewport}">
${paths.join("\n")}
</vector>
`;
}

function strokePath(data, width) {
  return `    <path android:pathData="${data}" android:strokeColor="${BLACK}" android:strokeWidth="${width}" android:strokeLineCap="round" android:strokeLineJoin="round" />`;
}

function fillPath(data) {
  return `    <path android:pathData="${data}" android:fillColor="${BLACK}" />`;
}

function priorityBars(xs) {
  return vector(
    14,
    14,
    xs.flatMap((x) => [
      strokePath(`M${x},2.5v5.5`, 1.7),
      fillPath(circlePath(x, 11, 1)),
    ]),
  );
}

function drawables(lucideDir) {
  const files = {};
  for (const name of STATUS_ICON_NAMES) {
    files[`status_${name.toLowerCase()}`] = vector(
      24,
      24,
      iconNode(lucideDir, name).map(([tag, attrs]) =>
        strokePath(shapePath(tag, attrs), 2),
      ),
    );
  }
  PRIORITY_BAR_X.forEach((_, i) => {
    files[`priority_filled_${i + 1}`] = priorityBars(
      PRIORITY_BAR_X.slice(0, i + 1),
    );
    if (i < PRIORITY_BAR_X.length - 1)
      files[`priority_empty_${i + 1}`] = priorityBars(
        PRIORITY_BAR_X.slice(i + 1),
      );
  });
  return files;
}

module.exports = function withWidgetIcons(config) {
  return withDangerousMod(config, [
    "android",
    (cfg) => {
      const lucideDir = path.dirname(require.resolve("lucide-react-native"));
      const outDir = path.join(
        cfg.modRequest.platformProjectRoot,
        "app/src/main/res/drawable",
      );
      fs.mkdirSync(outDir, { recursive: true });
      for (const [name, xml] of Object.entries(drawables(lucideDir))) {
        fs.writeFileSync(path.join(outDir, `${name}.xml`), xml);
      }
      return cfg;
    },
  ]);
};
