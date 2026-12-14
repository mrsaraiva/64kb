SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
all: build/68000
build dist:
	mkdir -p $@
build/68000: $(wildcard src/*) Makefile | build
	nasm -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/68000
	./$<
check test: build/68000
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/68000 | dist
	bash scripts/render.sh 720p
uhd: build/68000 | dist
	bash scripts/render.sh 4k
package: build/68000 | dist
	cd .. && zip -q -FS 68000/dist/68000-linux-x86_64.zip LICENSE \
		68000/{README.md,Makefile,src/*,docs/*.png,scripts/*.sh,build/68000}
clean:
	$(RM) build/68000 build/68000.o
