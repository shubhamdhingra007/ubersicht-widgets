import { css } from "uebersicht";

// Apple logo, Simple Icons (CC0).
const LOGO =
  "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701";

// CPU comes from iostat's 1s sample (last line, 3rd column is idle %). `top` walks every
// process and costs ~1s of kernel CPU per run, so it only runs on battery, where its
// output is shown. The second `top` sample is the real one (the first has no deltas).
// POWER is the same "Energy Impact" number Activity Monitor shows. `ps` gives each pid's
// executable path so helper processes can be summed under their parent .app.
// Network is raw byte counters; the rate is computed between refreshes.
export const command = `
/usr/sbin/iostat -n 0 -c 2 -w 1 | awk 'END{print $3 "% idle"}'
if /usr/bin/pmset -g batt | head -1 | grep -q "Battery Power"; then
  echo "POWER battery"
  t=$(/usr/bin/top -l 2 -n 25 -o power -s 1 -stats pid,power | awk '/^Processes:/{n++} n==2')
  echo "$t" | awk '/^[0-9]+ /{print "P", $1, $2}'
  pids=$(echo "$t" | awk '/^[0-9]+ /{print $1}' | paste -sd, -)
  [ -n "$pids" ] && /bin/ps -o pid=,comm= -p "$pids" | sed 's/^ */C /'
else
  echo "POWER ac"
fi
/usr/bin/memory_pressure | tail -1
i=$(/sbin/route -n get default 2>/dev/null | awk '/interface:/{print $2}')
echo "NET $(/usr/sbin/netstat -ibn -I "$i" | awk 'NR==2{print $7, $10}') $(date +%s)"
`;

export const refreshFrequency = 1000 * 2;

export const className = css`
  top: 65px;
  left: 480px;
  width: 230px;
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
    opacity: 0.85;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  h1 svg {
    width: 14px;
    height: 14px;
    fill: #eee;
  }
  .row {
    display: flex;
    justify-content: space-between;
    font-size: 11.5px;
    padding: 2px 0;
  }
  .label {
    opacity: 0.55;
  }
  .bar {
    height: 3px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 2px;
    margin: 1px 0 6px;
  }
  .bar div {
    height: 100%;
    border-radius: 2px;
    background: rgba(90, 200, 250, 0.8);
  }
  .bar div.hot {
    background: rgba(255, 120, 80, 0.9);
  }
  .apps {
    margin-top: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.15);
    padding-top: 4px;
  }
  .apps .title {
    font-size: 10px;
    opacity: 0.5;
    margin-bottom: 2px;
  }
  .apps .row span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 170px;
  }
  .err {
    color: #ff8080;
    font-size: 10px;
  }
`;

export const initialState = { stats: null, net: null, error: null };

const rate = (bytesPerSec) =>
  bytesPerSec == null
    ? "-"
    : bytesPerSec >= 1e6
      ? `${(bytesPerSec / 1e6).toFixed(1)} MB/s`
      : `${Math.round(bytesPerSec / 1e3)} KB/s`;

// Outermost .app in the path ("Google Chrome.app/.../Helper.app" -> "Google Chrome"),
// otherwise the bare process name (opencode, WindowServer).
const appName = (path) => (path.match(/\/([^/]+)\.app\//) || [])[1] || path.split("/").pop();

// Always near the top and not something you can quit, so they hide the real culprits.
const SYSTEM = new Set(["WindowServer", "kernel_task"]);
// Below this an app is idle noise, not worth a row.
const MIN_POWER = 1;

const topApps = (output, n = 3) => {
  const power = {};
  for (const [, pid, p] of output.matchAll(/^P (\d+) ([\d.]+)$/gm)) power[pid] = parseFloat(p);
  const byApp = {};
  for (const [, pid, path] of output.matchAll(/^C (\d+) (.+)$/gm)) {
    const name = appName(path.trim());
    byApp[name] = (byApp[name] || 0) + (power[pid] || 0);
  }
  return Object.entries(byApp)
    .filter(([name, p]) => p >= MIN_POWER && !SYSTEM.has(name))
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name, p]) => ({ name, power: p }));
};

const parse = (output, prevNet) => {
  const cpuIdle = parseFloat((output.match(/([\d.]+)% idle/) || [])[1]);
  const memFree = parseInt((output.match(/free percentage: (\d+)%/) || [])[1], 10);
  const [, rx, tx, t] = (output.match(/NET (\d+) (\d+) (\d+)/) || []).map(Number);
  const net = rx ? { rx, tx, t } : null;
  const dt = net && prevNet ? net.t - prevNet.t : 0;
  return {
    net,
    stats: {
      cpu: isNaN(cpuIdle) ? null : Math.round(100 - cpuIdle),
      mem: isNaN(memFree) ? null : 100 - memFree,
      // dt <= 0 on the first sample; counters can also reset when the interface changes.
      down: dt > 0 && net.rx >= prevNet.rx ? (net.rx - prevNet.rx) / dt : null,
      up: dt > 0 && net.tx >= prevNet.tx ? (net.tx - prevNet.tx) / dt : null,
      apps: topApps(output),
      onBattery: /POWER battery/.test(output),
    },
  };
};

export const updateState = (event, prev) => {
  if (event.error) return { ...prev, error: String(event.error) };
  if (!event.output) return prev;
  return { ...parse(event.output, prev.net), error: null };
};

const Meter = ({ label, value }) => (
  <div>
    <div className="row">
      <span className="label">{label}</span>
      <span>{value == null ? "-" : `${value}%`}</span>
    </div>
    {value != null && (
      <div className="bar">
        <div className={value >= 85 ? "hot" : ""} style={{ width: `${value}%` }} />
      </div>
    )}
  </div>
);

export const render = ({ stats, error }) => {
  if (error) return <div className="err">system-stats: {error}</div>;
  if (!stats) return <div>Loading stats...</div>;
  return (
    <div>
      <h1>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={LOGO} />
        </svg>
        System
      </h1>
      <Meter label="CPU" value={stats.cpu} />
      <Meter label="Memory" value={stats.mem} />
      <div className="row">
        <span className="label">Net</span>
        <span>
          ↓ {rate(stats.down)} ↑ {rate(stats.up)}
        </span>
      </div>
      {/* Energy only matters off the charger. Bars are relative to the top app. */}
      {stats.onBattery && stats.apps.length > 0 && (
        <div className="apps">
          <div className="title">On battery · top energy use</div>
          {stats.apps.map((a) => (
            <div key={a.name}>
              <div className="row">
                <span>{a.name}</span>
                <span>{a.power.toFixed(1)}</span>
              </div>
              <div className="bar">
                <div className={a.power >= 50 ? "hot" : ""} style={{ width: `${(a.power / stats.apps[0].power) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
