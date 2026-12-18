import QtQuick
import QtTest
import org.kde.plasma.plasmoid

// Added by run.sh to main.qml of the copy under test: real mouse and key events
// on the running widget. Results go to stderr as "E2E ..." lines.
Item {
    id: d
    required property var widget
    property int failed: 0
    property int passed: 0
    TestCase { id: t; when: false; name: "e2e" }

    function kids(item) { return item && item.data !== undefined ? item.data : []; }
    function walk(item, visit) { if (!item) return; visit(item); const l = kids(item); for (let i = 0; i < l.length; i++) walk(l[i], visit); }
    function findIn(root, test) { let f = null; walk(root, it => { if (!f && test(it)) f = it; }); return f; }
    function find(test) { return findIn(widget.fullRepresentationItem, test); }
    function shown(it) { return it.visible === true && it.width > 0 && it.height > 0; }
    // What is drawn: the rows of a list from top to bottom
    function rows(list) {
        const seen = [], out = [];
        const any = lv(list);
        for (let i = 0; any && i < any.count; i++) { const r = any.itemAtIndex(i); if (r) out.push(r); }
        out.sort((a, b) => a.y - b.y);
        return out;
    }
    function lv(list) { return find(it => it.listName === list && it.itemAtIndex !== undefined); }
    function drawn(list) { return rows(list).map(r => r.taskText).join(", "); }
    // What is saved: the file itself
    function saved(section) {
        const x = new XMLHttpRequest(); x.open("GET", "file://@FILE@", false); x.send();
        let on = false; const out = [];
        x.responseText.split("\n").forEach(l => {
            if (l.startsWith("## ")) on = l.startsWith("## " + section);
            else { const m = /^- \[.\] (.*?)( <!--.*)?$/.exec(l); if (on && m) out.push(m[1]); }
        });
        return out.join(", ");
    }
    function ok(name, cond, info) { cond ? passed++ : failed++; console.warn("E2E " + (cond ? "PASS " : "FAIL ") + name + (cond ? "" : "  -> " + info)); }
    function order(name, list, section, want) {
        t.wait(1200);
        const a = drawn(list), b = saved(section);
        ok(name, a === want && b === want, "want [" + want + "] drawn [" + a + "] saved [" + b + "]");
    }
    function input() { return find(it => /^Add (a task ·|to )/.test(String(it.placeholderText || ""))); }
    function type(text, mods) {
        const f = input(); t.mouseClick(f, f.width / 2, f.height / 2); t.wait(100);
        for (const c of text) t.keyClick(c);
        t.keyClick(Qt.Key_Return, mods || Qt.NoModifier);
    }
    // Drags a row by its grip to a height in its list, returns the order just before the drop
    function drag(list, text, toY) {
        const l = lv(list), r = rows(list).find(x => x.taskText === text);
        t.mouseMove(r, r.width / 2, r.height - 8); t.wait(400);
        const grip = findIn(r, it => it.preventStealing === true && it.cursorShape !== undefined);
        const p = grip.mapToItem(l, grip.width / 2, grip.height / 2);
        t.mousePress(l, p.x, p.y); t.wait(50);
        for (let i = 1; i <= 12; i++) { t.mouseMove(l, p.x, p.y + (toY - p.y) * i / 12, -1, Qt.LeftButton); t.wait(50); }
        t.wait(500);
        const held = drawn(list);
        t.mouseRelease(l, p.x, toY);
        return held;
    }
    function run() {
        const win = widget.fullRepresentationItem.Window.window;
        win.width = 500; win.height = 1000; t.wait(1000);
        order("start: file is loaded", "today", "Today", "T urgent, T one, T two, T three, T waiting");

        type("New queue");
        order("Enter: new task at the top of the Queue", "queue", "Queue", "New queue, Q one, Q two, A one, A two, A three, B one, B two");
        type("New today", Qt.ShiftModifier);
        order("Shift+Enter: new task at the top of Today, below urgent", "today", "Today", "T urgent, New today, T one, T two, T three, T waiting");
        const head = find(it => it.section === "Beta" && it.startRename !== undefined);
        t.mouseMove(head, head.width / 2, head.height / 2); t.wait(400);
        const plus = findIn(head, it => it.iconName === "plus");
        t.mouseClick(plus, plus.width / 2, plus.height / 2); t.wait(300);
        type("New beta");
        order("+ on a group: new task at the top of that group", "queue", "Queue", "New queue, Q one, Q two, A one, A two, A three, New beta, B one, B two");
        t.keyClick(Qt.Key_Escape); t.wait(200);
        ok("Esc stops adding to the group", widget.addGroup === "", widget.addGroup);

        const a = "T urgent, T three, New today, T one, T two, T waiting";
        let held = drag("today", "T three", 3);
        ok("drag to the very top: stops below urgent while held", held === a, held);
        order("drag to the very top: stays there when dropped", "today", "Today", a);
        held = drag("today", "T three", -60);
        ok("drag far above the list: still below urgent", held === a, held);
        order("drag far above the list: unchanged when dropped", "today", "Today", a);
        held = drag("today", "T urgent", lv("today").height - 5);
        ok("drag urgent down: stays on top while held", held === a, held);
        order("drag urgent down: unchanged when dropped", "today", "Today", a);
        const b = "T urgent, New today, T one, T two, T three, T waiting";
        held = drag("today", "T three", lv("today").height - 3);
        ok("drag to the bottom: stops above waiting while held", held === b, held);
        order("drag to the bottom: stays there when dropped", "today", "Today", b);

        const q = "New queue, Q one, Q two, A three, A one, A two, New beta, B one, B two";
        held = drag("queue", "A three", 5);
        ok("Queue drag past its group: stops at the group's top", held === q, held);
        order("Queue drag past its group: stays there when dropped", "queue", "Queue", q);

        // The rest of the daily flow still works
        let r = rows("today").find(x => x.taskText === "T one");
        const box = findIn(r, it => it.on !== undefined && it.clicked !== undefined && shown(it));
        t.mouseClick(box, box.width / 2, box.height / 2); t.wait(1000);
        order("tick: task leaves Today", "today", "Today", "T urgent, New today, T two, T three, T waiting");
        ok("tick: task is saved under Done", saved("Done") === "T one", saved("Done"));
        type("Oops", Qt.ShiftModifier); t.wait(800);
        const undo = find(it => it.text === "Undo" && it.clicked !== undefined && shown(it));
        if (undo) t.mouseClick(undo, undo.width / 2, undo.height / 2);
        order("Undo takes a new task back", "today", "Today", "T urgent, New today, T two, T three, T waiting");
        console.warn("E2E DONE passed=" + passed + " failed=" + failed);
    }
    Timer { interval: 4000; running: true; onTriggered: { try { d.run(); } catch (e) { console.warn("E2E FAIL exception " + e + " " + e.stack); console.warn("E2E DONE passed=" + d.passed + " failed=" + (d.failed + 1)); } } }
}
