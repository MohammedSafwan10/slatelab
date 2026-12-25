type Slider = { id: string; min: number; max: number; defaultValue: number };
type Lab = { xVar: string; xMin: number; xMax: number; highlightXSliderId?: string; sliders: Slider[] };

/** The slider that drives the graph's x axis. */
export function xSlider<S extends Slider>(lab: Omit<Lab, "sliders"> & { sliders: S[] }): S | undefined {
  const span = Math.max(1e-6, lab.xMax > lab.xMin ? lab.xMax - lab.xMin : 10);
  // Skip a tiny-scale slider the model pointed at by mistake (e.g. 0.1 on a 0..100 axis).
  const fits = (s: S | undefined) => Boolean(s && s.max > lab.xMin + span * 0.15 && s.min < lab.xMin + span);
  const named = lab.sliders.find((s) => s.id === lab.highlightXSliderId);
  return fits(named) ? named : (lab.sliders.find((s) => s.id === lab.xVar && fits(s)) ?? lab.sliders.find(fits));
}

/** Slider values plus the x variable, so readouts and curve evaluate with the same numbers. */
export function labScope(lab: Lab, values: Record<string, number>): Record<string, number> {
  const slider = xSlider(lab);
  if (!slider || lab.xVar in values) return values;
  return { ...values, [lab.xVar]: values[slider.id] ?? slider.defaultValue };
}
