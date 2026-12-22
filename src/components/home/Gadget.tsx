import { useEffect, useId, useState } from "react";

const indices = (n: number) => Array.from({ length: n }, (_, i) => i);
function Clock({ metal, paused }: { metal: string; paused: boolean }) {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    if (paused) return;
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [paused]);
  const minutes = now ? now.getMinutes() + now.getSeconds() / 60 : 10;
  const hour = ((now?.getHours() ?? 10) % 12) + minutes / 60;
  return (
    <g transform="translate(298 192) scale(.965 1)">
      <circle cx={10} r={164} stroke={metal} strokeWidth={25} fill="none" />
      <circle
        r={164}
        stroke="var(--case-colour, #141722)"
        strokeWidth={22}
        fill="none"
      />
      <circle r={176} stroke="#bcc9df" strokeWidth={1.8} fill="none" />
      <circle r={153} stroke="#080b14" strokeWidth={4} fill="none" />
      {indices(60).map((i) => (
        <path
          key={i}
          d={i % 5 ? "M0 -169v5" : "M0 -170v19"}
          transform={"rotate(" + 6 * i + ")"}
          stroke={i % 5 ? "#707582" : "white"}
          strokeWidth={i % 5 ? 1 : 4}
          strokeLinecap="round"
        />
      ))}
      {[
        [hour * 30, 94, 11],
        [minutes * 6, 140, 7],
      ].map(([angle, length, width], i) => (
        <g key={i} transform={"rotate(" + angle + ")"} strokeLinecap="round">
          <path
            d={"M0 0V-" + length}
            stroke="#061444"
            opacity=".5"
            strokeWidth={width + 2}
            transform="translate(2 3)"
          />
          <path d={"M0 0V-" + length} stroke="white" strokeWidth={width} />
        </g>
      ))}
      <circle r={15} fill={metal} stroke="#ccd6e7" />
      <circle r={9} fill="#ebf3ff" />
    </g>
  );
}

// 40 ticks per second. The drain gets its own five seconds.
const grains = 64;
const releaseStart = 36;
const drainTicks = 200;
const flight = 28;
const turnStart = releaseStart + drainTicks + 4;
const cycle = turnStart + 40;
const releaseTick = (grain: number) =>
  releaseStart + Math.round((grain * (drainTicks - flight)) / (grains - 1));
const releases = indices(grains).map(releaseTick);
const cells = indices(19)
  .flatMap((y) => indices(19).map((x) => ({ x: x - 9, y: y - 9 })))
  .filter(({ x, y }) => Math.abs(x) + Math.abs(y) <= 9)
  .sort((a, b) => b.y - a.y || Math.abs(a.x) - Math.abs(b.x));

// After a half turn each column starts at its reflected position.
// Translate only the grains still falling, stacking from the floor up.
function settling(x: number, y: number, tick: number) {
  const floor = 9 - Math.abs(x);
  if (floor < 2) return false;
  const elapsed = Math.max(0, tick - 3 - Math.abs(x) * 0.38);
  const drop = Math.floor(0.019 * elapsed * elapsed);
  const top = Math.min(2, -floor + drop);
  return y >= top && y <= top + floor - 2;
}

function turnAngle(frame: number) {
  const turn = Math.max(0, ((frame % cycle) - turnStart) / (cycle - turnStart));
  return 180 * turn * turn * (3 - 2 * turn);
}

function Sand({
  metal,
  frame,
  amber,
}: {
  metal: string;
  frame: number;
  amber: string;
}) {
  const phase = frame % cycle;
  const count = (tick: number) =>
    releases.filter((time) => time <= tick).length;
  const released = count(phase);
  const landed = count(phase - flight);
  const angle = turnAngle(frame);
  // Keep the rear bevel offset fixed in screen space as each diamond turns.
  const radians = (angle * Math.PI) / 180;
  const depthX = 5.5 * Math.cos(radians) - 0.5 * Math.sin(radians);
  const depthY = -5.5 * Math.sin(radians) - 0.5 * Math.cos(radians);
  return (
    <g transform={"rotate(" + angle + " 300 194)"}>
      {[0, 1].map((side) => {
        return (
          <g key={side} transform={"translate(300 " + (side ? 281 : 107) + ")"}>
            <g transform="rotate(45)">
              <rect
                x={depthX - 70.5}
                y={depthY - 70.5}
                width={141}
                height={141}
                rx={18}
                fill={metal}
              />
              <rect
                x={-69}
                y={-69}
                width={138}
                height={138}
                rx={17}
                fill="var(--case-colour, #15161c)"
                stroke={metal}
                strokeWidth={6}
              />
              <rect
                x={-62}
                y={-62}
                width={124}
                height={124}
                rx={10}
                fill="#07070b"
              />
            </g>
            {cells.map(({ x, y }, i) => {
              const lit = side
                ? i < landed
                : phase < releaseStart
                  ? settling(x, y, phase)
                  : i < grains - released;
              return (
                <rect
                  key={i}
                  x={x * 8 - 3}
                  y={y * 8 - 3}
                  width={6}
                  height={6}
                  rx={1.7}
                  fill={lit ? "#ffcb50" : "#1c1d24"}
                  stroke={lit ? "#ff7800" : "none"}
                />
              );
            })}
          </g>
        );
      })}
      {indices(released - landed).map((offset) => {
        const grain = landed + offset;
        const progress = (phase - releases[grain]) / flight;
        const { x, y } = cells[grain];
        const spread = Math.max(0, (progress - 0.65) / 0.35);
        return (
          <circle
            key={grain}
            cx={300 + 8 * x * spread}
            cy={179 + (102 + y * 8) * progress * (0.64 + 0.36 * progress)}
            r={3.2}
            fill={amber}
          />
        );
      })}
    </g>
  );
}

