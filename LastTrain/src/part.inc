; Eighth-second ticks, pitch, gate, velocity, voice, stereo position
%macro playNote 6
 dw %1
 db %2,%3,%4,%5,%6
%endmacro
score:
; Night service. The same ostinato crosses from minor to major.
%assign t 0
%macro rail 4
 playNote t,%1,6,95,1,2
 playNote t+6,%1+7,5,71,1,2
 playNote t+10,%1+12,5,69,1,2
 playNote t+2,%2,6,66,0,0
 playNote t+5,%3,6,72,0,1
 playNote t+8,%4,7,67,0,0
 playNote t+13,%3,6,55,0,1
 %if t>31
 playNote t,%2,17,66,2,0
 playNote t,%3,17,56,2,1
 playNote t+2,%4,15,62,2,3
 %endif
 %if t<288 || t>=352
 %assign i 0
 %rep 4
 playNote t+i*4,36,2,91,4,2
 playNote t+i*4+2,1,1,78,6,3
 playNote t+i*4+3,61,1,51,5,0
 %assign i i+1
 %endrep
 %endif
 %assign t t+16
%endmacro
%rep 2
 rail 33,52,60,67
 rail 29,53,57,64
 rail 36,55,59,64
 rail 31,53,59,62
%endrep
%rep 2
 rail 38,53,60,65
 rail 33,52,60,67
 rail 34,53,62,69
 rail 28,56,59,65
%endrep
 rail 29,53,60,64
 rail 31,55,59,62
 rail 33,52,60,67
 rail 33,52,59,66
 rail 28,52,59,68
 rail 28,52,62,68
%rep 2
 rail 33,52,61,68
 rail 30,54,61,69
 rail 38,54,61,66
 rail 28,56,59,64
%endrep
%assign t 68
%rep 3
 playNote t,76,8,71,3,1
 playNote t+9,74,4,55,3,1
 playNote t+13,72,10,69,3,1
 playNote t+24,69,7,54,3,1
 %assign t t+64
%endrep
 playNote 288,71,16,74,3,1
 playNote 304,76,19,65,3,1
 playNote 325,80,22,83,3,1
 playNote 352,81,16,93,3,3
 playNote 373,76,8,79,3,1
 playNote 382,73,9,83,3,1
 playNote 392,74,8,71,3,3
 playNote 404,76,10,75,3,1
 playNote 418,81,12,79,3,1
 playNote 431,78,9,73,3,1
 playNote 444,76,12,76,3,1
 playNote 459,73,15,67,3,1
 dw -1
