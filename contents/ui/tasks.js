.pragma library

// Every change the user can make, as plain functions on the document object
// from store.js. No file access and no QML types in here.

function otherList(name) {
    return name === "today" ? "queue" : "today";
}

function doneGroup(doc, date) {
    for (var i = 0; i < doc.done.length; i++) {
        if (doc.done[i].date === date) {
            return doc.done[i];
        }
    }
    var group = { date: date, items: [] };
    doc.done.unshift(group); // newest first
    return group;
}

function doneToday(doc, today) {
    for (var i = 0; i < doc.done.length; i++) {
        if (doc.done[i].date === today) {
            return doc.done[i].items;
        }
    }
    return [];
}

// 0 = Sunday ... 6 = Saturday, like Date.getDay()
function weekday(date) {
    return new Date(Date.parse(date + "T00:00:00Z")).getUTCDay();
}

// Fills in the date variables of a Daily template, for the day of the copy:
//   {date}             2026-10-13
//   {date-1} {date+7}  that many days earlier or later
//   {date:dd/MM/yyyy}  another format: yyyy yy MM M dd d, anything else as typed
//   {date-1:yyyy-MM}   both
// Anything else in braces is left alone.
function fillDates(text, today) {
    return String(text).replace(/\{date([+-]\d{1,4})?(?::([^{}]+))?\}/g, function (all, shift, format) {
        var day = new Date(Date.parse(today + "T00:00:00Z") + Number(shift || 0) * 86400000);
        if (isNaN(day.getTime())) {
            return all;
        }
        var y = String(day.getUTCFullYear());
        var m = day.getUTCMonth() + 1;
        var d = day.getUTCDate();
        var parts = { yyyy: y, yy: y.slice(-2), MM: (m < 10 ? "0" : "") + m, M: String(m), dd: (d < 10 ? "0" : "") + d, d: String(d) };
        return (format || "yyyy-MM-dd").replace(/yyyy|yy|MM|M|dd|d/g, function (token) { return parts[token]; });
    });
}

// A fresh Today copy of a Daily template task, its date variables filled in
function dailyCopy(template, today) {
    function fill(lines) {
        return (lines || []).map(function (line) { return fillDates(line, today); });
    }
    return {
        text: fillDates(template.text, today),
        done: false,
        since: today,
        daily: true,
        notes: fill(template.notes),
        subs: template.subs.map(function (s) { return { text: fillDates(s.text, today), done: false, notes: fill(s.notes) }; })
    };
}

// Run when the file is loaded and once a minute. Returns true if it changed anything.
//  - a task ticked by hand in the file moves to the archive
//  - on a new day the Today heading gets the new date. Unfinished tasks stay
//    (or go back to the top of the queue when carry-over is off)
//  - on a new work day (dailyDays, getDay() numbers) yesterday's unfinished
//    daily copies are replaced by fresh ones at the top of Today
function normalize(doc, today, carryOver, dailyDays) {
    var changed = false;

    var open = [];
    for (var i = 0; i < doc.today.length; i++) {
        var task = doc.today[i];
        if (task.done) {
            doneGroup(doc, doc.todayDate).items.push(task);
            changed = true;
        } else {
            if (!task.since) {
                task.since = doc.todayDate;
                changed = true;
            }
            open.push(task);
        }
    }
    doc.today = open;

    // In review stays as it is on a new day. One ticked in the file is done
    doc.review = doc.review.filter(function (t) {
        if (t.done) {
            doneGroup(doc, doc.todayDate).items.push(t);
            changed = true;
            return false;
        }
        return true;
    });

    if (doc.todayDate !== today) {
        doc.today = doc.today.filter(function (t) { return !t.daily; });
        if (!carryOver) {
            doc.today.forEach(function (t) { t.since = ""; });
            doc.queue = doc.today.concat(doc.queue);
            doc.today = [];
        }
        if ((dailyDays || []).indexOf(weekday(today)) !== -1) {
            doc.today = doc.daily.map(function (t) { return dailyCopy(t, today); }).concat(doc.today);
        }
        doc.todayDate = today;
        changed = true;
    }
    return changed;
}

// A task line holds one line of text: pasted line breaks become spaces,
// otherwise the rest would land in the file as lines under the task.
function oneLine(text) {
    return String(text || "").replace(/\s*[\r\n]+\s*/g, " ").trim();
}

