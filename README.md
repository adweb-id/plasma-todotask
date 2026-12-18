# Todo Task

A KDE Plasma 6 widget for today's tasks and a queue of what comes next, right in
the panel. Unfinished tasks carry over to the next day by themselves, and
everything is stored in one plain Markdown file you can also edit by hand.

**Get it from the [KDE Store](https://www.opendesktop.org/p/2377548/)**, or download
the `.plasmoid` from the [latest release](https://github.com/adweb-id/plasma-todotask/releases/latest).

![Todo Task in the system tray, next to its task file open in Kate](docs/screenshots/overview.png)

- Pure QML + JavaScript, nothing to compile
- Follows your Plasma theme (light and dark, Wayland and X11)
- No account, no server: one `todo.md` in `Documents/todotask`, or any file or folder you choose (e.g. a synced folder)
- Workspaces: separate lists (work, personal, …), each in a file of its own

## Features

- **Panel icon with a badge** showing how many tasks are left today, or `!` when the file cannot be read or written.
- **Two lists**: Today on top, Queue below, each with its count. Click the Queue heading to fold it away; the widget remembers.
- **Project groups** in the Queue (`### SRSX` in the file): fold each group, add to it with ＋, rename or reorder groups; a task moved to Today shows its group and goes back to it.
- **Quick add**: Enter adds to the Queue, Shift+Enter to Today (can be swapped in the settings).
- **Tick to finish**: the task moves to "Done today", where unticking brings it back.
- **Carry-over**: on a new day unfinished tasks stay in Today, marked with how long they have been there ("yesterday", "5 days").
- **Waiting**: mark tasks that are on hold; they dim, sink to the bottom and are skipped by *Pull next* and the counts.
- **Daily routine**: tasks in the Daily list are added to the top of Today every work day.
- **Subtasks**, one level deep, with progress such as `1/3` on the parent.
- **Bold and italic**: `**bold**` and `*italic*` are shown formatted. Select text while typing or editing and click **B** or *I* in the small bar above it, or press Ctrl+B / Ctrl+I, to add or remove the asterisks.
- **Drag to reorder**, or right-click → *Move to top / bottom*.
- **Undo** for 5 seconds after ticking or deleting.
- **Daily archive**: finished tasks are kept per date, and days older than a week move to a monthly archive file.
- **"All done for today"** with a button that pulls the next task from the queue.

## Screenshots

| | |
| --- | --- |
| ![Search](docs/screenshots/search.png) | ![Right-click menu](docs/screenshots/menu.png) |
| Search (Ctrl+F) across all lists | Right-click menu of a task |
| ![Reminder](docs/screenshots/reminder.png) | ![Settings](docs/screenshots/settings.png) |
| A reminder to check the list | Settings on three pages |

Screenshots use demo data on a stock Plasma desktop. See *Development* to regenerate them.

## Requirements

- KDE Plasma 6.0 or newer
- `base64`, `xdg-open` and `xdg-user-dir`, present on common Linux desktops

## Install

**From the KDE Store** ([store page](https://www.opendesktop.org/p/2377548/)):
right-click the panel, choose *Add Widgets…*, then *Get New Widgets…* →
*Download New Plasma Widgets*, and search for "Todo Task".

**From a release file**: download `todotask-<version>.plasmoid`, then

    kpackagetool6 -t Plasma/Applet -i todotask-<version>.plasmoid

**From source**:

    git clone https://github.com/adweb-id/plasma-todotask.git
    cd plasma-todotask
    kpackagetool6 -t Plasma/Applet -i .

Installing only makes the widget available. To show it, right-click the panel,
choose *Add Widgets…* and drag **Todo Task** onto the panel, or turn it on in
*System Tray Settings → Entries*.

Update or remove:

    kpackagetool6 -t Plasma/Applet -u .
    kpackagetool6 -t Plasma/Applet -r com.adweb.todotask

After an update, restart Plasma to load the new code:

    kquitapp6 plasmashell && kstart plasmashell

## Using the widget

### Panel icon

| Badge | Meaning |
| --- | --- |
| Number | Tasks left in Today (subtasks are not counted). Hidden at zero. |
| `!` | `todo.md` cannot be read or written. Hover for the reason. |

Hover the icon for a summary such as "3 left today, 4 in queue".
Right-click the icon for:

- **Open todo.md** (the name of your task file): opens the file of the active workspace in your default editor.
- **About Todo Task**: version, author, license, and buttons for the source code and bug reports.

### Searching

Press Ctrl+F in the popup, or click the magnifier in the footer. Typing
filters Today, In review, the Queue and the Daily list as you go: a task shows
when every word you typed is in its text or in one of its subtasks, in any
case. Folded sections and Queue groups open while you search, and each Queue
task shows its group as a label. The line under the field says how many tasks
were found. Esc, the magnifier again or closing the popup ends the search.

### Adding tasks

| Key in the input field | Adds to |
| --- | --- |
| Enter | Queue (or Today, see *Settings*) |
| Shift+Enter | The other list |

A new task goes to the top of its list, or of its group, below any urgent tasks.

A small toast floating over the bottom of the list says where the task went, for 5 seconds, with
**Undo**, and **Show** when the Queue is folded away.

### The task row

A row shows only the checkbox (Today), the text, the subtask progress and the
age label ("yesterday", "5 days"). Resting the pointer on it shows four buttons over the end of
the text, without moving anything:

| Button | Does |
| --- | --- |
| ⋮⋮ | Drag to reorder within the list. Urgent tasks stay on top, waiting ones at the bottom |
| ↑ / ↓ | Move to Today / to the Queue |
| ＋ | Add a subtask |
| ⋯ | Opens the same menu as a right-click |

Ticking plays a short animation (the box pops, the text is struck through) before
the task slides out to *Done today*. Rows slide in and out, folded lists ease
open, and the bar in the header fills as the day's tasks are done. All motion
follows Plasma's animation speed and stops when animations are turned off.
All icons are the widget's own and take the theme's text colour.

Double-click the text to edit it: Enter saves, Esc cancels.

### Right-click menu

| On | Items |
| --- | --- |
| A task | Move to Today / Queue, Move to top, Move to bottom, Edit, Copy text, Add subtask, Repeat every work day (or Stop repeating), Delete |
| A Daily task | Move to top, Move to bottom, Edit, Copy text, Add subtask, Delete |
| A subtask | Move up, Move down (within its task), Edit, Copy text, Make it a task (a normal task right below, same group), Delete |
| The Today heading | Copy all, Copy report |

*Copy text* puts the task on the clipboard, ready to paste into a chat or a
ticket: a task without subtasks as its plain text, one with subtasks as a
Markdown list. *Copy all* on the Today heading copies the whole Today list the
same way. The file's own tags are left out.

*Copy report* on the Today heading copies a daily report for a stand-up or a
chat, without check boxes or tags. Sections without tasks are left out:

```
Done Fri 23 Oct:
- Friday thing

Done today:
- Morning check

In review:
- API docs

Today:
- Fix **login** (urgent)
  - reproduce (done)
- Deploy (waiting)
```

"Done" is the last earlier day with finished tasks, so on a Monday it is the
Friday before.

*Delete* asks first, under the row: "Delete this task?" with **Delete** and
**Cancel**; it gives up after 6 seconds. Deleting a task also deletes its subtasks. Ticking a parent finishes all its
subtasks; ticking every subtask does not finish the parent.

### Project groups

The Queue can be split into groups, one per project. In the file a group is a
`### Name` heading under `## Queue`; tasks above the first heading have no group.

- Click a group heading to fold it; the widget remembers which are folded.
- ＋ on a heading puts the cursor in the input with the group shown as a chip:
  everything you add goes to that group until you press Esc or click ✕.
- ⋯ or a right-click on a heading: Add task here, Rename, Move group up/down,
  Remove group (its tasks stay, without a group).
- Right-click a task → **Move to group…** to pick a group, choose *No group*,
  or type a new group name.
- Dragging reorders within a group. A task moved to Today shows its group as a
  small label and returns to the same group when moved back.

### Reminders

Off by default. Turn on *Reminders: Remind me to check the list* in the
settings and write the times, e.g. `11:00, 15:00, 16:45`. At those times, on
the work days of the Daily tasks and only while something is left in Today or
In review, a notification says how many tasks are left and names the first
three. Clicking it opens the popup. *Test* in the settings shows one at once.

- A reminder up to 30 minutes late is still shown (after waking the computer),
  older ones are skipped.
- Each time shows once a day, also when Plasma restarts or you log in again
  within those 30 minutes.
- Plasma's Do Not Disturb holds them back like any other notification.
- They stay on screen until you close or click them (*Keep reminders on screen
  until closed*, on by default). Turned off, they go away after Plasma's usual
  time. Either way they stay in the notification history.

### In review

For work that has to be checked (QC, a review, a confirmation) before it
counts as done. Turn on *Ticking a task: Send it to In review first* in the
settings. Then:

1. Ticking a task in Today moves it to the **In review** section, below Today.
2. Ticking it again in In review moves it to *Done today*.
3. Right-click → **Back to Today** when it needs more work.

A task that needs no check skips the step: Shift+click its box, or
right-click → **Done, skip review**. Tasks in review count in the total of the
progress bar but not as done, and not in the panel badge or "x left" (the
header says e.g. "2 left · 1 in review"). They stay in In review on a new day,
so a Daily copy that is still being checked is not replaced. In the file they
are under `## In review`, right after Today. The section is only written while
it has tasks.

### Urgent tasks

Right-click a task → **Mark as urgent** for work that has to be done first:

- it gets a red *urgent* label and moves to the top of its list or group;
- *Pull next* takes an urgent Queue task before the others;
- a task can be urgent and waiting together: it then stays at the bottom with
  both labels.

Right-click → **Not urgent anymore** takes the mark away; finishing the task
does too. In the file it is the `urgent` tag:
`- [ ] fix login <!-- urgent -->`.

### Waiting tasks

Right-click a task → **Mark as waiting** for work that is on hold (waiting for a
server, a colleague, a decision). It stays in its list but steps back:

- dimmed, with a ⏸ *waiting* label, and moved below the tasks you can work on;
- skipped by *Pull next*;
- not counted in the panel badge, "x left" or the progress bar
  (the header says e.g. "3 left · 1 waiting").

Right-click → **Not waiting anymore** brings it back. In the file it is the
`waiting` tag: `- [ ] deploy widget <!-- waiting -->`.

### Daily tasks

Routine work goes in the **Daily** list, at the bottom of the popup (folded by
default). On every work day a copy of each Daily task is added to the top of
Today, marked with 🔁, and ticked like any other task.

- Right-click a task → **Repeat every work day** to make it daily; right-click a copy → **Stop repeating**.
- An unfinished copy from yesterday is replaced by today's, never doubled, and never marked "yesterday".
- Work days are Monday to Friday by default; change them in the settings.

A Daily task can hold **date variables**. They are filled in when the copy for
the day is made, in the task, its subtasks and its notes. The task in the
Daily list keeps the variable.

| Written in the Daily task | In today's copy (on 13 Oct 2026) |
| --- | --- |
| `{date}` | `2026-10-13` |
| `{date-1}`, `{date+7}` | `2026-10-12`, `2026-10-20` |
| `{date:dd/MM/yyyy}` | `13/10/2026` |
| `{date-1:yyyy-MM}` | `2026-10` |

The format takes `yyyy`, `yy`, `MM`, `M`, `dd` and `d`. For example a query
kept as a subtask: `SELECT … WHERE created_at LIKE '{date}%'`.

### A new day

Checked when the widget loads and once a minute:

1. The Today heading in the file gets today's date.
2. On a work day, fresh copies of the Daily tasks go to the top of Today.
3. Unfinished tasks stay in Today with their age: "yesterday", then "3 days" and so on. The label gets stronger from 3 days and stands out from 7 days, so a task that keeps slipping is easy to see. Hover it for the date it came to Today. With *carry-over* off they go back to the top of the Queue instead.
4. The Queue does not change.

## The todo.md file

By default the file is `Documents/todotask/todo.md`. If you already used the
widget before 0.2.0, your `Documents/todo.md` stays in use.

Plain Markdown, readable and editable in any editor:

```markdown
# To-do

## Daily
- [ ] Check the backup report at 09.00

## Today (2026-10-06)
- [ ] Check the backup report at 09.00 <!-- since:2026-10-06 daily -->
- [ ] Fix **checkout bug** on the payment page <!-- since:2026-10-05 -->
  - [x] Reproduce on staging
  - [ ] Fix coupon validation
- [ ] Review the sign-up form PR <!-- since:2026-10-06 -->

## Queue
- [ ] Update the API docs

## Done
### 2026-10-06
- [x] Set up SSL for the client domain
```

- Tasks are `- [ ]` / `- [x]` lines; subtasks are indented two spaces under their parent.
- The `since` comment records when a task entered Today and drives the age label ("yesterday", "5 days").
- Nothing is lost or moved away from its task: deeper indented lines, paragraphs and code blocks are kept as notes of the task or subtask above them, exactly where they were. Code blocks are never read as tasks.
- A bullet without a box (`- text`) counts as a task and is written back as `- [ ] text`.
- Any other `#`/`##` section is kept whole (it moves below Done) and never read as tasks.
- A task is one line: line breaks in pasted text become spaces.
- Edits made elsewhere (another editor, the widget in another panel, a sync tool) are picked up by themselves: within two seconds while the popup is open, within ten while it is closed. The ⟳ button in the footer reads the file at once.
- The widget never writes over such an edit. Before saving it checks that the file is still the one it read. If not, it keeps the file as it is, reads it again and says that your last change was not saved. While a task is being edited in the popup, reading the file again waits until you are done.

Finished days older than *Archive after* move to a monthly file next to it,
for example `todo-archive-2026-10.md`. A day is removed from `todo.md` only
after it has been written to the archive, so nothing is ever lost.

## Workspaces

A workspace is a task file with a name, for example *Work* and *Personal*.
Add them in the settings (*Add workspace*). With two or more, a chip at the
top right of the popup shows the active workspace: click it to switch. The right-click menu
of the widget has *Switch to …* as well.

- Each workspace has its own file, archive files and fold state.
- The panel badge counts the active workspace only.
- Removing a workspace from the settings never deletes its file.

## Settings

Right-click the widget → *Configure Todo Task…*. The settings are on three
pages: **General** (task file and workspaces, Enter, popup width), **Tasks**
(new day, In review, Daily work days, archive) and **Reminders**.

| Setting | Default | Notes |
| --- | --- | --- |
| Workspaces | one, in `Documents/todotask/todo.md` | Each row is a name and a path. The path is a Markdown file or a folder (the file is then `todo.md` in it); pick either with the two buttons, or type it (`~/` works). Empty is the default. Files and folders are created when needed. Archive files go next to the task file; the old file is left as it is. |
| Enter adds a task to | Queue | Shift+Enter always adds to the other list |
| Popup width (pixels) | 380 | 300 to 800 |
| New day: keep unfinished tasks in Today | on | Off sends them back to the Queue |
| Reminders: remind me to check the list | off, times 11:00, 15:00 | A notification at these times on work days while tasks are left |
| Reminders: keep reminders on screen until closed | on | Off: they go away after Plasma's usual time |
| Ticking a task: send it to In review first | off | A tick in Today moves the task to In review, a tick there finishes it |
| Daily tasks on | Mon–Fri | Work days the Daily tasks are added to Today |
| Archive finished tasks after (days) | 7 | 0 keeps everything in `todo.md` |

## How it works

- `store.js` parses and writes `todo.md`; `tasks.js` holds every operation.
- Writes go through a temp file and `mv`, so `todo.md` is never half written.
- The content travels to the shell as base64 in pieces, so task text can never
  be read as a command and the file size is not limited.
- Nothing runs in the background except the once-a-minute date check.

## FAQ

**Where is my task file, and where do finished tasks go?**
The popup footer shows the file in use (by default `Documents/todotask/todo.md`,
or `Documents/todo.md` if you had one before 0.2.0). *Open file* opens it.
Finished days older than *Archive after* move to monthly files next to it,
e.g. `todo-archive-2026-10.md`.

**Why are today's Daily tasks not in Today?**
They are added on the work days set in *Settings → Tasks → Daily tasks on*,
when the widget first sees the new day. A Daily task still in In review stays
there, and today's copy is added to Today next to it.

**How do I put today's date in a Daily task?**
Write `{date}` in the task, a subtask or a note in the Daily list, e.g.
`created_at LIKE '{date}%'`. See [Daily tasks](#daily-tasks) for `{date-1}`
and other formats.

**Why does a ticked task go to In review instead of Done?**
*Settings → Tasks → Ticking a task: Send it to In review first* is on. Tick it
again in In review, or finish it at once with Shift+click on the box or
right-click → *Done, skip review*.

**Why does no reminder show?**
Check that *Settings → Reminders* is on and that the line under the times
says *Reminders at …* with your times. Reminders show only on work days and
only while something is left in Today or In review. Do Not Disturb holds them
back. *Test* shows one at once, so you can see that notifications get through.

**Two workspaces show the same tasks.**
Their paths point at the same file. The settings say *Same file as …* under
such a row. Give each workspace its own file or folder.

**The widget is not in the panel after installing.**
Installing only registers it. Add it with *Add Widgets…* or in the system tray
entries.

**Changes do not show after updating.**
Restart Plasma: `kquitapp6 plasmashell && kstart plasmashell`.

**I edited the file in another editor. Can the widget overwrite that?**
No. The widget notices the change within a few seconds and reads the file
again. If you change something in the popup at the very moment the file
changed elsewhere, the other edit wins and the popup says that your change was
not saved, so you can make it again.

**The badge shows `!`.**
Hover it for the error. Check that the file shown in the popup footer is
writable, then use *Try again* in the popup.

## Development

    contents/ui/main.qml                  document, file access, models, undo, panel menu
    contents/ui/store.js                  todo.md parser/writer, shell commands
    contents/ui/tasks.js                  task operations
    contents/ui/CompactRepresentation.qml panel icon + badge
    contents/ui/FullRepresentation.qml    popup
    contents/ui/TaskDelegate.qml          one task row, its subtasks and right-click menus
    contents/ui/AboutView.qml             About page (name, version and links from metadata.json)
    contents/ui/Glyph.qml                 one of the widget's own icons, in the theme's colour
    contents/ui/IconButton.qml            small flat / accent / danger button
    contents/ui/TaskCheck.qml             animated check box
    contents/ui/ContextMenu.qml           right-click menu (MenuEntry.qml, MenuLine.qml)
    contents/ui/ProgressStrip.qml         today's progress bar in the header
    contents/ui/GroupHeading.qml          heading of a Queue group (fold, add, rename, move)
    contents/icons/tt-*.svg               the widget's icon set (16 px, one colour)
    contents/ui/configGeneral.qml         settings page
    contents/config/main.xml              settings schema
    contents/icons/todotask-symbolic.svg  panel icon (one colour, follows the theme)
    contents/icons/todotask-logo.svg      colour logo for the About page
    store-icon.svg                        colour logo for the store listing (not part of the package)
    ROADMAP.md                            released versions and what is planned
    tools/screenshots/                    screenshot script, scenario driver and demo data
    tools/e2e/                            end-to-end test: script, driver and start data
    docs/screenshots/                     screenshots for this README and the KDE Store
    docs/store/                           KDE Store listing text (listing.md) and logos

`store.js` and `tasks.js` have no QML dependencies, so they can be tested with plain Node.js.

### End-to-end test

    bash tools/e2e/run.sh

Runs the widget in a virtual KWin and works it with real mouse and key events:
adding, dragging, ticking and Undo. After each step the rows on screen and the
saved `todo.md` must both be right. It has its own home and settings, so your
tasks are not touched. Exits with 1 when a check fails. Needs plasmawindowed,
kwin_wayland and the QtTest QML module.

### Screenshots

    sh tools/screenshots/take.sh             # all five
    sh tools/screenshots/take.sh menu        # one scenario

The script starts a whole Plasma desktop (Breeze Light, 1440x900) inside a
virtual KWin, with its own Wayland display, D-Bus session, home, config and
data folders, and only KDE's own defaults. It puts Todo Task in the system
tray with the demo file `tools/screenshots/demo-todo.md`,
`ScreenshotDriver.qml` opens the popup in each scenario, and Spectacle captures
the virtual screen. Nothing appears on your screen, your own files, settings
and theme are not touched, and every process of the demo desktop is ended
afterwards. Needs plasmashell, kwin_wayland, Spectacle, Kate and Python.

Build a release file:

    zip -r todotask-<version>.plasmoid metadata.json contents

Before a release, raise `Version` in `metadata.json`.

## Contributing

Bug reports and pull requests are welcome at
<https://github.com/adweb-id/plasma-todotask/issues>. What is planned next is
in [ROADMAP.md](ROADMAP.md).

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).
