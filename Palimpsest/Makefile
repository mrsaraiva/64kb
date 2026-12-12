SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
all: build/palimpsest
build dist:
	mkdir -p $@
build/palimpsest: $(wildcard src/*) Makefile | build
	nasm -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/palimpsest
	./$<
check test: build/palimpsest
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/palimpsest | dist
	bash scripts/render.sh 720p
uhd: build/palimpsest | dist
	bash scripts/render.sh 4k
package: build/palimpsest | dist
	cd .. && zip -q -FS Palimpsest/dist/palimpsest-linux-x86_64.zip LICENSE \
		Palimpsest/{README.md,Makefile,src/*,docs/*.jpg,scripts/*.sh,build/palimpsest}
clean:
	$(RM) build/palimpsest build/palimpsest.o
