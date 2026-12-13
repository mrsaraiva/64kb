"""Build the listening map and a review score for the 1972 recording."""
from pathlib import Path
import xml.etree.ElementTree as ET
import csv
import json
import librosa
import numpy as np
import pretty_midi as pm
import soundfile as sf
import music21 as m

STEMS = Path("separated/htdemucs_6s/reference")
OUT = Path("study")
# (display name, program, stem for cross-check, playback program)
PARTS = [
    ("Violão", 24, "guitar", 24), ("Baixo", 33, "bass", 33),
    ("Cordas", 48, "other", 48), ("Metais", 56, "other", 56),
    ("Sopros", 72, "other", 73), ("Linha incerta", 65, "vocals", 65),
    ("Percussão", -1, "drums", 0)
]


def grid():
    y, sr = librosa.load(STEMS / "drums.wav", sr=22050)
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=256)
    _, beats = librosa.beat.beat_track(onset_envelope=env, sr=sr, hop_length=256,
                                       units="time", start_bpm=184)
    if not (510 <= len(beats) <= 516 and abs(beats[0]-6.35) < .12):
        raise ValueError("Review drum alignment for this master")
    # Two bars before the first strong drum transient. Extrapolate the tail.
    return np.r_[np.linspace(.38, beats[0], 16, endpoint=False), beats,
                 beats[-1]+np.arange(1, 25)*np.median(np.diff(beats[-33:]))]


def read(track):
    midi = pm.PrettyMIDI("model_output/"+track+".mid")
    return [(-1 if i.is_drum else i.program, n) for i in midi.instruments for n in i.notes]


