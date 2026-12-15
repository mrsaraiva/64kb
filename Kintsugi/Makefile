NASM := nasm
LD := ld
PYTHON := python3
FFMPEG := ffmpeg

SHADERS := shaders/quad.vert shaders/raymarch.frag shaders/particles.vert \
           shaders/particles.frag shaders/bloom.frag shaders/post.frag
ASMS := src/main.asm src/math.asm src/scene.asm src/score.asm src/gpu.asm
TARGET := build/kintsugi

.PHONY: all run check test movie uhd package clean stills

all: $(TARGET)

build/shaders.inc: $(SHADERS) scripts/pack_shaders.py | build
	$(PYTHON) scripts/pack_shaders.py $@ $(SHADERS)

build:
	mkdir -p build

dist:
	mkdir -p dist

$(TARGET).o: $(ASMS) build/shaders.inc | build
	$(NASM) -Isrc/ -Ibuild/ -felf64 src/main.asm -o $@

$(TARGET): $(TARGET).o
	$(LD) -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 \
		-o $@ $< -l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "Built $@: $$size bytes (limit 65536)"

run: $(TARGET)
	./$(TARGET)

check: $(TARGET)
	@size=$$(stat -c%s $(TARGET)); \
	echo "Binary size: $$size / 65536 bytes"; \
	test $$size -le 65536 || { echo "FAIL: exceeds 64 KiB limit"; exit 1; }
	@file $(TARGET) | grep -q "ELF 64-bit LSB" || { echo "FAIL: not ELF64"; exit 1; }
	@file $(TARGET) | grep -q "stripped" || { echo "FAIL: not stripped"; exit 1; }
	@! readelf -l $(TARGET) | grep -q "RWE" || { echo "FAIL: executable stack"; exit 1; }
	@! readelf -d $(TARGET) | grep -q "libm.so.6" || { echo "FAIL: libm linked"; exit 1; }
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
