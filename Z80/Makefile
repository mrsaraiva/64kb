SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
all: build/z80
build dist:
	mkdir -p $@
build/z80: $(wildcard src/*) Makefile | build
	nasm -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/z80
	./$<
check test: build/z80
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/z80 | dist
	bash scripts/render.sh 720p
uhd: build/z80 | dist
	bash scripts/render.sh 4k
package: build/z80 | dist
	cd .. && zip -q -FS Z80/dist/z80-linux-x86_64.zip LICENSE \
		Z80/{README.md,Makefile,src/*,docs/*.png,scripts/*.sh,build/z80}
clean:
	$(RM) build/z80 build/z80.o
