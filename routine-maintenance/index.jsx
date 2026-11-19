import { css, run } from "uebersicht";

// Everything comes from routine-maintenance itself (tasks.d/, state/, logs/), so new,
// renamed or disabled tasks show up on the next refresh with nothing to update here.
const RM = "$HOME/.config/routine-maintenance";

export const command = `/bin/zsh "${RM}/next-run.sh" --tsv`;

export const refreshFrequency = 1000 * 60 * 60 * 24;

// Übersicht's widget id is the file path with / and . turned into -.
const REFRESH = `osascript -e 'tell application id "tracesOf.Uebersicht" to refresh widget id "routine-maintenance-index-jsx"'`;
const refresh = () => run(REFRESH);

// Runs in the background; refresh after 1s to show it running, and again when it ends.
const play = (id) => run(`(/bin/zsh "${RM}/run.sh" '${id}'; ${REFRESH}) >/dev/null 2>&1 & sleep 1; ${REFRESH}`);

const ROW_PX = 20;
const VISIBLE_ROWS = 10;

export const className = css`
  top: 690px;
  left: 970px;
  width: 520px;
  font-family: -apple-system, "SF Mono", Menlo, monospace;
  color: #eee;
  background: rgba(28, 28, 32, 0.62);
  border-radius: 20px;
  padding: 16px 18px;
  backdrop-filter: blur(24px) saturate(160%);
  box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.12);

  h1 {
    font-size: 13px;
    font-weight: 600;
    margin: 0 0 8px;
    opacity: 0.9;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  h1 .right {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .ts {
    font-size: 10px;
    opacity: 0.5;
    font-weight: 400;
  }
  button {
    cursor: pointer;
    background: none;
    border: none;
    color: inherit;
    padding: 0 2px;
    opacity: 0.6;
  }
  button:hover {
    opacity: 1;
  }
  button:disabled {
    cursor: default;
    opacity: 0.3;
  }
  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 11.5px;
  }
  th {
    font-weight: 400;
    font-size: 10.5px;
    opacity: 0.5;
    text-align: left;
    padding: 0 4px 2px;
  }
  tr {
    height: ${ROW_PX}px;
  }
  .scroll {
    max-height: ${ROW_PX * VISIBLE_ROWS}px;
    overflow-y: auto;
  }
  .scroll::-webkit-scrollbar {
    width: 4px;
  }
  .scroll::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.25);
    border-radius: 2px;
  }
  .more {
    font-size: 11px;
    opacity: 0.55;
    cursor: pointer;
    padding: 4px 4px 0;
  }
  .more:hover {
    opacity: 1;
  }
  tbody tr:hover {
    background: rgba(255, 255, 255, 0.08);
  }
  td {
    padding: 0 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .status {
    width: 18px;
    text-align: center;
  }
  .ok {
    color: #8fe3a5;
  }
  .failed {
    color: #ff9a9a;
  }
  .running {
    color: #ffd666;
  }
  .when {
    width: 20%;
    opacity: 0.7;
    font-size: 10.5px;
  }
  .due {
    color: #ffd666;
    opacity: 1;
  }
  .play {
    width: 22px;
    text-align: right;
  }
  .err {
    color: #ff8080;
    font-size: 10px;
  }
`;

const ICON = {
  OK: ["✓", "ok", "last run OK"],
  FAILED: ["✗", "failed", "last run failed, see logs/"],
  RUNNING: ["⏳", "running", "running now"],
};

const DAY = 864e5;
const day = (d) => d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
const midnight = (d) => new Date(d).setHours(0, 0, 0, 0);
const ago = (d) => {
  const n = Math.round((midnight(Date.now()) - midnight(d)) / DAY);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n}d ago`;
};

export const render = ({ output, error }) => {
  if (error) return <div className="err">routine-maintenance: {String(error)}</div>;
  if (output === undefined) return <div>Loading maintenance...</div>;
  const tasks = output
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [id, interval, runOn, lastOk, next, result, attempt] = line.split("\t");
      // Last attempt from the logs (includes failures), else last success from state/.
      const last = attempt ? new Date(attempt.replace(" ", "T")) : +lastOk ? new Date(lastOk * 1000) : null;
      return { id, interval, runOn, next: new Date(next * 1000), result, last };
    })
    .sort((a, b) => a.next - b.next);
  return (
    <div>
      <h1>
        🛠 Routine maintenance
        <span className="right">
          <span className="ts">
            {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}
          </span>
          <button title="Refresh now" onClick={refresh}>
            ↻
          </button>
        </span>
      </h1>
      <table>
        <thead>
          <tr>
            <th className="status"></th>
            <th>Task</th>
            <th className="when">Last run</th>
            <th className="when">Next run</th>
            <th className="play"></th>
          </tr>
        </thead>
      </table>
      {/* Header in its own table so it stays put while the rows scroll. */}
      <div className="scroll">
        <table>
          <tbody>
            {tasks.map((t) => {
              const [icon, cls, tip] = ICON[t.result] || ["–", "", "never run"];
              const due = t.next <= Date.now();
              return (
                <tr key={t.id}>
                  <td className={`status ${cls}`} title={tip}>
                    {icon}
                  </td>
                  <td title={`${t.id} · every ${t.interval}d${t.runOn ? ` on ${t.runOn}` : ""}`}>
                    {t.id.replace(/^\d+-/, "")}
                  </td>
                  <td className="when" title={t.last ? t.last.toLocaleString() : ""}>
                    {t.last ? ago(t.last) : "never"}
                  </td>
                  <td className={`when ${due ? "due" : ""}`}>{due ? "next check-in" : day(t.next)}</td>
                  <td className="play">
                    <button
                      title={`Run ${t.id} now`}
                      disabled={t.result === "RUNNING"}
                      onClick={() => play(t.id)}
                    >
                      ▶
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {tasks.length > VISIBLE_ROWS && (
        <div
          className="more"
          onClick={(e) => e.currentTarget.previousSibling.scrollBy({ top: ROW_PX * VISIBLE_ROWS, behavior: "smooth" })}
        >
          ▾ {tasks.length - VISIBLE_ROWS} more
        </div>
      )}
    </div>
  );
};