// A new task goes to the top of its list, or of its group. tidy() keeps the
// urgent ones above it
function add(doc, listName, text, today, group) {
    text = oneLine(text);
    if (!text) {
        return false;
    }
    doc[listName].unshift({ text: text, done: false, since: listName === "today" ? today : "",
                            group: group || "", notes: [], subs: [] });
    return true;
}

// ---- Queue groups ("### SRSX" in the file) ------------------------------

// Keeps the Queue in file order: tasks without a group first, then group by
// group, each keeping its own order, urgent tasks at the start of their group
// and waiting tasks at the end (the same in Today). Every change runs it, so the list views
// can rely on the tasks of one group being next to each other.
function tidy(doc) {
    var buckets = { "": [] };
    doc.groups.forEach(function (name) { buckets[name] = []; });
    doc.queue.forEach(function (t) {
        var name = t.group || "";
        if (!buckets[name]) {
            doc.groups.push(name);
            buckets[name] = [];
        }
        buckets[name].push(t);
    });
    var ordered = activeFirst(buckets[""]);
    doc.groups.forEach(function (name) { ordered = ordered.concat(activeFirst(buckets[name])); });
    doc.queue = ordered;
    doc.today = activeFirst(doc.today);
}

// Moves a task to another group ("" = none), at the end of that group
function setGroup(doc, listName, index, group) {
    var task = doc[listName][index];
    if (!task) {
        return;
    }
    group = oneLine(group);
    if (group && doc.groups.indexOf(group) === -1) {
        doc.groups.push(group);
        doc.groupHead[group] = [];
    }
    task.group = group;
    if (listName === "queue") {
        doc.queue.splice(index, 1);
        doc.queue.push(task);
    }
}

function eachTask(doc, fn) {
    doc.today.forEach(fn);
    doc.review.forEach(fn);
    doc.queue.forEach(fn);
    doc.done.forEach(function (g) { g.items.forEach(fn); });
}

// Renaming onto an existing group merges the two
function renameGroup(doc, from, to) {
    to = oneLine(to);
    var at = doc.groups.indexOf(from);
    if (!to || at === -1 || to === from) {
        return;
    }
    if (doc.groups.indexOf(to) === -1) {
        doc.groups[at] = to;
        doc.groupHead[to] = doc.groupHead[from] || [];
    } else {
        doc.groups.splice(at, 1);
        doc.groupHead[to] = (doc.groupHead[to] || []).concat(doc.groupHead[from] || []);
    }
    delete doc.groupHead[from];
    eachTask(doc, function (t) {
        if (t.group === from) {
            t.group = to;
        }
    });
}

// The group goes. Its tasks stay, without a group
function removeGroup(doc, name) {
    var at = doc.groups.indexOf(name);
    if (at === -1) {
        return;
    }
    doc.groups.splice(at, 1);
    var head = doc.groupHead[name] || [];
    delete doc.groupHead[name];
    doc.extra.queue = doc.extra.queue.concat(head);
    eachTask(doc, function (t) {
        if (t.group === name) {
            t.group = "";
        }
    });
}

function moveGroup(doc, name, delta) {
    var at = doc.groups.indexOf(name);
    var to = at + delta;
    if (at === -1 || to < 0 || to >= doc.groups.length) {
        return;
    }
    doc.groups.splice(at, 1);
    doc.groups.splice(to, 0, name);
}

// Task counts per group of the Queue: { "SRSX": 4 }
function groupCounts(doc) {
    var counts = {};
    doc.queue.forEach(function (t) {
        if (t.group) {
            counts[t.group] = (counts[t.group] || 0) + 1;
        }
    });
    return counts;
}

function finish(doc, task, today) {
    task.done = true;
    task.waiting = false;
    task.urgent = false;
    task.subs.forEach(function (s) { s.done = true; });
    doneGroup(doc, today).items.unshift(task);
}

function complete(doc, index, today) {
    var task = doc.today.splice(index, 1)[0];
    if (task) {
        finish(doc, task, today);
    }
}

// ---- in review: finished in Today, waiting for a check --------------------

// Today -> end of In review. Waiting and urgent no longer apply.
function toReview(doc, index) {
    var task = doc.today.splice(index, 1)[0];
    if (task) {
        task.waiting = false;
        task.urgent = false;
        doc.review.push(task);
    }
}

