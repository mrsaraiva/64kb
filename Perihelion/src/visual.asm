; Sixteen orthographic camera rays at once. All lengths in half-heights.
%macro F 2
 section .rodata
 %%v dd %2
 section .text
 vbroadcastss %1,[%%v]
%endmacro
%macro op 4
 %ifnid %4
 section .rodata
 %%v dd %4
 section .text
 %1 %2,%3,[%%v]{1to16}
 %else
 %1 %2,%3,%4
 %endif
%endmacro
%macro mul 3
 op vmulps,%1,%2,%3
%endmacro
%macro addf 3
 op vaddps,%1,%2,%3
%endmacro
%macro subf 3
 op vsubps,%1,%2,%3
%endmacro
%macro sat 1
 vmaxps %1,%1,zmm31
 vminps %1,%1,zmm30
%endmacro
%macro absf 2
 vpandd %1,%2,[absMask]{1to16}
%endmacro
%macro save 2
 vmovups [rsp+(%1)*64],%2
%endmacro
%macro get 2
 vmovups %1,[rsp+(%2)*64]
%endmacro
%macro square 2
 vfmadd231ps %1,%2,%2
%endmacro
; parabolic sine in cycles, with minimax correction. scratch 27-28
%macro wave 2
 vrndscaleps zmm27,%2,0
 subf %1,%2,zmm27
 absf zmm27,%1
 mul zmm27,zmm27,-16.0
 addf zmm27,zmm27,8.0
 mul %1,%1,zmm27
 absf zmm28,%1
 mul zmm28,zmm28,0.225
 addf zmm28,zmm28,0.775
 mul %1,%1,zmm28
%endmacro
%macro rotate 5
 wave zmm25,%5
 addf zmm26,%5,0.25
 wave zmm26,zmm26
 mul %1,%3,zmm26
 vfnmadd231ps %1,%4,zmm25
 mul %2,%4,zmm26
 vfmadd231ps %2,%3,zmm25
%endmacro
%macro color 4
 mul zmm29,%1,%2
 addf zmm16,zmm16,zmm29
 mul zmm29,%1,%3
 addf zmm17,zmm17,zmm29
 mul zmm29,%1,%4
 addf zmm18,zmm18,zmm29
%endmacro
%macro localColor 4-5 k4
 vmovaps zmm25{%5}{z},%1
 color zmm25,%2,%3,%4
%endmacro
%macro dim 1
 mul zmm16,zmm16,%1
 mul zmm17,zmm17,%1
 mul zmm18,zmm18,%1
%endmacro
%macro glow 3
 mul %1,%2,%3
 addf %1,%1,zmm30
 vrcp14ps %1,%1
%endmacro
%macro fetch 3
 kxnorw k1,k1,k1
 vgatherdps %1{k1},[noise+%2*4+%3]
%endmacro
section .rodata
align 64
lanes:
%assign lane 0
%rep 16
 dd lane-W/2
%assign lane lane+1
%endrep
absMask dd 0x7fffffff
wrap dd 511
; Camera X Y zoom roll and their total travel in four seconds
%macro shot 8
 dd %1,%2,%3,%4,%5,%6,%7,%8
%endmacro
shots:
 shot 0.5,0.02,0.76,-0.045,-0.42,0.0,0.13,0.02
 shot 1.42,-0.93,1.85,0.07,-0.9,0.72,-0.35,-0.05
 shot -0.38,0.386,0.46,0.032,0.57,0.075,-0.08,-0.018
 shot 0.0,0.0,0.72,0.0,0.0,0.0,0.13,0.07
 shot 0.72,-0.53,1.55,-0.06,-1.55,0.77,0.45,0.15
 shot -0.48,0.16,0.57,0.13,0.76,-0.1,-0.14,-0.18
 shot 0.05,0.44,0.386,0.0,-0.12,-0.049,-0.185,0.03
 shot 0.0,0.35,0.34,0.0,0.0,0.04,-0.1,0.0
