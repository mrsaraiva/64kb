CC      := gcc
CFLAGS  := -Os -std=c11 -Wall -Wextra -fno-asynchronous-unwind-tables -fno-ident \
           -ffunction-sections -fdata-sections -Ibuild -Isrc
LDFLAGS := -Wl,--gc-sections,-s,-z,noexecstack,--hash-style=gnu
LIBS    := -l:libSDL2-2.0.so.0 -lEGL -lGL -lm

SHADERS := shaders/quad.vert shaders/scene.frag shaders/resolve.frag shaders/bloom.frag shaders/post.frag
TARGET  := build/solaris

.PHONY: all run check test movie uhd package clean stills

all: $(TARGET)

build/shaders.h: $(SHADERS) tools/pack_shaders.py
	@mkdir -p build
	python3 tools/pack_shaders.py $@ $(SHADERS)

$(TARGET): src/main.c src/audio.c src/audio.h src/sdl_min.h build/shaders.h
	@mkdir -p build
	$(CC) $(CFLAGS) src/main.c src/audio.c $(LDFLAGS) $(LIBS) -o $@

run: $(TARGET)
	./$(TARGET)

check: $(TARGET)
	@size=$$(stat -c%s $(TARGET)); \
	echo "Binary size: $$size bytes (limit: 65536)"; \
	test $$size -le 65536
	@ldd $(TARGET)
	@echo "Checking black boundary frames 0 and 4319..."
	./$(TARGET) 0 | python3 -c "import sys; d=sys.stdin.buffer.read(); assert len(d)==1280*720*4; assert d == b'\x00\x00\x00\xff'*(1280*720), 'Frame 0 not pure black!'"
	./$(TARGET) 4319 | python3 -c "import sys; d=sys.stdin.buffer.read(); assert len(d)==1280*720*4; assert d == b'\x00\x00\x00\xff'*(1280*720), 'Frame 4319 not pure black!'"
	@echo "Checking invalid arg rejection..."
	@(! ./$(TARGET) -1 2>/dev/null)
	@(! ./$(TARGET) 4320 2>/dev/null)
	@(! ./$(TARGET) bogus 2>/dev/null)
	@(! ./$(TARGET) 100 8k 2>/dev/null)
	@echo "Checking audio vs music PCM..."
	python3 -c "import subprocess, struct, math; \
	a=subprocess.check_output(['./$(TARGET)', 'audio']); \
	m=subprocess.check_output(['./$(TARGET)', 'music']); \
	exp=72*48000*2*4; assert len(a)==exp and len(m)==exp; assert a!=m; \
	fa=struct.unpack('<'+'f'*(len(a)//4), a); \
	fm=struct.unpack('<'+'f'*(len(m)//4), m); \
	assert max(abs(x) for x in fa) <= 1.0 and max(abs(x) for x in fm) <= 1.0; \
	assert abs(sum(fa)/len(fa)) < 1e-3 and abs(sum(fm)/len(fm)) < 1e-3; \
	assert max(abs(x) for x in fa[-48000:]) < 0.01 and max(abs(x) for x in fm[-48000:]) < 0.01; \
	print('Audio/Music checks OK: peak_a=%.3f peak_m=%.3f' % (max(abs(x) for x in fa), max(abs(x) for x in fm)))"
	@echo "ALL CHECKS PASSED!"

test: $(TARGET)
	@echo "Checking deterministic single frame render + 4k render..."
	./$(TARGET) 1800 > build/f1800_a.rgba
	./$(TARGET) 1800 > build/f1800_b.rgba
	cmp build/f1800_a.rgba build/f1800_b.rgba
	rm -f build/f1800_a.rgba build/f1800_b.rgba
	./$(TARGET) 2460 4k | wc -c | grep -qx $$((3840*2160*4))
	@echo "Deterministic & 4K checks OK!"

stills: $(TARGET)
	@mkdir -p docs
	./$(TARGET) 600  | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/dawn.jpg
	./$(TARGET) 1620 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/sundial.jpg
	./$(TARGET) 2940 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/golden.jpg
	./$(TARGET) 3960 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/oculus.jpg

movie: $(TARGET)
	@mkdir -p build
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 60 -i - \
	  -f f32le -ar 48000 -ac 2 -i build/audio.f32 \
	  -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -c:a aac -b:a 256k build/solaris.mp4
	rm -f build/audio.f32

uhd: $(TARGET)
	@mkdir -p build
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video 4k | ffmpeg -y -f rawvideo -pix_fmt rgba -s 3840x2160 -r 60 -i - \
	  -f f32le -ar 48000 -ac 2 -i build/audio.f32 \
	  -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -c:a aac -b:a 320k build/solaris_4k.mp4
	rm -f build/audio.f32

package: $(TARGET) README.md
	@mkdir -p dist
	zip -j dist/solaris-linux-x86_64.zip $(TARGET) README.md

clean:
	rm -rf build dist
