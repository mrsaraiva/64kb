; Terra de Dentro. Written in sixteenths, 24 bars at 72 BPM.
; tick, MIDI pitch, gate, strength, voice, position
%macro hit 6
 dw %1
 db %2,%3,%4,%5,%6
%endmacro
; The low bit selects the starting side of each pitch approach.
%assign lastPitch 54
%macro solo 5
 %if %3<lastPitch
  hit 16*%1+%2,%3,%4,%5,7,3
 %else
  hit 16*%1+%2,%3,%4,%5,7,2
 %endif
 %assign lastPitch %3
%endmacro

score:
; First statement, low on the G string. Let the fourth hang.
 solo 5,10,57,8,64
 solo 6,1,62,12,81
 solo 6,12,65,5,74
 solo 7,0,64,11,85
 solo 7,10,63,5,65
 solo 7,14,62,11,79
 solo 8,8,57,5,68
 solo 8,12,60,6,72
 solo 9,1,58,10,71
 solo 9,10,57,6,51
; A breath over the same bass. Return one octave higher.
 solo 11,11,64,5,63
 solo 11,15,69,9,88
 solo 12,7,70,13,94
 solo 13,3,69,6,85
 solo 13,8,65,5,81
 solo 13,12,67,8,89
 solo 14,3,69,6,93
 solo 14,8,74,11,106
 solo 15,2,75,8,112
 solo 15,9,74,6,104
 solo 15,14,72,4,91
 solo 16,1,69,10,95
 solo 16,10,65,5,77
 solo 16,14,64,11,71
 solo 17,9,62,8,55
; Coda. No leading tone.
 solo 19,9,57,8,47
 solo 20,0,62,11,71
 solo 20,10,65,6,65
 solo 20,15,64,13,75
 solo 21,11,60,6,59
 solo 22,0,62,18,67
 solo 23,1,57,11,42
; The guitar returns to an open D. Leave a whole beat empty between
; the falling arpeggio and the reply. The thumb moves independently.
%assign bar 0
%macro nylon 6
 %assign t bar*16
 hit t,%1,12,%6,0,0
 %if bar<23
  %if (bar & 1)
   hit t+2,%3,9,%6*3/4,0,0
   hit t+4,%4,9,%6*4/5,0,0
   hit t+5,%5,8,%6*7/10,0,0
   hit t+8,%2,7,%6*4/5,0,0
   hit t+11,%4,6,%6*3/4,0,0
   hit t+13,%3,5,%6*3/5,0,0
  %else
   hit t+2,%2,10,%6*3/4,0,0
   hit t+3,%3,9,%6*4/5,0,0
   hit t+5,%5,8,%6,0,0
   hit t+7,%4,8,%6*4/5,0,0
   hit t+10,%2,6,%6*2/3,0,0
   %if bar!=18
    hit t+14,%3,5,%6*2/3,0,0
   %endif
  %endif
 %else
  hit t+1,%2,12,%6*4/5,0,0
  hit t+2,%3,12,%6*4/5,0,0
  hit t+3,%4,12,%6*3/4,0,0
  hit t+4,%5,11,%6*2/3,0,0
 %endif
 %assign bar bar+1
%endmacro
 nylon 38,45,53,57,64,90
 nylon 38,45,52,57,62,78
 nylon 38,45,53,58,62,86
 nylon 38,45,55,57,60,81
 nylon 38,45,53,57,64,85
 nylon 41,48,53,57,62,78
 nylon 38,45,53,57,60,83
 nylon 39,46,55,58,62,79
 nylon 38,45,53,57,64,84
 nylon 43,50,55,58,64,74
 nylon 38,45,53,57,62,96
 nylon 38,45,52,57,62,88
 nylon 38,46,53,58,62,78
 nylon 38,45,53,57,60,83
 nylon 43,50,55,58,62,85
 nylon 39,46,55,58,62,89
 nylon 38,45,53,57,64,80
 nylon 38,45,52,57,62,48
 nylon 38,45,53,57,60,34
 nylon 38,45,52,57,62,44
 nylon 38,45,53,57,64,78
 nylon 41,48,53,57,62,79
 nylon 38,45,52,55,62,74
 nylon 38,45,52,57,62,69

; A recurring three, three, two figure with gaps at the ends of phrases.
; Vary the approach to the pedal and let the last note lead into the bar.
%macro ground 5
 %assign t 16*%1
 hit t,%2,6,%5,1,2
 hit t+6,%3,5,%5*3/4,1,2
 hit t+12,%4,4,%5*4/5,1,2
