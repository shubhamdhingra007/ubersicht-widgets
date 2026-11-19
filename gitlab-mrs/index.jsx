import { css, run } from "uebersicht";

const USER = "shubham.dhingra";
const GLAB = "/opt/homebrew/bin/glab";
// GitLab logo, Simple Icons (CC0).
const LOGO =
  "m23.6004 9.5927-.0337-.0862L20.3.9814a.851.851 0 0 0-.3362-.405.8748.8748 0 0 0-.9997.0539.8748.8748 0 0 0-.29.4399l-2.2055 6.748H7.5375l-2.2057-6.748a.8573.8573 0 0 0-.29-.4412.8748.8748 0 0 0-.9997-.0537.8585.8585 0 0 0-.3362.4049L.4332 9.5015l-.0325.0862a6.0657 6.0657 0 0 0 2.0119 7.0105l.0113.0087.03.0213 4.976 3.7264 2.462 1.8633 1.4995 1.1321a1.0085 1.0085 0 0 0 1.2197 0l1.4995-1.1321 2.4619-1.8633 5.006-3.7489.0125-.01a6.0682 6.0682 0 0 0 2.0094-7.003z";

// glab prints "new version available" to stderr, which Übersicht shows as an error.
const q = (filter) => `GLAB_CHECK_UPDATE=false "${GLAB}" api "merge_requests?scope=all&state=opened&${filter}&per_page=50"`;

// && chain: if any call fails (network, expired token) the command exits non-zero
// and the widget shows the error instead of partial data.
export const command = [
  `r=$(${q(`reviewer_username=${USER}`)})`,
  `a=$(${q(`assignee_username=${USER}`)})`,
  `p=$(${q(`reviewer_username=${USER}&approved_by_usernames[]=${USER}`)})`,
  `printf '{"review":%s,"assigned":%s,"approved":%s}' "$r" "$a" "$p"`,
].join(" && ");

export const refreshFrequency = 1000 * 60 * 30;

// Übersicht's widget id is the file path with / and . turned into -.
const refresh = () =>
  run(`osascript -e 'tell application id "tracesOf.Uebersicht" to refresh widget id "gitlab-mrs-index-jsx"'`);

const ROW_PX = 20;
const VISIBLE_ROWS = 8;

export const className = css`
  top: 435px;
  left: 112px;
  width: 600px;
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
  h1 svg {
    width: 14px;
    height: 14px;
    fill: #fc6d26;
  }
  h1 .counts {
    font-weight: 400;
    opacity: 0.6;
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
  .refresh {
    cursor: pointer;
    font-size: 13px;
    opacity: 0.6;
    background: none;
    border: none;
    color: inherit;
    padding: 0 2px;
  }
  .refresh:hover {
    opacity: 1;
  }
  .section {
    font-size: 12px;
    font-weight: 600;
    opacity: 0.7;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin: 18px 0 4px;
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
  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 11.5px;
  }
  tr {
    height: ${ROW_PX}px;
    cursor: pointer;
  }
  tr:hover {
    background: rgba(255, 255, 255, 0.08);
  }
  td {
    padding: 0 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  td.repo {
    width: 18%;
    opacity: 0.7;
  }
  td.author {
    width: 12%;
    opacity: 0.6;
    font-size: 10.5px;
  }
  td.age {
    width: 5%;
    font-size: 10.5px;
    text-align: right;
    opacity: 0.5;
  }
  td.age.stale {
    opacity: 1;
    color: #ffd666;
  }
  td.age.old {
    opacity: 1;
    color: #ff9a9a;
  }
  td.badges {
    width: 24%;
    text-align: right;
  }
  tr.draft td.title {
    opacity: 0.5;
  }
  .badge {
    display: inline-block;
    font-size: 9.5px;
    padding: 0 5px;
    margin-left: 3px;
    border-radius: 7px;
    line-height: 14px;
  }
  .b-draft {
    background: rgba(255, 255, 255, 0.12);
    color: #bbb;
  }
  .b-approved,
  .b-ready {
    background: rgba(100, 220, 130, 0.2);
    color: #8fe3a5;
  }
  .b-warn {
    background: rgba(255, 196, 0, 0.18);
    color: #ffd666;
  }
  .b-bad {
    background: rgba(255, 80, 80, 0.22);
    color: #ff9a9a;
  }
  .b-info {
    background: rgba(90, 200, 250, 0.16);
    color: #8fd6f5;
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
  details.drafts summary {
    font-size: 11px;
    opacity: 0.55;
    cursor: pointer;
    padding: 4px 4px 0;
    list-style: none;
  }
  details.drafts summary::-webkit-details-marker {
    display: none;
  }
  .clear {
    font-size: 12px;
    padding: 6px 4px 2px;
    color: #8fe3a5;
  }
  .err {
    color: #ff8080;
    font-size: 10px;
  }
`;

// detailed_merge_status -> [label, colour]. Unknown values show as-is.
// Unresolved threads are shown as a comment count instead (see badges).
const STATUS = {
  mergeable: ["ready", "ready"],
  not_approved: ["needs approval", "warn"],
  discussions_not_resolved: null,
  need_rebase: ["rebase", "warn"],
  conflict: ["conflicts", "bad"],
  ci_must_pass: ["pipeline", "warn"],
  ci_still_running: ["pipeline", "info"],
  draft_status: null, // covered by the draft badge
  checking: null,
  unchecked: null,
};

const SECURITY = /snyk|\bcve-|vulnerab|security/i;

