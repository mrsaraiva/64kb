# Listening lab · Sylvia

The [first study](references/sylvia.md) asks what happens between the
notes of a recorded performance. The experiment compares a transcription
of a full mix with independent passes of the same model on separated
audio. The [Sertão player](../../Sertao/) uses a new hand-written score.
No model, recording, MIDI or analysis output is part of that build.

## Export Sertão's own music

From the collection root, with NASM, Python 3, mido and FFmpeg installed:

```sh
make -C Sertao
Sertao/build/sertao music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Chao-de-Espera.wav
python3 lab/music/chao.py
```

[Chão](chao.py) assembles the actual event table and writes a rehearsal
MIDI with twelve parts at 93 BPM. It uses General MIDI instruments,
maps the synthesized percussion to nearby drum keys and preserves the
written grid. The lower octave is a separate part in the MIDI. Each
register uses two players in the demo. The player adds timing offsets, pan, articulation and room
sound. The WAV is the reference for how the piece sounds.

## Compare the latest two Sertão scores

To hear *Chão de Espera* against *Terra de Dentro*, build the previous
player in a temporary directory. From the collection root, run

```sh
old=$(mktemp -d)
git archive 39f2acb Sertao | tar -x -C "$old"
make -C "$old/Sertao"
python3 lab/music/audition.py "$old/Sertao/build/sertao" /tmp/escuta.html
```

Open the HTML file locally. The [comparison](audition.py) includes both
scores plus the strings, rhythm section, brass, flute and guitar. It builds five
temporary players that skip the other instruments while preserving event
timing. Each pass has its own reverb and limiter, so adding stems will
not reconstruct the mix. The timeline always shows the new score.
The HTML contains MP3 previews. Use the WAV for listening at full quality.

## Reproduce the listening study

Run outside the checkout. Keep the audio and all derived files private.
Supply a local copy of the [1972 recording](https://www.youtube.com/watch?v=qZF1eXsuznA)
with the same lead-in. The analysis assumes this particular master. The
following commands start at the repository root and target a Linux CUDA
workstation with Python 3.11, uv, curl, FFmpeg and libopus.

```sh
lab="$PWD/lab/music"
work=$(mktemp -d)
cd "$work"
uv venv --python 3.11 env
source env/bin/activate
uv pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124
uv pip install -r "$lab/requirements.txt"
python "$lab/fetch.py"
ffmpeg -i /path/to/recording.webm -ar 44100 -ac 2 -c:a pcm_f32le reference.wav
python -m demucs -n htdemucs_6s --float32 --shifts 2 reference.wav
stems=separated/htdemucs_6s/reference
python "$lab/transcribe.py" reference.wav "$stems"/*.wav
python "$lab/analyze.py"
for part in reference guitar bass drums vocals other; do
    input="$stems/$part.wav"
    if [ "$part" = reference ]; then input=reference.wav; fi
    ffmpeg -i "$input" -c:a libopus -b:a 128k "study/$part.ogg"
done
```

The [fetcher](fetch.py) downloads the listed Python files and verifies the
checkpoint digest from a pinned [YourMT3+ Space](https://huggingface.co/spaces/mimbres/YourMT3/tree/5e66c1ea173a8186e0d20432b841d3180cc015b5).
The [adapter](transcribe.py) runs that third-party code locally. The
first run also downloads model dependencies. Demucs uses random shifts,
so separated passes may differ slightly across runs.

Open `study/index.html` in a browser. Click the note map to seek, then
switch channels without losing the position. The raw MIDI files stay in
`model_output/`. The study folder also contains the following exports.

| File | Interpretation |
| --- | --- |
| Sylvia.mid | Seven selected parts in elapsed time with estimated dynamics |
| Sylvia.musicxml | Six pitched staves in concert pitch, reduced to sixteenths for editing |
| bars.csv | Bar onset, estimated tempo, five strongest pitch classes, median stereo level and spectral centroid |
| notes.csv | Zero-based part index in display order, times in seconds, MIDI pitch, level proxy and cross-check flag |

The notation groups simultaneous attacks into chords, uses the median
gate in each group and releases it before the next attack. Percussion
stays in MIDI. Tempo marks summarize four bars. The two introductory
bars and the fade use estimated timing. For phrasing, refer to the
recording and the unquantized MIDI.