%endmacro
 hit 6,38,10,72,1,2
 ground 1,38,33,36,83
 ground 2,38,38,41,85
 ground 3,38,33,36,84
 ground 4,38,45,43,86
 ground 5,41,36,40,85
 ground 6,38,33,38,87
 ground 7,38,39,36,89
 ground 8,38,33,41,86
 hit 144,31,9,80,1,2
 hit 155,36,4,72,1,2
 ground 10,38,33,36,88
 ground 11,38,45,41,91
 ground 12,38,34,36,87
 ground 13,38,33,41,87
 ground 14,31,38,41,97
 ground 15,38,39,36,96
 ground 16,38,33,38,88
 hit 272,38,9,53,1,2
 hit 316,33,4,48,1,2
 ground 20,38,33,36,79
 ground 21,41,36,33,78
 ground 22,38,33,36,71
 hit 368,38,13,64,1,2

; A distant cattle bell answers the acoustic one at the reservoir.
; Change the pitch and strength of the returning accent.
%macro herd 3
 hit 16*%1+2,76,4,%2,5,1
 hit 16*%1+8,76,5,%3,5,1
 %if (%1 & 1)
  hit 16*%1+13,75,3,%2/2,5,1
 %endif
%endmacro
 hit 14,75,4,26,5,1
 herd 1,38,23
 herd 2,48,32
 herd 3,39,38
 herd 4,49,31
 herd 5,39,31
 herd 6,40,26
 herd 7,35,29
 herd 8,39,30
 herd 9,33,22
 herd 10,55,37
 herd 11,51,34
 herd 12,44,31
 herd 13,38,31
 herd 14,47,36
 herd 15,44,32
 herd 16,40,27
 hit 285,76,5,19,5,1
 hit 310,75,4,24,5,1
 herd 20,39,25
 herd 21,35,28
 hit 354,76,6,33,5,1
 hit 366,75,5,21,5,1

; Low drum, two answering toms, brushes. Cross the bass accents.
%macro kit 3
 %assign t %1*16
 hit t,35,3,%2,4,2
 hit t+3,47,2,%2/3,4,1
 hit t+5,0,1,%2*2/3,6,1
 hit t+7,41,3,%2*2/3,4,0
 hit t+9,0,1,%2/2,6,1
 hit t+10,35,3,%2*3/4,4,2
 %if %3==0
  hit t+13,47,2,%2/2,4,1
 %elif %3==1
  hit t+12,50,2,%2*2/3,4,1
  hit t+13,47,2,%2/2,4,1
  hit t+15,41,2,%2*3/4,4,0
 %else
  hit t+14,0,1,%2,6,1
 %endif
%endmacro
 hit 45,48,2,36,4,1
 hit 47,41,2,53,4,0
 kit 3,77,0
 kit 4,86,2
 kit 5,82,1
 kit 6,75,2
 kit 7,79,0
 kit 8,76,2
 hit 144,35,3,65,4,2
 hit 157,50,2,41,4,1
 hit 158,47,2,57,4,1
 hit 159,41,2,68,4,0
 kit 10,92,0
 kit 11,91,1
 kit 12,83,2
 kit 13,84,0
 kit 14,93,1
 kit 15,97,0
 kit 16,85,2
 kit 20,69,0
 kit 21,68,2
 hit 352,35,4,61,4,2
 hit 359,41,3,38,4,0

; Divisi under the solo. The inside D stays put when the E flat
; enters, and again under the highest note of the second statement.
%macro arco 5
 hit 16*%1+%2,%3,%4,%5,2,1
%endmacro
 arco 5,7,50,17,54
 arco 6,0,45,17,71
 arco 6,3,53,14,58
 arco 6,9,50,17,64
 arco 7,0,46,17,69
 arco 7,2,55,13,62
 arco 7,8,51,8,65
 arco 8,0,50,18,66
 arco 8,2,53,15,59
 arco 8,9,45,10,54
 arco 9,0,43,13,63
 arco 9,3,52,11,53
 arco 11,7,45,15,66
 arco 11,12,50,18,68
 arco 12,0,53,17,76
 arco 12,3,57,14,70
 arco 12,7,58,10,59
 arco 12,12,50,17,72
 arco 13,0,48,17,69
 arco 13,2,53,16,75
 arco 13,7,57,12,72
 arco 14,0,43,16,91
 arco 14,1,50,17,80
 arco 14,3,58,15,83
 arco 14,7,55,10,78
 arco 15,0,46,16,89
 arco 15,1,51,14,80
 arco 15,2,62,11,81
 arco 15,4,55,11,88
 arco 16,0,45,17,75
 arco 16,0,50,17,81
 arco 16,3,53,14,80
 arco 16,8,57,11,68
 arco 17,1,52,12,43
 arco 19,12,50,17,49
 arco 20,0,45,16,63
 arco 20,2,53,15,61
 arco 21,0,48,13,60
 arco 21,1,57,16,56
 arco 21,8,53,10,53
 arco 22,0,50,17,63
 arco 22,2,55,14,52
 arco 22,9,52,12,48
 arco 23,0,45,11,43
; A single breath after the moth leaves.
 hit 309,69,5,41,3,3
 hit 314,67,3,36,3,3
 hit 317,64,5,38,3,3
 dw -1
