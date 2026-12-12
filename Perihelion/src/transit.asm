; Accelerator. Perspective projection down a drum lined with rotating
; gates. Each ray tests the gates in front of its cylinder intersection.
 mul zmm0,zmm23,0.91
 wave zmm0,zmm0
 mul zmm0,zmm0,0.25
 addf zmm12,zmm20,zmm0
 mul zmm0,zmm23,1.23
 wave zmm0,zmm0
 mul zmm0,zmm0,0.144
 addf zmm13,zmm22,zmm0
 mul zmm15,zmm12,zmm12
 square zmm15,zmm13
 addf zmm15,zmm15,0.000003
 vrsqrt14ps zmm0,zmm15
 mul zmm1,zmm12,zmm0
 mul zmm2,zmm13,zmm0
 ; azimuth in turns from a rational atan approximation
 absf zmm3,zmm1
 absf zmm4,zmm2
 vminps zmm5,zmm3,zmm4
 vmaxps zmm6,zmm3,zmm4
 vdivps zmm5,zmm5,zmm6
 mul zmm6,zmm5,zmm5
 mul zmm7,zmm6,0.003312
 subf zmm7,zmm7,0.01354
 mul zmm7,zmm7,zmm6
 addf zmm7,zmm7,0.02868
 mul zmm7,zmm7,zmm6
 subf zmm7,zmm7,0.05255
 mul zmm7,zmm7,zmm6
 addf zmm7,zmm7,0.159145
 mul zmm7,zmm7,zmm5
 vcmpps k1,zmm3,zmm4,1
 F zmm6,0.25
 vsubps zmm7{k1},zmm6,zmm7
 vcmpps k1,zmm1,zmm31,1
 F zmm6,0.5
 vsubps zmm7{k1},zmm6,zmm7
 vcmpps k1,zmm2,zmm31,1
 vsubps zmm7{k1},zmm31,zmm7
 mul zmm6,zmm23,0.18
 addf zmm7,zmm7,zmm6
 save 22,zmm7
 ; Accelerating dolly in units of gate spacing
 mul zmm1,zmm23,8.0
 addf zmm1,zmm1,3.0
 mul zmm1,zmm1,zmm23
 save 23,zmm1
 mul zmm2,zmm0,2.92
 save 24,zmm2
 addf zmm3,zmm2,zmm1
 save 25,zmm3
%macro cell 3
 mul %1,%2,%3
 vrndscaleps zmm28,%1,0
 subf %1,%1,zmm28
 absf %1,%1
%endmacro
%macro strip 4
 subf %1,%2,%3
 mul %1,%1,%1
 glow %1,%1,%4
%endmacro
 ; longitudinal steel rails, service panels and chevron bands
 cell zmm4,zmm7,12.0
 cell zmm5,zmm3,1.0
 cell zmm6,zmm7,96.0
 cell zmm8,zmm3,8.0
 mul zmm9,zmm4,2.0
 addf zmm9,zmm9,zmm5
 cell zmm9,zmm9,2.0
 vmaxps zmm10,zmm6,zmm8
 strip zmm11,zmm10,0.39,680.0
 F zmm16,0.004
 F zmm17,0.009
 F zmm18,0.018
 color zmm11,0.051,0.082,0.128
 strip zmm10,zmm4,0.231,880.0
 mul zmm10,zmm10,zmm9
 color zmm10,0.19,0.36,0.48
 strip zmm10,zmm4,0.47,8300.0
 color zmm10,0.38,2.6,4.8
 strip zmm10,zmm4,0.414,2400.0
 mul zmm10,zmm10,zmm8
 color zmm10,1.3,3.2,5.2
 strip zmm10,zmm4,0.0,670.0
 color zmm10,3.1,0.42,0.058
 strip zmm10,zmm9,0.27,640.0
 mul zmm10,zmm10,zmm6
 color zmm10,0.51,0.24,0.095
 ; Start at the outer wall. Scan toward the center opening.
 get zmm2,25
 vrndscaleps zmm2,zmm2,1
 save 26,zmm2
 vsqrtps zmm19,zmm15
 mul zmm19,zmm19,0.34246575
 mov ecx,6
