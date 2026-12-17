"""Two hands and a foley artist. Compile the cue sheet for NASM and WASM."""
import math
import random
import struct
import sys
from pathlib import Path

def compose():
    rng = random.Random(31)
    events = []
    def hit(time, key, vel=82, duration=.42, fx=0):
        start = max(0, round(time * 1000) + (0 if fx else rng.randrange(-6, 7)))
        duration = min(duration, 63.72 - start/1000)
        pan = min(127, max(36, 80 + key-60))
        events.append((start, round(duration*1000), key, vel, pan, fx))

    # Alternating low roots, tenths and clipped offbeat shells, C major.
    changes = {
        "C": (36,43,52,55,60), "A": (33,40,52,55,61),
        "D": (38,45,50,54,60), "G": (31,38,50,53,59),
        "F": (41,36,53,57,60), "f": (41,36,53,56,60),
        "a": (33,40,52,57,60), "E": (40,35,52,56,62),
        "d": (38,45,53,57,62), "X": (42,36,51,57,60)
    }
    # One row per two seconds. Negative pitches are grace notes.
    bars = [
        ('C',[67,72,-75,76,79,0,76,72]), ('G',[74,71,67,65,62,65,67,71]),
        ('C',[72,0,67,69,0,72,76,0]), ('G',[74,71,67,0,0,0,0,0]),
        ('X',[0,0,0,0,0,0,0,0]), ('G',[0,0,62,65,67,71,74,79]),
        ('C',[84,0,0,79,76,0,72,0]), ('A',[73,0,0,0,61,64,67,69]),
        ('D',[74,81,78,74,0,69,72,0]), ('G',[71,0,0,62,67,71,79,83]),
        ('C',[84,0,0,0,0,0,0,0]), ('E',[0,64,0,0,0,68,0,0]),
        ('a',[69,0,72,0,76,0,0,0]), ('G',[0,0,0,0,79,83,86,89]),
        ('C',[88,0,84,79,76,0,72,67]), ('F',[69,72,77,76,0,72,69,67]),
        ('f',[68,72,77,80,0,77,72,68]), ('C',[67,64,60,64,67,72,76,79]),
        ('A',[81,0,76,73,69,67,64,61]), ('D',[62,64,66,69,72,0,74,78]),
        ('G',[67,71,74,77,76,74,71,67]), ('C',[72,76,79,81,79,76,72,69]),
        ('F',[69,72,77,81,84,81,77,72]), ('G',[71,74,77,79,83,86,89,91]),
        ('C',[88,0,0,84,0,0,79,0]), ('a',[76,0,0,0,72,0,0,0]),
        ('F',[69,0,81,0,84,0,89,0]), ('f',[92,0,89,0,84,0,80,0]),
        ('C',[79,0,84,0,88,0,91,0]), ('A',[93,0,88,0,85,0,81,0]),
        ('G',[83,0,86,0,91,0,0,0]), ('C',[88,0,84,0,0,0,0,0])
    ]
    for i,(ch,notes) in enumerate(bars):
        root,fifth,*shell = changes[ch]
        for beat in range(4):
            time = 2*i+beat*.5
            if 7<=time<10.5 or 14<=time<15 or 18<=time<19 or 20.5<=time<27 or time>=63:
                continue
            if beat%2:
                for j,k in enumerate(shell):
                    hit(time+j*.009,k,39+j*4,.24 if i<24 else .64)
            else:
                k = root if beat==0 else fifth
                hit(time,k,86,.56)
                hit(time+.008,k+12,52,.34)
        for j,k in enumerate(notes):
            if not k: continue
            time = 2*i+j*.25+(j%2)*.043
            if k<0:
                hit(time,-k,64,.09)
                continue
            hit(time,k,98 if j%4==0 else 78,.34 if i<24 else .94)
            if j%4==0 and i not in (11,12):
                hit(time+.009,k-12,45,.49)
    for time,chord in [(9.4,[42,60,63,69]),(20.6,[40,56,62,65]),(27,[55,71,77]),(62.6,[36,48,55,60,64,69,72,84])]:
        for j,k in enumerate(chord): hit(time+j*.019,k,76,.55 if time<60 else 1.08)
    # Stop the band for the extra footfall. Each boot lands on a drawing.
    for time in [5,5.5,6,6.5,7,8+1/12,10+10/12,31,32]:
        hit(time,48,93,.11,1)
        hit(time+.018,78,43,.039,1)
    # The step lasts twenty drawings, the foot lands on the sixteenth.
    for j in range(10):
        time = 38.75+(j*20+16)/24
        hit(time,49+j,82,.105,1)
        hit(time+.013,73+j,45,.063,1)
    # Springy lamp, hat glissando, hollow double knock, final gas flare.
    for j,key in enumerate([76,72,69,65,64,69,74,81]):
        hit(17.74+j*.13,key,45,.10,1)
    hit(20+4/12,71,78,2,3)
    for key in [40,48,66]:
        hit(22+4/12,key,81,.13,1)
        hit(22+6/12,key,44,.09,1)
    for j,key in enumerate([96,91,88,84,79,76]):
        hit(61.26+j*.193,key,50,.23,1)
    hit(62.5,95,80,.58,1)
    for time in [14.17,18.08,20.12]:
        hit(time,49,97,.49,2)
    for time in [11.8,16.4,19.78,27.15,51.96]: hit(time,96,68,.64,1)
    return sorted(events)

def write(path):
    data=b''.join(struct.pack('<HHBBBB',*e) for e in compose())
    table=[2*math.sin(math.pi*440*2**((i-69)/12)/48000) for i in range(100)]
    if path.suffix=='.bin':
        path.write_bytes(struct.pack('<100f',*table)+data)
    else:
        path.write_text('static const float hz[]={'+','.join(map(str,table))+'};\n'
                        'static const unsigned char seq[]={'+','.join(map(str,data))+'};\n')

if __name__=='__main__':
    write(Path(sys.argv[1]))
