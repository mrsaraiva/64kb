; Recover local coordinates from screen position and nearest depth.
; Preserve registers 0,1,2,8-10,16-18 and k2/k3 for material resolve.
 lea eax,[rsi+rdx]
 shr eax,2
 mov r8d,edx
 xor edx,edx
 mov r9d,SW
 div r9d
 vpbroadcastd zmm3,edx
 vpaddd zmm3,zmm3,[pixelX]
 vcvtdq2ps zmm3,zmm3
 vpbroadcastd zmm4,eax
 mov edx,r8d
 vcvtdq2ps zmm4,zmm4
 vsubps zmm3,zmm3,[projection+10*64]
 vsubps zmm4,zmm4,[projection+11*64]
 vrcp14ps zmm5,[projection+9*64]
%assign i 0
%rep 3
%assign j i+11
 vmulps zmm%[j],zmm3,[projection+i*64]
 vfmadd231ps zmm%[j],zmm4,[projection+(i+3)*64]
 vfmadd231ps zmm%[j],zmm0,[projection+(i+6)*64]
 mul zmm%[j],zmm%[j],zmm5
%assign i i+1
%endrep
 ; Orient the plating pattern in the plane of the visible face.
 vpsrld zmm3,zmm1,4
 vptestmd k4,zmm3,zmm3
 vmovaps zmm14,zmm13
 vmovaps zmm14{k4},zmm11
 vpsrld zmm3,zmm3,1
 vptestmd k5,zmm3,zmm3
 vmovaps zmm12{k4},zmm13
 ; starboard uses y instead of z
 vmulps zmm15,zmm4,[projection+4*64]
 vfmadd231ps zmm15,zmm0,[projection+7*64]
 mul zmm15,zmm15,zmm5
 vmovaps zmm12{k5},zmm15
 ; Multi-scale tile ID and subpanel coordinates
 mul zmm11,zmm14,0.129
 mul zmm12,zmm12,0.251
 vrndscaleps zmm3,zmm11,0
 vrndscaleps zmm4,zmm12,0
 subf zmm11,zmm11,zmm3
 subf zmm12,zmm12,zmm4
 vcvtps2dq zmm3,zmm3
 vcvtps2dq zmm4,zmm4
 vpslld zmm4,zmm4,9
 vpaddd zmm4,zmm4,zmm3
 vpslld zmm4,zmm4,14
 vpsrld zmm4,zmm4,14
 fetch zmm5,zmm4,0
 fetch zmm6,zmm4,4
 subf zmm5,zmm5,1.0
 mul zmm5,zmm5,zmm5
 mul zmm5,zmm5,0.74
 addf zmm5,zmm5,0.25
 absf zmm11,zmm11
 absf zmm12,zmm12
 vmaxps zmm11,zmm11,zmm12
 subf zmm12,zmm11,0.44
 mul zmm12,zmm12,19.0
 sat zmm12
 mul zmm12,zmm12,-0.73
 addf zmm12,zmm12,zmm30
 mul zmm5,zmm5,zmm12
 ; Bronze glints on sun-facing edges
 subf zmm6,zmm6,1.63
 vmaxps zmm6,zmm6,zmm31
 subf zmm11,zmm11,0.39
 mul zmm11,zmm11,zmm11
 glow zmm3,zmm11,1100.0
 mul zmm6,zmm6,zmm3
 addf zmm5,zmm5,zmm6
 ; Starboard is in the planet's shadow.
 mul zmm6,zmm5,0.38
 vmovaps zmm5{k5},zmm6
 mul zmm6,zmm5,0.51
 knotw k6,k4
 vmovaps zmm5{k6},zmm6
 mul zmm2,zmm2,zmm5
 ; Light-emitting materials bypass the surface shading.
 vpslld zmm3,zmm1,28
 vpsrld zmm3,zmm3,28
 mov eax,0xce0
 vpbroadcastd zmm4,eax
 vpsrlvd zmm4,zmm4,zmm3
 vptestmd k6,zmm4,[ones]
 vmovaps zmm2{k6},zmm30
