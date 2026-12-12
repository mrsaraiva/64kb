; Luz de Dentro. 30 bars, 4/4 at 90 bpm. One tick = one sixteenth.
; Records: tick, MIDI pitch, gate, strength, instrument, stereo position.
%macro hit 6
 dw %1
 db %2,%3,%4,%5,%6
%endmacro
%assign bar 0
; Bass, alternate bass, guitar bass, four guitar voices, intensity.
%macro harmony 8
 %assign t bar*16
 %assign s %8
 hit t,%3,8,s,0,0
 hit t+2,%4,6,s*3/4,0,0
 hit t+3,%6,5,s,0,0
 hit t+3,%5,5,s*3/4,0,0
 hit t+5,%7,6,s,0,0
 %if bar != 29
 %if (bar & 1) && bar!=21
 hit t+6,%4,5,s*2/3,0,0
 hit t+7,%3,6,s*3/4,0,0
 %else
 hit t+7,%5,6,s*2/3,0,0
 %endif
 hit t+8,%4,6,s,0,0
 hit t+10,%6,5,s,0,0
 hit t+10,%7,5,s*3/4,0,0
 %if (bar & 3)==3
 hit t+13,%5,4,s*2/3,0,0
 hit t+15,%4,3,s/2,0,0
 %elif bar<21 || bar>23
 hit t+12,%5,5,s*2/3,0,0
 hit t+14,%6,4,s*3/4,0,0
 %endif
 %endif
 %if bar>=3 && bar<29 && (bar<21 || bar>=24)
 hit t,%1,7,s,1,2
 hit t+7,%2,4,s*3/4,1,2
 hit t+12,%1+12,3,s*2/3,1,2
 %endif
 %if bar>=4 && bar<28 && (bar<20 || bar>=24)
 hit t,36,1,s,4,2
 hit t+7,36,1,s/2,4,2
 hit t+8,36,1,s*3/4,4,2
 hit t+4,69,1,s,5,1
 hit t+12,69,1,s*3/4,5,1
 %assign j 0
 %rep 8
 hit t+2*j,0,1,s*(2+(j&1))/3,6,1
 %assign j j+1
 %endrep
 %endif
 %if bar>=6 && bar!=21 && bar!=22 && bar!=23
 hit t,%4,17,s*3/4,2,1
 hit t,%5,17,s*2/3,2,0
 hit t,%6,18,s*3/4,2,3
 %endif
 %assign bar bar+1
%endmacro
score:
; Guitar alone on the bank. Descending inner voice over D.
 harmony 38,33,50,57,61,64,66,88   ; Dmaj9
 harmony 38,33,50,57,60,64,66,81   ; D9
 harmony 31,38,43,54,59,62,69,89   ; Gmaj9
 harmony 34,41,46,55,58,62,64,84   ; Gm6/Bb
 harmony 30,37,42,52,57,61,64,94   ; F#m7
 harmony 35,42,47,57,63,67,72,89   ; B7(b9,b13)
 harmony 40,35,40,55,59,62,66,96   ; Em9
 harmony 33,40,45,55,59,62,64,96   ; A9sus
; Light in the window.
 harmony 38,33,50,57,61,64,66,105
 harmony 37,32,49,56,59,64,68,91
 harmony 35,42,47,54,57,62,73,96
 harmony 33,40,45,54,60,64,69,93
; Stars. Open into G and move through the minor subdominant.
 harmony 31,38,43,54,59,62,69,114
 harmony 34,41,46,55,58,62,64,102
 harmony 30,37,42,52,57,61,64,107
 harmony 35,42,47,57,63,67,72,105
 harmony 40,35,40,55,59,62,66,97
; Petals.
 harmony 33,40,45,55,59,62,64,88
 harmony 38,33,50,57,61,64,66,111
 harmony 36,43,48,55,59,64,67,99
 harmony 31,38,43,54,59,62,69,77
; Leave space around the wing beats.
 harmony 34,41,46,55,58,62,64,43
 harmony 33,40,45,54,57,62,64,36
 harmony 33,40,45,55,58,61,64,50
; Dawn. Resolve to D6/9.
 harmony 38,33,50,57,61,64,66,99
 harmony 38,33,50,57,60,64,66,108
 harmony 31,38,43,54,59,62,69,115
 harmony 34,41,46,55,58,62,64,107
 harmony 33,40,45,55,59,62,64,87
 harmony 38,33,50,57,59,64,66,73

; Bar, pickup, pitch, duration and dynamic. Flute and upper strings.
%macro air 5
 hit 16*%1+%2,%3,%4,%5,3,3
%endmacro
%macro arco 5
 hit 16*%1+%2,%3,%4,%5,2,1
%endmacro
 air 1,12,69,3,64
 air 2,0,71,5,81
 air 2,5,74,3,82
 air 2,8,78,7,93
 air 3,0,76,6,78
 air 3,7,74,3,72
 air 3,10,70,5,64
 air 4,0,69,10,81
 air 4,11,64,3,67
 air 5,0,67,7,78
 air 5,8,66,3,73
 air 5,11,63,4,67
 air 6,0,64,12,88
 arco 6,7,71,9,83
 arco 7,0,74,8,96
 arco 7,8,76,9,105
 air 7,13,69,3,74
 air 8,0,73,5,92
 air 8,5,76,3,85
 air 8,8,78,7,105
 air 9,0,80,6,93
 air 9,6,76,4,86
 air 9,11,73,5,71
 air 10,0,74,11,94
 air 10,12,73,3,80
 air 11,0,72,8,82
 air 11,8,69,6,73
 arco 11,9,76,6,83
 arco 12,0,78,10,126
 arco 12,9,81,7,119
 arco 13,0,82,9,122
 arco 13,8,79,7,110
 arco 14,0,76,6,107
 arco 14,5,73,5,90
 arco 14,10,69,7,111
 arco 15,0,72,8,105
 arco 15,8,75,9,104
 arco 16,0,76,15,95
 air 15,12,66,4,67
 air 16,0,67,5,82
 air 16,5,71,3,78
 air 16,8,74,7,88
 air 17,0,76,10,92
 air 17,11,81,4,91
 arco 17,5,74,10,87
 arco 18,0,78,17,131
 arco 19,0,79,10,122
 arco 19,9,83,7,105
 arco 20,0,81,8,91
 arco 20,7,78,10,75
 air 20,10,74,5,69
 air 21,0,70,8,52
 air 22,7,69,9,51
 arco 23,5,67,11,79
 air 23,12,69,4,68
 air 24,0,73,5,95
 air 24,5,76,3,95
 air 24,8,78,8,102
 air 25,0,76,6,95
 air 25,6,72,3,79
 air 25,10,69,6,83
 arco 24,0,69,12,110
 arco 25,0,72,12,107
 arco 26,0,71,7,111
 arco 26,7,74,4,119
 arco 26,11,78,6,125
 arco 27,0,79,7,110
 arco 27,7,76,5,106
 arco 27,12,74,5,102
 arco 28,0,76,15,95
 air 26,0,81,9,85
 air 26,10,78,5,81
 air 27,0,76,6,78
 air 27,7,74,7,69
 air 28,0,71,5,75
 air 28,5,69,8,64
 air 29,0,66,12,70
 hit 464,38,14,73,1,2
 dw -1
