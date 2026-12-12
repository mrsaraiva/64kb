; Integrate single-scattering visibility toward the plasma. An
; unobstructed ray sees the far star, a nearer depth belongs to brass.
; Use a separate read-only depth plane so row order is immaterial.
shafts:
 vpxord zmm31,zmm31,zmm31
 F zmm30,1.0
 mov eax,[ticks]
 xor edx,edx
 mov ecx,240
 div ecx
 shl eax,5
 vpbroadcastd zmm0,edx
 vcvtdq2ps zmm0,zmm0
 mul zmm0,zmm0,0.00416666667
 vbroadcastss zmm1,[shots+rax]
 vbroadcastss zmm2,[shots+rax+4]
 vbroadcastss zmm3,[shots+rax+8]
 vfmadd231ps zmm1,zmm0,[shots+rax+16]{1to16}
 vfmadd231ps zmm2,zmm0,[shots+rax+20]{1to16}
 vfmadd231ps zmm3,zmm0,[shots+rax+24]{1to16}
 mul zmm1,zmm1,HALF_H
 addf zmm1,zmm1,HALF_W
 mul zmm2,zmm2,-HALF_H
 addf zmm2,zmm2,HALF_H
 mul zmm3,zmm3,HALF_H
 vrcp14ps zmm3,zmm3
%ifdef UHD
 F zmm25,3840.0
%else
 F zmm25,1280.0
%endif
 F zmm26,0.046
.line:
 mov eax,1
 lock xadd [row],eax
 cmp eax,H
 jae endPass
 imul edi,eax,W*4
 vpbroadcastd zmm4,eax
 vcvtdq2ps zmm4,zmm4
 subf zmm4,zmm4,zmm2
 vmovaps zmm5,[pixelX]
 vcvtdq2ps zmm5,zmm5
 subf zmm5,zmm5,zmm1
 mov edx,W/16
.group:
 mul zmm6,zmm5,zmm5
 square zmm6,zmm4
 vsqrtps zmm6,zmm6
 mul zmm6,zmm6,zmm3
 F zmm7,0.46
 vcmpps k1,zmm6,zmm7,14
 kortestw k1,k1
 jz .skip
 ; Follow the segment from just beyond the limb to this pixel.
 F zmm7,0.43
 vdivps zmm7,zmm7,zmm6
 vminps zmm7,zmm7,zmm30
 subf zmm8,zmm30,zmm7
 mul zmm8,zmm8,zmm26
 mov eax,edi
 and eax,0x3ffff
 vmovups zmm9,[noise+rax*4]
 subf zmm9,zmm9,zmm30
 vfmadd231ps zmm7,zmm8,zmm9
 vmovaps zmm10,zmm31
 mov ecx,20
.ray:
 vmovaps zmm11,zmm1
 vmovaps zmm12,zmm2
 vfmadd231ps zmm11,zmm7,zmm5
 vfmadd231ps zmm12,zmm7,zmm4
 vrndscaleps zmm11,zmm11,0
 vrndscaleps zmm12,zmm12,0
 vfmadd231ps zmm11,zmm12,zmm25
 vcvtps2dq zmm11,zmm11
 kxnorw k1,k1,k1
 vgatherdps zmm12{k1},[depth+zmm11*4]
 vcmpps k1,zmm12,zmm31,14
 vaddps zmm10{k1},zmm10,zmm30
 addf zmm7,zmm7,zmm8
 dec ecx
 jnz .ray
 mul zmm10,zmm10,0.88
 addf zmm10,zmm10,zmm30
 vrcp14ps zmm10,zmm10
 subf zmm6,zmm6,0.452
 vmaxps zmm6,zmm6,zmm31
 mul zmm7,zmm6,17.0
 sat zmm7
 mul zmm6,zmm6,zmm6
 glow zmm6,zmm6,3.16
 mul zmm7,zmm7,zmm6
 mul zmm7,zmm7,zmm10
 vcmpps k1,zmm31,[depth+rdi],14
 vmovaps zmm7{k1}{z},zmm7
%macro shaft 2
 mul zmm8,zmm7,%2
 vaddps zmm8,zmm8,[linear+rdi+%1*W*H*4]
 vmovaps [linear+rdi+%1*W*H*4],zmm8
%endmacro
 shaft 0,0.118
 shaft 1,0.038
 shaft 2,0.008
.skip:
 addf zmm5,zmm5,16.0
 add edi,64
 dec edx
 jnz .group
 jmp .line
