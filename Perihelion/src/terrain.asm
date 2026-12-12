; Folded value noise, high frequencies rotated off the lattice.
ridgeField:
 vmovaps zmm10,zmm31
 vmovaps zmm11,zmm30
 mov ecx,8
.oct:
 call sample
 absf zmm2,zmm2
 F zmm7,0.148
 subf zmm2,zmm7,zmm2
 vfmadd231ps zmm10,zmm11,zmm2
 mul zmm11,zmm11,0.54
 mul zmm3,zmm0,1.96
 mul zmm4,zmm1,0.61
 addf zmm3,zmm3,zmm4
 mul zmm1,zmm1,1.96
 mul zmm0,zmm0,0.61
 subf zmm1,zmm1,zmm0
 vmovaps zmm0,zmm3
 loop .oct
 ret
