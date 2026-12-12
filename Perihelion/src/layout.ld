/* Keep constants with read-only metadata before the executable pages.
   Older GNU ld layouts otherwise spend an extra 4 KiB on alignment. */
SECTIONS {
  .rodata : { *(.rodata) }
  .eh_frame : { *(.eh_frame) }
}
INSERT AFTER .rela.plt;
