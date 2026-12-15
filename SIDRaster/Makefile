SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
all: build/sidraster
build dist:
	mkdir -p $@
build/sidraster: $(wildcard src/*) Makefile | build
	nasm -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/sidraster
	./$<
check test: build/sidraster
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/sidraster | dist
	bash scripts/render.sh 720p
uhd: build/sidraster | dist
	bash scripts/render.sh 4k
package: build/sidraster | dist
	cd .. && zip -q -FS SIDRaster/dist/sidraster-linux-x86_64.zip LICENSE \
		SIDRaster/{README.md,Makefile,src/*,docs/*.png,scripts/*.sh,build/sidraster}
clean:
	$(RM) build/sidraster build/sidraster.o
