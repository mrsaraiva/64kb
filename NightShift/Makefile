NASM    := nasm
LD      := ld
PYTHON  := python3
FFMPEG  := ffmpeg
TARGET  := build/nightshift
ZIP_OUT := dist/nightshift-linux-x86_64.zip

.PHONY: all run check test stills movie uhd package clean

all: $(TARGET)

build/rag.bin: src/rag.py
	@mkdir -p build
	$(PYTHON) $< $@

build/shaders.inc: src/shader.vert src/shader.frag tools/pack_shaders.py
	@mkdir -p build
	$(PYTHON) tools/pack_shaders.py src/shader.vert src/shader.frag $@

$(TARGET).o: src/main.asm src/gpu.asm src/score.asm build/shaders.inc build/rag.bin
	@mkdir -p build
	$(NASM) -Isrc/ -Ibuild/ -felf64 -o $@ $<

$(TARGET): $(TARGET).o
	$(LD) -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 \
		-o $@ $< -l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size_bytes=$$(stat -c%s $(TARGET)); \
	echo "Built $(TARGET): $$size_bytes bytes (limit: 65536 bytes)"; \
	test $$size_bytes -le 65536

run: $(TARGET)
	./$(TARGET)

check: $(TARGET)
	$(PYTHON) tools/verify.py $(TARGET)

stills: $(TARGET)
	@mkdir -p docs
	./$(TARGET) 720  | $(FFMPEG) -y -loglevel error -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/gaslight.jpg
	./$(TARGET) 1656 | $(FFMPEG) -y -loglevel error -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/spark.jpg
	./$(TARGET) 2580 | $(FFMPEG) -y -loglevel error -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/ladder.jpg
	./$(TARGET) 3480 | $(FFMPEG) -y -loglevel error -f rawvideo -pix_fmt rgba -s 1280x720 -i - -q:v 2 docs/stars.jpg
	@ls -lh docs/*.jpg

test: check stills

movie: $(TARGET)
	@mkdir -p dist build
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 1280x720 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
		-c:a aac -b:a 192k -movflags +faststart dist/nightshift-720p.mp4
	@rm -f build/audio.f32

uhd: $(TARGET)
	@mkdir -p dist build
	./$(TARGET) audio > build/audio.f32
	./$(TARGET) video 4k | $(FFMPEG) -y -f rawvideo -pix_fmt rgba -s 3840x2160 -r 60 -i - \
		-f f32le -ar 48000 -ac 2 -i build/audio.f32 \
		-c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
		-c:a aac -b:a 256k -movflags +faststart dist/nightshift-4k.mp4
	@rm -f build/audio.f32

package: $(TARGET) stills
	@mkdir -p dist
	rm -f $(ZIP_OUT)
	zip -j $(ZIP_OUT) $(TARGET) README.md
	@ls -lh $(ZIP_OUT)

clean:
	rm -rf build/* dist/*
