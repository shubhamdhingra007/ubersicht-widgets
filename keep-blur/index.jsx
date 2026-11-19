import { css } from "uebersicht";

// Works around a macOS/WebKit glitch: after ~1s of no screen updates the window goes idle,
// and the next re-render (e.g. system-stats every 2s) drops the backdrop-filter blur on
// every widget for a moment. A 1px dot ticking twice a second keeps the window from going idle.
export const refreshFrequency = false;

export const className = css`
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;
  background: rgba(0, 0, 0, 0.02);
  animation: keep-blur-tick 1s steps(2) infinite;

  @keyframes keep-blur-tick {
    to {
      background: rgba(0, 0, 0, 0.03);
    }
  }
`;

export const render = () => null;
