; Ice flecks in the beam. Fixed angular lanes with staggered depths
; give bright lines a perspective length proportional to speed.
%macro stream 5
 get zmm0,22
 mul zmm0,zmm0,%1
 addf zmm0,zmm0,%2
 vrndscaleps zmm1,zmm0,0
 subf zmm0,zmm0,zmm1
 vcvtps2dq zmm1,zmm1
 vpandd zmm1,zmm1,[wrap]{1to16}
 fetch zmm2,zmm1,%3
 fetch zmm3,zmm1,%3+4
 fetch zmm4,zmm1,%3+8
 subf zmm2,zmm2,1.5
 mul zmm2,zmm2,0.82
 subf zmm0,zmm0,zmm2
 mul zmm0,zmm0,zmm0
 mul zmm0,zmm0,zmm15
 glow zmm5,zmm0,970.0
 mul zmm5,zmm5,zmm5
 get zmm6,24
 mul zmm6,zmm6,%4
 get zmm7,23
 mul zmm7,zmm7,0.33
 addf zmm6,zmm6,zmm7
 addf zmm6,zmm6,zmm3
 vrndscaleps zmm7,zmm6,0
 subf zmm6,zmm6,zmm7
 mul zmm6,zmm6,zmm6
 glow zmm7,zmm6,1690.0
 mul zmm5,zmm5,zmm7
 subf zmm4,zmm4,1.32
 vmaxps zmm4,zmm4,zmm31
 mul zmm5,zmm5,zmm4
 mul zmm5,zmm5,zmm15
 color zmm5,%5,3.6,3.9
%endmacro
 stream 158.0,0.21,976,0.14,7.4
 stream 235.0,0.73,3844,0.093,1.67
