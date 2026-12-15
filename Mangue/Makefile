ASM      := nasm
ASMFLAGS := -Isrc/ -Ibuild/ -felf64
LD       := ld
LDFLAGS  := -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2
LIBS     := -l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc

TARGET   := build/mangue
OBJ      := $(TARGET).o
SHADERS  := shaders/common.glsl shaders/quad.vert shaders/scene.frag shaders/volumetric.frag shaders/blur.frag shaders/post.frag
SH_INC   := build/shaders.inc
SH_BIN   := build/shaders.bin
SRCS     := src/main.asm src/gpu.asm src/score.asm

.PHONY: all run check test stills movie uhd package clean

all: $(TARGET)

$(SH_INC) $(SH_BIN): $(SHADERS) tools/pack_shaders.py
	@mkdir -p build
	python3 tools/pack_shaders.py $(SH_INC) $(SH_BIN) $(SHADERS)

$(OBJ): $(SRCS) $(SH_INC) $(SH_BIN)
	@mkdir -p build
	$(ASM) $(ASMFLAGS) src/main.asm -o $(OBJ)

$(TARGET): $(OBJ)
	$(LD) $(LDFLAGS) -o $@ $@.o $(LIBS)
	@SZ=$$(stat -c%s $(TARGET)); \
	echo "Built $(TARGET): $$SZ bytes (limit 65536, $$((65536 - $$SZ)) bytes spare)"; \
	test $$SZ -le 65536

run: $(TARGET)
	./$(TARGET)

check: $(TARGET)
	@SZ=$$(stat -c%s $(TARGET)); \
	if [ $$SZ -gt 65536 ]; then echo "FAIL: binary $$SZ > 65536"; exit 1; fi; \
	echo "OK: binary size $$SZ <= 65536 bytes"
	@readelf -l $(TARGET) | grep -q 'GNU_STACK.*RWE' && { echo "FAIL: executable stack"; exit 1; } || echo "OK: non-executable stack"
	@bash tests/verify.sh --quick

test: $(TARGET)
	@bash tests/verify.sh

stills: $(TARGET)
	@mkdir -p docs
	./$(TARGET) 630  | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/roots.jpg 2>/dev/null
	./$(TARGET) 1620 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/tide.jpg 2>/dev/null
	./$(TARGET) 2760 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/heron.jpg 2>/dev/null
	./$(TARGET) 3840 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/dusk.jpg 2>/dev/null
	@ls -lh docs/*.jpg

movie: $(TARGET)
	@mkdir -p dist build
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
		-c:a aac -b:a 192k -shortest dist/mangue-720p.mp4
	@rm -f build/audio.f32

uhd: $(TARGET)
	@mkdir -p dist build
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video 4k | ffmpeg -y -f rawvideo -pix_fmt rgba -s 3840x2160 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
		-c:a aac -b:a 192k -shortest dist/mangue-4k.mp4
	@rm -f build/audio.f32

package: check README.md
	@mkdir -p dist
	rm -f dist/mangue-linux-x86_64.zip
	zip -j -9 dist/mangue-linux-x86_64.zip $(TARGET) README.md
	@ls -lh dist/mangue-linux-x86_64.zip

clean:
	rm -rf build dist
