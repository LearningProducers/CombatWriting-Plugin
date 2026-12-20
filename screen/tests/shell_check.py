# SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
# shell_check.py: the shell, headless, through Textual's run_test and Pilot, on a run built
# by the real plugin scripts. Pins: no command palette, no Textual Header or Footer; the title
# strip carries the run id and the motto as written; the tab strip carries the five tabs and
# the key hints; the freshness line says what it watches; the credit line is nowhere; the
# dialogue shows the round, the seat, its rating and its verdict line from the state; there is
# no Launch block (issue 175); a new answer landing on disk and checked shows in the dialogue
# within a few sweeps; Enter opens a read as plain text; a round the
# host announced shows as forming; a tab not yet built says so; a run folder that disappears
# turns the freshness line stale with the time; a wrong plugin root is said on screen; a
# newer run appearing is followed; --light takes the light palette; a tick after the screen
# stack is empty returns instead of reading self.screen (issue 64); a tick on a screen that
# is still mounted with its widgets already removed returns too (issue 191); the screen
# started on a run with no rounds (new-run.js --stage strategy) shows the "No rounds yet" line
# once and survives two draws in a row with no rounds (issue 192); the package's own
# __version__, the string --version prints, equals the version in pyproject.toml (issue 149).
#
# Run from screen/:   uv run python tests/shell_check.py        Exit 0 on pass, 1 on failure.

from __future__ import annotations

import asyncio
import shutil
import sys
import tempfile
import time
import tomllib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _run import PLUGIN_ROOT, answer, finish, make_run, node, seat_more  # noqa: E402

from cw_screen import MOTTO, __version__  # noqa: E402
from cw_screen.app import CwScreen  # noqa: E402
from cw_screen.widgets import Entry  # noqa: E402

CREDIT = "Combat Writing — Learning Producers Inc., " + "Israel Hernandez, founder"
failures: list[str] = []
passes = 0


def check(cond, msg):
    global passes
    if cond:
        passes += 1
    else:
        failures.append(msg)


async def wait_for(app, pilot, pred, seconds=6.0):
    t0 = time.time()
    while time.time() - t0 < seconds:
        await pilot.pause(0.2)
        if pred(app.screen_text()):
            return time.time() - t0
    return None


