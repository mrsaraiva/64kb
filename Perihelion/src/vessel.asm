; Survey vessel. The camera moves away from the stern. Local +X is aft,
; +Y is up and +Z starboard. The four subpixels share a 2x depth image.
%define SW (2*W)
%define SH (2*H)
%define SB (SW*SH*4)
section .bss
alignb 64
resd SW*16*SCALE
hullZ resd SW*SH
resd SW*16*SCALE
hullID resd SW*SH
projection resd 16*12
section .rodata
align 64
pixelX dd 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15
clearDepth dd -65536.0
%include "survey.asm"
section .text
vessel:
 sub rsp,64*32
 mov edi,hullZ
 mov ecx,SW*SH
 mov eax,[clearDepth]
 rep stosd
 vpxord zmm31,zmm31,zmm31
 F zmm30,1.0
 lea eax,[rbp-240]
 vpbroadcastd zmm24,eax
 vcvtdq2ps zmm24,zmm24
 mul zmm24,zmm24,0.0041666667
 mul zmm0,zmm24,0.078
 addf zmm0,zmm0,0.092
 wave zmm1,zmm0
 addf zmm0,zmm0,0.25
 wave zmm2,zmm0
 mul zmm0,zmm24,-0.042
 addf zmm0,zmm0,0.079
 wave zmm3,zmm0
 addf zmm0,zmm0,0.25
 wave zmm4,zmm0
 ; Rows of the orthographic projection
 save 0,zmm2
 save 1,zmm31
 subf zmm5,zmm31,zmm1
 save 2,zmm5
 mul zmm5,zmm1,zmm3
 save 3,zmm5
 subf zmm5,zmm31,zmm4
 save 4,zmm5
 mul zmm5,zmm2,zmm3
 save 5,zmm5
 mul zmm5,zmm1,zmm4
 save 6,zmm5
 save 7,zmm3
 mul zmm5,zmm2,zmm4
 save 8,zmm5
 ; scale, translation in the high resolution buffer
 mul zmm5,zmm24,1.93
 addf zmm5,zmm5,zmm30
 vrcp14ps zmm5,zmm5
 mul zmm5,zmm5,4.31
%ifdef UHD
 mul zmm5,zmm5,3.0
%endif
 save 9,zmm5
 mul zmm6,zmm24,-1460.0
 addf zmm6,zmm6,2060.0
%ifdef UHD
 mul zmm6,zmm6,3.0
%endif
 save 10,zmm6
 mul zmm7,zmm24,-526.0
 addf zmm7,zmm7,1110.0
%ifdef UHD
 mul zmm7,zmm7,3.0
%endif
 save 11,zmm7
 ; depth as a linear function of screen x and y for each slab
%assign i 0
%rep 3
 get zmm0,6+i
 vrcp14ps zmm1,zmm0
 save 12+i,zmm1
 get zmm2,i
 get zmm3,i+3
 mul zmm2,zmm2,zmm1
 mul zmm3,zmm3,zmm1
 save 15+i,zmm2
 save 18+i,zmm3
%assign i i+1
%endrep
%assign i 0
%rep 12
 get zmm0,i
 vmovaps [projection+i*64],zmm0
%assign i i+1
%endrep
 mov esi,parts
 ; Bounds are also used for projected fragments in debris.asm.
.part:
 ; signed 16-bit coordinates in quarter units
 vpmovsxwd ymm0,[rsi]
 vcvtdq2ps ymm0,ymm0
 get zmm1,9
 mul zmm1,zmm1,0.25
 mul zmm0,zmm0,zmm1
 vmovups [rsp+21*64],zmm0
%assign i 0
%rep 6
%assign j i+1
 vbroadcastss zmm%[j],[rsp+21*64+4*i]
%assign i i+1
%endrep
%assign i 0
%rep 3
%assign j i+7
%assign k i+10
 get zmm13,3*i
 get zmm14,3*i+1
 get zmm15,3*i+2
 mul zmm%[j],zmm1,zmm13
 vfmadd231ps zmm%[j],zmm2,zmm14
 vfmadd231ps zmm%[j],zmm3,zmm15
 absf zmm13,zmm13
 absf zmm14,zmm14
 absf zmm15,zmm15
 mul zmm%[k],zmm4,zmm13
 vfmadd231ps zmm%[k],zmm5,zmm14
 vfmadd231ps zmm%[k],zmm6,zmm15
