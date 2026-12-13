SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
.DELETE_ON_ERROR:
.PHONY: all run test check package clean movie uhd
SHADERS := $(wildcard src/*.vert src/*.frag src/*.glsl)
all: build/sertao
build dist:
	mkdir -p $@
# Each shader is embedded verbatim after dropping line comments and indentation.
build/%: src/% Makefile | build
	sed -E 's,//.*,,;s/^ +//;/^$$/d' $< >$@
build/sertao: $(wildcard src/*.asm src/*.inc) $(SHADERS:src/%=build/%) Makefile | build
	nasm -Ibuild/ -Isrc/ -felf64 src/main.asm -o $@.o
	ld -s -z noexecstack -z noseparate-code --hash-style=gnu -dynamic-linker /lib64/ld-linux-x86-64.so.2 -o $@ $@.o \
		-l:libSDL2-2.0.so.0 -l:libEGL.so.1 -l:libGL.so.1 -lc
	@size=$$(stat -c%s $@); echo "$@: $$size bytes"; test "$$size" -le 65536

run: build/sertao
	./$<
check test: build/sertao
	test $$(stat -c%s $<) -le 65536
	bash scripts/test.sh
movie: build/sertao | dist
	bash scripts/render.sh 720p
uhd: build/sertao | dist
	bash scripts/render.sh 4k
package: build/sertao | dist
	cd .. && zip -q -FS Sertao/dist/sertao-linux-x86_64.zip LICENSE \
		Sertao/{README.md,PLAN.md,Makefile,src/*,docs/*.jpg,scripts/*.sh,build/sertao}
clean:
	$(RM) build/sertao build/sertao.o $(SHADERS:src/%=build/%)
