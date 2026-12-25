import {
  Activity,
  Atom,
  BatteryCharging,
  Binary,
  BookOpen,
  Box,
  Brain,
  Building2,
  Camera,
  CheckCircle2,
  CircuitBoard,
  Clock,
  Cloud,
  Code2,
  Coins,
  Compass,
  Cpu,
  Database,
  Droplets,
  Eye,
  FileCode2,
  Filter,
  Flame,
  Gauge,
  GitBranch,
  Globe,
  HardDrive,
  Heart,
  KeyRound,
  Keyboard,
  Landmark,
  Laptop,
  Layers,
  Leaf,
  Lightbulb,
  Link2,
  Lock,
  Mail,
  MemoryStick,
  Mic,
  Microscope,
  Monitor,
  Mouse,
  Network,
  Orbit,
  Package,
  Radio,
  Repeat,
  Rocket,
  Router,
  Scale,
  Search,
  Server,
  Shield,
  Signal,
  Smartphone,
  Speaker,
  Sun,
  Terminal,
  Thermometer,
  TrendingUp,
  User,
  Users,
  Waves,
  Wifi,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Scene } from "@/lib/schemas/lesson";

interface VectorBoardStageProps {
  scene: Scene;
  activeBeatIndex: number;
  /** 0.0 -> 1.0 live progress within the current beat (synced to Bulbul audio.currentTime!) */
  beatProgress: number;
  onSelectElement: (label: string) => void;
}

const ICON_MAP: Record<string, LucideIcon> = {
  activity: Activity,
  atom: Atom,
  battery: BatteryCharging,
  binary: Binary,
  book: BookOpen,
  box: Box,
  brain: Brain,
  building: Building2,
  camera: Camera,
  check: CheckCircle2,
  circuit: CircuitBoard,
  clock: Clock,
  cloud: Cloud,
  code: Code2,
  coins: Coins,
  compass: Compass,
  cpu: Cpu,
  database: Database,
  droplets: Droplets,
  water: Droplets,
  eye: Eye,
  file: FileCode2,
  filter: Filter,
  flame: Flame,
  fire: Flame,
  gauge: Gauge,
  branch: GitBranch,
  globe: Globe,
  earth: Globe,
  drive: HardDrive,
  heart: Heart,
  key: KeyRound,
  keyboard: Keyboard,
  bank: Landmark,
  landmark: Landmark,
  laptop: Laptop,
  layers: Layers,
  leaf: Leaf,
  plant: Leaf,
  lightbulb: Lightbulb,
  idea: Lightbulb,
  link: Link2,
  lock: Lock,
  mail: Mail,
  memory: MemoryStick,
  mic: Mic,
  microscope: Microscope,
  monitor: Monitor,
  screen: Monitor,
  mouse: Mouse,
  network: Network,
  orbit: Orbit,
  package: Package,
  packet: Package,
  radio: Radio,
  repeat: Repeat,
  cycle: Repeat,
  rocket: Rocket,
  router: Router,
  scale: Scale,
  search: Search,
  server: Server,
  shield: Shield,
  signal: Signal,
  smartphone: Smartphone,
  phone: Smartphone,
  speaker: Speaker,
  sound: Speaker,
  sun: Sun,
  light: Sun,
  terminal: Terminal,
  thermometer: Thermometer,
  heat: Thermometer,
  trending: TrendingUp,
  growth: TrendingUp,
  user: User,
  users: Users,
  waves: Waves,
  wave: Waves,
  wifi: Wifi,
  wind: Wind,
  air: Wind,
  wrench: Wrench,
  zap: Zap,
  energy: Zap,
  electricity: Zap,
};

function resolveIcon(name: string): LucideIcon {
  const key = name.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  if (ICON_MAP[key]) return ICON_MAP[key];
  for (const [k, icon] of Object.entries(ICON_MAP)) {
    if (key.includes(k) || k.includes(key)) return icon;
  }
  return Box;
}

/* Deterministic 5x3 Studio Grid Coordinates (1120 x 500 viewBox — ZERO overlap guaranteed!) */
const W = 1120;
const H = 480;
const COL_X = [0, 140, 350, 560, 770, 980];
const ROW_Y = [0, 115, 250, 385];

function isVisibleAt(
  itemBeat: number,
  itemAt: number,
  activeBeatIndex: number,
  beatProgress: number
): boolean {
  if (itemBeat < activeBeatIndex) return true;
  if (itemBeat > activeBeatIndex) return false;
  return beatProgress >= itemAt;
}

function buildCurvedPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { d: string; mx: number; my: number; endAngle: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const rStart = 44;
  const rEnd = 48;
  const sx = x1 + (dx / dist) * rStart;
  const sy = y1 + (dy / dist) * rStart;
  const ex = x2 - (dx / dist) * rEnd;
  const ey = y2 - (dy / dist) * rEnd;

  // Gentle organic arch perpendicular to segment
  const nx = -dy / dist;
  const ny = dx / dist;
  const curveAmt = Math.min(34, dist * 0.11) * (dy >= 0 ? -1 : 1);
  const cx = (sx + ex) / 2 + nx * curveAmt;
  const cy = (sy + ey) / 2 + ny * curveAmt;

  // Midpoint on quadratic bezier at t=0.5
  const mx = 0.25 * sx + 0.5 * cx + 0.25 * ex;
  const my = 0.25 * sy + 0.5 * cy + 0.25 * ey;
  const endAngle = Math.atan2(ey - cy, ex - cx) * (180 / Math.PI);

  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    mx,
    my,
    endAngle,
  };
}

export default function VectorBoardStage({
  scene,
  activeBeatIndex,
  beatProgress,
  onSelectElement,
}: VectorBoardStageProps) {
  const board = scene.board;
  if (!board) return null;

  // Resolve active beat cue (optional spotlight node + live top-right stat)
  const activeCue =
    board.cues.find((c) => c.beatIndex === activeBeatIndex) ??
    board.cues
      .filter((c) => c.beatIndex <= activeBeatIndex)
      .sort((a, b) => b.beatIndex - a.beatIndex)[0];

  const focusNodeId = activeCue?.focusNodeId;

  // Map node positions (auto-nudge if two nodes ever share the exact same col/row!)
  const occupied = new Set<string>();
  const posMap = new Map<string, { x: number; y: number }>();
  for (const node of board.nodes) {
    let c = node.col;
    let r = node.row;
    while (occupied.has(`${c}:${r}`)) {
      c = c < 5 ? c + 1 : 1;
      if (occupied.has(`${c}:${r}`)) r = r < 3 ? r + 1 : 1;
    }
    occupied.add(`${c}:${r}`);
    posMap.set(node.id, { x: COL_X[c], y: ROW_Y[r] });
  }

  return (
    <div className="flex flex-col h-full py-1 select-none">
      {/* Minimal Open-Slate Header (1 line left + live beat stat right) */}
      <div className="px-1 flex items-baseline justify-between gap-4 shrink-0">
        <div className="flex items-baseline gap-3 min-w-0">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e] shrink-0">
            {scene.indexLabel} · {scene.shortTitle}
          </span>
          <h2 className="font-chalk text-2xl sm:text-3xl text-[#f2efe6] truncate">
            {scene.title}
          </h2>
        </div>

        {activeCue?.statValue && (
          <div
            key={`${activeBeatIndex}:${activeCue.statValue}`}
            className="hidden sm:flex items-baseline gap-2 font-mono-tech shrink-0 animate-chalk-fade"
          >
            <span className="text-xl font-bold text-[#e5ad54] tabular-nums">
              {activeCue.statValue}
            </span>
            {activeCue.statLabel && (
              <span className="text-[11px] uppercase tracking-wider text-[#8e959b]">
                {activeCue.statLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Full-Bleed Timed Vector Chalkboard — draws icons, curved arrows & pulses LIVE every ~2s! */}
      <div className="flex-1 flex items-center justify-center min-h-0 w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full max-w-[1160px] h-auto max-h-[480px] overflow-visible"
          role="img"
          aria-label={scene.title}
        >
          {/* 1. Curved Brushed-Chalk Arrows with Traveling Warm-Ochre Signal Pulses */}
          {board.arrows.map((arrow) => {
            const p1 = posMap.get(arrow.from);
            const p2 = posMap.get(arrow.to);
            if (!p1 || !p2) return null;

            const visible = isVisibleAt(
              arrow.beatIndex,
              arrow.at,
              activeBeatIndex,
              beatProgress
            );
            if (!visible) return null;

            const isCurrentBeat = arrow.beatIndex === activeBeatIndex;
            const { d, mx, my, endAngle } = buildCurvedPath(
              p1.x,
              p1.y,
              p2.x,
              p2.y
            );

            return (
              <g key={arrow.id} className="animate-chalk-fade">
                <path
                  d={d}
                  pathLength={1}
                  fill="none"
                  stroke={isCurrentBeat ? "#e5ad54" : "#6c747b"}
                  strokeOpacity={isCurrentBeat ? 0.92 : 0.55}
                  strokeWidth={isCurrentBeat ? 2.6 : 1.7}
                  strokeDasharray={arrow.dashed ? "6 6" : undefined}
                  strokeLinecap="round"
                  filter="url(#chalk-grain)"
                  className={arrow.dashed ? undefined : "animate-chalk-draw"}
                />

                {/* Arrowhead aligned to tangent */}
                <g
                  transform={`translate(${(p2.x - ((p2.x - p1.x) / Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y))) * 48).toFixed(1)}, ${(p2.y - ((p2.y - p1.y) / Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y))) * 48).toFixed(1)}) rotate(${endAngle.toFixed(1)})`}
                >
                  <polygon
                    points="6,0 -6,-5 -6,5"
                    fill={isCurrentBeat ? "#e5ad54" : "#7c848b"}
                  />
                </g>

                {/* Live traveling light pulse along the arrow */}
                {arrow.pulse && (
                  <circle
                    r={isCurrentBeat ? 4.5 : 3}
                    fill={isCurrentBeat ? "#f2efe6" : "#d99b3e"}
                    opacity={isCurrentBeat ? 0.95 : 0.65}
                  >
                    <animateMotion
                      dur={isCurrentBeat ? "1.35s" : "2.1s"}
                      repeatCount="indefinite"
                      path={d}
                    />
                  </circle>
                )}

                {/* Crisp matte-backed arrow label */}
                {arrow.label && (
                  <text
                    x={mx}
                    y={my - 9}
                    textAnchor="middle"
                    fill={isCurrentBeat ? "#e5ad54" : "#a4acb2"}
                    stroke="#181c1f"
                    strokeWidth="6"
                    paintOrder="stroke"
                    fontSize="11.5"
                    className="font-mono-tech"
                  >
                    {arrow.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* 2. Crisp Vector Icon Nodes directly on the matte slate */}
          {board.nodes.map((node) => {
            const pos = posMap.get(node.id);
            if (!pos) return null;

            const visible = isVisibleAt(
              node.beatIndex,
              node.at,
              activeBeatIndex,
              beatProgress
            );
            if (!visible) return null;

            const IconComp = resolveIcon(node.icon);
            const isJustIntroduced = node.beatIndex === activeBeatIndex;
            const isFocused =
              focusNodeId === node.id ||
              (!focusNodeId && (isJustIntroduced || Boolean(node.accent)));
            const dimmed = Boolean(focusNodeId && focusNodeId !== node.id && !isJustIntroduced);

            return (
              <g
                key={node.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                onClick={() =>
                  onSelectElement(
                    node.sublabel ? `${node.label}: ${node.sublabel}` : node.label
                  )
                }
                className="cursor-pointer animate-chalk-pop"
                opacity={dimmed ? 0.58 : 1}
              >
                {/* Soft outer ochre chalk halo on focused node */}
                {isFocused && (
                  <circle
                    r={44}
                    fill="rgba(217,155,62,0.08)"
                    stroke="#e5ad54"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />
                )}

                {/* Main brushed-chalk circular icon emblem */}
                <circle
                  r={34}
                  fill={isFocused ? "#211f1a" : "#1a1e21"}
                  stroke={isFocused ? "#e5ad54" : "#8e959b"}
                  strokeWidth={isFocused ? 2.5 : 1.5}
                  filter="url(#chalk-grain)"
                />

                {/* Crisp Lucide Vector Icon centered inside the chalk ring */}
                <foreignObject x={-15} y={-15} width={30} height={30}>
                  <div className="w-full h-full flex items-center justify-center">
                    <IconComp
                      className={`w-7 h-7 ${
                        isFocused ? "text-[#e5ad54]" : "text-[#f2efe6]"
                      }`}
                      strokeWidth={1.7}
                    />
                  </div>
                </foreignObject>

                {/* Optional top-right crisp numeric badge */}
                {node.badge && (
                  <g transform="translate(26, -28)">
                    <rect
                      x={-2}
                      y={-12}
                      width={Math.max(44, node.badge.length * 7.2 + 12)}
                      height={18}
                      rx={4}
                      fill="#14181b"
                      stroke={isFocused ? "#d99b3e" : "#3a4148"}
                      strokeWidth="1"
                    />
                    <text
                      x={4}
                      y={0}
                      fill={isFocused ? "#e5ad54" : "#cfd5da"}
                      fontSize="10"
                      fontWeight="600"
                      className="font-mono-tech"
                    >
                      {node.badge}
                    </text>
                  </g>
                )}

                {/* Handwritten Chalk Node Title directly below icon */}
                <text
                  y={56}
                  textAnchor="middle"
                  fill={isFocused ? "#e5ad54" : "#f2efe6"}
                  stroke="#181c1f"
                  strokeWidth="5"
                  paintOrder="stroke"
                  fontSize="22"
                  className="font-chalk"
                >
                  {node.label}
                </text>

                {/* Optional crisp 1-line sublabel */}
                {node.sublabel && (
                  <text
                    y={74}
                    textAnchor="middle"
                    fill="#98a0a6"
                    stroke="#181c1f"
                    strokeWidth="4"
                    paintOrder="stroke"
                    fontSize="11"
                    className="font-mono-tech"
                  >
                    {node.sublabel.length > 28
                      ? `${node.sublabel.slice(0, 27)}…`
                      : node.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
