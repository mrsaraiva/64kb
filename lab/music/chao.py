"""Export the written parts from Sertão's NASM score to a rehearsal MIDI."""
from pathlib import Path
from struct import iter_unpack
from subprocess import run
from tempfile import TemporaryDirectory
from mido import MidiFile, MidiTrack, Message, MetaMessage

SOURCE = Path(__file__).resolve().parents[2] / "Sertao/src/part.inc"
PARTS = [("Violao", 25), ("Baixo", 33), ("Cordas", 48), ("Flauta", 73),
         ("Tambores", None), ("Chocalho", None), ("Chimbal", None), ("Violinos", 40),
         ("Metais", 61), ("Caixa", None), ("Congas", None), ("Oitava grave", 42)]


def export():
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "score.bin"
        run(["nasm", "-fbin", SOURCE, "-o", path], check=True)
        table = path.read_bytes()
    assert table[-2:] == b"\xff\xff"
    notes = list(iter_unpack("<H5B", table[:-2]))
    # The two lower players in the bow model double the melody.
    notes += [(t, pitch-12, length, level, 11, pan)
              for t, pitch, length, level, voice, pan in notes if voice == 7]
    midi = MidiFile(ticks_per_beat=960)
    conductor = MidiTrack()
    midi.tracks.append(conductor)
    conductor.append(MetaMessage("time_signature", numerator=4, denominator=4))
    conductor.append(MetaMessage("set_tempo", tempo=round(60e6/93)))
    conductor.append(MetaMessage("end_of_track", time=496*240))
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
            assert 0 <= t < t+length <= 496 and 0 < level <= 127 and pan < 4
            if i == 4:
                pitch = 36 if pitch <= 36 else pitch
            elif i in (5, 6):
                pitch = 56 if i == 5 else 42
            end = min(t+length, next_attack.get(pitch, 496))
            assert t < end
            next_attack[pitch] = t
            events.extend([(t, level, pitch), (end, 0, pitch)])
        previous = 0
        for t, velocity, pitch in sorted(events):
            track.append(Message("note_on" if velocity else "note_off", note=pitch,
                                 velocity=velocity, channel=channel, time=240*(t-previous)))
            previous = t
    assert abs(midi.length-80)<.001
    midi.save("Chao-de-Espera.mid")
    print(len(notes), "events,", round(midi.length, 3), "seconds")


if __name__ == "__main__":
    export()
