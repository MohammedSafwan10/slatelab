import { Component, type ReactNode } from "react";

/** A drawing bug must not leave the learner looking at a blank page. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="slate-surface grid h-dvh place-items-center px-5 text-center">
        <div className="relative z-10">
          <p className="font-chalk text-4xl text-[#f2efe6]">The chalk slipped.</p>
          <button type="button" onClick={() => location.reload()} className="font-chalk mt-5 cursor-pointer border border-[#e5ad54]/60 px-6 py-1.5 text-2xl text-[#e5ad54] hover:bg-[#e5ad54]/10">
            Reload
          </button>
        </div>
      </div>
    );
  }
}