def energy(file):
    data, sr = sf.read(file, dtype="float32")
    y = data.mean(axis=1)
    # 10 ms stereo RMS. Preserve side-only signals.
    rms = np.sqrt(np.mean(data[:len(data)//441*441].reshape(-1,882)**2, axis=1))
    assert sr == 44100
    return y, 20*np.log10(rms+1e-8)


def write_score(rows, pulses):
    score = m.stream.Score()
    score.metadata = m.metadata.Metadata()
    score.metadata.title = "Sylvia · redução automática para revisão"
    score.metadata.composer = "Arthur Verocai"
    for idx, (name, _, _, program) in enumerate(PARTS[:-1]):
        part = m.stream.Part()
        part.partName = name
        part.insert(0, m.instrument.instrumentFromMidiProgram(program))
        part.insert(0, m.clef.BassClef() if idx == 1 else m.clef.TrebleClef())
        part.insert(0, m.meter.TimeSignature("4/4"))
        hits = {}
        for i, t, end, pitch, _, _ in rows:
            if i != idx:
                continue
            a, b = np.rint(np.interp([t, end], pulses, np.arange(len(pulses))*2)).astype(int)
            group = hits.setdefault(int(a), {})
            group[pitch] = max(1, int(b-a))
        starts = sorted(hits)
        for a, b in zip(starts, starts[1:]+[1104]):
            group = hits[a]
            length = min(b-a, int(np.median(list(group.values()))), 16)
            # Split at barlines and tie held chords.
            pos = a
            while pos < a+length:
                size = min(16-pos%16, a+length-pos)
                item = m.chord.Chord(sorted(group)) if len(group)>1 else m.note.Note(next(iter(group)))
                item.quarterLength = size/4
                if size < length:
                    item.tie = m.tie.Tie("start" if pos==a else "stop")
                part.insert(pos/4, item)
                pos += size
        # Keep rests inside the bar too. A multi-bar rest spanning an empty
        # measure can trigger duplicate full-measure rests during XML export.
        cursor = 0
        for target, end in [(n.offset, n.offset+n.quarterLength) for n in part.notes]+[(272,272)]:
            while cursor < target:
                size = min(target-cursor, 4-cursor%4)
                part.insert(cursor, m.note.Rest(quarterLength=size))
                cursor += size
            cursor = end
        part.makeMeasures(inPlace=True)
        for bar in part.getElementsByClass(m.stream.Measure):
            if idx==0 and (bar.number-1)%4==0:
                k = (bar.number-1)*8
                j = min(k+32, len(pulses)-1)
                bar.insert(0, m.tempo.MetronomeMark(number=round(30*(j-k)/(pulses[j]-pulses[k]))))
        score.insert(0,part)
    path = OUT/"Sylvia.musicxml"
    score.write("musicxml", fp=str(path))
    for part in ET.parse(path).findall("part"):
        measures = part.findall("measure")
        assert len(measures) == 68
        divisions = 0
        for bar in measures:
            divisions = int(bar.findtext("attributes/divisions", divisions))
            ticks = sum(int(n.findtext("duration")) for n in bar.findall("note")
                        if n.find("chord") is None)
            assert ticks == 4*divisions, (part.get("id"), bar.get("number"), ticks)


def main():
    OUT.mkdir(exist_ok=True)
    pulses = grid()
    mix = read("reference")
    midi = pm.PrettyMIDI(resolution=960)
    rows = []
    for i, (name, prog, stem, playback) in enumerate(PARTS):
        _, db = energy(STEMS/(stem+".wav"))
        loud = np.percentile(db,90)
        isolated = read(stem)
        part = pm.Instrument(playback, is_drum=prog==-1, name=name)
        for program, note in mix:
            if program != prog:
                continue
            t, pitch, end = note.start, note.pitch, note.end
            # Same pitch and onset, even if the classifier changed family.
            match = any(n.pitch==pitch and abs(n.start-t)<=.08 and (p==-1)==(prog==-1)
                        for p,n in isolated)
            amp = float(np.max(db[int(t*100):int(t*100)+8]))
            vel = int(np.clip(92+(amp-loud)*1.9, 25, 118))
            part.notes.append(pm.Note(vel, pitch, t, end))
            rows.append([i, round(t,3), round(end,3), pitch, vel, int(match)])
        midi.instruments.append(part)
        group = [r for r in rows if r[0]==i]
        print(name, len(group), sum(r[-1] for r in group))
    # Only the drum-tracked region enters the timing estimate.
    beats = pulses[16:-24]
    for i in (0, 1):
        times = np.unique([r[1] for r in rows if r[0]==i and r[5] and beats[0]<=r[1]<=beats[-1]])
        times = times[np.r_[True, np.diff(times)>.045]]
        nearest = np.rint(np.interp(times, beats, np.arange(len(beats)))).astype(int)
        delta = (times-beats[nearest])*1000
        close = delta[np.abs(delta)<78]
        print(PARTS[i][0], len(close), "median offset (ms)", round(np.median(close),1))
    print("D bass events", sum(r[0]==1 and r[5] and r[3]%12==2 for r in rows))
    midi.write(str(OUT/"Sylvia.mid"))
    y, db = energy("reference.wav")
    y = librosa.resample(y, orig_sr=44100, target_sr=22050)
    chroma = librosa.feature.chroma_cqt(y=y, sr=22050)
    centroid = librosa.feature.spectral_centroid(y=y, sr=22050)[0]
    blocks = []
    for k in range(0, 544, 8):
        a, b = pulses[k:k+9:8]
        lo, hi = np.round(np.array([a,b])*22050/512).astype(int)
        pcs = np.argsort(-np.mean(chroma[:,lo:hi],axis=1))[:5]
        names = " ".join("C Db D Eb E F Gb G Ab A Bb B".split()[p] for p in pcs)
        blocks.append([k//8+1, round(a,3), round(240/(b-a),1), names,
                       round(float(np.median(db[int(a*100):int(b*100)])),1),
                       round(float(np.median(centroid[lo:hi])))])
    for path, fields, data in [
        ("bars", "bar seconds bpm chroma dbfs centroid_hz", blocks),
        ("notes", "part start end pitch velocity_proxy match", rows)]:
        with (OUT/(path+".csv")).open("w") as f:
            writer = csv.writer(f)
            writer.writerow(fields.split())
            writer.writerows(data)
    data = dict(parts=[p[0] for p in PARTS], rows=rows, bars=blocks)
    html = Path(__file__).with_name("listen.html").read_text()
    (OUT/"index.html").write_text(html.replace("/*DATA*/", json.dumps(data)))
    write_score(rows, pulses)


if __name__ == "__main__":
    main()