%assign i i+1
%endrep
 vaddps zmm7,zmm7,[rsp+10*64]
 vaddps zmm8,zmm8,[rsp+11*64]
 ; Conservative clipped bounds
%macro bounds 5
 subf zmm0,%1,%2
 vmaxps zmm0,zmm0,zmm31
 vcvttss2si %3,xmm0
 addf zmm0,%1,%2
 addf zmm0,zmm0,zmm30
 vcvttss2si %4,xmm0
 mov eax,%5
 cmp %4,eax
 cmovg %4,eax
 cmp %3,%4
 jge .advance
%endmacro
 bounds zmm7,zmm10,r8d,r9d,SW
 bounds zmm8,zmm11,r10d,r11d,SH
 and r8d,-16
 vmulps zmm4,zmm4,[rsp+12*64]
 vmulps zmm5,zmm5,[rsp+13*64]
 vmulps zmm6,zmm6,[rsp+14*64]
 movzx eax,word [rsi+12]
 vpbroadcastd zmm19,eax
 mov eax,16
 vpbroadcastd zmm23,eax
 vpaddd zmm23,zmm19,zmm23
 mov eax,32
 vpbroadcastd zmm22,eax
 vpaddd zmm22,zmm19,zmm22
.row:
 vpbroadcastd zmm0,r10d
 vcvtdq2ps zmm0,zmm0
 subf zmm0,zmm0,zmm8
 vmulps zmm1,zmm0,[rsp+18*64]
 vmulps zmm2,zmm0,[rsp+19*64]
 vmulps zmm3,zmm0,[rsp+20*64]
 imul edi,r10d,SW
 add edi,r8d
 mov edx,r8d
.span:
 vpbroadcastd zmm0,edx
 vpaddd zmm0,zmm0,[pixelX]
 vcvtdq2ps zmm0,zmm0
 subf zmm0,zmm0,zmm7
%assign i 0
%rep 3
%assign j i+1
%assign k i+4
%assign l i+10
%assign m i+13
 vmovaps zmm%[l],zmm%[j]
 vfmadd231ps zmm%[l],zmm0,[rsp+(15+i)*64]
 subf zmm%[m],zmm%[k],zmm%[l]
 addf zmm%[l],zmm%[l],zmm%[k]
%assign i i+1
%endrep
 vminps zmm16,zmm13,zmm14
 vminps zmm16,zmm16,zmm15
 vminps zmm17,zmm10,zmm11
 vminps zmm17,zmm17,zmm12
 addf zmm17,zmm17,zmm16
 vcmpps k1,zmm17,zmm31,13
 vmovaps zmm18,zmm19
 vcmpps k2,zmm16,zmm14,0
 vmovaps zmm18{k2},zmm23
 vcmpps k2,zmm16,zmm15,0
 vmovaps zmm18{k2},zmm22
 addf zmm16,zmm16,zmm9
 vcmpps k2,zmm16,[hullZ+rdi*4],14
 kandw k1,k1,k2
 vmovaps [hullZ+rdi*4]{k1},zmm16
 vmovaps [hullID+rdi*4]{k1},zmm18
 add edi,16
 add edx,16
 cmp edx,r9d
 jl .span
 inc r10d
 cmp r10d,r11d
 jl .row
.advance:
 add esi,16
 cmp esi,partsEnd
 jb .part
 add rsp,64*32
 vzeroupper
 mov dword [row],0
 mov edi,shadeHull
 xor esi,esi
 mov edx,16
 xor ecx,ecx
 jmp GOMP_parallel

section .rodata
align 64
pairs0 dd 0,2,4,6,8,10,12,14,16,18,20,22,24,26,28,30
pairs1 dd 1,3,5,7,9,11,13,15,17,19,21,23,25,27,29,31
section .text
shadeHull:
 F zmm30,1.0
 vpxord zmm31,zmm31,zmm31
 F zmm29,-65000.0
