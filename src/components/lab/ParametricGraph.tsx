import { useMemo } from "react";
import type { z } from "zod";
import type { QuantitativeLabSchema } from "@/lib/schemas/lesson";
import { safeEvalMath } from "@/lib/math/safeEval";
import ChalkMath from "@/components/board/ChalkMath";

type QuantitativeLab = z.infer<typeof QuantitativeLabSchema>;

interface ParametricGraphProps {
  lab: QuantitativeLab;
  values: Record<string, number>;
  onSelectElement?: (label: string) => void;
}

function formatSmartNumber(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const abs = Math.abs(n);
  if (abs >= 100 || Number.isInteger(n)) return Math.round(n).toLocaleString("en-IN");
  if (abs >= 1) return Number(n.toFixed(2)).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return Number(n.toFixed(3)).toString();
}

function niceCeil(val: number): number {
  if (!Number.isFinite(val) || val <= 0) return 10;
  const exp = Math.floor(Math.log10(val));
  const base = Math.pow(10, exp);
  const norm = val / base;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * base;
}

function formatAxisNumber(n: number, prefix: string): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${prefix}${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1000) {
    const k = n / 1000;
    return `${prefix}${Number.isInteger(k) ? k : Number(k.toFixed(1))}k`;
  }
  if (abs >= 10 || Number.isInteger(n)) return `${prefix}${Math.round(n)}`;
  if (abs >= 1) return `${prefix}${Number(n.toFixed(1))}`;
  return `${prefix}${Number(n.toFixed(2))}`;
}