async def main():
    proj, run = make_run("shell")
    app = CwScreen(project=proj, plugin_root=PLUGIN_ROOT, interval=0.2)
    async with app.run_test(size=(110, 44)) as pilot:
        took = await wait_for(app, pilot, lambda t: "8/10" in t)
        text = app.screen_text()
        check(took is not None, "shell: the first state never rendered; screen reads:\n" + text)
        check(app.ENABLE_COMMAND_PALETTE is False, "shell: the command palette is on")
        check(len(app.screen.query("Header")) == 0 and len(app.screen.query("Footer")) == 0, "shell: a Textual Header or Footer is on the screen")
        check(app.theme == "cw-dark", "shell: dark should be the default theme, got " + app.theme)
        check(run.name in text and MOTTO in text, "shell: the title strip lacks the run id or the motto")
        for tab in ("1 Briefing", "2 Strategy", "3 Sparring", "4 Battle", "5 Champion"):
            check(tab in text, "shell: tab missing: " + tab)
        check("Enter open · [ ] runs · q quit" in text, "shell: the key hints are missing")
        check(("watching " + run.name) in text and "last change" in text and "swept" in text, "shell: the freshness line is wrong: " + text.splitlines()[-1])
        check(CREDIT not in text, "shell: the credit line is on the screen")
        check("Round 01-sparring" in text and "a rating asked" in text and "1 of 2 seats answered" in text, "shell: the round line is wrong")
        check("seat-1 · Test Model (Anthropic), seat-1" in text and "8/10" in text and "The ask lands in the first line." in text, "shell: seat-1's entry is wrong")
        check("seat-2 · Test Model (Anthropic), seat-2" in text and "No answer this round. Nothing stands in for it." in text, "shell: seat-2 should be missing")
        check("LAUNCH" not in text, "shell: no Launch block (issue 175)")
        check("seat-1 · Test Model (Anthropic), seat-1 · the fresh reader" in text and "seated · served by test-fixture" in text, "shell: the available block is wrong")
        check("Mission  not set" in text and "Objective  not set" in text, "shell: mission and objective should read not set")
        check(("RAT" + "ING: 8/10") not in text, "shell: a closed read should not show its first line")

        # The dialogue is never clipped (measured 2026-10-22 on a real run: Vertical's default
        # height, 1fr with overflow hidden, showed two of ten turns). From the real state, one
        # round put to six seats: every turn is laid out, the list is as tall as its turns, a
        # seat's note shows only when it is not the round's own prompt.
        import copy
        from textual.containers import Vertical
        wide = copy.deepcopy(app.state)
        r0 = wide["rounds"][0]
        r0["put_to"] = [f"seat-{i}" for i in range(1, 7)]
        r0["cells"]["seat-1"]["note"] = r0["task"]["text"]
        r0["cells"]["seat-2"]["note"] = "Seat two, say more."
        app.screen.apply(wide, None)
        await pilot.pause(0.3)
        text = app.screen_text()
        dialogue = app.screen.query_one("#dialogue", Vertical)
        check(len(app.screen.query(Entry)) == 6 and "seat-6" in text, "shell: every seat the round was put to should have an entry")
        def tall(box):
            return sum(c.outer_size.height + c.styles.margin.height for c in box.children)
        check(dialogue.size.height == tall(dialogue) and dialogue.size.height > 14, f"shell: the dialogue is clipped: {dialogue.size.height} rows for {tall(dialogue)} rows of turns")
        available = app.screen.query_one("#available", Vertical)
        check(available.size.height == tall(available), "shell: the available block is clipped")
        check(text.count("your note: “Seat two, say more.”") == 1 and ("your note: “" + r0["task"]["text"]) not in text, "shell: a seat line shows as the seat's note; the round's own prompt does not:\n" + text)
        app.screen.apply(app.state, None)
        await pilot.pause(0.3)

        # A new answer lands on disk and is checked: the entry follows within a few sweeps.
        answer(run, proj, "01-sparring", "seat-2", "RAT" + "ING: 4/10\nNot ready. The close pleads.\n")
        took = await wait_for(app, pilot, lambda t: "4/10" in t and "Not ready. The close pleads." in t)
        text = app.screen_text()
        check(took is not None and took < 5, "shell: the new answer was not seen within 5 s")
        check("seat-2 · Test Model (Anthropic), seat-2" in text and "4/10" in text and "Not ready. The close pleads." in text and "2 of 2 seats answered" in text and "LAUNCH" not in text, "shell: after seat-2's 4/10 the dialogue should carry it and no block should sit under it:\n" + text)

        # Enter opens the read as plain text.
        first = app.screen.query(Entry).first()
        first.focus()
        await pilot.pause(0.1)
        await pilot.press("enter")
        await pilot.pause(0.2)
        text = app.screen_text()
        check(("RAT" + "ING: 8/10") in text, "shell: Enter should open the full read")
        await pilot.press("enter")
        await pilot.pause(0.2)
        check(("RAT" + "ING: 8/10") not in app.screen_text(), "shell: Enter again should close the read")

        # The host announces a round: it shows as forming until its folder holds answers.
        node("announce.js", ["--run", str(run), "--round", "02-battle", "--kind", "N", "--to", "seat-1,seat-2", "--rerate"], proj)
        took = await wait_for(app, pilot, lambda t: "forming" in t)
        check(took is not None and "Round 02 forming: N to 2 seats" in app.screen_text(), "shell: the forming line did not show")

        # A tab not yet built says so; 1 returns.
        await pilot.press("3")
        await pilot.pause(0.3)
        text = app.screen_text()
        check("Sparring: this screen is built in Part 47" in text and run.name in text and "watching" in text, "shell: tab 3 should say it is not built yet, with the chrome")
        await pilot.press("1")
        await pilot.pause(0.3)
        check("seated · served by test-fixture" in app.screen_text(), "shell: tab 1 should return to the briefing (the available block is its last region)")

        # A newer run appears: the screen follows it.
        (proj / "draft2.md").write_text("Second draft, new run.\n")
        r = node("new-run.js", ["--readers", "1", "--draft", "draft2.md", "--name", "zz-newer", "--stage", "battle", "--model", "Test Model"], proj)
        newer = Path(r.stdout.strip())
        # The header names the run before the body is drawn: the wait holds both, never the header alone.
        took = await wait_for(app, pilot, lambda t: newer.name in t and "No rounds yet" in t)
        check(took is not None, "shell: a newer run should be followed: " + app.screen_text().splitlines()[0])
        # [ goes back to the earlier run and pins it.
        await pilot.press("bracketleft")
        took = await wait_for(app, pilot, lambda t: run.name in t.splitlines()[0])
        check(took is not None, "shell: [ should move to the earlier run")

        # The run folder disappears: stale, with the time.
        shutil.rmtree(run)
        took = await wait_for(app, pilot, lambda t: "STALE since" in t and "could not be read" in t)
        check(took is not None, "shell: a gone folder should turn the line stale")

    # A wrong plugin root is said on screen; --light takes the light palette.
    app2 = CwScreen(project=proj, plugin_root=proj, light=True, interval=0.2, env={})
    async with app2.run_test(size=(100, 30)) as pilot:
        await pilot.pause(0.5)
        t = app2.screen_text()
        check(app2.theme == "cw-light", "shell: --light should take the light palette")
        check("STALE" in t and "has no" in t and "render-state.js" in t, "shell: a wrong plugin root should be said: " + t.splitlines()[-1])

    # Issue 64: a tick that lands after the screen stack is empty (the teardown window of
    # run_test, measured on CI) returns instead of reading self.screen. An app never run has
    # the same empty stack, so the tick is fired on it here, outside run_test.
    app3 = CwScreen(project=proj, plugin_root=PLUGIN_ROOT, interval=0.2)
    try:
        app3._fresh()
        app3.tick()
        check(True, "")
    except Exception as e:  # noqa: BLE001
        check(False, f"shell: a tick on an empty screen stack should return, not raise: {type(e).__name__}: {e}")

    # Issue 191: a tick that lands while the screen is still mounted and its widgets are
    # already removed (the window issue 64's guard does not cover; on CI it raised NoMatches
    # for #fresh from the sweep timer as run_test closed). The widgets are removed by hand
    # here and the tick is fired on what is left.
    proj4, _run4 = make_run("tick")
    app4 = CwScreen(project=proj4, plugin_root=PLUGIN_ROOT, interval=0.2)
    async with app4.run_test(size=(100, 30)) as pilot:
        # The first state is drawn before anything is removed, so no render is in flight.
        await wait_for(app4, pilot, lambda t: "8/10" in t and not app4.rendering)
        screen = app4.screen
        await screen.remove_children()
        gone = screen.is_mounted and len(screen.query("#fresh")) == 0 and len(screen.query("#title")) == 0
        check(gone, "shell: the issue 191 case needs a mounted screen with its widgets removed")
        try:
            app4._fresh()
            screen.set_run(app4.run_id)
            screen.set_fresh("a line with nowhere to go", False)
            check(True, "")
        except Exception as e:  # noqa: BLE001
            check(False, f"shell: a tick on a mounted screen with no widgets should return, not raise: {type(e).__name__}: {e}")
    shutil.rmtree(proj4, ignore_errors=True)
    shutil.rmtree(proj, ignore_errors=True)

    # Issue 192: the screen started on a run with no rounds, the state right after strategy,
    # built here with new-run.js --stage strategy. The briefing draws once when it is shown,
    # before any state, and again when the first state arrives: two draws with no rounds, each
    # mounting the "no rounds" line while the line of the draw before is still in the box. A
    # second widget under one fixed id raised DuplicateIds from the render worker and took the
    # screen with it. Every other block of this file starts on a run that has a round.
    proj5 = Path(tempfile.mkdtemp(prefix="cw-screen-"))
    (proj5 / "draft.md").write_text("Dear board, buy the company.\n")
    (proj5 / "brief.md").write_text("CEO. Get a yes.\n")
    r = node("new-run.js", ["--readers", "1", "--draft", "draft.md", "--brief", "brief.md", "--name", "norounds", "--stage", "strategy", "--model", "Test Model"], proj5)
    check(r.returncode == 0, "shell: new-run.js --stage strategy failed: " + r.stderr.strip())
    run5 = Path(r.stdout.strip())
    check(not any((run5 / "rounds").iterdir()), "shell: the issue 192 case needs a run with no rounds")
    app5 = CwScreen(project=proj5, plugin_root=PLUGIN_ROOT, interval=0.2)
    try:
        async with app5.run_test(size=(110, 44)) as pilot:
            from textual.containers import Vertical
            took = await wait_for(app5, pilot, lambda t: "No rounds yet" in t and not app5.rendering)
            text = app5.screen_text()
            check(took is not None and run5.name in text, "shell: started on a run with no rounds, the screen should read \"No rounds yet\"; it reads:\n" + text)
            check(app5.state is not None and app5.state.get("rounds") == [], "shell: the issue 192 case needs a state with no rounds")
            check(text.count("No rounds yet") == 1, f"shell: the \"No rounds yet\" line should show once, shows {text.count('No rounds yet')} times")
            # Two draws in a row with no rounds, nothing awaited between them.
            app5.screen.apply(app5.state, None)
            app5.screen.apply(app5.state, None)
            await pilot.pause(0.3)
            text = app5.screen_text()
            dialogue = app5.screen.query_one("#dialogue", Vertical)
            check(text.count("No rounds yet") == 1 and len(dialogue.children) == 1, f"shell: after two draws in a row with no rounds the dialogue should hold the one \"No rounds yet\" line; it holds {len(dialogue.children)} widgets and the line shows {text.count('No rounds yet')} times")
    except Exception as e:  # noqa: BLE001
        check(False, f"shell: the screen started on a run with no rounds should draw, not raise: {type(e).__name__}: {e}")
    shutil.rmtree(proj5, ignore_errors=True)


asyncio.run(main())

# The version the screen reports is the package's (issue 149: __init__.py sat at 0.1.2 while
# pyproject.toml and the lock said 0.1.4). The one source is pyproject.toml; a bump that moves
# it alone, or __init__.py alone, fails here.
with (Path(__file__).resolve().parents[1] / "pyproject.toml").open("rb") as fh:
    PACKAGE_VERSION = tomllib.load(fh)["project"]["version"]
check(__version__ == PACKAGE_VERSION, f"version: cw_screen.__version__ is {__version__!r} but pyproject.toml says {PACKAGE_VERSION!r}; bump both (and the lock's cw-screen entry)")

finish("shell_check", failures, passes)
