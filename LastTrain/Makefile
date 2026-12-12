SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
all: build/lasttrain
build dist:
	mkdir -p $@
build/lasttrain: $(wildcard src/*) Makefile | build
	nasm -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/lasttrain
	./$<
check test: build/lasttrain
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/lasttrain | dist
	bash scripts/render.sh 720p
uhd: build/lasttrain | dist
	bash scripts/render.sh 4k
package: build/lasttrain | dist
	cd .. && zip -q -FS LastTrain/dist/lasttrain-linux-x86_64.zip LICENSE \
		LastTrain/{README.md,Makefile,src/*,docs/*.jpg,scripts/*.sh,build/lasttrain}
clean:
	$(RM) build/lasttrain build/lasttrain.o
