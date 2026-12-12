; Camera-side promontories. Build a silhouette of individual firs from
; nested cones, with height, branch spacing and wind changing per tree.
 cmp r8d,6
 jne .beyond
%macro forest 6
 mul zmm0,zmm23,%1
 addf zmm0,zmm0,zmm20
 save 51,zmm0
 mul zmm0,zmm0,3.2
 F zmm1,%2
 call sample
 get zmm3,51
 absf zmm4,zmm3
 mul zmm4,zmm4,%3
 addf zmm4,zmm4,%4
 mul zmm2,zmm2,0.13
 addf zmm4,zmm4,zmm2
 subf zmm4,zmm22,zmm4
 mul zmm5,zmm3,%5
 vrndscaleps zmm6,zmm5,0
 subf zmm5,zmm5,zmm6
 vcvtps2dq zmm6,zmm6
 vpandd zmm6,zmm6,[wrap]{1to16}
 fetch zmm7,zmm6,1424
 fetch zmm8,zmm6,1888
 subf zmm7,zmm7,0.43
 mul zmm7,zmm7,zmm7
 mul zmm7,zmm7,%6
 vrcp14ps zmm7,zmm7
 mul zmm7,zmm7,zmm4
 ; Wind is greatest at the top of each crown.
 mul zmm9,zmm23,1.18
 mul zmm10,zmm3,0.73
 addf zmm9,zmm9,zmm10
 wave zmm9,zmm9
 mul zmm9,zmm9,0.036
 vfmadd231ps zmm5,zmm9,zmm7
 absf zmm5,zmm5
 mul zmm8,zmm8,6.3
 mul zmm8,zmm8,zmm7
 vrndscaleps zmm9,zmm8,1
 subf zmm8,zmm8,zmm9
 mul zmm8,zmm8,-0.31
 addf zmm8,zmm8,0.48
 subf zmm9,zmm30,zmm7
 mul zmm8,zmm8,zmm9
 vcmpps k2,zmm5,zmm8,1
 vcmpps k3,zmm4,zmm31,1
 korw k2,k2,k3
 F zmm1,0.003
 vmovaps zmm16{k2},zmm1
 F zmm1,0.006
 vmovaps zmm17{k2},zmm1
 F zmm1,0.013
 vmovaps zmm18{k2},zmm1
%endmacro
 forest -0.39,11.71,0.615,-1.55,18.0,0.15
 forest 0.49,82.19,0.47,-1.53,13.0,0.196
.beyond:
