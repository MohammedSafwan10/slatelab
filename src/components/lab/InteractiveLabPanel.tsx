import { useEffect, useMemo, useState } from "react";
import type { z } from "zod";
import { SlidersHorizontal, ToggleLeft, ToggleRight } from "lucide-react";
import type {
  QuantitativeLabSchema,
  QualitativeLabSchema,
} from "@/lib/schemas/lesson";
import { safeEvalMath } from "@/lib/math/safeEval";
import { labScope } from "@/lib/math/labScope";
import ParametricGraph from "./ParametricGraph";

type QuantitativeLab = z.infer<typeof QuantitativeLabSchema>;
type QualitativeLab = z.infer<typeof QualitativeLabSchema>;

interface InteractiveLabPanelProps {
  lab: QuantitativeLab | QualitativeLab;
  onSelectElement?: (label: string) => void;
}

export default function InteractiveLabPanel({
  lab,
  onSelectElement,
}: InteractiveLabPanelProps) {
  if (lab.mode === "qualitative") {
    return <WhatIfLabView lab={lab} onSelectElement={onSelectElement} />;
  }
  return <QuantitativeLabView lab={lab} onSelectElement={onSelectElement} />;
}

function formatSmartNumber(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const abs = Math.abs(n);
  if (abs >= 100 || Number.isInteger(n)) {
    return Math.round(n).toLocaleString("en-IN");
  }
  if (abs >= 1) {
    return Number(n.toFixed(2)).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });
  }
  return Number(n.toFixed(3)).toString();
}

