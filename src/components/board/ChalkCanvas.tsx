import type { Scene } from "@/lib/schemas/lesson";
import KineticFilmStage from "@/components/stages/KineticFilmStage";
import LayeredStackStage from "@/components/stages/LayeredStackStage";
import LiveSimulationStage from "@/components/stages/LiveSimulationStage";
import PulseFlowStage from "@/components/stages/PulseFlowStage";
import CodeTraceStage from "@/components/stages/CodeTraceStage";
import CompareMetricStage from "@/components/stages/CompareMetricStage";
import MasteryCheckScene from "./MasteryCheckScene";
import InteractiveLabPanel from "@/components/lab/InteractiveLabPanel";

interface ChalkCanvasProps {
  topic: string;
  scene: Scene;
  activeBeatIndex: number;
  marginNotes: Record<string, string>;
  onSelectElement: (label: string) => void;
  onReplayLesson: () => void;
  customBoard?: React.ReactNode;
  children?: React.ReactNode;
}

export default function ChalkCanvas({
  topic,
  scene,
  activeBeatIndex,
  marginNotes,
  onSelectElement,
  onReplayLesson,
  customBoard,
  children,
}: ChalkCanvasProps) {
  const stageKey = `${topic}:${scene.id}`;

  return (
    <div className="relative flex-1 flex flex-col min-h-0">
      {/* Shared SVG brushed-chalk grain filter (used by ParametricGraph, LayeredStack, LiveSimulation) */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="chalk-grain" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves="2"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="1.6"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Main matte slate studio stage */}
      <div className="slate-surface relative flex-1 flex flex-col justify-between px-5 sm:px-8 py-4 overflow-y-auto">
        <div className="relative z-10 w-full max-w-[1320px] mx-auto flex-1 flex flex-col min-h-0">
          {customBoard ? (
            customBoard
          ) : (
            <>
              {scene.type === "kinetic_film" && scene.film && (
                <KineticFilmStage
                  key={stageKey}
                  scene={scene}
                  activeBeatIndex={activeBeatIndex}
                  onSelectElement={onSelectElement}
                />
              )}

              {scene.type === "layered_stack" && scene.layered && (
                <LayeredStackStage
                  key={stageKey}
                  scene={scene}
                  activeBeatIndex={activeBeatIndex}
                  onSelectElement={onSelectElement}
                />
              )}

              {scene.type === "live_simulation" && scene.simulation && (
                <LiveSimulationStage
                  key={stageKey}
                  scene={scene}
                  activeBeatIndex={activeBeatIndex}
                  onSelectElement={onSelectElement}
                />
              )}

              {scene.type === "pulse_flow" && scene.flow && (
                <PulseFlowStage
                  key={stageKey}
                  scene={scene}
                  activeBeatIndex={activeBeatIndex}
                  onSelectElement={onSelectElement}
                />
              )}

              {scene.type === "code_trace" && scene.codeTrace && (
                <CodeTraceStage
                  key={stageKey}
                  scene={scene}
                  activeBeatIndex={activeBeatIndex}
                  onSelectElement={onSelectElement}
                />
              )}

              {scene.type === "compare_metric" && scene.compare && (
                <CompareMetricStage
                  key={stageKey}
                  scene={scene}
                  activeBeatIndex={activeBeatIndex}
                  onSelectElement={onSelectElement}
                />
              )}

              {scene.type === "interactive_lab" && scene.lab && (
                <InteractiveLabPanel
                  key={stageKey}
                  lab={scene.lab}
                  onSelectElement={onSelectElement}
                />
              )}

              {scene.type === "mastery_check" && (
                <MasteryCheckScene
                  key={stageKey}
                  topic={topic}
                  scene={scene}
                  onReplayLesson={onReplayLesson}
                />
              )}

              {!(
                (scene.type === "kinetic_film" && scene.film) ||
                (scene.type === "layered_stack" && scene.layered) ||
                (scene.type === "live_simulation" && scene.simulation) ||
                (scene.type === "pulse_flow" && scene.flow) ||
                (scene.type === "code_trace" && scene.codeTrace) ||
                (scene.type === "compare_metric" && scene.compare) ||
                (scene.type === "interactive_lab" && scene.lab) ||
                scene.type === "mastery_check"
              ) && (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 p-8">
                  <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#d99b3e]">
                    {scene.indexLabel} · {scene.shortTitle}
                  </span>
                  <h2 className="font-chalk text-3xl text-[#f2efe6]">
                    {scene.title}
                  </h2>
                </div>
              )}

              {/* Pinned chalk margin notes added via Raise Hand */}
              {Object.keys(marginNotes).length > 0 && (
                <div className="mt-2 pt-2 border-t border-[#262b30] flex flex-wrap gap-2 shrink-0">
                  {Object.entries(marginNotes).map(([el, note]) => (
                    <span
                      key={el}
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border border-[#d99b3e]/60 bg-[#1c2023] font-chalk text-base text-[#e5ad54]"
                    >
                      <span className="font-mono-tech text-[10px] uppercase text-[#98a0a6]">
                        {el.slice(0, 18)}:
                      </span>
                      {note}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {children}
      </div>

      {/* Physical matte walnut wood chalk tray with two white chalk sticks */}
      <div className="walnut-rail relative h-3.5 w-full shrink-0" aria-hidden="true">
        <div className="max-w-[1320px] mx-auto relative h-full px-8">
          <span
            className="absolute left-24 -top-1.5 w-11 h-2 rounded-[2px] bg-[#ebe8df] border border-[#c7c2b6] shadow-sm"
            style={{ transform: "rotate(-1deg)" }}
          />
          <span
            className="absolute left-38 -top-2 w-8 h-2 rounded-[2px] bg-[#e5e1d6] border border-[#c2bdb0] shadow-sm"
            style={{ transform: "rotate(12deg)" }}
          />
        </div>
      </div>
    </div>
  );
}