.gate:
 get zmm0,26
 get zmm1,23
 subf zmm2,zmm0,zmm1
 mul zmm2,zmm2,zmm19
 F zmm3,0.49
 vcmpps k2,zmm2,zmm3,14
 kortestw k2,k2
 jz .bore
 ; Alternating orientation and independent counter-rotation
 mul zmm4,zmm0,0.5
 addf zmm4,zmm4,0.25
 wave zmm4,zmm4
 mul zmm5,zmm0,0.027
 mul zmm6,zmm23,0.12
 vfmadd231ps zmm5,zmm4,zmm6
 get zmm7,22
 addf zmm5,zmm5,zmm7
 cell zmm6,zmm5,8.0
 cell zmm7,zmm5,64.0
 cell zmm8,zmm5,160.0
 ; overlapping turbine blades and recessed fastening slots
 mul zmm9,zmm6,zmm6
 mul zmm9,zmm9,-0.27
 addf zmm9,zmm9,zmm30
 mul zmm3,zmm2,zmm9
 mul zmm9,zmm6,0.27
 subf zmm10,zmm3,zmm9
 F zmm11,0.523
 vcmpps k3,zmm10,zmm11,14
 kandw k2,k2,k3
 ; Cut through the radial ribs to reveal the rails behind
 F zmm11,0.728
 vcmpps k3,zmm3,zmm11,14
 F zmm11,0.92
 vcmpps k4,zmm3,zmm11,1
 kandw k3,k3,k4
 F zmm11,0.165
 vcmpps k4,zmm6,zmm11,14
 kandw k3,k3,k4
 kandnw k2,k3,k2
 kortestw k2,k2
 jz .nextGate
 F zmm0,0.006
 vmovaps zmm16{k2},zmm0
 F zmm0,0.011
 vmovaps zmm17{k2},zmm0
 F zmm0,0.023
 vmovaps zmm18{k2},zmm0
 ; The outer drum has a brushed metal lip and cyan light guides
 strip zmm9,zmm3,0.956,7900.0
 mul zmm9,zmm9,zmm7
 localColor zmm9,0.54,0.73,0.87,k2
 strip zmm9,zmm3,0.937,78000.0
 localColor zmm9,0.16,1.13,1.84,k2
 strip zmm9,zmm6,0.133,6400.0
 localColor zmm9,0.18,0.27,0.36,k2
 strip zmm9,zmm6,0.061,6300.0
 mul zmm9,zmm9,zmm8
 localColor zmm9,1.57,0.32,0.06,k2
 ; phased gold and cyan inserts around the iris
 strip zmm9,zmm10,0.531,29000.0
 addf zmm0,zmm30,zmm4
 subf zmm1,zmm30,zmm4
 mul zmm0,zmm0,zmm9
 mul zmm1,zmm1,zmm9
 localColor zmm0,4.6,1.34,0.28,k2
 localColor zmm1,0.18,2.8,4.8,k2
 strip zmm9,zmm10,0.559,41000.0
 localColor zmm9,0.78,0.44,0.24,k2
 strip zmm9,zmm3,0.707,67000.0
 localColor zmm9,1.3,0.64,0.26,k2
 strip zmm9,zmm3,0.69,9500.0
 mul zmm9,zmm9,zmm7
 localColor zmm9,3.3,1.37,0.26,k2
 strip zmm9,zmm10,0.61,2300.0
 mul zmm9,zmm9,zmm8
 localColor zmm9,0.87,0.42,0.13,k2
 strip zmm9,zmm7,0.42,810.0
 mul zmm9,zmm9,zmm6
 localColor zmm9,0.16,0.23,0.27,k2
.nextGate:
 get zmm2,26
 subf zmm2,zmm2,zmm30
 save 26,zmm2
 dec ecx
 jnz .gate
.bore:
%include "stream.asm"
 ; Light streaming back from the far end, then break through
 F zmm1,0.35
 dim zmm1
 glow zmm0,zmm15,28.0
 mul zmm1,zmm23,zmm23
%rep 4
 mul zmm1,zmm1,zmm1
%endrep
 mul zmm1,zmm1,228.0
 addf zmm1,zmm1,zmm30
 mul zmm0,zmm0,zmm1
 color zmm0,1.9,0.58,0.19
 glow zmm2,zmm15,380.0
 color zmm2,3.1,2.1,1.35
 jmp .finish
