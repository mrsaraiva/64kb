; Eighth-second ticks, pitch, gate, velocity, voice, stereo position
%macro playNote 6
 dw %1
 db %2,%3,%4,%5,%6
%endmacro
score:
; Ten ticks to a stride. Plucked pentatonic phrases alternate sides.
%assign t 0
%macro fold 4
 playNote t,%1,12,99,0,0
 playNote t+3,%2,9,84,0,1
 playNote t+7,%3,8,73,0,0
 playNote t+12,%4,8,103,0,1
 playNote t+16,%3,6,68,0,0
 %if t>=80 && t<220
 playNote t,%1-12,9,112,1,2
 playNote t+10,%1-5,9,88,1,2
 %assign j 0
 %rep 2
 playNote t+5+j*10,38,3,121,4,2
 playNote t+6+j*10,1,1,94,6,1
 playNote t+8+j*10,67,2,86,5,0
 %assign j j+1
 %endrep
 %endif
 %if t>=180
 playNote t,%2,21,74,2,0
 playNote t,%3,21,69,2,1
 %endif
 %assign t t+20
%endmacro
 fold 50,57,62,69
 fold 48,55,60,67
 fold 46,53,62,65
 fold 45,52,57,64
 fold 50,57,65,69
 fold 53,60,67,72
 fold 55,62,69,74
 fold 48,55,64,72
 fold 50,57,65,74
 fold 53,60,69,77
 fold 55,62,70,79
 fold 57,64,69,81
 fold 58,65,74,77
 fold 53,60,69,72
 fold 48,55,64,67
 playNote 300,50,18,106,0,2
 playNote 301,57,17,99,0,1
 playNote 304,62,13,89,0,0
 dw -1
