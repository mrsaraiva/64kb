; Scene-linear RGB planes. Build a quarter-resolution bright pass,
; then three progressively wider Gaussian lobes before the film curve.
%define Q (W/4)
%define L (H/4)
%define STRIDE (Q+32*SCALE)
%define P (STRIDE*L*4)
section .bss
alignb 64
linear resd W*H*3
; Guard bands keep the blur reads in zero-filled storage.
%define BORDER (STRIDE*16*4*SCALE)
%define PLANE (P+2*BORDER)
%macro surface 1
 resb BORDER
 %1 resb PLANE*3-BORDER
%endmacro
surface bright
surface tmp
surface nearGlow
surface midGlow
surface farGlow
section .rodata
align 64
x0 dd 0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4
blendX times 4 dd 0.625,0.875,0.125,0.375
ones times 16 dd 1
section .text
optics:
 sub rsp,8
%macro dispatch 2
 mov dword [row],0
 mov edi,%1
 mov esi,%2
 mov edx,16
 xor ecx,ecx
 call GOMP_parallel
%endmacro
 cmp dword [ticks],720
 jb .standard
 cmp dword [ticks],1200
 jae .standard
 dispatch shafts,0
.standard:
 dispatch reduce,0
%macro gaussian 1
 dispatch blurH%1,0
 dispatch blurV%1,0
%endmacro
%ifdef UHD
 gaussian 0
%endif
 gaussian 1
 gaussian 2
 gaussian 3
 dispatch expose,0
 add rsp,8
 ret

reduce:
.line:
 mov eax,1
 lock xadd [row],eax
 cmp eax,3*L
 jae endPass
 mov ecx,L
 xor edx,edx
 div ecx
 imul ecx,eax,PLANE
 imul esi,edx,STRIDE*4
 add esi,ecx
 add esi,bright
 imul eax,W*H*4
 imul edx,W*16
 lea rdi,[linear+rax+rdx]
 mov ecx,W/16
.group:
 vmovaps zmm0,[rdi]
 vaddps zmm0,zmm0,[rdi+4*W]
 vaddps zmm0,zmm0,[rdi+8*W]
 vaddps zmm0,zmm0,[rdi+12*W]
 vshufps zmm1,zmm0,zmm0,0xb1
 addf zmm0,zmm0,zmm1
 vshufps zmm1,zmm0,zmm0,0x4e
 addf zmm0,zmm0,zmm1
 mul zmm0,zmm0,0.0625
 ; Soft knee x^2/(x+0.6) and a firefly clamp
 F zmm1,7.5
 vminps zmm0,zmm0,zmm1
 addf zmm1,zmm0,0.6
 vrcp14ps zmm1,zmm1
 mul zmm0,zmm0,zmm0
 mul zmm0,zmm0,zmm1
 mov eax,0x1111
 kmovw k1,eax
 vcompressps [rsi]{k1},zmm0
 add rdi,64
 add rsi,16
 dec ecx
 jnz .group
 jmp .line
endPass:
 vzeroupper
 ret

%macro blur 4
%1:
.line:
 mov eax,1
 lock xadd [row],eax
 cmp eax,3*L
 jae endPass
 xor edx,edx
 mov ecx,L
 div ecx
 imul eax,PLANE
 imul edx,STRIDE*4
 add eax,edx
 lea rsi,[%2+rax]
 lea rdi,[%3+rax]
 mov ecx,Q/16
.group:
 vmovaps zmm0,[rsi]
 mul zmm0,zmm0,0.375
 vmovups zmm1,[rsi-%4*4]
 vaddps zmm1,zmm1,[rsi+%4*4]
 mul zmm1,zmm1,0.25
 addf zmm0,zmm0,zmm1
 vmovups zmm1,[rsi-%4*8]
 vaddps zmm1,zmm1,[rsi+%4*8]
 mul zmm1,zmm1,0.0625
 addf zmm0,zmm0,zmm1
 vmovaps [rdi],zmm0
 add rdi,64
 add rsi,64
 dec ecx
 jnz .group
 jmp .line