export default function ParametricGraph({
  lab,
  values,
  onSelectElement,
}: ParametricGraphProps) {
  const W = 560;
  const H = 300;
  const padL = 68;
  const padR = 32;
  const padT = 28;
  const padB = 48;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const safeXMin = lab.xMin;
  const safeXMax = lab.xMax > lab.xMin ? lab.xMax : lab.xMin + 10;

  const { points, minY, maxY, highlightPoint, pathD, resolvedSlider } = useMemo(() => {
    const steps = 48;
    const pts: Array<{ x: number; y: number }> = [];
    let lowY = 0;
    let peakY = 1;

    for (let i = 0; i <= steps; i++) {
      const xVal = safeXMin + ((safeXMax - safeXMin) * i) / steps;
      const yVal = safeEvalMath(lab.curveExpression, { ...values, [lab.xVar]: xVal });
      pts.push({ x: xVal, y: yVal });
      if (yVal < lowY) lowY = yVal;
      if (yVal > peakY) peakY = yVal;
    }

    const niceMinY = lowY < 0 ? -niceCeil(Math.abs(lowY) * 1.1) : 0;
    const niceMaxY = peakY <= niceMinY ? niceMinY + 10 : niceCeil(peakY * 1.12);
    const spanY = Math.max(1e-6, niceMaxY - niceMinY);

    const toSvgX = (x: number) =>
      padL + ((x - safeXMin) / Math.max(1e-6, safeXMax - safeXMin)) * plotW;
    const toSvgY = (y: number) =>
      padT + plotH - ((Math.min(niceMaxY, Math.max(niceMinY, y)) - niceMinY) / spanY) * plotH;

    const d = pts
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${toSvgX(p.x).toFixed(1)} ${toSvgY(p.y).toFixed(1)}`
      )
      .join(" ");

    // Pick the highlight slider cleanly: if LLM pointed to a tiny-scale slider (e.g. lr=0.1 on x=[0..100]), auto-match the X-axis slider!
    const xSpan = Math.max(1e-6, safeXMax - safeXMin);
    const explicitSlider = lab.sliders.find(
      (s) => s.id === lab.highlightXSliderId
    );
    const fitsXAxis = (s: (typeof lab.sliders)[number] | undefined) =>
      Boolean(s && s.max > safeXMin + xSpan * 0.15 && s.min < safeXMax);
    const resolvedSlider = fitsXAxis(explicitSlider)
      ? explicitSlider
      : lab.sliders.find((s) => s.id === lab.xVar && fitsXAxis(s)) ??
        lab.sliders.find((s) => fitsXAxis(s));

    const hx = resolvedSlider
      ? values[resolvedSlider.id] ?? resolvedSlider.defaultValue
      : safeXMin + xSpan * 0.7;
    const clampedHx = Math.min(safeXMax, Math.max(safeXMin, hx));
    const hy = safeEvalMath(lab.curveExpression, { ...values, [lab.xVar]: clampedHx });

    return {
      points: pts,
      minY: niceMinY,
      maxY: niceMaxY,
      pathD: d,
      resolvedSlider,
      highlightPoint: {
        xVal: clampedHx,
        yVal: hy,
        sx: toSvgX(clampedHx),
        sy: toSvgY(hy),
      },
    };
  }, [lab, values, plotW, plotH, safeXMin, safeXMax]);

  const yTicks = [0.2, 0.4, 0.6, 0.8, 1.0].map((frac) => ({
    val: minY + (maxY - minY) * frac,
    y: padT + plotH - frac * plotH,
  }));

  const xTicks = [0, 0.25, 0.5, 0.75, 1.0].map((frac) => {
    const val = safeXMin + (safeXMax - safeXMin) * frac;
    const span = safeXMax - safeXMin;
    return {
      val: span <= 5 ? Number(val.toFixed(2)) : Math.round(val),
      x: padL + frac * plotW,
    };
  });

  const highlightXPrefix = resolvedSlider
    ? resolvedSlider.label.replace(/s$/i, "")
    : lab.xVar;

  const formattedHighlightVal = `${lab.resultPrefix}${formatSmartNumber(
    highlightPoint.yVal
  )}${lab.resultSuffix ? ` ${lab.resultSuffix}` : ""}`;

  return (
    <div className="flex flex-col h-full justify-between gap-2 select-none">
      {/* Top handwritten chalk equation + organic double ochre underlines */}
      <div className="pt-1 pl-2">
        <button
          type="button"
          onClick={() => onSelectElement?.(`${lab.title} Formula`)}
          className="group text-left focus-visible:outline-2 focus-visible:outline-[#e5ad54] rounded px-1 -ml-1 transition-opacity hover:opacity-95"
          title="Click to ask about this formula"
        >
          <div className="text-3xl sm:text-4xl font-chalk tracking-wide text-[#f2efe6] inline-block relative">
            <ChalkMath latex={lab.formulaLatex} />
            {/* Organic chalk double underline */}
            <svg
              viewBox="0 0 260 14"
              className="w-full h-3 mt-0.5 overflow-visible"
              aria-hidden="true"
            >
              <path
                d="M 2 5 Q 75 2 150 6 T 256 4"
                fill="none"
                stroke="#d99b3e"
                strokeWidth="2.2"
                strokeLinecap="round"
                filter="url(#chalk-grain)"
              />
              <path
                d="M 10 10 Q 95 8 180 11 T 248 9"
                fill="none"
                stroke="#d99b3e"
                strokeOpacity="0.65"
                strokeWidth="1.4"
                strokeLinecap="round"
                filter="url(#chalk-grain)"
              />
            </svg>
          </div>
        </button>

        {lab.formulaTerms.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm font-chalk text-[#b7bec4]">
            {lab.formulaTerms.map((term) => (
              <button
                key={term.id}
                type="button"
                onClick={() =>
                  onSelectElement?.(`${term.symbol}: ${term.meaning}`)
                }
                className="hover:text-[#e5ad54] transition-colors cursor-pointer"
              >
                <span className={term.accent ? "text-[#e5ad54] font-semibold" : "text-[#f2efe6]"}>
                  {term.symbol.includes("\\") ? (
                    <ChalkMath latex={term.symbol} />
                  ) : (
                    term.symbol
                  )}
                  :
                </span>{" "}
                {term.meaning}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Brushed-chalk coordinate graph */}
      <div className="w-full flex-1 min-h-[220px] flex items-center">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto max-h-[330px] overflow-visible"
          role="img"
          aria-label={`${lab.yAxisLabel} versus ${lab.xAxisLabel} interactive graph`}
        >
          {/* Subtle gridlines */}
          {yTicks.map((t, i) => (
            <g key={`yg-${i}`}>
              <line
                x1={padL}
                y1={t.y}
                x2={W - padR}
                y2={t.y}
                stroke="#f2efe6"
                strokeOpacity="0.09"
                strokeWidth="1"
              />
              <text
                x={padL - 10}
                y={t.y + 4}
                textAnchor="end"
                fill="#9aa2a8"
                fontSize="12"
                className="font-mono-tech"
              >
                {formatAxisNumber(t.val, lab.resultPrefix)}
              </text>
            </g>
          ))}

          {xTicks.map((t, i) => (
            <g key={`xg-${i}`}>
              <line
                x1={t.x}
                y1={padT}
                x2={t.x}
                y2={padT + plotH}
                stroke="#f2efe6"
                strokeOpacity="0.07"
                strokeWidth="1"
              />
              <text
                x={t.x}
                y={padT + plotH + 20}
                textAnchor="middle"
                fill="#9aa2a8"
                fontSize="12"
                className="font-mono-tech"
              >
                {t.val}
              </text>
            </g>
          ))}

          {/* Chalk Axes with arrows */}
          <path
            d={`M ${padL} ${padT + plotH} L ${padL} ${padT - 8} M ${padL - 5} ${padT} L ${padL} ${padT - 8} L ${padL + 5} ${padT}`}
            fill="none"
            stroke="#c8cdd1"
            strokeWidth="1.6"
            strokeLinecap="round"
            filter="url(#chalk-grain)"
          />
          <path
            d={`M ${padL} ${padT + plotH} L ${W - padR + 8} ${padT + plotH} M ${W - padR} ${padT + plotH - 5} L ${W - padR + 8} ${padT + plotH} L ${W - padR} ${padT + plotH + 5}`}
            fill="none"
            stroke="#c8cdd1"
            strokeWidth="1.6"
            strokeLinecap="round"
            filter="url(#chalk-grain)"
          />

          {/* Axis Labels */}
          <text
            x={padL + plotW / 2}
            y={H - 6}
            textAnchor="middle"
            fill="#b8bfc5"
            fontSize="13"
          >
            {lab.xAxisLabel}
          </text>
          <text
            x={16}
            y={padT + plotH / 2}
            textAnchor="middle"
            fill="#b8bfc5"
            fontSize="13"
            transform={`rotate(-90 16 ${padT + plotH / 2})`}
          >
            {lab.yAxisLabel}
          </text>

          {/* Dashed guide lines to highlighted point */}
          <line
            x1={padL}
            y1={highlightPoint.sy}
            x2={highlightPoint.sx}
            y2={highlightPoint.sy}
            stroke="#d99b3e"
            strokeOpacity="0.55"
            strokeWidth="1.3"
            strokeDasharray="5 5"
          />
          <line
            x1={highlightPoint.sx}
            y1={highlightPoint.sy}
            x2={highlightPoint.sx}
            y2={padT + plotH}
            stroke="#d99b3e"
            strokeOpacity="0.55"
            strokeWidth="1.3"
            strokeDasharray="5 5"
          />

          {/* Two-tone brushed chalk curve (warm gold outer brush + crisp chalk white core) */}
          {points.length > 1 && (
            <>
              <path
                d={pathD}
                pathLength={1}
                fill="none"
                stroke="#d99b3e"
                strokeOpacity="0.72"
                strokeWidth="6"
                strokeLinecap="round"
                filter="url(#chalk-grain)"
                className="animate-chalk-draw"
              />
              <path
                d={pathD}
                pathLength={1}
                fill="none"
                stroke="#f2efe6"
                strokeWidth="2.4"
                strokeLinecap="round"
                filter="url(#chalk-grain)"
                className="animate-chalk-draw"
              />
            </>
          )}

          {/* Highlighted interactive marker */}
          <g
            className="cursor-pointer"
            onClick={() =>
              onSelectElement?.(
                `${highlightXPrefix} ${Math.round(highlightPoint.xVal)}: ${formattedHighlightVal}`
              )
            }
          >
            <circle
              cx={highlightPoint.sx}
              cy={highlightPoint.sy}
              r="7"
              fill="#e5ad54"
              stroke="#f2efe6"
              strokeWidth="2"
            />
            <text
              x={
                highlightPoint.sx > padL + plotW * 0.58
                  ? highlightPoint.sx - 12
                  : highlightPoint.sx + 12
              }
              y={
                highlightPoint.sy < padT + 42
                  ? highlightPoint.sy + 24
                  : highlightPoint.sy - 14
              }
              textAnchor={
                highlightPoint.sx > padL + plotW * 0.58 ? "end" : "start"
              }
              fill="#e5ad54"
              stroke="#181c1f"
              strokeWidth="6"
              paintOrder="stroke"
              fontSize="13"
              fontWeight="600"
              className="font-mono-tech"
            >
              {`${highlightXPrefix} ${Math.round(highlightPoint.xVal)}: ${formattedHighlightVal}`}
            </text>
          </g>

          {/* Optional hand-drawn chalk annotation — flips to top-right if highlight point is top-left */}
          {lab.curveAnnotation && (() => {
            const flipRight =
              highlightPoint.sx < padL + plotW * 0.45 &&
              highlightPoint.sy < padT + 56;
            return (
              <g>
                <text
                  x={flipRight ? padL + plotW - 10 : padL + 14}
                  y={padT + 18}
                  textAnchor={flipRight ? "end" : "start"}
                  fill="#d8dde1"
                  stroke="#181c1f"
                  strokeWidth="5"
                  paintOrder="stroke"
                  fontSize="16"
                  className="font-chalk"
                >
                  {lab.curveAnnotation}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
}