section .text
; Cubic periodic lattice. Input 0,1 output 2 in [-.5,.5]
sample:
 vrndscaleps zmm3,zmm0,1
 vrndscaleps zmm4,zmm1,1
 subf zmm5,zmm0,zmm3
 subf zmm6,zmm1,zmm4
 ; Cubic lattice interpolation preserves slope at cell boundaries.
 mul zmm7,zmm5,-2.0
 addf zmm7,zmm7,3.0
 mul zmm5,zmm5,zmm5
 mul zmm5,zmm5,zmm7
 mul zmm8,zmm6,-2.0
 addf zmm8,zmm8,3.0
 mul zmm6,zmm6,zmm6
 mul zmm6,zmm6,zmm8
 vcvtps2dq zmm3,zmm3
 vcvtps2dq zmm4,zmm4
 vpandd zmm3,zmm3,[wrap]{1to16}
 vpandd zmm4,zmm4,[wrap]{1to16}
 vpaddd zmm3,zmm3,zmm4
 vpslld zmm4,zmm4,9
 vpaddd zmm3,zmm3,zmm4
 fetch zmm2,zmm3,0
 fetch zmm7,zmm3,4
 fetch zmm8,zmm3,2052
 fetch zmm9,zmm3,2056
 subf zmm7,zmm7,zmm2
 subf zmm9,zmm9,zmm8
 vfmadd231ps zmm2,zmm7,zmm5
 vfmadd231ps zmm8,zmm9,zmm5
 subf zmm8,zmm8,zmm2
 vfmadd231ps zmm2,zmm8,zmm6
 subf zmm2,zmm2,1.5
 ret
cloud:
 vmovaps zmm10,zmm31
 vmovaps zmm11,zmm30
 mov ecx,7
.oct:
 call sample
 vfmadd231ps zmm10,zmm11,zmm2
 mul zmm11,zmm11,0.59
 mul zmm3,zmm0,1.61
 mul zmm4,zmm1,1.23
 subf zmm3,zmm3,zmm4
 mul zmm1,zmm1,1.61
 mul zmm0,zmm0,1.23
 addf zmm1,zmm1,zmm0
 vmovaps zmm0,zmm3
 loop .oct
 ret
%include "terrain.asm"
worker:
 sub rsp,64*64+8
 vpxord zmm31,zmm31,zmm31
 F zmm30,1.0
 mov eax,[ticks]
 xor edx,edx
 mov ecx,240
 div ecx
 mov r8d,eax
 shl eax,5
 vpbroadcastd zmm23,edx
 vcvtdq2ps zmm23,zmm23
 mul zmm23,zmm23,0.00416666667
 vpbroadcastd zmm24,[ticks]
 vcvtdq2ps zmm24,zmm24
 mul zmm24,zmm24,0.0166666667
%assign i 0
%rep 4
 vbroadcastss zmm0,[shots+rax+i*4+16]
 mul zmm0,zmm0,zmm23
 vaddps zmm0,zmm0,[shots+rax+i*4]{1to16}
 save i,zmm0
%assign i i+1
%endrep
.line:
 mov eax,1
 lock xadd [row],eax
 cmp eax,H
 jae .end
 imul edx,eax,W*4
 lea rdi,[frame+rdx]
 neg eax
 add eax,H/2
 vpbroadcastd zmm22,eax
 vcvtdq2ps zmm22,zmm22
 mul zmm22,zmm22,INV_H
 vmovdqa32 zmm21,[lanes]
 mov r9d,W/16
 save 60,zmm22
.pixel:
 mov r10d,2
 vmovaps zmm0,zmm31
 save 61,zmm0
 save 62,zmm0
 save 63,zmm0
.ray:
 get zmm22,60
 vcvtdq2ps zmm20,zmm21
 mul zmm20,zmm20,INV_H
 vbroadcastss zmm0,[jitter+r10*4-4]
 addf zmm20,zmm20,zmm0
 addf zmm22,zmm22,zmm0
 mul zmm15,zmm20,zmm20
 square zmm15,zmm22
 save 4,zmm15
 vmovaps zmm14,zmm22
 cmp r8d,2
 je .water
 cmp r8d,6
 jb .dry
.water:
 addf zmm13,zmm22,0.12
 vcmpps k2,zmm13,zmm31,1
 kortestw k2,k2
 jz .dry
 absf zmm13,zmm13
 mul zmm0,zmm20,6.0
 mul zmm1,zmm13,95.0
 mul zmm2,zmm24,1.8
 subf zmm1,zmm1,zmm2
 call cloud
 mul zmm10,zmm10,0.23
 addf zmm12,zmm13,0.04
 vfmadd231ps zmm13,zmm12,zmm10
 subf zmm14,zmm13,0.12