// In review -> Done
function completeReview(doc, index, today) {
    var task = doc.review.splice(index, 1)[0];
    if (task) {
        finish(doc, task, today);
    }
}

// In review -> top of Today, to be worked on again
function backToToday(doc, index) {
    var task = doc.review.splice(index, 1)[0];
    if (task) {
        doc.today.unshift(task);
    }
}

function uncomplete(doc, index, today) {
    var task = doneToday(doc, today).splice(index, 1)[0];
    if (!task) {
        return;
    }
    task.done = false;
    task.since = today;
    doc.today.push(task);
}

// Queue -> end of Today, Today -> top of Queue
function move(doc, listName, index, today) {
    var task = doc[listName].splice(index, 1)[0];
    if (!task) {
        return;
    }
    if (listName === "queue") {
        task.since = today;
        doc.today.push(task);
    } else {
        task.since = "";
        task.daily = false;
        doc.queue.unshift(task);
    }
}

// Repeat a Today or Queue task every work day. It becomes today's copy
// (a Queue task moves to the end of Today), and the template goes to Daily.
function makeDaily(doc, listName, index, today) {
    var task = doc[listName][index];
    if (!task || task.daily) {
        return;
    }
    doc.daily.push({
        text: task.text,
        done: false,
        since: "",
        daily: false,
        notes: (task.notes || []).slice(),
        subs: task.subs.map(function (s) { return { text: s.text, done: false, notes: (s.notes || []).slice() }; })
    });
    if (listName === "queue") {
        doc.queue.splice(index, 1);
        task.since = today;
        doc.today.push(task);
    }
    task.daily = true;
}

// A Today copy stops repeating: it stays as a normal task and its template goes.
function stopDaily(doc, index) {
    var task = doc.today[index];
    if (!task || !task.daily) {
        return;
    }
    task.daily = false;
    for (var i = 0; i < doc.daily.length; i++) {
        if (doc.daily[i].text === task.text) {
            doc.daily.splice(i, 1);
            return;
        }
    }
}

// Within one list, to the first or last place
function moveToEdge(doc, listName, index, toTop) {
    var task = doc[listName].splice(index, 1)[0];
    if (!task) {
        return;
    }
    if (toTop) {
        doc[listName].unshift(task);
    } else {
        doc[listName].push(task);
    }
}

// The first urgent Queue task, or else the first one that is not waiting
function pullNext(doc, today) {
    var pick = -1;
    for (var i = 0; i < doc.queue.length; i++) {
        var task = doc.queue[i];
        if (task.waiting) {
            continue;
        }
        if (task.urgent) {
            pick = i;
            break;
        }
        if (pick === -1) {
            pick = i;
        }
    }
    if (pick !== -1) {
        move(doc, "queue", pick, today);
    }
}

// ---- waiting (on hold) ---------------------------------------------------

function setWaiting(doc, listName, index, on) {
    var task = doc[listName][index];
    if (task) {
        task.waiting = !!on;
    }
}

// ---- urgent --------------------------------------------------------------

function setUrgent(doc, listName, index, on) {
    var task = doc[listName][index];
    if (task) {
        task.urgent = !!on;
    }
}

// Urgent tasks first, then the others that can be worked on, waiting ones
// last (urgent or not), each keeping its order
function activeFirst(list) {
    return list.filter(function (t) { return !t.waiting && t.urgent; })
               .concat(list.filter(function (t) { return !t.waiting && !t.urgent; }))
               .concat(list.filter(function (t) { return t.waiting; }));
}

// Where a dragged row may go: `to`, or the nearest row on the way there that
// tidy() leaves in place. A row stays among its own kind (urgent, normal,
// waiting) in Today and the Queue, and in its group in the Queue. In Today the
// group is only a label. rowAt(i) gives the row at a place in the list.
function dragTarget(listName, rowAt, from, to) {
    if (listName !== "today" && listName !== "queue") {
        return to;
    }
    function block(i) {
        var t = rowAt(i);
        return (t.waiting ? "waiting" : t.urgent ? "urgent" : "normal")
            + (listName === "queue" ? ":" + (t.group || "") : "");
    }
    var own = block(from);
    while (to !== from && block(to) !== own) {
        to += to < from ? 1 : -1;
    }
    return to;
}

