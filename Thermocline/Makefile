ASM := nasm
ASMFLAGS := -felf64 -Isrc/ -Ibuild/ -Itools/kit/
LD := ld
LDFLAGS := -s -z noexecstack -z noseparate-code -z norelro -z nosectionheader --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2
LIBS := -l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc

BIN := build/thermocline
OBJ := build/thermocline.o
SHADERS := shaders/sea.comp shaders/noise3d.comp shaders/quad.vert shaders/clouds.frag shaders/thermocline.frag shaders/post.frag

.PHONY: all run check test movie uhd package clean stills

all: $(BIN)

build/shaders_gen.inc: $(SHADERS) tools/kit/pack.py
	python3 tools/kit/pack.py --shorten $@ \
		SHADER_NOISE_COMP  shaders/noise3d.comp \
		SHADER_QUAD_VERT   shaders/quad.vert \
		SHADER_CLOUDS_FRAG shaders/clouds.frag \
		SHADER_MAIN_FRAG   shaders/thermocline.frag \
		SHADER_POST_FRAG   shaders/post.frag SHADER_SEA shaders/sea.comp

$(OBJ): src/main.asm src/gpu.asm src/score.asm build/shaders_gen.inc tools/kit/cm.asm
	@mkdir -p build
	$(ASM) $(ASMFLAGS) src/main.asm -o $@

$(BIN): $(OBJ)
	$(LD) $(LDFLAGS) -o $@ $(OBJ) $(LIBS)
	@stat -c 'Binary size: %s bytes (limit 65536)' $@

run: $(BIN)
	./$(BIN)

check: $(BIN)
	python3 tools/check.py ./$(BIN)

test: check
	python3 -c 'import subprocess; b="./$(BIN)"; uhd=subprocess.check_output([b,"0","4k"]); assert len(uhd)==3840*2160*4 and uhd==b"\x00\x00\x00\xff"*(3840*2160); print("[PASS] 4K frame 0 pure black & 3840x2160 RGBA8 byte count")'

stills: $(BIN)
	@mkdir -p docs
	./$(BIN) 630  | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/ocean.jpg 2>/dev/null
	./$(BIN) 1590 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/updraft.jpg 2>/dev/null
	./$(BIN) 2652 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/lightning.jpg 2>/dev/null
	./$(BIN) 3840 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -frames:v 1 -q:v 2 docs/stratosphere.jpg 2>/dev/null
	@ls -lh docs/*.jpg

movie: $(BIN)
	@mkdir -p dist build
	./$(BIN) audio > build/audio.f32
	./$(BIN) video | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
		-c:a aac -b:a 192k -shortest dist/thermocline-720p.mp4
	@rm -f build/audio.f32

uhd: $(BIN)
	@mkdir -p dist build
	./$(BIN) audio > build/audio.f32
	./$(BIN) video 4k | ffmpeg -y -f rawvideo -pix_fmt rgba -s 3840x2160 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
		-c:a aac -b:a 256k -shortest dist/thermocline-4k.mp4
	@rm -f build/audio.f32

package: check README.md
	@mkdir -p dist
	@rm -f dist/thermocline-linux-x86_64.zip
	zip -j dist/thermocline-linux-x86_64.zip $(BIN) README.md

clean:
	rm -rf build/* dist/*
