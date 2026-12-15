SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
all: build/oscilloscope
build dist:
	mkdir -p $@
build/oscilloscope: $(wildcard src/*) Makefile | build
	nasm -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/oscilloscope
	./$<
check test: build/oscilloscope
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/oscilloscope | dist
	bash scripts/render.sh 720p
uhd: build/oscilloscope | dist
	bash scripts/render.sh 4k
package: build/oscilloscope | dist
	cd .. && zip -q -FS Oscilloscope/dist/oscilloscope-linux-x86_64.zip LICENSE \
		Oscilloscope/{README.md,Makefile,src/*,docs/*.png,scripts/*.sh,build/oscilloscope}
clean:
	$(RM) build/oscilloscope build/oscilloscope.o
