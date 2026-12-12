; Short-lived trails crossing the sky before the first reflection.
%macro trail 6
 subf zmm0,zmm23,%1
 mul zmm1,zmm0,%2
 addf zmm1,zmm1,%3
 subf zmm1,zmm20,zmm1
 mul zmm2,zmm20,%4
 addf zmm2,zmm2,%5
 get zmm3,5
 subf zmm3,zmm3,zmm2
 mul zmm0,zmm0,zmm0
 glow zmm4,zmm0,95.0
 mul zmm4,zmm4,zmm4
 mul zmm2,zmm1,zmm1
 mul zmm3,zmm3,zmm3
 mul zmm5,zmm2,54.0
 mul zmm6,zmm3,210000.0
 addf zmm6,zmm6,zmm5
 glow zmm6,zmm6,1.0
 vcmpps k1,zmm1,zmm31,1
 vmovaps zmm6{k1},zmm31
 addf zmm2,zmm2,zmm3
 glow zmm2,zmm2,18000.0
 mul zmm2,zmm2,4.6
 addf zmm2,zmm2,zmm6
 mul zmm2,zmm2,zmm4
 mul zmm2,zmm2,%6
 color zmm2,0.56,0.93,1.14
%endmacro
 trail 0.21,-4.1,0.9,0.37,0.295,1.32
 trail 0.31,-3.3,1.17,0.33,0.13,0.55
 trail 0.37,-3.7,0.81,0.405,0.41,0.72
