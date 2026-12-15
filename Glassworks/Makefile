CC := gcc
CFLAGS := -Os -std=c11 -Wall -Wextra -Wno-unused-parameter -Ibuild \
          -fno-asynchronous-unwind-tables -fno-ident \
          -ffunction-sections -fdata-sections
LDFLAGS := -Wl,--gc-sections,-s,-z,noexecstack,--hash-style=gnu,-z,noseparate-code,--build-id=none
LIBS := -l:libSDL2-2.0.so.0 -lEGL -lGL -lm

BIN := build/glassworks
SHADERS := shaders/common.glsl shaders/quad.vert shaders/caustics.comp \
           shaders/caustics_splat.vert shaders/caustics_splat.frag \
           shaders/caustics_resolve.frag shaders/scene.frag shaders/bloom.frag shaders/post.frag
SHADER_HDR := build/shaders.h
SRCS := src/main.c src/audio.c

.PHONY: all run check test movie uhd package stills clean

all: $(BIN)

$(SHADER_HDR): $(SHADERS) tools/pack_shaders.py
	@mkdir -p build
	python3 tools/pack_shaders.py $@ $(SHADERS)

$(BIN): $(SRCS) src/audio.h $(SHADER_HDR)
	@mkdir -p build
	$(CC) $(CFLAGS) $(SRCS) -o $@ $(LDFLAGS) $(LIBS)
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