function Spectrum({ metal, frame }: { metal: string; frame: number }) {
  return (
    <g transform="translate(5 141) skewY(-6)">
      <rect
        x={32}
        y={209}
        width={89}
        height={18}
        rx={5}
        fill="var(--case-colour, #10121c)"
      />
      <rect
        x={465}
        y={209}
        width={89}
        height={18}
        rx={5}
        fill="var(--case-colour, #10121c)"
      />
      <rect x={29} y={0} width={552} height={217} rx={32} fill={metal} />
      <rect
        x={6}
        y={0}
        width={548}
        height={216}
        rx={26}
        fill="var(--case-colour, #151724)"
        stroke={metal}
        strokeWidth={6}
      />
      <rect
        x={17}
        y={12}
        width={526}
        height={192}
        rx={18}
        fill="#050713"
        stroke="#343850"
      />
      {indices(32).map((i) => {
        const t = frame * 0.15;
        const h = Math.round(
          3 +
            10 *
              Math.pow(Math.sin(i * 0.32 + t * 0.5), 2) *
              (0.6 + 0.4 * Math.cos(i * 1.8 + t)) +
            2 * Math.sin(i * 0.7 - t),
        );
        const color =
          "hsl(" + (185 + 130 * Math.sin((Math.PI * i) / 31)) + " 100% 64%)";
        return (
          <g
            key={i}
            fill={color}
            transform={"translate(" + (35 + i * 15.5) + " 0)"}
          >
            <rect
              y={186 - h * 11}
              width={11}
              height={h * 11}
              opacity=".4"
              style={{ filter: "blur(7px)" }}
            />
            {indices(h).map((j) => (
              <rect key={j} width={10} height={8} y={179 - j * 11} rx={2.5} />
            ))}
          </g>
        );
      })}
    </g>
  );
}

export default function Gadget({
  id,
  paused = false,
}: {
  id: string;
  paused?: boolean;
}) {
  const prefix = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const metal = "url(#" + prefix + "metal)";
  const [frame, setFrame] = useState(id === "hourglass" ? 132 : 45);
  useEffect(() => {
    if (paused || id === "clock") return;
    const interval = setInterval(
      () => setFrame((f) => f + 1),
      id === "hourglass" ? 25 : 75,
    );
    return () => clearInterval(interval);
  }, [paused, id]);
  // Project a fixed studio light onto each rotating square. Fit the
  // gradient to the projected width so the highlight stays on the rim.
  const radians = id === "hourglass" ? (turnAngle(frame) * Math.PI) / 180 : 0;
  const sin = Math.sin(radians);
  const cos = Math.cos(radians);
  const extent = 0.5 * (0.25 + 0.75 * (Math.abs(sin) + Math.abs(cos)));
  const dx = extent * sin;
  const dy = extent * cos;
  return (
    <svg
      viewBox="0 0 600 440"
      width="600"
      height="440"
      aria-hidden="true"
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <defs>
        <linearGradient
          id={prefix + "metal"}
          {...(id === "hourglass"
            ? { x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy }
            : { x2: 0, y2: 1 })}
        >
          {[
            "#f4faff",
            "#646779",
            "#242432",
            "#8b90a2",
            "#252631",
            "#090a11",
          ].map((c, i) => (
            <stop
              offset={[0, 0.04, 0.14, 0.47, 0.78, 1][i]}
              stopColor={c}
              key={i}
            />
          ))}
        </linearGradient>
        <linearGradient id={prefix + "base"}>
          {[
            "var(--base-121421, #121421)",
            "#555867",
            "var(--base-161825, #161825)",
            "var(--base-090910, #090910)",
            "var(--base-242635, #242635)",
            "var(--base-090b15, #090b15)",
          ].map((c, i) => (
            <stop
              offset={[0, 0.06, 0.17, 0.84, 0.94, 1][i]}
              stopColor={c}
              key={i}
            />
          ))}
        </linearGradient>
        <radialGradient id={prefix + "shade"}>
          <stop stopColor="#020921" stopOpacity=".78" />
          <stop offset="1" stopColor="#020921" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse
        cx={300}
        cy={id === "visualizer" ? 353 : 410}
        rx={id === "visualizer" ? 288 : 196}
        ry={18}
        fill={"url(#" + prefix + "shade)"}
      />
      {id !== "visualizer" && (
        <g>
          <rect
            x={182}
            y={366}
            width={236}
            height={44}
            rx={10}
            fill={"url(#" + prefix + "base)"}
            stroke="#101629"
          />
          <ellipse
            cx={300}
            cy={368}
            rx={116}
            ry={6}
            fill="#343440"
            stroke="#969cb0"
          />
        </g>
      )}
      {id === "clock" ? (
        <Clock metal={metal} paused={paused} />
      ) : id === "hourglass" ? (
        <Sand metal={metal} frame={frame} amber="#ffaf27" />
      ) : (
        <Spectrum metal={metal} frame={frame} />
      )}
    </svg>
  );
}
