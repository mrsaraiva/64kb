; Eighth-second ticks, pitch, gate, velocity, voice, stereo position
%macro playNote 6
 dw %1
 db %2,%3,%4,%5,%6
%endmacro
score:
; Descending fifths and a slow open chord above a submerged pedal.
%assign t 0
%macro drift 5
 playNote t,%1,32,%5,2,2
 playNote t+1,%2,31,%5,2,0
 playNote t+5,%3,28,%5,2,1
 playNote t+9,%4,21,%5,3,3
 playNote t+18,%3+12,14,%5/2,3,0
 %if t>=96 && t<400
 playNote t,%1,16,85,1,2
 playNote t+17,%1+7,12,47,1,3
 %endif
 %assign t t+32
%endmacro
 drift 38,45,52,69,37
 drift 38,48,55,67,50
 drift 34,41,53,65,57
 drift 31,46,53,62,65
 drift 26,45,50,57,70
 drift 26,41,48,53,78
 drift 27,46,53,58,95
 drift 24,43,51,62,93
 drift 26,45,53,64,86
 drift 29,48,55,69,91
 drift 34,53,62,72,105
 drift 31,50,57,74,91
 drift 26,45,52,69,62
 drift 38,45,52,69,32
 dw -1