.dry:
 save 5,zmm14
 get zmm0,0
 get zmm1,1
 subf zmm2,zmm20,zmm0
 subf zmm3,zmm14,zmm1
 get zmm4,3
 rotate zmm12,zmm13,zmm2,zmm3,zmm4
 get zmm5,2
 vdivps zmm12,zmm12,zmm5
 vdivps zmm13,zmm13,zmm5
 save 6,zmm12
 save 7,zmm13
 mul zmm15,zmm12,zmm12
 square zmm15,zmm13
 save 8,zmm15
 ; drifting dust lane and emission clouds
 mul zmm0,zmm20,1.8
 mul zmm1,zmm20,1.3
 mul zmm2,zmm14,3.5
 addf zmm1,zmm1,zmm2
 mul zmm2,zmm24,0.039
 addf zmm0,zmm0,zmm2
 vpbroadcastd zmm3,r8d
 vcvtdq2ps zmm3,zmm3
 mul zmm3,zmm3,9.7
 addf zmm0,zmm0,zmm3
 save 9,zmm0
 save 10,zmm1
 call cloud
 get zmm0,9
 get zmm1,10
 mul zmm3,zmm10,1.4
 addf zmm0,zmm0,zmm3
 addf zmm1,zmm1,zmm10
 save 11,zmm10
 call cloud
 get zmm3,11
 addf zmm4,zmm10,zmm3
 addf zmm4,zmm4,0.98
 vmaxps zmm4,zmm4,zmm31
 mul zmm4,zmm4,zmm4
 get zmm5,10
 mul zmm5,zmm5,zmm5
 glow zmm6,zmm5,0.45
 mul zmm4,zmm4,zmm6
 F zmm16,0.004
 F zmm17,0.008
 F zmm18,0.019
 color zmm4,0.018,0.092,0.132
 mul zmm7,zmm4,zmm4
 color zmm7,0.036,0.009,0.001
 ; two populations of stars
%macro stars 3
 mul zmm0,zmm20,%1
 mul zmm1,zmm14,%1
 mul zmm2,zmm24,%2
 addf zmm0,zmm0,zmm2
 vrndscaleps zmm3,zmm0,0
 vrndscaleps zmm4,zmm1,0
 subf zmm0,zmm0,zmm3
 subf zmm1,zmm1,zmm4
 vcvtps2dq zmm3,zmm3
 vcvtps2dq zmm4,zmm4
 vpslld zmm4,zmm4,9
 vpaddd zmm3,zmm3,zmm4
 vpslld zmm3,zmm3,14
 vpsrld zmm3,zmm3,14
 fetch zmm5,zmm3,0
 fetch zmm6,zmm3,8
 fetch zmm7,zmm3,12
 subf zmm5,zmm5,1.5
 subf zmm6,zmm6,1.5
 subf zmm0,zmm0,zmm5
 subf zmm1,zmm1,zmm6
 mul zmm0,zmm0,zmm0
 square zmm0,zmm1
 glow zmm1,zmm0,%3
 subf zmm7,zmm7,1.84
 vmaxps zmm7,zmm7,zmm31
 mul zmm7,zmm7,zmm7
 mul zmm7,zmm7,zmm1
 color zmm7,95.0,106.0,130.0
%endmacro
 stars 37.0,0.41,1200.0
 stars 12.0,0.23,3300.0
 cmp r8d,3
 jb .planet
 cmp r8d,6
 jb .machine
 ja .planet
%include "aurora.asm"
 jmp .machine
.planet:
 cmp r8d,2
 jne .noMeteors
%include "comets.asm"
.noMeteors:
%include "planet.asm"
 jmp .finish
.machine:
 cmp r8d,5
 jne .normal
%include "transit.asm"
.normal:
%include "machine.asm"
.finish:
 cmp r8d,2
 je .reflect
 cmp r8d,6
 jb .grade
.reflect:
%include "fjord.asm"
 addf zmm1,zmm22,0.12
 vcmpps k2,zmm1,zmm31,1
 mul zmm2,zmm1,-2.4
 glow zmm2,zmm2,1.0
 mul zmm2,zmm2,0.72
 vmovaps zmm3,zmm30
 vmovaps zmm3{k2},zmm2
 dim zmm3
%include "shore.asm"
.grade:
 cmp r8d,7
 jne .film
%include "title.asm"
.film:
%include "lens.asm"
 get zmm0,4
 glow zmm1,zmm0,0.41
 dim zmm1
 ; exposure envelope
 mul zmm2,zmm24,1.6
 F zmm3,32.0
 subf zmm3,zmm3,zmm24
 vminps zmm2,zmm2,zmm3
 sat zmm2
 mul zmm2,zmm2,zmm2
 dim zmm2
%assign i 0
%rep 3
%assign j i+16
 vaddps zmm%[j],zmm%[j],[rsp+(61+i)*64]
 save 61+i,zmm%[j]
%assign i i+1
%endrep
 dec r10d
 jnz .ray
%assign i 0
%rep 3
%assign j i+16
 mul zmm%[j],zmm%[j],0.5
 vmovaps [rdi+linear-frame+i*W*H*4],zmm%[j]
%assign i i+1
%endrep
 add rdi,64
 vpsubd zmm21,zmm21,[step]{1to16}
 dec r9d
 jnz .pixel
 jmp .line
.end:
 vzeroupper
 add rsp,64*64+8
 ret
section .rodata
jitter dd -JITTER,JITTER
step dd -16
section .text
