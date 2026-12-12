 ; Thin monoline lettering, coordinates in a 6 x 10 em grid.
 addf zmm1,zmm22,0.55
 absf zmm0,zmm1
 glow zmm2,zmm0,2.8
 mul zmm2,zmm2,0.97
 subf zmm2,zmm30,zmm2
 mul zmm2,zmm2,zmm2
 dim zmm2
 F zmm2,0.115
 vcmpps k1,zmm0,zmm2,1
 kortestw k1,k1
 jz .film
 mul zmm0,zmm20,52.0
 addf zmm0,zmm0,66.0
 mul zmm1,zmm1,-52.0
 addf zmm1,zmm1,5.0
 F zmm10,100.0
 mov esi,.type
.stroke:
 vpmovzxbd xmm2,[rsi]
 vcvtdq2ps xmm2,xmm2
 vbroadcastss zmm3,xmm2
 vshufps xmm2,xmm2,xmm2,0x39
 vbroadcastss zmm4,xmm2
 vshufps xmm2,xmm2,xmm2,0x39
 vbroadcastss zmm5,xmm2
 vshufps xmm2,xmm2,xmm2,0x39
 vbroadcastss zmm6,xmm2
 subf zmm5,zmm5,zmm3
 subf zmm6,zmm6,zmm4
 subf zmm3,zmm0,zmm3
 subf zmm4,zmm1,zmm4
 mul zmm7,zmm3,zmm5
 vfmadd231ps zmm7,zmm4,zmm6
 mul zmm8,zmm5,zmm5
 square zmm8,zmm6
 vrcp14ps zmm8,zmm8
 mul zmm7,zmm7,zmm8
 sat zmm7
 vfnmadd231ps zmm3,zmm5,zmm7
 vfnmadd231ps zmm4,zmm6,zmm7
 mul zmm3,zmm3,zmm3
 square zmm3,zmm4
 vminps zmm10,zmm10,zmm3
 add esi,4
 cmp esi,.typeEnd
 jb .stroke
 mul zmm2,zmm23,4.0
 mul zmm3,zmm20,0.28
 subf zmm2,zmm2,zmm3
 sat zmm2
 glow zmm3,zmm10,16.0
 mul zmm3,zmm3,zmm3
 mul zmm3,zmm3,zmm2
 color zmm3,12.0,8.0,4.3
 jmp .film
section .rodata
.type:
 db 0,10,0,0, 0,0,5,0, 5,0,6,1, 6,1,6,4, 6,4,5,5, 5,5,0,5
 db 14,0,14,10, 14,0,20,0, 14,5,19,5, 14,10,20,10
 db 28,10,28,0, 28,0,33,0, 33,0,34,1, 34,1,34,4, 34,4,33,5, 33,5,28,5, 30,5,34,10
 db 45,0,45,10
 db 56,0,56,10, 56,5,62,5, 62,0,62,10
 db 70,0,70,10, 70,0,76,0, 70,5,75,5, 70,10,76,10
 db 84,0,84,10, 84,10,90,10
 db 101,0,101,10
 db 112,2,114,0, 114,0,116,0, 116,0,118,2, 118,2,118,8
 db 118,8,116,10, 116,10,114,10, 114,10,112,8, 112,8,112,2
 db 126,10,126,0, 126,0,132,10, 132,10,132,0
.typeEnd:
section .text
