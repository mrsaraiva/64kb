SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:

NASM ?= nasm
PLAYERS := build/perihelion build/perihelion-4k
SOURCES := $(wildcard src/*.asm)
.PHONY: all uhd run check test movie uploads package clean

all: build/perihelion
uhd: build/perihelion-4k

build dist:
	mkdir -p $@

build/perihelion-4k: override NASMFLAGS += -DUHD
$(PLAYERS): $(SOURCES) src/layout.ld Makefile | build
	$(NASM) -Isrc/ $(NASMFLAGS) -felf64 src/main.asm -o $@.o
	$(LD) -s -z noexecstack --hash-style=gnu -T src/layout.ld \
		-dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libgomp.so.1 -lc
	@bytes=$$(stat -c%s $@); echo "$@: $$bytes bytes"; test "$$bytes" -le 65536

run: build/perihelion
	bash scripts/cpu.sh
	./build/perihelion

check: $(PLAYERS)
	@for player in $^; do test "$$(stat -c%s $$player)" -le 65536; done
	@if bash scripts/cpu.sh; then bash scripts/test.sh; else echo 'Skipping runtime tests on this CPU'; fi

test: $(PLAYERS)
	bash scripts/cpu.sh
	bash scripts/test.sh

movie: build/perihelion | dist
	bash scripts/cpu.sh
	bash scripts/render.sh 720p

uploads: build/perihelion-4k | dist
	bash scripts/cpu.sh
	bash scripts/render.sh 4k

package: $(PLAYERS) | dist
	cd .. && zip -q -FS Perihelion/dist/perihelion-linux-x86_64.zip LICENSE \
		Perihelion/{README.md,Makefile,docs/cover.jpg,docs/shots.png,scripts/*.sh,src/*.asm,src/layout.ld,build/perihelion,build/perihelion-4k}

clean:
	$(RM) $(PLAYERS) $(addsuffix .o,$(PLAYERS))
