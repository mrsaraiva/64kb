# Each demo owns its build. Discover one level of demo directories.
DEMOS := $(patsubst %/Makefile,%,$(wildcard */Makefile))
.PHONY: all check clean package
all check clean package:
	@set -e; for demo in $(DEMOS); do $(MAKE) -C "$$demo" $@; done
