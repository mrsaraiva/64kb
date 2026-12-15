CC      := gcc
NASM    := nasm
PYTHON  := python3
FFMPEG  := ffmpeg
TARGET  := build/infinitepress
ZIP_OUT := dist/infinitepress-linux-x86_64.zip

CFLAGS  := -Os -Wall -Wextra -Werror -std=c11 -ffunction-sections -fdata-sections \
           -fno-asynchronous-unwind-tables -fno-ident -fomit-frame-pointer
LDFLAGS := -s -Wl,-z,noexecstack,--hash-style=gnu,--gc-sections \
           -l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lm

.PHONY: all run check test stills movie uhd package clean

all: $(TARGET)

build/shaders.h: src/shader.vert src/shader.frag tools/pack_shaders.py
	@mkdir -p build
	$(PYTHON) tools/pack_shaders.py src/shader.vert src/shader.frag $@

build/dsp_x64.o: src/dsp_x64.asm
	@mkdir -p build
	$(NASM) -felf64 -o $@ $<

build/audio.o: src/audio.c src/audio.h
	@mkdir -p build
	$(CC) $(CFLAGS) -c -o $@ $<

build/main.o: src/main.c src/audio.h build/shaders.h
	@mkdir -p build
	$(CC) $(CFLAGS) -c -o $@ $<

$(TARGET): build/main.o build/audio.o build/dsp_x64.o
	$(CC) $(CFLAGS) -o $@ $^ $(LDFLAGS)
	@size_bytes=$$(stat -c%s $(TARGET)); \
	echo "Built $(TARGET): $$size_bytes bytes (limit: 65536 bytes)"; \
	test $$size_bytes -le 65536

run: $(TARGET)
	./$(TARGET)

check: $(TARGET)
	$(PYTHON) tools/verify.py $(TARGET)

stills: $(TARGET)
	@mkdir -p docs
	./$(TARGET) 720  | $(FFMPEG) -y -loglevel error -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/grid.jpg
	./$(TARGET) 1440 | $(FFMPEG) -y -loglevel error -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/musica.jpg
	./$(TARGET) 2430 | $(FFMPEG) -y -loglevel error -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/cutouts.jpg
	./$(TARGET) 3480 | $(FFMPEG) -y -loglevel error -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/poster.jpg
	@ls -lh docs/*.jpg

test: check stills

movie: $(TARGET)
	@mkdir -p dist build
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
		-c:a aac -b:a 192k -movflags +faststart dist/infinitepress-720p.mp4
	@rm -f build/audio.f32

uhd: $(TARGET)
	@mkdir -p dist build
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video 4k | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 3840x2160 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
		-c:a aac -b:a 256k -movflags +faststart dist/infinitepress-4k.mp4
	@rm -f build/audio.f32

package: $(TARGET) stills
	@mkdir -p dist
	rm -f $(ZIP_OUT)
	zip -j $(ZIP_OUT) $(TARGET) README.md
	@ls -lh $(ZIP_OUT)

clean:
	rm -rf build/* dist/*
