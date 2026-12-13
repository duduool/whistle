# whistle

A desktop football (soccer) live-scores app built with Python and Tkinter/ttk.

基于 Python ttk 的足球比分桌面应用。

## Features

- Browse football matches by date — two days back through tomorrow
- See league, kick-off time, team logos, and live scores in a scrollable list
- Click a match to open its detail view, with comments and head-to-head history
- Match status handling: not started, first half, half-time, second half, finished, postponed, and more

## Screenshots

| Home | Startup |
| --- | --- |
| ![home](xhome.png) | ![startup](xstartup.png) |

| Match detail | Comments |
| --- | --- |
| ![detail](xdetail.png) | ![chat](xchat.png) |

## How it works

- `app.py` — application entry point; loads matches for the surrounding days and switches between the home and detail frames
- `home.py` — the match-list UI: header, previous/next day navigation, and the scrollable match list
- `tools.py` — data layer: fetches match lists, comments, and history, and prepares team-logo images for Tkinter

## Status

This is a legacy Python 2 project from 2016, kept public as originally written. It depends on Tkinter/ttk, Pillow, and Redis, and on third-party score endpoints from that time, so it may not run as-is today. A Python 3 port is the natural next step.

## License

No license has been added yet. <!-- Maintainer: consider adding an MIT LICENSE file so others can reuse the code. -->