%endmacro
%ifdef UHD
blur blurH0,bright,tmp,1
blur blurV0,tmp,bright,STRIDE
blur blurH1,bright,tmp,3
blur blurV1,tmp,nearGlow,3*STRIDE
blur blurH2,nearGlow,tmp,9
blur blurV2,tmp,midGlow,9*STRIDE
blur blurH3,midGlow,tmp,21
blur blurV3,tmp,farGlow,21*STRIDE
%else
blur blurH1,bright,tmp,1
blur blurV1,tmp,nearGlow,STRIDE
blur blurH2,nearGlow,tmp,3
blur blurV2,tmp,midGlow,3*STRIDE
blur blurH3,midGlow,tmp,7
blur blurV3,tmp,farGlow,7*STRIDE
%endif
; Bilinearly sample the three lobes at pixel centers.
%macro reconstruction 2
 vmovups zmm2,[rsi+%1]
 vmovups zmm3,[rsi+%1+STRIDE*4]
 subf zmm3,zmm3,zmm2
 vfmadd231ps zmm2,zmm3,zmm26
 vpermps zmm3,zmm24,zmm2
 vpermps zmm4,zmm25,zmm2
 subf zmm4,zmm4,zmm3
 vfmadd231ps zmm3,zmm4,zmm27
 mul zmm3,zmm3,%2
 addf zmm0,zmm0,zmm3
%endmacro
expose:
 vmovaps zmm24,[x0]
 vpaddd zmm25,zmm24,[ones]
 vmovaps zmm27,[blendX]
 vpxord zmm31,zmm31,zmm31
 F zmm30,1.0
.line:
 mov eax,1
 lock xadd [row],eax
 cmp eax,H
 jae endPass
 imul edi,eax,W*4
 add eax,2
 mov edx,eax
 shr eax,2
 imul esi,eax,STRIDE*4
 sub rsi,4*STRIDE+4
 and edx,3
 vpbroadcastd zmm26,edx
 vcvtdq2ps zmm26,zmm26
 mul zmm26,zmm26,0.25
 addf zmm26,zmm26,0.125
 mov ecx,W/16
.group:
 mov eax,[ticks]
 imul eax,29831
 add eax,edi
 and eax,0x3ffff
 vmovups zmm28,[noise+rax*4]
 subf zmm28,zmm28,1.5
 mul zmm28,zmm28,2.7
%assign i 0
%rep 3
%assign j i+16
 vmovaps zmm0,[linear+rdi+i*W*H*4]
 reconstruction nearGlow+i*PLANE,0.078
 reconstruction midGlow+i*PLANE,0.071
 reconstruction farGlow+i*PLANE,0.098
 ; Contrast in the shadows, broad shoulder, then display gamma.
 subf zmm0,zmm0,0.0024
 vmaxps zmm0,zmm0,zmm31
 mul zmm1,zmm0,1.34
 addf zmm2,zmm1,0.29
 mul zmm2,zmm2,zmm1
 addf zmm3,zmm1,0.76
 mul zmm3,zmm3,zmm1
 addf zmm3,zmm3,0.29
 vrcp14ps zmm3,zmm3
 mul zmm2,zmm2,zmm3
 vsqrtps zmm2,zmm2
 mul zmm2,zmm2,256.0
 addf zmm2,zmm2,zmm28
 F zmm1,255.0
 vminps zmm2,zmm2,zmm1
 vmaxps zmm2,zmm2,zmm31
 vcvtps2dq zmm%[j],zmm2
%assign i i+1
%endrep
 vpslld zmm16,zmm16,16
 vpslld zmm17,zmm17,8
 vpord zmm16,zmm16,zmm17
 vpord zmm16,zmm16,zmm18
 vmovaps [rdi+frame],zmm16
 add edi,64
 add rsi,16
 dec ecx
 jnz .group
 jmp .line
