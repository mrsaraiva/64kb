"""Pack one shared GLSL dictionary for the matching NASM decoder."""
from pathlib import Path


def compress(data):
    # A literal run has a byte count minus one. A copy has the high bit
    # set, length minus three and a 16-bit little-endian backward distance.
    stream = bytearray()
    literals = bytearray()
    i = 0
    while i < len(data):
        start = max(0, i - 65535)
        size = 3
        pos = data.rfind(data[i:i+size], start, i) if i+size <= len(data) else -1
        if pos >= 0:
            if literals:
                stream.append(len(literals)-1)
                stream.extend(literals)
                literals.clear()
            while size < min(130, len(data)-i):
                longer = data.rfind(data[i:i+size+1], start, i+size)
                if longer < 0:
                    break
                size += 1
                pos = longer
            stream.append(128 + size - 3)
            stream.extend((i-pos).to_bytes(2, 'little'))
            i += size
        else:
            literals.append(data[i])
            i += 1
            if len(literals) == 128 or i == len(data):
                stream.append(len(literals)-1)
                stream.extend(literals)
                literals.clear()
    return stream


def shaders():
    stages = dict(prelude=['common.glsl'], matter=['matter.frag'], geometry=['geometry.vert'],
                  shade=['shade.frag'], screen=['screen.vert'],
                  finish=['lettering.glsl', 'finish.frag'])
    data = bytearray()
    labels = []
    for name, paths in stages.items():
        labels.append(f'{name} equ shaders+{len(data)}')
        if name == 'prelude':
            data.extend(b'#version 450 core\n')
        for path in paths:
            for line in (Path('src') / path).read_bytes().splitlines():
                line = line.partition(b'//')[0].strip()
                if line:
                    data.extend(line + b'\n')
        data.append(0)
    packed = compress(data)
    Path('build/shaders.lz').write_bytes(packed)
    labels.append(f'shaderBytes equ {len(data)}')
    Path('build/shaders.inc').write_text('\n'.join(labels)+'\n')
    print(f'GLSL: {len(data)} bytes -> {len(packed)} bytes')


if __name__ == '__main__':
    shaders()
