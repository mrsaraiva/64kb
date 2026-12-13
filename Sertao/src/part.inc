; Vento de Dentro. Thirty bars, each divided into sixteen steps.
; Tick, pitch, gate, velocity, instrument, stereo position.
%macro hit 6
 dw %1
 db %2,%3,%4,%5,%6
%endmacro

; Root, passing bass, thumb, four upper voices, dynamic.
%assign bar 0
%macro harmony 8
 %assign t bar*16
 %assign s %8
 hit t,%3,9,s,0,0
 hit t+1,%4,7,s*3/4,0,0
 hit t+3,%5,5,s,0,0
 hit t+3,%7,6,s*4/5,0,0
 hit t+5,%6,6,s*3/4,0,0
 %if bar<29
  %if (bar % 3)==0
   hit t+6,%4,4,s/2,0,0
   hit t+7,%3,5,s*2/3,0,0
  %else
   hit t+6,%3,5,s*4/5,0,0
  %endif
  hit t+8,%5,6,s*4/5,0,0
  hit t+9,%6,5,s,0,0
  hit t+9,%7,6,s*4/5,0,0
  %if bar<20 || bar>=24
   hit t+11,%4,4,s*3/5,0,0
   hit t+12,%3,4,s*2/3,0,0
   hit t+14,%6,6,s*3/4,0,0
   hit t+14,%5,4,s*2/3,0,0
  %endif
 %endif
 %if bar>=3 && bar<29 && (bar<20 || bar>=24)
  hit t,%1,7,s,1,2
  hit t+6,%1+12,3,s*2/3,1,2
  hit t+8,%1,5,s*4/5,1,2
  hit t+14,%2,3,s*3/4,1,2
 %endif
 %if (bar>=5 && bar<13) || (bar>=16 && bar<20) || (bar>=24 && bar<28)
  hit t,35,1,s,4,2
  hit t+6,43,1,s*3/5,4,2
  hit t+8,36,1,s*4/5,4,2
  hit t+3,68,1,s*2/3,5,1
  hit t+11,67,1,s*4/5,5,1
  %if (bar & 3)==3
   hit t+13,49,1,s*3/4,4,1
   hit t+15,42,1,s*2/3,4,0
  %endif
  %assign j 0
  %rep 8
   hit t+2*j,0,1,s*(2+(j&1))/3,6,1
   %assign j j+1
  %endrep
 %endif
 %assign bar bar+1
%endmacro

score:
; Guitar alone. Open B and E ring over a changing inner voice.
 harmony 28,35,40,55,59,62,66,92
 harmony 28,35,40,54,59,62,64,82
 harmony 28,35,40,55,59,61,64,91
 harmony 28,32,40,54,59,62,64,95
 harmony 33,40,45,55,59,62,64,99
 harmony 33,35,45,55,59,61,64,92
 harmony 36,43,48,55,59,62,66,99
 harmony 35,30,47,57,60,63,66,101
; Window. A chromatic bass leads to the first brass answer.
 harmony 28,35,40,55,59,62,66,101
 harmony 30,33,42,54,57,62,64,90
 harmony 31,32,43,54,59,62,69,99
 harmony 32,35,44,53,59,62,64,95
 harmony 33,35,45,55,59,60,64,99
; Night. Suspended second between B and C.
 harmony 36,35,48,55,59,62,66,91
 harmony 35,33,47,54,57,62,64,86
 harmony 30,33,42,52,57,60,64,87
 harmony 35,30,47,57,60,63,67,86
; Flower.
 harmony 28,35,40,55,59,62,66,92
 harmony 33,40,45,55,59,61,64,112
 harmony 36,43,48,55,59,62,66,101
 harmony 35,30,47,54,57,62,64,59
 harmony 33,40,45,55,59,60,64,42
 harmony 30,37,42,52,57,60,64,35
 harmony 35,30,47,57,60,63,66,51
; Sunrise. Change the minor third to a major third over E.
 harmony 28,35,40,55,59,62,66,107
 harmony 33,40,45,55,59,61,64,107
 harmony 36,43,48,55,59,62,66,113
 harmony 35,30,47,57,60,63,67,101
 harmony 28,35,40,56,59,63,66,88
 harmony 28,35,40,56,59,61,66,79