const badges = (mr, approvedByMe) => {
  const out = [];
  if (SECURITY.test(mr.title)) out.push(["security", "bad"]);
  if (mr.draft) out.push(["draft", "draft"]);
  if (approvedByMe) out.push(["approved", "approved"]);
  if (mr.has_conflicts && mr.detailed_merge_status !== "conflict") out.push(["conflicts", "bad"]);
  const s = mr.detailed_merge_status;
  if (s === "discussions_not_resolved") out.push([`💬 ${mr.user_notes_count ?? ""}`.trim(), "info"]);
  const mapped = s in STATUS ? STATUS[s] : [s.replace(/_/g, " "), "info"];
  if (mapped) out.push(mapped);
  return out;
};

// Top: needs my attention. Then: already approved by me. Bottom: drafts.
const rank = (mr, approved) => (mr.draft ? 2 : approved.has(mr.id) ? 1 : 0);
const sortMrs = (mrs, approved) =>
  mrs
    .map((mr, i) => [mr, i])
    .sort(([a, i], [b, j]) => rank(a, approved) - rank(b, approved) || i - j)
    .map(([mr]) => mr);

const DAY = 864e5;
const age = (iso) => {
  const m = (Date.now() - new Date(iso)) / 60000;
  if (m < 60) return `${Math.max(1, Math.floor(m))}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h`;
  if (m < 10080) return `${Math.floor(m / 1440)}d`;
  return `${Math.floor(m / 10080)}w`;
};
// My own drafts are reminders, not waiting on anyone, so they never go amber/red.
const ageClass = (mr) => {
  if (mr.draft) return "";
  const d = (Date.now() - new Date(mr.updated_at)) / DAY;
  return d > 7 ? "old" : d > 2 ? "stale" : "";
};

// "andrewjose_99d" -> "andrewjose", "manishaBasra" -> "manisha", "ashley.ryan" -> "ashley".
// Too short to mean anything (service accounts like "SA-DOM-...") -> full username.
const firstName = (u) => {
  const first = u.split(/[._\-]/)[0].split(/(?<=[a-z])(?=[A-Z])/)[0];
  return first.length >= 3 ? first.toLowerCase() : u;
};

const Rows = ({ mrs, approved }) => (
  <table>
    <tbody>
      {mrs.map((mr) => (
        <tr key={mr.id} className={mr.draft ? "draft" : ""} onClick={() => run(`open "${mr.web_url}"`)}>
          <td className="repo" title={mr.references.full}>
            {mr.references.full.split("/").pop().replace(/!\d+$/, "")}
          </td>
          <td className="title" title={mr.title}>
            {mr.title.replace(/^Draft:\s*/i, "")}
          </td>
          <td className="author" title={mr.author.username}>
            {mr.author.username === USER ? "" : firstName(mr.author.username)}
          </td>
          <td className={`age ${ageClass(mr)}`} title={`updated ${mr.updated_at}`}>
            {age(mr.updated_at)}
          </td>
          <td className="badges">
            {badges(mr, approved.has(mr.id)).map(([label, kind]) => (
              <span key={label} className={`badge b-${kind}`}>
                {label}
              </span>
            ))}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

const Section = ({ title, mrs, approved }) => {
  const mine = mrs.filter((mr) => mr.draft && mr.author.username === USER);
  const rest = sortMrs(
    mrs.filter((mr) => !mine.includes(mr)),
    approved
  );
  return (
    <div>
      <div className="section">
        {title} ({mrs.length})
      </div>
      {rest.length > 0 && (
        <div className="scroll">
          <Rows mrs={rest} approved={approved} />
        </div>
      )}
      {rest.length > VISIBLE_ROWS && (
        <div
          className="more"
          onClick={(e) => e.currentTarget.previousSibling.scrollBy({ top: ROW_PX * VISIBLE_ROWS, behavior: "smooth" })}
        >
          ▾ {rest.length - VISIBLE_ROWS} more
        </div>
      )}
      {mine.length > 0 && (
        <details className="drafts">
          <summary>
            ▸ {mine.length} of my draft{mine.length > 1 ? "s" : ""}
          </summary>
          <Rows mrs={mine} approved={approved} />
        </details>
      )}
    </div>
  );
};

export const render = ({ output, error }) => {
  if (error) return <div className="err">gitlab-mrs: {String(error)}</div>;
  if (!output) return <div>Loading MRs...</div>;
  let data;
  try {
    data = JSON.parse(output);
  } catch (e) {
    return <div className="err">gitlab-mrs bad data: {String(e)}</div>;
  }
  const approved = new Set(data.approved.map((mr) => mr.id));
  const toReview = data.review.filter((mr) => !mr.draft && !approved.has(mr.id));
  const mine = data.assigned.filter((mr) => !(mr.draft && mr.author.username === USER));
  const sections = [
    ["Waiting for my review", data.review],
    ["Assigned to me", data.assigned],
  ].filter(([, mrs]) => mrs.length);
  return (
    <div>
      <h1>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={LOGO} />
        </svg>
        GitLab
        <span className="counts">
          · {toReview.length} review · {mine.length} mine
        </span>
        <span className="right">
          <span className="ts">
            {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}
          </span>
          <button className="refresh" title="Refresh now" onClick={refresh}>
            ↻
          </button>
        </span>
      </h1>
      {toReview.length + mine.length === 0 && <div className="clear">Nothing waiting ✓</div>}
      {sections.map(([title, mrs]) => (
        <Section key={title} title={title} mrs={mrs} approved={approved} />
      ))}
    </div>
  );
};
