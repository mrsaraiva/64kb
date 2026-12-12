; Glacial valley. The water rays share the same terrain and haze as
; the sky rays, with their elevation perturbed by travelling waves.
 get zmm14,5
 addf zmm14,zmm14,0.12
 save 32,zmm14
 ; sunlit atmospheric scattering
 mul zmm0,zmm14,zmm14
 glow zmm1,zmm0,12.0
 mul zmm2,zmm20,zmm20
 glow zmm3,zmm2,2.1
 mul zmm4,zmm1,zmm3
 color zmm1,0.012,0.084,0.135
 cmp r8d,6
 jne .sunrise
 color zmm4,0.063,0.19,0.27
 jmp .scattered
.sunrise:
 color zmm4,0.67,0.30,0.096
.scattered:
 F zmm0,0.87
 vcmpps k1,zmm14,zmm0,1
 kortestw k1,k1
 jz .noPeaks
 xor r11d,r11d
.ridge:
 ; Camera parallax increases toward the foreground.
 vbroadcastss zmm0,[.ranges+r11]
 vfmadd231ps zmm0,zmm23,[.ranges+r11+4]{1to16}
 addf zmm0,zmm0,zmm20
 save 33,zmm0
 absf zmm1,zmm0
 get zmm14,32
 vbroadcastss zmm2,[.ranges+r11+8]
 vfmadd231ps zmm2,zmm1,[.ranges+r11+12]{1to16}
 subf zmm3,zmm2,zmm14
 save 34,zmm3
 addf zmm3,zmm3,0.31
 vcmpps k4,zmm3,zmm31,14
 kortestw k4,k4
 jz .nextRange
 ; Slanted strata interleaved with glacial gullies
 vmulps zmm0,zmm0,[.ranges+r11+16]{1to16}
 mul zmm1,zmm14,1.87
 vaddps zmm1,zmm1,[.ranges+r11+20]{1to16}
 mul zmm2,zmm14,1.3
 addf zmm0,zmm0,zmm2
 save 35,zmm0
 save 36,zmm1
 call ridgeField
 save 37,zmm10
 get zmm0,35
 get zmm1,36
 addf zmm0,zmm0,0.021
 subf zmm1,zmm1,0.004
 call ridgeField
 get zmm3,37
 subf zmm10,zmm10,zmm3
 mul zmm10,zmm10,12.0
 addf zmm10,zmm10,0.27
 sat zmm10
 get zmm4,34
 mul zmm5,zmm3,0.43
 addf zmm4,zmm4,zmm5
 vcmpps k4,zmm4,zmm31,14
 kortestw k4,k4
 jz .nextRange
 ; spindrift on the crests and facets facing the light
 get zmm14,32
 mul zmm5,zmm14,3.4
 mul zmm6,zmm3,1.3
 addf zmm5,zmm5,zmm6
 subf zmm5,zmm5,0.71
 mul zmm6,zmm10,0.45
 addf zmm5,zmm5,zmm6
 mul zmm5,zmm5,2.4
 sat zmm5
 mul zmm6,zmm10,zmm10
 mul zmm7,zmm5,zmm6
 ; aerial perspective
 mul zmm0,zmm14,zmm14
 glow zmm2,zmm0,64.0
 vbroadcastss zmm1,[.ranges+r11+24]
 addf zmm2,zmm2,0.29
 mul zmm2,zmm2,zmm1
 vmovaps zmm16{k4},zmm31
 vmovaps zmm17{k4},zmm31
 vmovaps zmm18{k4},zmm31

 localColor zmm2,0.089,0.19,0.27
 localColor zmm6,0.033,0.044,0.065
 localColor zmm5,0.029,0.084,0.125
 localColor zmm7,0.78,0.48,0.32
 ; clusters of amber windows at the waterline
 get zmm0,33
 mul zmm0,zmm0,127.0
 mul zmm1,zmm14,189.0
 call sample
 mul zmm2,zmm2,19.0
 subf zmm2,zmm2,5.1
 vmaxps zmm2,zmm2,zmm31
 mul zmm11,zmm2,zmm2
 get zmm0,33
 mul zmm0,zmm0,6.0
 mul zmm1,zmm14,12.0
 call sample
 subf zmm2,zmm2,0.12
 mul zmm0,zmm14,2.75
 subf zmm2,zmm2,zmm0
 vmaxps zmm2,zmm2,zmm31
 mul zmm2,zmm2,zmm11
 localColor zmm2,5.3,1.78,0.38
.nextRange:
 add r11d,28
 cmp r11d,84
 jb .ridge
.noPeaks:
 ; low ribbons of luminous fog
 get zmm14,32
 mul zmm0,zmm20,2.3
 mul zmm1,zmm14,21.0
 mul zmm2,zmm24,0.11
 addf zmm0,zmm0,zmm2
 call cloud
 addf zmm10,zmm10,0.72
 mul zmm10,zmm10,zmm10
 mul zmm0,zmm14,zmm14
 glow zmm1,zmm0,415.0
 mul zmm1,zmm1,zmm10
 color zmm1,0.057,0.115,0.156
 jmp .fresnel
section .rodata
; center, travel, floor, slope, frequency, seed, fog
.ranges:
 dd 0.03,-0.05,0.015,0.317,3.6,17.1,1.0
 dd -0.13,0.145,-0.093,0.294,2.68,46.2,0.41
 dd -0.22,0.49,-0.245,0.302,1.72,83.0,0.08
section .text
.fresnel:
