SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
all: build/redline
build dist:
	mkdir -p $@
build/redline: $(wildcard src/*) Makefile | build
	nasm -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/redline
	./$<
check test: build/redline
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/redline | dist
	bash scripts/render.sh 720p
uhd: build/redline | dist
	bash scripts/render.sh 4k
package: build/redline | dist
	cd .. && zip -q -FS Redline/dist/redline-linux-x86_64.zip LICENSE \
		Redline/{README.md,Makefile,src/*,docs/*.png,scripts/*.sh,build/redline}
clean:
	$(RM) build/redline build/redline.o