.line:
 mov eax,1
 lock xadd [row],eax
 cmp eax,H
 jae endPass
 imul edi,eax,W*4
 imul esi,eax,SW*8
 mov ecx,W/16
.group:
 vmovaps zmm0,[hullZ+rsi]
 vmaxps zmm0,zmm0,[hullZ+rsi+64]
 vmaxps zmm0,zmm0,[hullZ+rsi+SW*4]
 vmaxps zmm0,zmm0,[hullZ+rsi+SW*4+64]
 vcmpps k1,zmm0,zmm29,14
 kortestw k1,k1
 jz .empty
 vmovaps zmm16,zmm31
 vmovaps zmm17,zmm31
 vmovaps zmm18,zmm31
 xor edx,edx
.sample:
 vmovaps zmm0,[hullZ+rsi+rdx]
 vmovaps zmm1,[hullID+rsi+rdx]
 vcmpps k2,zmm0,zmm29,14
 vmovaps zmm2,zmm31
 ; Contact shadows, two sampling radii
%macro contact 2
%ifdef UHD
 vmovups zmm3,[hullZ+rsi+rdx+(%1)*4*SCALE]
%else
 vmovups zmm3,[hullZ+rsi+rdx+%1*4]
%endif
 subf zmm3,zmm3,zmm0
%ifdef UHD
 mul zmm3,zmm3,0.333333333
%endif
 mul zmm3,zmm3,%2
 subf zmm3,zmm3,0.55
 sat zmm3
 addf zmm2,zmm2,zmm3
%endmacro
 contact -4,0.22
 contact 4,0.22
 contact -4*SW,0.22
 contact 4*SW,0.22
 contact -15*SW-9,0.053
 contact 15*SW+9,0.053
 glow zmm2,zmm2,0.94
%include "plating.asm"
%assign i 0
%rep 3
%assign j 16+i
 vmovaps zmm4,zmm31
 kmovw k1,k2
 vgatherdps zmm4{k1},[paint+i*48*4+zmm1*4]
 mul zmm4,zmm4,zmm2
%if i = 0
 vmovaps zmm5,zmm4
%elif i = 1
 vmovaps zmm6,zmm4
%else
 vmovaps zmm7,zmm4
%endif
%assign i i+1
%endrep
 test edx,64
 jnz .pair
 vmovaps zmm8,zmm5
 vmovaps zmm9,zmm6
 vmovaps zmm10,zmm7
 kmovw k3,k2
 add edx,64
 jmp .sample
.pair:
%assign i 0
%rep 3
%assign j 16+i
%assign a 8+i
%assign b 5+i
 vmovaps zmm11,[linear+rdi+i*W*H*4]
 vunpcklps zmm13,zmm11,zmm11
 vunpckhps zmm14,zmm11,zmm11
 vmovaps zmm15,[dupLo]
 vpermi2ps zmm15,zmm13,zmm14
 vmovaps zmm12,[dupHi]
 vpermi2ps zmm12,zmm13,zmm14
 vmovaps zmm15{k3},zmm%[a]
 vmovaps zmm12{k2},zmm%[b]
 vmovaps zmm13,[pairs0]
 vmovaps zmm14,[pairs1]
 vpermi2ps zmm13,zmm15,zmm12
 vpermi2ps zmm14,zmm15,zmm12
 addf zmm13,zmm13,zmm14
 addf zmm%[j],zmm%[j],zmm13
%assign i i+1
%endrep
 cmp edx,64
 jne .resolve
 mov edx,SW*4
 jmp .sample
.resolve:
%assign i 0
%rep 3
%assign j 16+i
 mul zmm%[j],zmm%[j],0.25
 vmovaps [linear+rdi+i*W*H*4],zmm%[j]
%assign i i+1
%endrep
.empty:
 add edi,64
 add esi,128
 dec ecx
 jnz .group
 jmp .line
section .rodata
align 64
dupLo dd 0,1,2,3,16,17,18,19,4,5,6,7,20,21,22,23
dupHi dd 8,9,10,11,24,25,26,27,12,13,14,15,28,29,30,31
section .text