function activeCount(list) {
    return list.filter(function (t) { return !t.waiting; }).length;
}

function remove(doc, listName, index) {
    doc[listName].splice(index, 1);
}

function edit(doc, listName, index, text) {
    text = oneLine(text);
    if (text && doc[listName][index]) {
        doc[listName][index].text = text;
    }
}

function addSub(doc, listName, index, text) {
    text = oneLine(text);
    if (text && doc[listName][index]) {
        doc[listName][index].subs.push({ text: text, done: false });
    }
}

function toggleSub(doc, listName, index, subIndex) {
    var sub = doc[listName][index] && doc[listName][index].subs[subIndex];
    if (sub) {
        sub.done = !sub.done;
    }
}

function editSub(doc, listName, index, subIndex, text) {
    text = oneLine(text);
    var sub = doc[listName][index] && doc[listName][index].subs[subIndex];
    if (text && sub) {
        sub.text = text;
    }
}

function removeSub(doc, listName, index, subIndex) {
    if (doc[listName][index]) {
        doc[listName][index].subs.splice(subIndex, 1);
    }
}

// A subtask becomes a task of its own, right below its parent, in the
// parent's list and group. Its notes go with it.
function promoteSub(doc, listName, index, subIndex, today) {
    var parent = doc[listName][index];
    var sub = parent && parent.subs[subIndex];
    if (!sub) {
        return;
    }
    parent.subs.splice(subIndex, 1);
    doc[listName].splice(index + 1, 0, {
        text: sub.text,
        done: false,
        since: listName === "today" ? today : "",
        daily: false,
        waiting: false,
        group: parent.group || "",
        notes: (sub.notes || []).slice(),
        subs: []
    });
}

// Moves a subtask up (delta -1) or down (+1) within its parent
function moveSub(doc, listName, index, subIndex, delta) {
    var parent = doc[listName][index];
    var to = subIndex + delta;
    if (!parent || subIndex < 0 || subIndex >= parent.subs.length || to < 0 || to >= parent.subs.length) {
        return;
    }
    var sub = parent.subs.splice(subIndex, 1)[0];
    parent.subs.splice(to, 0, sub);
}

function subDone(task) {
    return task.subs.filter(function (s) { return s.done; }).length;
}

// Puts `mark` ("**" or "*") around text[start, end), or takes it away when the
// selection already has it (inside or just outside the selection). Spaces at
// the ends stay outside the marks, as "** word**" would not be formatted.
// Without a selection an empty pair is put at the cursor (or taken away). Gives the new text
// and the selection (the words, without their marks).
function toggleMark(text, start, end, mark) {
    text = String(text);
    var n = mark.length;
    // A run of k asterisks: bold needs two of them, italic one that is left over
    function has(k) {
        return n === 2 ? k >= 2 : k === 1 || k === 3;
    }
    while (start < end && /\s/.test(text.charAt(start))) {
        start++;
    }
    while (end > start && /\s/.test(text.charAt(end - 1))) {
        end--;
    }
    var before = /\**$/.exec(text.slice(0, start))[0].length;
    var after = /^\**/.exec(text.slice(end))[0].length;
    if (start === end) {
        if (has(Math.min(before, after))) {
            // The cursor is in an empty pair: take it away again
            return { text: text.slice(0, start - n) + text.slice(end + n), start: start - n, end: start - n };
        }
        return { text: text.slice(0, start) + mark + mark + text.slice(start), start: start + n, end: start + n };
    }
    var sel = text.slice(start, end);
    var lead = /^\**/.exec(sel)[0].length;
    var trail = /\**$/.exec(sel)[0].length;
    if (lead < sel.length && has(Math.min(lead, trail))) {
        var inner = sel.slice(n, sel.length - n);
        return { text: text.slice(0, start) + inner + text.slice(end), start: start, end: start + inner.length };
    }
    if (has(Math.min(before, after))) {
        return { text: text.slice(0, start - n) + sel + text.slice(end + n), start: start - n, end: end - n };
    }
    return { text: text.slice(0, start) + mark + sel + mark + text.slice(end), start: start + n, end: end + n };
}

