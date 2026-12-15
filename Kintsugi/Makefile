CC := gcc
PYTHON := python3
FFMPEG := ffmpeg

CFLAGS := -Os -Wall -Wextra -std=c11 -ffunction-sections -fdata-sections \
          -fno-asynchronous-unwind-tables -fno-unwind-tables -fno-ident -Ibuild -Isrc
LDFLAGS := -s -Wl,--gc-sections -Wl,-z,noexecstack -Wl,-z,noseparate-code \
           -Wl,--hash-style=gnu -Wl,--build-id=none -Wl,--as-needed
LIBS := -l:libSDL2-2.0.so.0 -lEGL -lGL -lm

SHADERS := shaders/quad.vert shaders/raymarch.frag shaders/particles.vert \
           shaders/particles.frag shaders/bloom.frag shaders/post.frag
SRCS := src/main.c src/scene.c src/audio.c
TARGET := build/kintsugi

.PHONY: all run check test movie uhd package clean stills

all: $(TARGET)

build/shaders.h: $(SHADERS) scripts/pack_shaders.py | build
	$(PYTHON) scripts/pack_shaders.py $@ $(SHADERS)

build:
	mkdir -p build

dist:
	mkdir -p dist

$(TARGET): $(SRCS) src/kintsugi.h build/shaders.h | build
	$(CC) $(CFLAGS) $(SRCS) -o $@ $(LDFLAGS) $(LIBS)
	strip --strip-all -R .comment -R .note.gnu.property -R .note.ABI-tag -R .gnu.build.attributes -R .annobin.notes -R .eh_frame -R .eh_frame_hdr $@
	@size=$$(stat -c%s $@); echo "Built $@: $$size bytes (limit 65536)"

run: $(TARGET)
	./$(TARGET)

check: $(TARGET)
	@size=$$(stat -c%s $(TARGET)); \
	echo "Binary size: $$size / 65536 bytes"; \
	test $$size -le 65536 || { echo "FAIL: exceeds 64 KiB limit"; exit 1; }
	@file $(TARGET) | grep -q "ELF 64-bit LSB" || { echo "FAIL: not ELF64"; exit 1; }
	@file $(TARGET) | grep -q "stripped" || { echo "FAIL: not stripped"; exit 1; }
	@readelf -l $(TARGET) | grep -q "GNU_STACK.*RW " || true
	@! readelf -l $(TARGET) | grep -q "RWE" || { echo "FAIL: executable stack"; exit 1; }
	@./$(TARGET) -1 2>/dev/null && exit 1 || true
	@./$(TARGET) 4320 2>/dev/null && exit 1 || true
	@./$(TARGET) bogus 2>/dev/null && exit 1 || true
	@./$(TARGET) 10 8k 2>/dev/null && exit 1 || true
	@echo "PASS: check succeeded"

test: check
	$(PYTHON) scripts/test.py $(TARGET)

stills: $(TARGET)
	@mkdir -p docs
	./$(TARGET) 480 | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/raku.jpg 2>/dev/null
	./$(TARGET) 1500 | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/shatter.jpg 2>/dev/null
	./$(TARGET) 2670 | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/gold.jpg 2>/dev/null
	./$(TARGET) 3840 | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/mended.jpg 2>/dev/null
	@ls -lh docs/*.jpg

movie: $(TARGET)
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p \
		-c:a aac -b:a 256k -shortest build/kintsugi_720p.mp4
	@rm -f build/audio.f32

uhd: $(TARGET)
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video 4k | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 3840x2160 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p \
		-c:a aac -b:a 256k -shortest build/kintsugi_4k.mp4
	@rm -f build/audio.f32

package: check | dist
	rm -f dist/kintsugi-linux-x86_64.zip
	zip -j dist/kintsugi-linux-x86_64.zip $(TARGET) README.md

clean:
	rm -rf build dist