function QuantitativeLabView({
  lab,
  onSelectElement,
}: {
  lab: QuantitativeLab;
  onSelectElement?: (label: string) => void;
}) {
  const initialValues = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of lab.sliders) {
      map[s.id] = Math.min(s.max, Math.max(s.min, s.defaultValue));
    }
    return map;
  }, [lab]);

  const [values, setValues] = useState<Record<string, number>>(initialValues);

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  const primaryResult = useMemo(
    () => safeEvalMath(lab.resultExpression, labScope(lab, values)),
    [lab, values]
  );

  const secondaryResult = useMemo(() => {
    if (!lab.secondaryExpression) return null;
    return safeEvalMath(lab.secondaryExpression, labScope(lab, values));
  }, [lab, values]);

  const firstSlider = lab.sliders[0];
  const firstVal = firstSlider ? values[firstSlider.id] ?? firstSlider.defaultValue : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch h-full">
      {/* Left 64%: Chalkboard Formula + Brushed-Chalk Interactive Curve */}
      <div className="lg:col-span-8 flex flex-col justify-between min-w-0">
        <ParametricGraph
          lab={lab}
          values={values}
          onSelectElement={onSelectElement}
        />
      </div>

      {/* Right 36%: Solid Matte Recessed INTERACTIVE LAB Card (exact mockup fidelity) */}
      <aside className="lg:col-span-4 flex flex-col justify-between bg-[#1e2225] border border-[#2f353a] rounded-xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
        <div>
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#2b3136]">
            <SlidersHorizontal className="w-4 h-4 text-[#98a0a6]" />
            <h3 className="font-mono-tech text-xs tracking-[0.14em] uppercase text-[#d8dde1] font-medium">
              {lab.title}
            </h3>
          </div>

          <div className="space-y-5">
            {lab.sliders.map((slider) => {
              const current = values[slider.id] ?? slider.defaultValue;
              const pct = Math.min(
                100,
                Math.max(
                  0,
                  ((current - slider.min) / Math.max(1e-6, slider.max - slider.min)) *
                    100
                )
              );
              const formatted = `${slider.prefix}${current.toLocaleString("en-IN")}${slider.unit}`;

              return (
                <div key={slider.id}>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label
                      htmlFor={`lab-slider-${slider.id}`}
                      className="text-sm text-[#cfd5da] font-medium"
                    >
                      {slider.label}
                    </label>
                    <span className="font-mono-tech text-sm tabular-nums text-[#f2efe6] font-semibold">
                      {formatted}
                    </span>
                  </div>

                  <input
                    id={`lab-slider-${slider.id}`}
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    step={slider.step}
                    value={current}
                    aria-valuetext={formatted}
                    style={
                      {
                        "--slider-progress": `${pct}%`,
                      } as React.CSSProperties
                    }
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [slider.id]: Number(e.target.value),
                      }))
                    }
                    className="slate-slider"
                  />

                  {/* Subtle precision tick marks below slider (Teenage Engineering / mockup detail) */}
                  <div
                    className="flex justify-between px-0.5 -mt-1"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 13 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`w-px ${idx % 4 === 0 ? "h-2 bg-[#4a5259]" : "h-1.5 bg-[#31373c]"}`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Bold Tabular Readout */}
        <div className="mt-6 pt-4 border-t border-[#2b3136]">
          <div className="font-mono-tech text-3xl sm:text-[34px] leading-none font-bold tabular-nums text-[#f2efe6] tracking-tight">
            {lab.resultPrefix}
            {formatSmartNumber(primaryResult)}
            {lab.resultSuffix ? (
              <span className="text-lg font-medium text-[#98a0a6] ml-1.5">
                {lab.resultSuffix}
              </span>
            ) : null}
          </div>
          <p className="text-xs text-[#98a0a6] mt-1.5">{lab.resultLabel}</p>

          {secondaryResult !== null && lab.secondaryLabel && (
            <div className="mt-3 pt-2.5 border-t border-[#272c30] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-tech text-[#98a0a6]">
              {firstSlider && (
                <span>
                  {firstSlider.label}:{" "}
                  <strong className="text-[#d8dde1] font-medium">
                    {firstSlider.prefix}
                    {firstVal.toLocaleString("en-IN")}
                    {firstSlider.unit}
                  </strong>
                </span>
              )}
              <span className="text-[#4a5259]">|</span>
              <span>
                {lab.secondaryLabel}:{" "}
                <strong className="text-[#e5ad54] font-medium">
                  {secondaryResult >= 0 &&
                  /interest|gain|profit|delta|change|bonus/i.test(
                    lab.secondaryLabel
                  )
                    ? "+"
                    : ""}
                  {lab.resultPrefix}
                  {formatSmartNumber(secondaryResult)}
                </strong>
              </span>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function WhatIfLabView({
  lab,
  onSelectElement,
}: {
  lab: QualitativeLab;
  onSelectElement?: (label: string) => void;
}) {
  const [toggles, setToggles] = useState<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    for (const f of lab.factors) m[f.id] = f.defaultOn;
    return m;
  });

  useEffect(() => {
    const m: Record<string, boolean> = {};
    for (const f of lab.factors) m[f.id] = f.defaultOn;
    setToggles(m);
  }, [lab]);

  const activeCount = Object.values(toggles).filter(Boolean).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch h-full">
      {/* Left 64%: Live Chalkboard Cause & Effect Diagram */}
      <div className="lg:col-span-8 flex flex-col justify-center gap-5 px-2">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.15em] text-[#d99b3e]">
            Live Scenario Board
          </span>
          <h3 className="font-chalk text-3xl sm:text-4xl text-[#f2efe6] mt-1">
            {lab.centralQuestion}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {lab.factors.map((f) => {
            const isOn = toggles[f.id] ?? f.defaultOn;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectElement?.(`${f.label}: ${isOn ? f.effectWhenOn : f.effectWhenOff}`)}
                className={`text-left p-4 rounded-lg border transition-colors ${
                  isOn
                    ? "bg-[#1d2226] border-[#d99b3e]/70"
                    : "bg-[#171a1c] border-[#2e3439] opacity-75"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-chalk text-xl text-[#f2efe6]">
                    {f.label}
                  </span>
                  <span
                    className={`font-mono-tech text-[11px] px-2 py-0.5 rounded border ${
                      isOn
                        ? "border-[#d99b3e] text-[#e5ad54]"
                        : "border-[#3c4349] text-[#8e959b]"
                    }`}
                  >
                    {isOn ? "ACTIVE" : "OFF"}
                  </span>
                </div>
                <p className="text-sm text-[#c4cbd0] leading-relaxed">
                  {isOn ? f.effectWhenOn : f.effectWhenOff}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right 36%: Solid Matte Recessed WHAT-IF EXPLORER */}
      <aside className="lg:col-span-4 flex flex-col justify-between bg-[#1e2225] border border-[#2f353a] rounded-xl p-5">
        <div>
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#2b3136]">
            <SlidersHorizontal className="w-4 h-4 text-[#98a0a6]" />
            <h3 className="font-mono-tech text-xs tracking-[0.14em] uppercase text-[#d8dde1] font-medium">
              {lab.title}
            </h3>
          </div>

          <div className="space-y-3">
            {lab.factors.map((f) => {
              const isOn = toggles[f.id] ?? f.defaultOn;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    setToggles((prev) => ({ ...prev, [f.id]: !isOn }))
                  }
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-lg bg-[#181c1f] border border-[#2d3338] hover:border-[#49525a] transition-colors text-left"
                >
                  <div>
                    <div className="text-sm font-medium text-[#f2efe6]">
                      {f.label}
                    </div>
                    <div className="font-mono-tech text-[11px] text-[#98a0a6] mt-0.5">
                      {f.impactMetric}
                    </div>
                  </div>
                  {isOn ? (
                    <ToggleRight className="w-6 h-6 text-[#d99b3e] shrink-0" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-[#687077] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#2b3136]">
          <div className="font-mono-tech text-2xl font-bold text-[#f2efe6] tabular-nums">
            {activeCount} / {lab.factors.length} Safeguards Active
          </div>
          <p className="text-xs text-[#98a0a6] mt-1">
            Toggle any factor to observe how the system behaves in real time.
          </p>
        </div>
      </aside>
    </div>
  );
}
