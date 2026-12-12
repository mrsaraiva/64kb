 ; Geometric ghosts along the optical axis. Recover the film-space
 ; position of the sun so the aperture reflections track camera roll.
 cmp r8d,2
 ja .lensEnd
 mul zmm0,zmm23,-0.52
 subf zmm0,zmm0,0.66
 F zmm1,0.55
 get zmm2,3
 subf zmm2,zmm31,zmm2
 rotate zmm3,zmm4,zmm0,zmm1,zmm2
 get zmm5,2
 get zmm6,0
 get zmm7,1
 vfmadd231ps zmm6,zmm3,zmm5
 vfmadd231ps zmm7,zmm4,zmm5
 mul zmm8,zmm23,4.0
 subf zmm8,zmm8,1.03
 sat zmm8
 ; A short flare as the sun clears the edge
 subf zmm9,zmm23,0.45
 mul zmm9,zmm9,zmm9
 glow zmm9,zmm9,115.0
 mul zmm9,zmm9,1.26
 addf zmm9,zmm9,0.49
 mul zmm8,zmm8,zmm9
 subf zmm10,zmm20,zmm6
 subf zmm11,zmm22,zmm7
 mul zmm12,zmm10,zmm10
 square zmm12,zmm11
 glow zmm13,zmm12,29.0
 mul zmm13,zmm13,zmm8
%macro diffraction 3
 mul zmm0,zmm10,%1
 mul zmm1,zmm11,%2
 addf zmm0,zmm0,zmm1
 mul zmm0,zmm0,zmm0
 glow zmm0,zmm0,%3
 mul zmm0,zmm0,zmm13
 color zmm0,1.9,1.21,0.54
%endmacro
 diffraction 0.0,1.0,140000.0
 diffraction 0.707,0.707,81000.0
 diffraction -0.707,0.707,81000.0
 diffraction 1.0,0.0,92000.0
 mul zmm0,zmm11,zmm11
 mul zmm0,zmm0,8700.0
 addf zmm0,zmm0,zmm12
 glow zmm0,zmm0,1.9
 mul zmm0,zmm0,zmm8
 color zmm0,0.27,0.21,0.21
 ; faint secondary images of a hexagonal iris
%macro ghost 6
 mul zmm0,zmm6,%1
 mul zmm1,zmm7,%1
 subf zmm0,zmm20,zmm0
 subf zmm1,zmm22,zmm1
 absf zmm0,zmm0
 absf zmm1,zmm1
 mul zmm2,zmm1,0.5
 mul zmm3,zmm0,0.866
 addf zmm2,zmm2,zmm3
 vmaxps zmm2,zmm2,zmm1
 subf zmm2,zmm2,%2
 mul zmm3,zmm2,zmm2
 glow zmm3,zmm3,%3
 mul zmm2,zmm2,-86.0
 sat zmm2
 mul zmm2,zmm2,0.28
 addf zmm3,zmm3,zmm2
 mul zmm3,zmm3,zmm8
 color zmm3,%4,%5,%6
%endmacro
 ghost 0.59,0.034,13000.0,0.073,0.025,0.004
 ghost 0.31,0.077,5100.0,0.011,0.037,0.048
 ghost -0.42,0.061,9500.0,0.009,0.024,0.043
 ghost -0.58,0.033,33000.0,0.009,0.037,0.021
 ghost -1.12,0.165,1050.0,0.055,0.011,0.003
 ghost -1.19,0.203,1250.0,0.018,0.005,0.002
.lensEnd:
