"""Export the written parts from Sertão's NASM score to a rehearsal MIDI."""
from pathlib import Path
from struct import iter_unpack
from subprocess import run
from tempfile import TemporaryDirectory
from mido import MidiFile, MidiTrack, Message, MetaMessage

SOURCE = Path(__file__).resolve().parents[2] / "Sertao/src/part.inc"
PARTS = [("Violao", 24), ("Baixo", 32), ("Cordas", 48), ("Flauta", 73),
         ("Tambores", None), ("Aro", None), ("Chocalho", None), ("Metais", 59)]


def clock(t):
    return t * (8480 - t)


def export():
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "score.bin"
        run(["nasm", "-fbin", SOURCE, "-o", path], check=True)
        table = path.read_bytes()
    assert table[-2:] == b"\xff\xff" and clock(480) == 48000*80
    notes = list(iter_unpack("<H5B", table[:-2]))
    midi = MidiFile(ticks_per_beat=960)
    conductor = MidiTrack()
    midi.tracks.append(conductor)
    conductor.append(MetaMessage("time_signature", numerator=4, denominator=4))
    for t in range(480):
        us = round((clock(t+1)-clock(t))*4e6/48000)
        conductor.append(MetaMessage("set_tempo", tempo=us, time=240 if t else 0))
    conductor.append(MetaMessage("end_of_track", time=240))
    for i, (name, program) in enumerate(PARTS):
        track = MidiTrack()
        midi.tracks.append(track)
        track.name = name
        channel = 9 if program is None else i
        if program is not None:
            track.append(Message("program_change", program=program, channel=channel))
        events, next_attack = [], {}
        # Release a repeated key before its next attack on this MIDI channel.
        for t, pitch, length, level, voice, pan in sorted(notes, reverse=True):
            if voice != i:
                continue
            assert 0 <= t < t+length <= 480 and 0 < level <= 127 and pan < 4
            if i == 4:
                pitch = 36 if pitch <= 36 else 45 if pitch <= 43 else 48
            elif i in (5, 6):
                pitch = 37 if i == 5 else 82
            end = min(t+length, next_attack.get(pitch, 480))
            assert t < end
            next_attack[pitch] = t
            events.extend([(t, level, pitch), (end, 0, pitch)])
        previous = 0
        for t, velocity, pitch in sorted(events):
            track.append(Message("note_on" if velocity else "note_off", note=pitch,
                                 velocity=velocity, channel=channel, time=240*(t-previous)))
            previous = t
    assert abs(midi.length-80)<.001
    midi.save("Vento-de-Dentro.mid")
    print(len(notes), "events,", round(midi.length, 3), "seconds")


if __name__ == "__main__":
    export()
