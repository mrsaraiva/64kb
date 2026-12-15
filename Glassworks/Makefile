AS := nasm
ASFLAGS := -Isrc/ -Ibuild/ -felf64
LD := ld
LDFLAGS := -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2
LIBS := -l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc

BIN := build/glassworks
SHADERS := shaders/common.glsl shaders/quad.vert shaders/caustics.comp \
           shaders/caustics_splat.vert shaders/caustics_splat.frag \
           shaders/caustics_resolve.frag shaders/scene.frag shaders/bloom.frag shaders/post.frag
SHADER_BIN := build/shaders.bin
SHADER_INC := build/shaders.inc
ASMS := src/main.asm src/gpu.asm src/score.asm

.PHONY: all run check test movie uhd package stills clean

all: $(BIN)

$(SHADER_BIN) $(SHADER_INC): $(SHADERS) tools/pack_shaders.py
	@mkdir -p build
	python3 tools/pack_shaders.py $(SHADER_BIN) $(SHADER_INC) $(SHADERS)

$(BIN): $(ASMS) $(SHADER_BIN) $(SHADER_INC)
	@mkdir -p build
	$(AS) $(ASFLAGS) src/main.asm -o $@.o
	$(LD) $(LDFLAGS) -o $@ $@.o $(LIBS)
	@wc -c $@

run: $(BIN)
	./$(BIN)

check: $(BIN)
	@python3 tools/verify.py

test: check
	@python3 tools/verify.py --full

stills: $(BIN)
	@mkdir -p docs
	./$(BIN) 480  | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/furnace.jpg -loglevel error
	./$(BIN) 1620 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/spin.jpg    -loglevel error
	./$(BIN) 2760 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/caustics.jpg -loglevel error
	./$(BIN) 3840 | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/still.jpg   -loglevel error
	@ls -lh docs/*.jpg

movie: $(BIN)
	@mkdir -p dist
	./$(BIN) audio > build/audio.f32
	./$(BIN) video | ffmpeg -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset slow -crf 15 -pix_fmt yuv420p \
		-c:a aac -b:a 192k -shortest dist/glassworks-720p.mp4
	@rm -f build/audio.f32

uhd: $(BIN)
	@mkdir -p dist
	./$(BIN) audio > build/audio.f32
	./$(BIN) video 4k | ffmpeg -y -f rawvideo -pix_fmt rgba -s 3840x2160 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p \
		-c:a aac -b:a 256k -shortest dist/glassworks-4k.mp4
	@rm -f build/audio.f32

package: check
	@mkdir -p dist
	rm -f dist/glassworks-linux-x86_64.zip
	zip -j dist/glassworks-linux-x86_64.zip $(BIN) README.md
	unzip -t dist/glassworks-linux-x86_64.zip

clean:
	rm -rf build dist
