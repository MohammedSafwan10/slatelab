import { useEffect, useMemo, useRef } from "react";
import type { Scene } from "@/lib/schemas/lesson";
import { normalizeStageHtml } from "@/lib/stage/normalizeStageHtml";

interface MotionStageSceneProps {
  scene: Scene;
  activeBeatIndex: number;
  onSelectElement: (label: string) => void;
}

/**
 * Builds a strict, self-contained HTML document for the sandboxed iframe.
 * Injects SlateLab's matte design tokens, Google Fonts, window.slateRaiseHand(),
 * beat-sync postMessage listener, and a clean window.onerror boundary.
 */
function buildStageDocument(rawStageHtml: string, sceneId: string): string {
  const stageHtml = normalizeStageHtml(rawStageHtml);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src https://upload.wikimedia.org data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none';" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
<style>
  :root {
    --bg: #181c1f;
    --panel: #1e2225;
    --border: #2f353a;
    --ink: #f2efe6;
    --muted: #98a0a6;
    --accent: #d99b3e;
    --accent-bright: #e5ad54;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: transparent;
    color: var(--ink);
    font-family: 'Inter', system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  #slatelab-root {
    width: 100%;
    height: 100%;
    position: relative;
  }
  #slatelab-err {
    display: none;
    position: absolute;
    inset: 0;
    align-items: center;
    justify-content: center;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    color: #98a0a6;
    padding: 20px;
    text-align: center;
  }
</style>
<script>
  window.__SLATELAB_SCENE_ID = ${JSON.stringify(sceneId).replace(/</g, "\\u003c")};
  window.slateRaiseHand = function(label) {
    try {
      window.parent.postMessage({
        source: "slatelab-stage",
        sceneId: window.__SLATELAB_SCENE_ID,
        type: "RAISE_HAND",
        label: String(label || "").slice(0, 120)
      }, "*");
    } catch (_) {}
  };
  window.onerror = function() {
    var el = document.getElementById("slatelab-err");
    if (el) el.style.display = "flex";
    return true;
  };
  window.addEventListener("message", function(ev) {
    var msg = ev && ev.data;
    if (!msg || msg.source !== "slatelab-host") return;
    if (msg.type === "BEAT" && typeof window.onBeat === "function") {
      try { window.onBeat(Number(msg.beatIndex) || 0); } catch (_) {}
    }
  });
</script>
</head>
<body>
  <div id="slatelab-err">Visual simulation encountered an error. Press Raise Hand or switch scenes.</div>
  <div id="slatelab-root">${stageHtml}</div>
</body>
</html>`;
}

export default function MotionStageScene({
  scene,
  activeBeatIndex,
  onSelectElement,
}: MotionStageSceneProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const loadedRef = useRef<boolean>(false);

  const srcDoc = useMemo(
    () => buildStageDocument(scene.stageHtml ?? "", scene.id),
    [scene.stageHtml, scene.id]
  );

  // Reset loaded flag whenever srcDoc changes so we wait for onLoad before posting BEAT
  useEffect(() => {
    loadedRef.current = false;
  }, [srcDoc]);

  // Sync current beat into sandboxed iframe whenever activeBeatIndex changes
  useEffect(() => {
    if (!loadedRef.current) return;
    iframeRef.current?.contentWindow?.postMessage(
      { source: "slatelab-host", type: "BEAT", beatIndex: activeBeatIndex },
      "*"
    );
  }, [activeBeatIndex]);

  // Listen for RAISE_HAND click messages from inside the sandboxed stage
  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (ev.source !== iframeRef.current?.contentWindow) return;
      if (ev.origin !== "null") return;
      const msg = ev.data as {
        source?: string;
        sceneId?: string;
        type?: string;
        label?: string;
      } | null;
      if (
        msg?.source === "slatelab-stage" &&
        msg.sceneId === scene.id &&
        msg.type === "RAISE_HAND" &&
        msg.label
      ) {
        onSelectElement(msg.label);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [scene.id, onSelectElement]);

  return (
    <div className="flex flex-col h-full py-1 animate-chalk-fade">
      {/* Whisper-quiet scene header */}
      <div className="px-2 pb-1 flex items-baseline justify-between gap-4 shrink-0">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e]">
            {scene.indexLabel} · {scene.shortTitle}
          </span>
          <h2 className="font-chalk text-2xl sm:text-3xl text-[#f2efe6] leading-tight">
            {scene.title}
          </h2>
        </div>
        <span className="font-mono-tech text-[11px] text-[#767e85] shrink-0">
          {Math.min(activeBeatIndex + 1, scene.beats.length)} / {scene.beats.length}
        </span>
      </div>

      {/* Strictly sandboxed 60fps HTML5 Canvas / SVG / Documentary Stage */}
      <div className="relative flex-1 min-h-[300px] w-full">
        <iframe
          ref={iframeRef}
          title={scene.title}
          srcDoc={srcDoc}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          onLoad={() => {
            loadedRef.current = true;
            iframeRef.current?.contentWindow?.postMessage(
              {
                source: "slatelab-host",
                type: "BEAT",
                beatIndex: activeBeatIndex,
              },
              "*"
            );
          }}
          className="w-full h-full border-0 bg-transparent block"
        />
      </div>
    </div>
  );
}
