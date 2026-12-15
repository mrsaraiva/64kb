SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
all: build/shibuya1994
build dist:
	mkdir -p $@
build/shibuya1994: $(wildcard src/*) Makefile | build
	nasm -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/shibuya1994
	./$<
check test: build/shibuya1994
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/shibuya1994 | dist
	bash scripts/render.sh 720p
uhd: build/shibuya1994 | dist
	bash scripts/render.sh 4k
package: build/shibuya1994 | dist
	cd .. && zip -q -FS Shibuya1994/dist/Shibuya1994-linux-x86_64.zip LICENSE \
		Shibuya1994/{README.md,Makefile,src/*,docs/*.png,scripts/*.sh,build/shibuya1994}
clean:
	$(RM) build/shibuya1994 build/shibuya1994.o
