; Chão de Espera. 31 bars of 4/4 at 93 BPM, 496 sixteenths.
; tick, MIDI pitch, gate, strength, instrument, position
%macro hit 6
 %if %1 < 0 || %1+%3 > 496 || %3 < 1 || %4 < 1 || %4 > 127
  %error Note outside the performance
 %endif
 dw %1
 db %2,%3,%4,%5,%6
%endmacro

score:
; Open D, two ringing strings, then a dry answer from the thumb.
; Reprise the opening fingering alone for the break at tick 174.
%assign t 0
%rep 62
 %assign inner 53
 %if (t>=112 && t<144) || (t>=232 && t<256) || (t>=320 && t<352) || (t>=448 && t<464)
  %assign inner 51
 %elif (t>=144 && t<174) || (t>=296 && t<320) || (t>=400 && t<424)
  %assign inner 55
 %endif
 %assign s 83
 %if (t & 8)
  %assign s 73
 %endif
 hit t,38,6,s,0,0
 hit t+1,57,4,s*4/5,0,0
 hit t+2,inner,4,s*3/4,0,0
 hit t+3,64,4,s,0,0
 hit t+3,62,4,s*2/3,0,0
 hit t+5,45,3,s*4/5,0,0
 hit t+6,inner,2,s*2/3,0,0
 %assign t t+8
%endrep

; The offbeat bell and the heel of the bass line keep their places
; while the drummer plays across them. Variants 1 and 2 end in fills.
%macro pulse 6
 %assign t %1*16
 %assign s %5
 hit t,%2,6,s,1,2
 hit t+6,%3,3,s*4/5,1,2
 hit t+9,%2,4,s*9/10,1,2
 hit t+14,%4,2,s*3/4,1,2
 hit t+2,76,4,s/2,5,1
 hit t+8,76,4,s*2/5,5,1
 %if (%1 & 1)
  hit t+13,75,2,s/4,5,1
 %endif
 hit t,35,3,s,4,2
 hit t+4,38,2,s*4/5,9,1
 hit t+7,35,3,s*3/4,4,2
 hit t+10,35,3,s*2/3,4,2
 %if %6==1
  hit t+11,50,2,s*2/3,4,1
  hit t+12,47,2,s*4/5,4,0
  hit t+14,43,2,s*3/4,4,1
  hit t+15,41,1,s,4,0
 %elif %6==2
  hit t+9,50,2,s/2,4,1
  hit t+11,38,2,s*2/3,9,1
  hit t+12,47,2,s,4,0
  hit t+13,45,2,s*2/3,4,0
  hit t+14,43,2,s*4/5,4,1
  hit t+15,41,1,s,4,0
 %else
  hit t+12,38,2,s*3/4,9,1
  hit t+15,38,1,s/4,9,1
 %endif
 %assign j 0
 %rep 8
  hit t+2*j,42,2,s*(2+(j&1))/4,6,1
  %assign j j+1
 %endrep
%endmacro
 hit 37,38,6,99,1,2
 hit 37,35,3,96,4,2
 hit 38,76,4,49,5,1
 hit 39,42,2,66,6,1
 hit 40,38,2,85,9,1
 hit 42,42,2,56,6,1
 hit 43,33,4,72,1,2
 hit 44,35,3,81,4,2
 hit 45,76,2,32,5,1
 hit 46,42,2,60,6,1
 pulse 3,38,45,36,92,0
 pulse 4,38,33,41,97,0
 pulse 5,38,36,33,98,1
 pulse 6,38,45,36,92,0
 pulse 7,38,39,36,94,0
 pulse 8,38,34,36,98,1
 pulse 9,38,43,41,101,0
 hit 160,38,8,102,1,2
 hit 160,35,3,105,4,2
 hit 162,76,4,49,5,1
 hit 163,42,2,72,6,1
 hit 164,38,2,89,9,1
 hit 166,50,2,63,4,1
 hit 168,33,6,97,1,2
 hit 168,47,2,80,4,0
 hit 169,76,4,46,5,1
 hit 170,43,2,93,4,1
 hit 172,35,2,115,4,2

; Four brass parts enter one at a time, then close in on E / F.
%macro horns 5
 hit %1,%2,%3,%4,8,%5
%endmacro
 horns 93,50,31,57,0
 horns 99,57,25,60,1
 horns 105,60,22,62,2
 horns 111,64,16,65,3
 horns 123,51,21,70,0
 horns 124,58,20,71,1
 horns 126,62,19,72,2
 horns 127,67,19,70,3
 horns 144,50,30,84,0
 horns 144,57,30,89,1
 horns 145,64,29,94,2
 horns 146,65,28,89,3
 horns 161,69,13,77,1

