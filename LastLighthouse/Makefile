SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
all: build/lighthouse
build dist:
	mkdir -p $@
build/lighthouse: $(wildcard src/*) Makefile | build
	nasm -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/lighthouse
	./$<
check test: build/lighthouse
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/lighthouse | dist
	bash scripts/render.sh 720p
uhd: build/lighthouse | dist
	bash scripts/render.sh 4k
package: build/lighthouse | dist
	cd .. && zip -q -FS LastLighthouse/dist/lighthouse-linux-x86_64.zip LICENSE \
		LastLighthouse/{README.md,Makefile,src/*,docs/*.png,scripts/*.sh,build/lighthouse}
clean:
	$(RM) build/lighthouse build/lighthouse.o