; Each line has its own breath. Durations and offsets are in sixteenths.
%macro air 5
 hit %1*16+%2,%3,%4,%5,3,3
%endmacro
%macro bow 5
 hit %1*16+%2,%3,%4,%5,2,1
%endmacro
%macro horn 6
 hit %1*16+%2,%3,%4,%5,7,%6
%endmacro
 air 2,11,71,3,57
 air 2,14,74,4,72
 air 3,2,78,7,94
 air 3,9,76,5,79
 air 4,1,71,7,81
 air 4,9,69,3,65
 air 4,12,67,4,64
 air 5,0,66,6,75
 air 5,7,64,8,69
 air 6,5,67,4,68
 air 6,9,71,5,83
 air 6,14,74,7,91
 air 7,6,72,3,64
 air 7,9,71,6,76
 air 8,0,67,10,78
 horn 8,10,59,4,53,0
 horn 8,10,64,5,63,1
 horn 8,11,66,4,50,3
 horn 8,11,71,6,68,2
 horn 9,2,57,8,58,0
 horn 9,2,62,8,66,1
 horn 9,2,66,9,66,3
 horn 9,3,69,9,77,2
 air 9,13,76,3,69
 air 10,0,78,5,84
 air 10,6,81,6,90
 air 10,12,79,3,70
 air 11,0,76,6,78
 air 11,7,74,5,62
 air 11,13,71,3,61
 air 12,0,72,10,78
; Low strings enter in contrary motion, with staggered bow changes.
 bow 11,10,52,17,76
 bow 12,0,57,16,95
 bow 12,2,60,12,91
 bow 12,7,55,15,71
 bow 12,13,59,17,85
 bow 13,0,48,17,93
 bow 13,2,60,8,86
 bow 13,8,66,11,112
 bow 13,11,62,12,86
 bow 14,0,47,16,92
 bow 14,1,59,12,84
 bow 14,4,64,10,105
 bow 14,11,57,10,88
 bow 14,14,62,6,101
 bow 15,0,54,16,85
 bow 15,3,60,12,94
 bow 15,6,64,10,102
 bow 15,9,69,9,99
 bow 16,0,47,17,89
 bow 16,0,57,14,90
 bow 16,1,63,14,84
 bow 16,3,67,7,97
 bow 16,9,66,9,91
 bow 17,0,52,16,89
 bow 17,1,59,15,83
 bow 17,3,67,12,98
 air 16,13,71,3,67
 air 17,0,74,4,78
 air 17,5,78,4,85
 air 17,9,76,6,83
 air 18,0,81,9,98
 air 18,10,79,4,81
 air 18,14,76,6,83
 bow 18,0,55,16,94
 bow 18,2,61,14,87
 bow 18,5,64,14,88
 bow 19,0,48,18,98
 bow 19,2,59,14,91
 bow 19,4,62,12,91
 bow 19,7,66,10,89
 air 19,5,74,5,76
 air 19,11,71,8,63
 air 20,4,69,6,54
 air 21,7,64,8,42
 air 22,12,66,4,37
 bow 23,5,57,11,48
 air 23,12,71,3,57
; Final call and a four-part response.
 air 24,0,74,4,85
 air 24,4,78,3,87
 air 24,7,79,2,69
 air 24,9,78,2,78
 air 24,11,76,5,86
 air 25,0,73,4,76
 air 25,4,76,3,75
 air 25,7,79,5,92
 air 25,12,81,4,90
 air 26,0,83,7,90
 air 26,7,81,3,73
 air 26,10,78,5,82
 horn 26,6,55,9,60,0
 horn 26,6,59,8,58,1
 horn 26,7,62,8,63,3
 horn 26,7,66,7,69,2
 horn 27,0,57,10,67,0
 horn 27,0,60,8,62,1
 horn 27,1,63,9,64,3
 horn 27,2,67,7,76,2
 air 27,9,75,3,67
 air 27,12,78,4,79
 air 28,0,76,10,81
 bow 28,0,52,18,75
 bow 28,1,56,17,87
 bow 28,2,63,11,71
 bow 28,9,61,13,74
 air 28,12,71,4,64
 air 29,0,68,6,58
 air 29,6,66,7,48
 hit 464,28,14,74,1,2
 dw -1
