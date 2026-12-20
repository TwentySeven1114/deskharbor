# What was tested

The activity timeline is deterministic for a fixed journal. The renderer animates using a separate clock. A passing animation check alone cannot establish that a day was recorded correctly.

| Check | What it exercises |
| --- | --- |
| `npm test` | Eight tests cover midnight, minute caps, 30-day retention, malformed input, edge minutes, idle gaps, all twelve thresholds and the sample day. |
| `python tests/browser.py` | The standalone app switches languages, scrubs through the sample, opens the guide, catches a fish, exports a GIF, starts a live day and checks idle, pause, reload and deletion. The test checks for HTTP requests after loading. |
| `DeskHarbor.exe --self-test` | A separate temporary profile loads the native window and embedded client. A simulated minute with 17 active samples is saved, reopened, and later erased. The test switches pin and pause states, expands the widget, exports a sample GIF and returns to compact mode. |

The checked-in [sample replay](replay.gif) is an actual export from the web client. Its 96 frames measure 480 × 240 pixels and play for 12 seconds. The [compact image](desktop.png) was captured from the app's WebView2 surface with synthetic progress. No desktop screenshot is taken.

## Limits

These tests do not measure work, attention or productivity. Activity is inferred from the last input timestamp in the current Windows session, so an input burst can count once, and an idle period between polls can be missed. Replays use minute buckets, not raw input events. The Windows self-test uses synthetic samples and does not exercise every display scaling or monitor arrangement. Real calendar days can be much shorter than the sample.

[Follow the automated checks](https://github.com/TwentySeven1114/deskharbor/actions/workflows/verify.yml) or use the reproduction commands in the [README](../README.md).
