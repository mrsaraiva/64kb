ASM := nasm
ASMFLAGS := -felf64 -Isrc/ -Ibuild/ -Itools/kit/
LD := ld
LDFLAGS := -s -z noexecstack -z noseparate-code -z norelro -z nosectionheader --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2
LIBS := -l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc

BIN := build/dossel
OBJ := build/dossel.o
SHADERS := quad.vert noise.frag canopy.frag relief.frag shoots.frag scene.frag droplets.vert droplets.frag mist.frag composite.frag finish.frag
PARTS := $(SHADERS:%=build/%)

.PHONY: all run check test bench stills movie uhd web package clean

all: $(BIN)

build/events.glsl: src/events.inc tools/events.py
	@mkdir -p build
	python3 tools/events.py src/events.inc $@

# Every stage shares the scene functions. IO declares the shared varyings.
build/%.vert: shaders/%.vert shaders/common.glsl build/events.glsl
	@{ printf '#version 450 core\n#define IO out\n'; cat build/events.glsl shaders/common.glsl $<; } > $@

build/%.frag: shaders/%.frag shaders/common.glsl build/events.glsl
	@{ printf '#version 450 core\n#define IO in\n'; cat build/events.glsl shaders/common.glsl $<; } > $@

build/shaders_gen.inc: $(PARTS) tools/kit/pack.py
	python3 tools/kit/pack.py --shorten $@ \
		SHADER_QUAD       build/quad.vert \
		SHADER_NOISE      build/noise.frag \
		SHADER_CANOPY     build/canopy.frag \
		SHADER_RELIEF     build/relief.frag \
		SHADER_SHOOTS     build/shoots.frag \
		SHADER_SCENE      build/scene.frag \
		SHADER_DROPLETS_V build/droplets.vert \
		SHADER_DROPLETS   build/droplets.frag \
		SHADER_MIST       build/mist.frag \
		SHADER_COMPOSITE  build/composite.frag \
		SHADER_FINISH     build/finish.frag

$(OBJ): src/main.asm src/gpu.asm src/score.asm src/events.inc build/shaders_gen.inc tools/kit/cm.asm
	$(ASM) $(ASMFLAGS) src/main.asm -o $@

$(BIN): $(OBJ)
	$(LD) $(LDFLAGS) -o $@ $(OBJ) $(LIBS)
	@stat -c 'Binary size: %s bytes (target 51200, limit 65536)' $@

run: $(BIN)
	./$(BIN)

check: $(BIN)
	python3 tools/check.py ./$(BIN)

test: check
	python3 tools/check.py ./$(BIN) --full

bench: $(BIN)
	python3 tools/bench.py ./$(BIN)

web: $(BIN)
	python3 tools/build_web.py

stills: $(BIN)
	@mkdir -p docs
	./$(BIN) 456  | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/floor.jpg 2>/dev/null
	./$(BIN) 1380 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/trunk.jpg 2>/dev/null
	./$(BIN) 2640 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/morpho.jpg 2>/dev/null
	./$(BIN) 3600 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/canopy.jpg 2>/dev/null
	./$(BIN) 2640 4k | ffmpeg -y -f rawvideo -pix_fmt rgba -s 3840x2160 -i - -frames:v 1 -q:v 2 docs/morpho_4k.jpg 2>/dev/null
	@ls -lh docs/*.jpg

movie: $(BIN)
	@mkdir -p dist build
	./$(BIN) audio > build/audio.f32
	./$(BIN) video | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 14 -g 4080 -sc_threshold 0 -pix_fmt yuv420p \
		-c:a aac -b:a 192k -movflags +faststart -shortest dist/dossel-720p.mp4
	@rm -f build/audio.f32

uhd: $(BIN)
	@mkdir -p dist build
	./$(BIN) audio > build/audio.f32
	./$(BIN) video 4k | ffmpeg -y -f rawvideo -pix_fmt rgba -s 3840x2160 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 14 -g 4080 -sc_threshold 0 -pix_fmt yuv420p \
		-c:a aac -b:a 256k -movflags +faststart -shortest dist/dossel-4k.mp4
	@rm -f build/audio.f32

package: check README.md
	@mkdir -p dist
	@rm -f dist/dossel-linux-x86_64.zip
	zip -j dist/dossel-linux-x86_64.zip $(BIN) README.md

clean:
	rm -rf build/* dist/*