// **bold** and *italic* only. Everything else, HTML included, shows as typed.
function styled(text) {
    var safe = String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    return safe
        .replace(/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*/g, "<b>$1</b>")
        .replace(/\*([^*\s](?:[^*]*[^*\s])?)\*/g, "<i>$1</i>");
}

// "2026-10-06" minus 7 days -> "2026-09-29"
// Whole days from `since` to `today` (both "yyyy-MM-dd"), 0 when unknown
function daysBetween(since, today) {
    var days = Math.round((Date.parse(today + "T00:00:00Z") - Date.parse(since + "T00:00:00Z")) / 86400000);
    return isNaN(days) ? 0 : days;
}

function daysBefore(date, days) {
    var time = Date.parse(date + "T00:00:00Z") - days * 86400000;
    return new Date(time).toISOString().slice(0, 10);
}

// Finished days older than `days`, oldest first, grouped by month:
// [{ month: "2026-09", groups: [{ date, items }] }]
function oldDone(doc, today, days) {
    if (days <= 0) {
        return [];
    }
    var cutoff = daysBefore(today, days);
    var old = doc.done.filter(function (g) { return g.date < cutoff && g.items.length > 0; });
    old.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var months = [];
    old.forEach(function (g) {
        var month = g.date.slice(0, 7);
        var last = months[months.length - 1];
        if (!last || last.month !== month) {
            last = { month: month, groups: [] };
            months.push(last);
        }
        last.groups.push(g);
    });
    return months;
}

// Remove archived days from the document, by date.
function dropDone(doc, dates) {
    doc.done = doc.done.filter(function (g) { return dates.indexOf(g.date) === -1; });
}

// ---- reminders --------------------------------------------------------------

// "11:00, 9.30 25:00 3pm" -> { times: ["09:30", "11:00"], unknown: ["25:00", "3pm"] }:
// valid times sorted and once each, and the parts that are not a time
function timeParts(text) {
    var times = [];
    var unknown = [];
    String(text || "").split(/[\s,;]+/).forEach(function (part) {
        if (part === "") {
            return;
        }
        var m = /^(\d{1,2})[:.](\d{2})$/.exec(part);
        if (m && Number(m[1]) < 24 && Number(m[2]) < 60) {
            var time = (m[1].length === 1 ? "0" : "") + m[1] + ":" + m[2];
            if (times.indexOf(time) === -1) {
                times.push(time);
            }
        } else if (unknown.indexOf(part) === -1) {
            unknown.push(part);
        }
    });
    return { times: times.sort(), unknown: unknown };
}

function parseTimes(text) {
    return timeParts(text).times;
}

// The reminder time to show now ("HH:mm"), or "" for none: the latest one that
// has passed, not shown yet today, at most `late` minutes ago (a computer that
// was asleep at that time does not get a pile of old reminders on waking)
function dueReminder(times, now, shown, late) {
    function minutes(t) {
        return Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    }
    var due = "";
    times.forEach(function (t) {
        var ago = minutes(now) - minutes(t);
        if (ago >= 0 && ago <= late && shown.indexOf(t) === -1) {
            due = t;
        }
    });
    return due;
}

// The notification text: what is left, then the first few tasks
function reminderText(doc, max) {
    var open = doc.today.filter(function (t) { return !t.waiting; });
    var lines = [];
    open.slice(0, max).forEach(function (t) {
        lines.push("• " + t.text.replace(/\*+/g, ""));
    });
    if (open.length > max) {
        lines.push("…");
    }
    return lines.join("\n");
}

// ---- search -----------------------------------------------------------------

// Every word of `query` is in the task text or in one of its subtasks
// (any case, ** and * left out)
function matchesSearch(task, query) {
    var words = String(query || "").toLowerCase().split(/\s+/).filter(function (w) { return w !== ""; });
    if (words.length === 0) {
        return true;
    }
    var hay = [task.text].concat((task.subs || []).map(function (s) { return s.text; }))
        .join("\n").toLowerCase().replace(/\*+/g, "");
    return words.every(function (w) { return hay.indexOf(w) !== -1; });
}

// How many tasks in Today, In review, the Queue and the Daily list match
function searchHits(doc, query) {
    var hits = 0;
    ["today", "review", "queue", "daily"].forEach(function (name) {
        (doc[name] || []).forEach(function (t) {
            if (matchesSearch(t, query)) {
                hits++;
            }
        });
    });
    return hits;
}
