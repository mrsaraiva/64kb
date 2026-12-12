; Material lookup: stern, sunward and starboard faces per channel.
; graphite / pearl / oxide / titanium / radiator / drive / windows /
; beacon / brass / navy / running light / reactor / glass / ceramic
paint:
 dd 0.008,0.115,0.24,0.046,0.011,1.2,4.2,12.0,0.28,0.027,0.3,0.11,0.009,0.075,0.0,0.0
 dd 0.085,1.22,1.81,0.48,0.07,2.1,5.5,14.0,1.61,0.13,0.53,0.34,0.07,0.71,0.0,0.0
 dd 0.014,0.23,0.49,0.078,0.021,1.7,5.5,13.0,0.36,0.036,0.31,0.23,0.015,0.13,0.0,0.0
 dd 0.016,0.14,0.049,0.081,0.029,9.0,1.9,0.12,0.13,0.053,3.2,1.25,0.055,0.088,0.0,0.0
 dd 0.068,0.98,0.37,0.42,0.13,12.0,2.2,0.23,0.83,0.14,3.8,2.46,0.22,0.65,0.0,0.0
 dd 0.022,0.28,0.083,0.13,0.056,10.0,2.2,0.12,0.17,0.066,3.2,1.71,0.13,0.16,0.0,0.0
 dd 0.028,0.19,0.013,0.12,0.066,24.0,0.58,0.04,0.046,0.095,5.2,2.1,0.12,0.135,0.0,0.0
 dd 0.059,0.75,0.09,0.34,0.24,29.0,0.64,0.055,0.22,0.21,5.7,3.6,0.42,0.58,0.0,0.0
 dd 0.043,0.34,0.021,0.19,0.115,25.0,0.64,0.04,0.066,0.11,5.3,2.95,0.25,0.215,0.0,0.0

; Center, half extents, material. Dimensions in quarter units.
%macro box 7
 dw (%1)*4,(%2)*4,(%3)*4,(%4)*4,(%5)*4,(%6)*4,%7,0
%endmacro
parts:
; Pressure spine and keel
box -38,0,0,252,14,15,0
box -34,-16,0,213,4,11,3
box -75,13,0,174,3,7,8
box -226,0,0,51,23,25,13
box -205,0,0,22,26,28,1
box -214,0,0,4,27,29,2
box -277,0,0,21,17,18,9
box -299,2,0,9,12,14,3
box -310,2,0,5,9,9,8
box -338,2,0,28,1,1,3
box -355,2,0,2,3,3,13
box -370,2,0,9,1,1,1
box -379,2,0,1,1,1,7
; Dorsal observation bridge
box -196,28,0,26,5,13,3
box -190,37,0,29,5,22,0
box -192,43,0,30,2,23,1
box -189,46,0,17,2,10,13
box -189,60,0,2,18,2,9
box -189,71,0,1,1,13,3
box -189,86,0,1,9,1,3
box -189,95,0,1,1,1,7
box -179,53,4,1,9,1,8
box -174,51,-4,1,6,1,3
; Segmented tanks, cargo containers and docking clamps
%assign x -166
%rep 12
 box x,0,0,10,19,21,13
 box x,19,0,7,2,11,1
 box x,3,21,8,10,2,9
 box x,-10,22,6,2,2,8
%assign x x+23
%endrep
%assign side -1
%rep 2
%assign x -215
%rep 10
 box x,38,22*side,1,1,1,6
%assign x x+5
%endrep
 box -270,2,side*16,53,1,1,3
 box -289,2,side*16,7,2,2,2
 ; Four split radiator wings
%assign root -137
%rep 2
 box root,0,side*74,5,6,69,0
 box root,5,side*76,3,2,64,8
 box root,0,side*45,8,9,13,13
 box root,0,side*63,7,8,3,2
 box root,0,side*139,6,6,4,1
 box root,6,side*139,1,1,1,7
%assign vert -1
%rep 2
 box root,vert*56,side*134,2,58,3,3
 box root,vert*61,side*139,2,53,1,8
%assign z 111
%rep 2
 box root,vert*61,side*z,2,53,21,4
 box root,vert*61,side*(z-21),2,53,1,8
 box root,vert*61,side*(z+21),2,53,1,8
%assign k 9
%rep 8
 dw (root+2)*4,vert*k*4,side*z*4,2,2,21*4,3,0
%assign k k+15
%endrep
%assign z z+46
%endrep
 box root,vert*114,side*134,3,1,46,1
 box root,vert*115,side*178,1,1,1,7
%assign vert 1
%endrep
%assign root 26
%endrep
 ; Twin drive cradles
 box 143,-3,side*51,26,11,33,0
 box 145,9,side*51,18,3,30,3
 box 147,13,side*51,10,1,30,8
 box 179,0,side*88,85,17,20,9
 box 179,0,side*88,85,23,12,3
 box 106,0,side*88,22,14,14,13
 box 85,0,side*88,5,9,10,2
 box 186,0,side*88,43,24,16,1
 box 186,0,side*88,43,16,24,13
 box 170,0,side*88,5,25,25,2
 box 218,0,side*88,3,25,25,0
 box 200,25,side*88,9,1,9,3
 box 199,26,side*88,4,1,6,2
 box 176,0,side*113,22,4,1,0
 box 180,0,side*114,16,1,1,10
%assign x 231
%rep 6
 box x,0,side*88,1,21,21,3
%assign x x+5
%endrep
 box 264,0,side*88,5,19,19,0
 box 270,0,side*88,2,16,16,11
 box 273,0,side*88,2,12,12,5
 box 276,0,side*88,2,6,6,10
%assign side 1
%endrep
; Reactor and main thermal shield
box 148,0,0,33,29,31,13
box 141,0,0,8,30,32,2
box 182,0,0,13,25,28,0
box 216,0,0,25,19,21,3
%assign x 200
%rep 7
 box x,0,0,1,23,24,0
%assign x x+6
%endrep
box 242,0,0,7,18,19,8
box 251,0,0,3,16,16,11
box 255,0,0,2,11,11,5
%include "hardware.asm"
partsEnd:
%undef z
