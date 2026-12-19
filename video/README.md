# The demo video

[`proof/demo.mp4`](../proof/demo.mp4): 2 minutes 26 seconds, with a voice and captions. The captions are also in [`proof/demo.srt`](../proof/demo.srt).

## What is real in the video

- **The app** is a recording of the real page, with the live forecast of 18 December 2026. No screen was drawn by hand. The alerts scene ticks two stretches and chooses "High alert days only"; it does not press "Turn on alerts", because that needs a real phone's permission.
- **The January 2025 replay** is the page's own replay: four days of Stay alert, then High alert at Bu Tinah and Marawah on 22 January 2025.
- **The readout in the opening** (date, sea temperature, wind) shows the January 2025 readings for Bu Tinah that Bard itself uses (Open-Meteo marine and archive APIs).
- **The opening** is an illustration: an ink turtle drawn on Bard's own chart of the coast, with the day chart turning into the night chart as the cold arrives. It does not show a real animal, and the video labels it "Illustration".
- **The voice** is a computer voice (Kokoro, `af_heart`).

## How it was made

| Part | File | Needs |
|---|---|---|
| Voice and timing | `voice.py` reads `script.json` | Python 3.12, kokoro-onnx, soundfile |
| App recording | `record.cjs` drives the page, paced by the voice | Node, Playwright |
| Cards | `cards.cjs` records `stage.html` | Node, Playwright |
| Opening | `intro.cjs` draws `intro.html` frame by frame, timed to the voice | Node, Playwright |
| Joining, captions, readout | `compose.py` | Pillow, ffmpeg |

An earlier cut opened with a 3D sea made in Blender (`scene.py`, rendered on the IIT Delhi Abu Dhabi HPC cluster). The final cut uses the drawn opening, which matches the app. Everything in the final cut ran on a laptop. The scripts expect one build folder holding `voice/`, `app/`, `cards/`, `frames/`, `data/` and a copy of the site in `site/`.

## Tools and AI used

Claude (Anthropic), in Claude Code, wrote these scripts and the narration. ffmpeg, Playwright, Kokoro and Blender are open source.