; Answer the empty guitar with the full section.
 hit 198,38,6,103,1,2
 hit 198,35,3,103,4,2
 hit 198,76,5,53,5,1
 hit 200,42,2,62,6,1
 hit 202,38,2,77,9,1
 hit 203,45,3,78,1,2
 hit 204,42,2,65,6,1
 hit 205,41,2,64,4,0
 hit 206,36,2,70,1,2
 pulse 13,38,33,36,94,0
 pulse 14,38,39,36,96,1
 pulse 15,38,34,33,93,1
 pulse 16,38,43,41,94,0
 pulse 17,38,33,36,104,2
 pulse 18,38,45,41,98,0
 pulse 19,43,38,41,104,1
 pulse 20,38,39,36,106,0
 pulse 21,38,33,36,100,2

; Two desks in unison, two players an octave below. Direction of
; the approach follows the previous note. Long overlapping strokes.
%assign previous 57
%macro lineNote 4
 %if %2<previous
  hit %1,%2,%3,%4,7,3
 %else
  hit %1,%2,%3,%4,7,2
 %endif
 %assign previous %2
%endmacro
 lineNote 198,62,13,69
 lineNote 210,65,7,78
 lineNote 216,69,11,85
 lineNote 226,67,6,72
 lineNote 231,63,10,80
 lineNote 240,62,12,65
; Leave room for the drum fills.
 lineNote 277,57,5,65
 lineNote 281,62,7,78
 lineNote 287,65,6,84
 lineNote 292,69,11,93
 lineNote 302,70,12,101
 lineNote 313,69,5,91
 lineNote 317,74,10,105
 lineNote 326,75,8,111
 lineNote 333,74,6,102
 lineNote 338,70,5,89
 lineNote 342,69,10,78

%macro under 3
 hit %1,%2,%3,69,2,1
%endmacro
 under 199,45,21
 under 208,53,22
 under 228,50,22
 under 281,45,24
 under 291,53,24
 under 303,55,17
 under 316,50,27
 under 323,62,13
 under 336,53,15

; Percussion bridge. Hold the upper voices out until the flute pickup.
 pulse 22,38,33,36,93,0
 pulse 23,38,45,36,98,1
 pulse 24,38,33,41,105,2
%assign t 352
%rep 9
 hit t+1,62,2,70,10,0
 hit t+3,64,2,83,10,1
 hit t+6,60,2,86,10,0
 %if t<392
  hit t+7,62,1,55,10,1
 %endif
 %assign t t+8
%endrep

; The flute enters on a pickup at dawn. No cadence before the fade.
 pulse 25,38,43,41,95,0
 pulse 26,38,33,36,99,1
 pulse 27,38,45,41,101,0
 pulse 28,38,34,36,99,2
 pulse 29,38,43,41,102,0
 pulse 30,38,33,36,104,1
%macro pipe 4
 hit %1,%2,%3,%4,3,3
%endmacro
 pipe 397,69,2,79
 pipe 399,72,2,84
 pipe 401,74,4,106
 pipe 405,77,2,93
 pipe 407,76,1,69
 pipe 408,74,2,85
 pipe 410,72,3,91
 pipe 414,69,2,75
 pipe 416,67,2,65
 pipe 418,69,1,74
 pipe 419,72,2,80
 pipe 421,74,2,94
 pipe 423,79,5,101
 pipe 428,77,2,93
 pipe 430,76,1,71
 pipe 431,74,3,81
 pipe 436,72,2,75
 pipe 438,76,2,85
 pipe 440,77,2,93
 pipe 442,81,5,102
 pipe 447,79,2,87
 pipe 449,77,2,77
 pipe 451,75,2,76
 pipe 453,74,5,99
 pipe 459,70,2,77
 pipe 461,72,1,80
 pipe 462,74,2,95
 pipe 464,77,4,101
 pipe 468,74,1,87
 pipe 469,72,2,81
 pipe 471,69,3,82
 pipe 475,74,2,92
 pipe 477,76,2,97
 pipe 479,79,4,102
 pipe 483,77,2,95
 pipe 485,74,2,89
 pipe 487,72,1,73
 pipe 488,69,3,88
 pipe 492,74,4,107
 lineNote 408,62,16,62
 lineNote 423,65,12,66
 lineNote 434,64,13,61
 lineNote 446,63,14,65
 lineNote 459,62,15,66
 lineNote 473,67,12,67
 lineNote 484,65,12,73
 horns 436,50,30,57,0
 horns 441,57,25,51,1
 horns 451,60,15,52,2
 horns 466,53,30,66,0
 horns 466,57,30,63,1
 horns 470,62,26,68,2
 dw -1
