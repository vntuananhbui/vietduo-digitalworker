---
name: vertical-video-edit
description: Assemble a 1080x1920 vertical video from a verified voiceover and approved visuals, with scene timing on beat boundaries, word-by-word captions, consistent style, an FFmpeg export and a delivery quality check.
---

# Vertical video edit

The goal is a 9:16 video that is easy to watch with the sound off, looks consistent from first to last frame, and passes a documented check before delivery.

## 1. Inputs

- The approved narration text and beat map from the Scriptwriter.
- The verified voiceover file and, when available, per-segment durations.
- Visuals the user has cleared: their own footage, licensed stock, or images and clips from a generation tool the user has connected. Ask before using any paid generation and never use material whose rights are unclear.
- Style choices: visual style, brand colours and fonts, caption style. If none are given, propose one and keep it for the whole video.

## 2. Plan scenes

- One scene per beat, about 4-8 seconds each, cut on sentence or beat boundaries taken from the voiceover timing.
- For generated visuals, repeat the full character and setting description in every prompt and keep the camera framing consistent, so characters and places do not drift between scenes.
- Default to hard cuts. Use at most one or two short cross-fades where they help the story.

## 3. Captions

- Get word timings by aligning the transcript with the voiceover (forced alignment or speech-to-text with word timestamps).
- Default style: one or a few words at a time, bold sans-serif display font, upper case, white with a dark outline, centred in the lower third and clear of platform buttons (keep roughly the bottom 20% and the right edge free).
- Export an `.srt` file alongside the video.

## 4. Assemble and export with FFmpeg

- Scale and crop every source to 1080x1920 before compositing; upscale with `lanczos` when a source is smaller.
- Lay the voiceover as the only audio track unless the user approved licensed music; keep music at least 15 dB below the voice.
- Burn in captions after scaling, so they stay sharp.
- Export: H.264 (`libx264`, `-crf 17-20`, `-preset slow`), `yuv420p`, 30 fps, AAC 192 kbps, `+faststart`. Hold the last frame about 0.4 s so the ending does not feel cut.

## 5. Quality check before delivery

Run `ffprobe` and watch the full video once:

- [ ] Resolution 1080x1920, 30 fps, one video stream and one audio stream.
- [ ] Duration matches the voiceover (within about 0.5 s plus the end hold).
- [ ] Captions match the narration and stay in sync from start to end.
- [ ] No black frames, frozen scenes, visual drift of characters, cut-off text, watermarks or third-party logos.
- [ ] Audio is the verified voiceover, with no gaps or clipping.

## 6. Deliver

Save the `.mp4` and `.srt` with the same name, upload them where the user asked (for example a Google Drive folder), and report the paths or links, the duration and the check results (PASS, or what failed and what was fixed).
