; Ice and rock crossing the near field. Draw back to front into HDR.
; Each record carries its horizontal phase, inclination scatter, size
; and spin. Convert the integer seeds to normalized floats at startup.
section .data
belt:
%assign seed 41757
%rep 167
%rep 4
%assign seed (seed*16807) % 2147483647
 dd seed
%endrep
%endrep
beltEnd:
section .text
normalizeBelt:
 mov esi,belt
.loop:
 vcvtdq2ps xmm0,[rsi]
 vmulps xmm0,xmm0,[normScale]
 vmovups [rsi],xmm0
 add esi,16
 cmp esi,beltEnd
 jb .loop
 ret
section .rodata
normScale times 4 dd 4.65661287308e-10
section .text
debris:
 sub rsp,256
 vpxord zmm31,zmm31,zmm31
 F zmm30,1.0
 vpbroadcastd zmm24,ebp
 vcvtdq2ps zmm24,zmm24
 mul zmm24,zmm24,0.004166667
 mul zmm23,zmm24,5.4
 sat zmm23
 mul zmm23,zmm23,zmm23
 mov esi,belt
.rock:
 mov eax,esi
 sub eax,belt
 vpbroadcastd zmm12,eax
 vcvtdq2ps zmm12,zmm12
 mul zmm12,zmm12,0.000375
 mul zmm12,zmm12,zmm12
 vbroadcastss zmm13,[rsi]
 vbroadcastss zmm14,[rsi+4]
 vbroadcastss zmm15,[rsi+8]
 vbroadcastss zmm16,[rsi+12]
 ; nearer objects overtake the camera faster
 mul zmm2,zmm12,1.36
 addf zmm2,zmm2,0.28
 vfnmadd231ps zmm13,zmm24,zmm2
 vrndscaleps zmm3,zmm13,1
 subf zmm13,zmm13,zmm3
 mul zmm13,zmm13,1760.0
 subf zmm13,zmm13,240.0
 subf zmm14,zmm14,0.5
 mul zmm2,zmm12,182.0
 addf zmm2,zmm2,43.0
 mul zmm14,zmm14,zmm2
 mul zmm2,zmm13,-0.224
 addf zmm14,zmm14,zmm2
 addf zmm14,zmm14,369.0
 mul zmm2,zmm24,64.0
 addf zmm14,zmm14,zmm2
 mul zmm2,zmm12,119.0
 addf zmm14,zmm14,zmm2
 mul zmm15,zmm15,zmm15
 mul zmm15,zmm15,zmm15
 mul zmm2,zmm12,zmm12
 mul zmm2,zmm2,42.0
 addf zmm2,zmm2,3.6
 mul zmm15,zmm15,zmm2
 addf zmm15,zmm15,1.45
%ifdef UHD
 mul zmm13,zmm13,3.0
 mul zmm14,zmm14,3.0
 mul zmm15,zmm15,3.0
%endif
 vrcp14ps zmm17,zmm15
 ; Clip a tight rectangle to the image
 mul zmm3,zmm15,1.52
 bounds zmm13,zmm3,r8d,r9d,W
 bounds zmm14,zmm3,r10d,r11d,H
 and r8d,-16
 mul zmm3,zmm16,0.42
 subf zmm3,zmm3,0.21
 vfmadd231ps zmm16,zmm3,zmm24
 wave zmm25,zmm16
 addf zmm16,zmm16,0.25
 wave zmm26,zmm16
.row:
 imul edi,r10d,W
 add edi,r8d
 mov edx,r8d
 vpbroadcastd zmm18,r10d
 vcvtdq2ps zmm18,zmm18
 subf zmm18,zmm18,zmm14
 mul zmm18,zmm18,zmm17
.span:
 vpbroadcastd zmm19,edx
 vpaddd zmm19,zmm19,[pixelX]
 vcvtdq2ps zmm19,zmm19
 subf zmm19,zmm19,zmm13
 mul zmm19,zmm19,zmm17
 mul zmm0,zmm19,zmm26
 vfnmadd231ps zmm0,zmm18,zmm25
 mul zmm1,zmm18,zmm26
 vfmadd231ps zmm1,zmm19,zmm25
 mul zmm1,zmm1,1.44
 mul zmm20,zmm0,zmm0
 square zmm20,zmm1
 F zmm2,1.96
 vcmpps k2,zmm20,zmm2,1
 kortestw k2,k2
 jz .skip
 ; Rotate a rough ellipsoid with ridged, pitted albedo
 mul zmm0,zmm0,1.93
 mul zmm1,zmm1,1.93
 mul zmm2,zmm12,180.0
 addf zmm0,zmm0,zmm2
 save 0,zmm0
 save 1,zmm1
 call cloud
 mul zmm2,zmm10,0.51
 addf zmm2,zmm2,0.87
 subf zmm21,zmm2,zmm20
 vcmpps k2,zmm21,zmm31,14
 kortestw k2,k2
 jz .skip
 save 2,zmm10
 get zmm0,0
 get zmm1,1
 addf zmm0,zmm0,0.081
 addf zmm1,zmm1,0.027
 call cloud
 get zmm3,2
 subf zmm4,zmm3,zmm10
 mul zmm4,zmm4,1.72
 mul zmm5,zmm19,-0.61
 mul zmm6,zmm18,-0.94
 addf zmm5,zmm5,zmm6
 addf zmm5,zmm5,zmm4
 vmaxps zmm21,zmm21,zmm31
 vsqrtps zmm21,zmm21
 mul zmm6,zmm21,0.64
 subf zmm5,zmm5,zmm6
 sat zmm5
 mul zmm5,zmm5,zmm5
 addf zmm3,zmm3,0.86
 mul zmm5,zmm5,zmm3
 mul zmm6,zmm18,0.68
 vfmadd231ps zmm6,zmm19,[.bounce]{1to16}
 subf zmm6,zmm6,zmm21
 sat zmm6
 mul zmm6,zmm6,zmm3
 ; fractional silhouette coverage
 mul zmm7,zmm21,zmm21
 mul zmm7,zmm7,zmm15
 sat zmm7
 subf zmm8,zmm30,zmm7
%macro stone 4
 mul zmm0,zmm5,%2
 mul zmm1,zmm6,%3
 addf zmm0,zmm0,zmm1
 addf zmm0,zmm0,%4
 mul zmm0,zmm0,zmm23
 mul zmm0,zmm0,zmm7
 vfmadd231ps zmm0,zmm8,[linear+rdi*4+%1*W*H*4]
 vmovaps [linear+rdi*4+%1*W*H*4]{k2},zmm0
%endmacro
 stone 0,2.71,0.026,0.006
 stone 1,1.51,0.104,0.009
 stone 2,0.83,0.174,0.019
.skip:
 add edi,16
 add edx,16
 cmp edx,r9d
 jl .span
 inc r10d
 cmp r10d,r11d
 jl .row
.advance:
 add esi,16
 cmp esi,beltEnd
 jb .rock
 add rsp,256
 vzeroupper
 ret
section .rodata
.bounce dd 0.56
section .text
