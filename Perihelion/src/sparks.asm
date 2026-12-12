; Debris rides two counter-rotating orbits. Project in batches then
; depth test each ember against the ray traced mechanism.
section .rodata
align 16
sparkA dd 0x050200,0x190800,0x090400,0x020100
sparkB dd 0x160700,0x753919,0x241004,0x050200
section .text
sparks:
 sub rsp,256
 mov eax,ebp
 xor edx,edx
 mov ecx,240
 div ecx
 shl eax,5
 vpbroadcastd zmm23,edx
 vcvtdq2ps zmm23,zmm23
 mul zmm23,zmm23,0.00416666667
 vpbroadcastd zmm24,ebp
 vcvtdq2ps zmm24,zmm24
 mul zmm24,zmm24,0.0166666667
%assign i 0
%rep 4
 vbroadcastss zmm0,[shots+rax+i*4+16]
 mul zmm0,zmm0,zmm23
 vaddps zmm0,zmm0,[shots+rax+i*4]{1to16}
%assign j i+16
 vmovaps zmm%[j],zmm0
%assign i i+1
%endrep
 xor esi,esi
.batch:
 vmovups zmm0,[noise+rsi]
 vmovups zmm1,[noise+rsi+64]
 vmovups zmm2,[noise+rsi+128]
 vmovups zmm3,[noise+rsi+192]
 subf zmm3,zmm3,1.5
 mul zmm3,zmm3,zmm3
 mul zmm3,zmm3,0.59
 addf zmm3,zmm3,1.155
 mul zmm4,zmm1,0.05
 F zmm5,0.065
 test esi,256
 jz .dir
 mul zmm4,zmm4,-1.0
 F zmm5,-0.085
.dir:
 vfmadd231ps zmm0,zmm4,zmm24
 wave zmm6,zmm0
 addf zmm0,zmm0,0.25
 wave zmm7,zmm0
 mul zmm6,zmm6,zmm3
 mul zmm7,zmm7,zmm3
 subf zmm2,zmm2,1.5
 mul zmm8,zmm2,zmm2
 mul zmm8,zmm8,zmm2
 mul zmm8,zmm8,1.84
 mul zmm10,zmm24,0.043
 wave zmm10,zmm10
 mul zmm10,zmm10,0.065
 addf zmm10,zmm10,0.15
 rotate zmm11,zmm12,zmm6,zmm8,zmm10
 subf zmm5,zmm5,zmm19
 rotate zmm13,zmm14,zmm7,zmm11,zmm5
 mul zmm13,zmm13,zmm18
 mul zmm14,zmm14,zmm18
 addf zmm13,zmm13,zmm16
 addf zmm14,zmm14,zmm17
 mul zmm13,zmm13,HALF_H
 mul zmm14,zmm14,-HALF_H
 addf zmm13,zmm13,HALF_W
 addf zmm14,zmm14,HALF_H
 vcvtps2dq zmm13,zmm13
 vcvtps2dq zmm14,zmm14
 vmovups [rsp],zmm13
 vmovups [rsp+64],zmm14
 vmovups [rsp+128],zmm12
 xor ecx,ecx
.point:
 mov eax,[rsp+rcx]
 dec eax
 cmp eax,W-4
 ja .skip
 mov edx,[rsp+64+rcx]
 dec edx
 cmp edx,H-3
 ja .skip
 imul edx,W
 add eax,edx
 vmovss xmm0,[rsp+128+rcx]
 vucomiss xmm0,[depth+rax*4+W*4+4]
 jb .skip
 vmovaps xmm1,[sparkA]
 vmovaps xmm2,[sparkB]
 test esi,1024
 jz .plot
 vpsrlw xmm1,xmm1,1
 vpsrlw xmm2,xmm2,1
 vpand xmm1,xmm1,[low]
 vpand xmm2,xmm2,[low]
.plot:
 vpaddusb xmm3,xmm1,[frame+rax*4]
 vmovups [frame+rax*4],xmm3
 vpaddusb xmm3,xmm2,[frame+rax*4+W*4]
 vmovups [frame+rax*4+W*4],xmm3
 vpaddusb xmm3,xmm1,[frame+rax*4+W*8]
 vmovups [frame+rax*4+W*8],xmm3
.skip:
 add ecx,4
 cmp ecx,64
 jb .point
 add esi,256
 cmp esi,256*240
 jb .batch
 add rsp,256
 vzeroupper
 ret
section .rodata
low times 4 dd 0x7f7f7f7f
