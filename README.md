# Übersicht widgets

My Übersicht desktop widgets. This repo **is** the Übersicht widgets folder
(`~/Library/Application Support/Übersicht/widgets`); each subfolder is one widget.

| Widget | Shows | Refresh | Needs |
|---|---|---|---|
| `gitlab-mrs/` | Open MRs waiting for my review and assigned to me, sorted: needs attention → approved by me → drafts (my own drafts folded). Ages turn amber after 2 days and red after a week. Click a row to open it, ↻ to refresh now | 30 min | `glab` installed at `/opt/homebrew/bin/glab` and logged in |
| `system-stats/` | CPU, memory, network speed. On battery: top 3 apps by energy impact | 2s | nothing (built-in macOS commands) |
| `routine-maintenance/` | Each routine-maintenance task: last result (✓ ✗ ⏳), last run, next run. ▶ runs that task now, ↻ refreshes. Reads `next-run.sh --tsv`, so the task list follows `tasks.d/` on its own | 24h, and after each ▶ run | `~/.config/routine-maintenance` (the `~/Desktop/routine-maintenance` alias points there) |
| `keep-blur/` | Nothing visible. A 1px dot ticking twice a second, so macOS doesn't drop the blur on every widget whenever one re-renders. Delete it and the widgets flicker | - | nothing |

## Restore on a fresh Mac

1. Install Übersicht, but **don't open it yet** (on first launch it creates its own
   widgets folder, and the clone below needs that path to be free):

   ```sh
   brew install --cask ubersicht
   ```

2. Clone this repo as the widgets folder:

   ```sh
   mkdir -p ~/Library/Application\ Support/Übersicht
   git clone https://github.com/work-enhancements/ubersicht-widgets.git \
     ~/Library/Application\ Support/Übersicht/widgets
   ```

   If Übersicht was already opened and the folder exists, quit Übersicht, move
   the folder aside, then clone.

3. Set up what each widget needs (see the table above):
   - `gitlab-mrs`: `glab auth login`.

4. Open Übersicht and turn on launch at login: menu bar icon → Preferences →
   tick "Launch Übersicht at login".

## Check it works

Menu bar icon → Refresh All Widgets. A widget that can't get its data shows a red
error line saying which widget failed.

- `gitlab-mrs`: `glab api user` should print your GitLab user.

## If something breaks

- **gitlab-mrs error**: usually no network or an expired `glab` token. Run `glab auth login`.
- **Different GitLab user**: `gitlab-mrs/index.jsx` has `USER`. Update it.
- **Widgets overlap**: each widget's position is the `top`/`left` at the top of its
  `className` CSS.
