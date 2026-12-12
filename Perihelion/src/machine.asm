%include "plasma.asm"
 ; Local coordinates U,V along projected major and minor axes.
 ; Sphere trace five separate tori, keeping nearest surface depth.
 xor esi,esi
.nextRing:
 vbroadcastss zmm0,[.orbits+rsi]
 vbroadcastss zmm1,[.orbits+rsi+4]
 vfmadd231ps zmm0,zmm1,zmm24
 rotate zmm2,zmm3,zmm12,zmm13,zmm0
 vbroadcastss zmm0,[.orbits+rsi+8]
 vbroadcastss zmm1,[.orbits+rsi+12]
 vfmadd231ps zmm0,zmm1,zmm24
 wave zmm4,zmm0
 addf zmm0,zmm0,0.25
 wave zmm5,zmm0
 vbroadcastss zmm6,[.orbits+rsi+16]
 vbroadcastss zmm7,[.orbits+rsi+20]
 addf zmm8,zmm6,zmm7
 mul zmm8,zmm8,zmm8
 subf zmm8,zmm8,zmm15
 vcmpps k2,zmm8,zmm31,14
 kortestw k2,k2
 jz .skip
 vmaxps zmm8,zmm8,zmm31
 vsqrtps zmm8,zmm8
 mul zmm9,zmm2,zmm2
 mov ecx,26
.trace:
 mul zmm0,zmm3,zmm5
 vfmadd231ps zmm0,zmm8,zmm4
 mul zmm1,zmm8,zmm5
 vfnmadd231ps zmm1,zmm3,zmm4
 vmovaps zmm10,zmm9
 square zmm10,zmm0
 vsqrtps zmm10,zmm10
 subf zmm11,zmm10,zmm6
 mul zmm14,zmm11,zmm11
 square zmm14,zmm1
 vsqrtps zmm14,zmm14
 subf zmm14,zmm14,zmm7
 subf zmm8,zmm8,zmm14
 F zmm19,0.0004
 vcmpps k6,zmm14,zmm19,14
 ; rear intersections can be as deep as -R
 subf zmm19,zmm31,zmm6
 vcmpps k5,zmm8,zmm19,14
 kandw k5,k5,k6
 kandw k5,k5,k2
 kortestw k5,k5
 jz .hit
 dec ecx
 jnz .trace
.hit:
 F zmm19,0.0015
 vcmpps k5,zmm14,zmm19,1
 kandw k2,k2,k5
 get zmm19,12
 vcmpps k5,zmm8,zmm19,14
 kandw k2,k2,k5
 kortestw k2,k2
 jz .skip
 vmovaps zmm19{k2},zmm8
 save 12,zmm19
 ; major circle direction, tube normal and view-facing component
 vrcp14ps zmm10,zmm10
 mul zmm2,zmm2,zmm10
 mul zmm0,zmm0,zmm10
 vrcp14ps zmm9,zmm7
 mul zmm11,zmm11,zmm9
 mul zmm1,zmm1,zmm9
 mul zmm10,zmm0,zmm11
 mul zmm14,zmm10,zmm4
 vfmadd231ps zmm14,zmm1,zmm5
 sat zmm14
 ; engraved repetitions by complex exponentiation
 mul zmm9,zmm24,0.072
 rotate zmm7,zmm8,zmm2,zmm0,zmm9
%rep 6
 mul zmm9,zmm7,zmm7
 vfnmadd231ps zmm9,zmm8,zmm8
 mul zmm8,zmm8,zmm7
 addf zmm8,zmm8,zmm8
 vmovaps zmm7,zmm9
%endrep
 ; reflected studio strips, dark brass and hot inner bounce
 mul zmm9,zmm2,zmm11
 mul zmm19,zmm10,zmm5
 vfnmadd231ps zmm19,zmm1,zmm4
 mul zmm9,zmm9,-0.56
 mul zmm19,zmm19,0.83
 addf zmm9,zmm9,zmm19
 mul zmm9,zmm9,zmm14
 subf zmm3,zmm9,0.28
 mul zmm3,zmm3,zmm3
 glow zmm4,zmm3,990.0
 addf zmm3,zmm9,0.34
 mul zmm3,zmm3,zmm3
 glow zmm5,zmm3,225.0
 subf zmm3,zmm31,zmm11
 sat zmm3
 mul zmm3,zmm3,zmm3
 mul zmm6,zmm14,zmm14
 glow zmm6,zmm6,55.0
 addf zmm4,zmm4,zmm6
%include "inlay.asm"
%macro brass 6
 mul zmm8,zmm4,%2
 mul zmm9,zmm5,%3
 addf zmm8,zmm8,zmm9
 mul zmm9,zmm3,%4
 addf zmm8,zmm8,zmm9
 addf zmm8,zmm8,%5
 mul zmm8,zmm8,zmm6
 mul zmm9,zmm7,%6
 addf zmm8,zmm8,zmm9
 vmovaps %1{k2},zmm8
%endmacro
 brass zmm16,2.87,0.082,2.83,0.056,0.12
 brass zmm17,1.26,0.135,0.33,0.024,3.6
 brass zmm18,0.43,0.19,0.021,0.015,5.8
.skip:
 add esi,24
 cmp esi,.orbitsEnd-.orbits
 jb .nextRing
%include "satellites.asm"
 get zmm0,12
 vmovups [rdi+depth-frame],zmm0
 ; anamorphic light across the lens
 mul zmm0,zmm13,zmm13
 mul zmm0,zmm0,500.0
 addf zmm0,zmm0,zmm15
 glow zmm1,zmm0,2.7
 color zmm1,0.54,0.091,0.013
 jmp .finish
section .rodata
.orbits:
 dd 0.1,0.029,0.0,0.064,0.57,0.043
 dd 0.0,-0.024,0.16,0.043,0.74,0.066
 dd 0.18,0.016,0.2,-0.034,0.94,0.088
 dd 0.18,0.016,0.2,-0.034,1.081,0.018
 dd 0.0,-0.012,0.1,0.024,1.26,0.047
 dd 0.1,0.029,0.0,0.064,0.647,0.011
 dd 0.0,-0.024,0.16,0.043,0.83,0.013
 dd 0.0,-0.012,0.1,0.024,1.178,0.015
 dd 0.0,-0.012,0.1,0.024,1.354,0.012
.orbitsEnd:
section .text
