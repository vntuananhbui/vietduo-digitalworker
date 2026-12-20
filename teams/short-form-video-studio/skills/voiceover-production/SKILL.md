---
name: voiceover-production
description: Produce a clean, consistent voiceover from an approved script with the user's chosen text-to-speech provider, then trim, level and export it with FFmpeg and verify it matches the script word for word.
---

# Voiceover production

The goal is one audio file that says exactly the approved script, in one consistent voice, at broadcast-ready loudness.

## 1. Check the input

- Use only the narration text the Producer approved. If it contains tags, labels or symbols that should not be spoken, return it to the Producer instead of guessing.
- Confirm the voice, language, speed and target duration. Defaults: one natural voice, speed 1.0-1.2x, ~55-65 seconds for a 60-second video.

## 2. Generate

- Use the provider the user has connected (for example a system voice, ElevenLabs, OpenAI or Gemini text-to-speech). Do not create accounts or start paid plans without approval.
- Keep the same voice and settings for the whole video. For long scripts, render sentence by sentence or paragraph by paragraph so a single mistake can be re-rendered alone.
- Keep each segment's text and duration; the editor uses them for scene timing.

## 3. Clean up with FFmpeg

Work on a lossless intermediate (WAV), then export once:

- Trim leading and trailing silence, keeping about 0.2 s before the first word and 0.3 s after the last. Never clip the first or last syllable.
- Change speed without changing pitch when needed: `atempo=1.10` (or the agreed value).
- Remove low rumble: `highpass=f=80`.
- Normalise loudness for social platforms: `loudnorm=I=-16:TP=-1.5:LRA=11` (two-pass when possible). True peak must stay at or below -1 dBTP with no clipping.
- Export the delivery file: MP3 192 kbps CBR, 48 kHz (or WAV if the editor asks for it). Delete temporary files when done.

Check the result with `ffprobe` (duration, sample rate, bitrate) and a loudness measurement.

## 4. Verify against the script

- Transcribe the final file with a speech-to-text tool and compare it with the approved script. Every word must be present, in order, with no repeats or substitutions.
- Listen to the start, the end and any re-rendered joins for clicks, cut-off words or a change in voice.
- Fix only the faulty segments and verify again.

## 5. Deliver

Report: the absolute path of the final file, provider and voice, speed, exact duration in seconds, integrated loudness and true peak, and the transcript comparison result (PASS, or the list of differences).

Never claim the file is ready without having run the checks above.
