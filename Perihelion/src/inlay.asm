 ; Grooves around both lips of the equatorial channel. The principal
 ; normal gives the minor angle and the repeated complex phase the major.
 save 23,zmm7
 save 24,zmm8
 absf zmm6,zmm1
%macro groove 3
 subf %1,zmm6,%2
 mul %1,%1,%1
 glow %1,%1,%3
%endmacro
 groove zmm0,0.265,1300.0
 groove zmm2,0.42,3600.0
 groove zmm9,0.825,760.0
 vmaxps zmm2,zmm2,zmm0
 vmaxps zmm2,zmm2,zmm9
 subf zmm2,zmm30,zmm2
 ; dark seams across the outer plates
 addf zmm8,zmm7,0.99
 mul zmm8,zmm8,12.0
 sat zmm8
 mul zmm8,zmm8,0.87
 addf zmm8,zmm8,0.13
 mul zmm2,zmm2,zmm8
 ; engraved chevron flutes
 get zmm8,24
 mul zmm9,zmm6,5.5
 mul zmm10,zmm8,0.19
 addf zmm9,zmm9,zmm10
 wave zmm9,zmm9
 mul zmm10,zmm9,0.2
 addf zmm10,zmm10,0.72
 mul zmm2,zmm2,zmm10
 mul zmm10,zmm14,zmm14
 glow zmm10,zmm10,160.0
 addf zmm2,zmm2,zmm10
 ; Specular line along the rolled rim
 groove zmm9,0.75,2400.0
 mul zmm9,zmm9,0.57
 addf zmm4,zmm4,zmm9
 ; Diamond fasteners and recessed enamel at the channel
 groove zmm9,0.56,290.0
 get zmm8,23
 mul zmm8,zmm8,5.2
 subf zmm8,zmm8,3.9
 sat zmm8
 mul zmm9,zmm9,zmm8
 mul zmm10,zmm9,1.69
 addf zmm4,zmm4,zmm10
 mul zmm8,zmm6,zmm6
 glow zmm9,zmm8,46.0
 mul zmm10,zmm9,0.96
 subf zmm10,zmm30,zmm10
 mul zmm6,zmm2,zmm10
 get zmm7,23
 mul zmm7,zmm7,2.4
 subf zmm7,zmm7,0.27
 sat zmm7
 mul zmm7,zmm7,zmm9
 mul zmm7,zmm7,zmm9
 ; Running light sweeps the inlay at the tempo of the score
 mul zmm9,zmm24,0.5
 mul zmm8,zmm12,0.36
 addf zmm9,zmm9,zmm8
 wave zmm9,zmm9
 mul zmm9,zmm9,0.41
 addf zmm9,zmm9,0.68
 mul zmm7,zmm7,zmm9
 ; Reflected plasma is strongest toward the inside edge
 mul zmm3,zmm3,zmm3
