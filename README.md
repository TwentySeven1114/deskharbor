# DeskHarbor · 摸鱼小镇

**Your workday builds a tiny seaside town.** Type, draw or move your mouse. A café opens after 10 active seconds. At 100 seconds the coastal train rolls in. Before you log off, save the day's construction as a 12-second GIF.

[**Try the live town**](https://twentyseven1114.github.io/deskharbor/#en) · [**Download for Windows x64**](https://github.com/TwentySeven1114/deskharbor/releases/latest/download/DeskHarbor-Windows-x64.zip) · [中文说明](README.zh-CN.md) · [Releases](https://github.com/TwentySeven1114/deskharbor/releases)

<a href="https://twentyseven1114.github.io/deskharbor/#en"><img width="800" alt="A sample day in DeskHarbor, from a little fishing hut to a town full of lights" src="docs/replay.gif"></a>

*An actual GIF exported from the built-in sample day. The initial fishing hut, the train, the ferries and the night sky are drawn in code.*

## Put a harbor in the corner of your screen

1. Download the [Windows ZIP](https://github.com/TwentySeven1114/deskharbor/releases/latest/download/DeskHarbor-Windows-x64.zip). Extract the **whole** folder and run `DeskHarbor.exe` beside its DLLs.
2. Drag the town to a corner. Use the top bar to pause, pin, expand, hide to the system tray, or quit. Double-click the tray icon to return.
3. Work normally. At the end of the day, expand the dashboard, scrub the timeline and export a GIF.

![Windows compact widget running with an isolated test journal](docs/desktop.png)

The app targets Windows 10/11 x64 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/). No admin installation or sign-in is needed for the app. The executable is unsigned, so Windows may show a publisher warning. Check the release checksums and review the source before running.

**On macOS, Linux or a phone?** [Open the browser edition](https://twentyseven1114.github.io/deskharbor/#en) or [download the standalone HTML](https://github.com/TwentySeven1114/deskharbor/releases/latest/download/DeskHarbor.html). The sample day starts with simulated activity. Select **Start my harbor** to count input on this page only. Local file storage varies by browser. The desktop widget and cross-app activity are Windows features.

## What happens while you work?

| Active time | A little change by the water |
| --- | --- |
| 10 s | The dockside café opens |
| 45 s / 100 s | A station appears and the train starts running |
| 3½ / 6 / 10 min | A bakery, a windmill and a market |
| 15 / 24 / 35 min | A bookshop, hill cottages and a lighthouse |
| 50 / 70 / 90 min | A ferry, a clock tower and a lantern festival |

Daylight follows the local clock. Windows glow after dusk. Each local date gets a fresh harbor. Previous days remain available from the date menu. The last unlock stays visible until midnight.

**One more thing.** Tap the orange cat on the pier. Wait for a bite and tap again. There are six catches in the town guide. The collection carries across days, and fishing is entirely optional.

![English dashboard, replay controls and construction progress](docs/dashboard-en.png)

## What gets recorded?

- The desktop timer samples the current Windows session's [last input timestamp](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-getlastinputinfo) about once a second. A changed, recent timestamp earns one active second. Mouse and keyboard activity both count. DeskHarbor does not read keys, clipboard contents, window titles, source files or screen pixels.
- Counts are approximate. Ten actions during the same poll still earn one second. Reading, thinking, or watching a build run without input will not advance construction. Hiding to the tray keeps counting. Pause or quit to stop.
- The journal stores minute totals for up to 30 active dates, plus settings and a catch bitmask. Desktop files are under `%LOCALAPPDATA%\DeskHarbor`. The web client uses local storage. Open **Guide → Erase local activity and catches** to clear the journal.
- Rendering and GIF export work offline. The app has no telemetry endpoint. GIFs include local clock times and approximate activity patterns. Review them before sharing. Replay interpolates within each minute. A short day may show only a few changes.

## Build and test

Use Node 22+ to reproduce the bundled client. All JavaScript, styles and artwork are included in one HTML file. No runtime CDN.

```sh
npm ci
npm run build
npm test
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
python tests/browser.py
```

On 64-bit Windows with .NET Framework, run the following in PowerShell after building the client.

```powershell
./windows/build.ps1
$app = Start-Process ./artifacts/DeskHarbor/DeskHarbor.exe -ArgumentList '--self-test' -WindowStyle Hidden -PassThru -Wait
$app.ExitCode
```

The script verifies the pinned WebView2 SDK archive and produces `artifacts/DeskHarbor-Windows-x64.zip`. The isolated test uses synthetic activity in a temporary profile. It opens the embedded client, exercises pin, pause, window modes, local persistence, GIF export and erasure. Exit code 0 means success. See [test details](docs/testing.md).

[Scene renderer](src/world.js) · [Desktop host](windows/DeskHarbor.cs) · [CI](.github/workflows/verify.yml) · [MIT license](LICENSE)

DeskHarbor uses [gifenc](https://github.com/mattdesl/gifenc) for GIF encoding and the Microsoft WebView2 SDK for the desktop host. Third-party notices are included in the distributed files.
