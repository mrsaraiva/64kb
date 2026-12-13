; Last Credit. 40 bars in 4/4 at 120 bpm.
; Sixteenth, voice, MIDI note, gate length.
%macro n 4
 dw row+%1
 db %2,%3,%4
%endmacro
%macro keys 2
 n %1,0,lo,%2
 n %1,0,mid,%2
 n %1,0,hi,%2
 n %1,0,top,%2
%endmacro
%macro bar 9
 %assign lo %2
 %assign mid %3
 %assign hi %4
 %assign top %5
 %if row<64 || row>=560
  keys 0,15
  n 2,2,%6,6
  n 9,2,%8,6
 %elif row<112
  keys 3,5
  keys 10,4
  n 0,1,%1,6
  n 7,1,%1+12,3
  n 12,1,%1+7,3
 %else
  keys 2,3
  keys 7,4
  keys 13,3
  n 0,1,%1,3
  n 3,1,%1+12,2
  n 6,1,%1+7,2
  n 9,1,%1,3
  n 12,1,%1+10,1
  n 14,1,%1+12,2
  %if row<192 || row>=288
   n 0,2,%6,4
   n 5,2,%7,3
   n 8,2,%8,4
   n 13,2,%9,3
  %elif row % 32 = 0
   n 0,2,%6,7
   n 10,2,%8,4
  %endif
 %endif
 %if row>=64 && row<560
  n 0,3,45,2
  n 6,3,42,2
  n 8,3,45,2
  n 11,3,40,2
  n 4,4,55,2
  n 12,4,55,2
  %assign j 0
  %rep 8
   n j*2,5,68,1
   %assign j j+1
  %endrep
  %if row>=192 && row<304
   n 0,4,46,1
   n 8,4,49,1
   %if row % 32 = 16
    n 13,4,59,1
    n 14,4,52,1
    n 15,4,46,1
   %endif
  %endif
 %endif
 %assign row row+16
%endmacro
%macro verse 0
 bar 33,55,60,64,71, 72,76,79,81
 bar 38,54,60,64,71, 78,76,74,69
 bar 31,54,59,62,69, 71,74,78,81
 bar 36,52,59,62,67, 79,76,74,71
 bar 35,54,57,62,69, 74,78,81,83
 bar 40,56,62,65,71, 80,77,74,71
 bar 33,55,60,64,71, 72,76,79,83
 bar 40,56,62,66,71, 80,78,76,71
%endmacro
song:
%assign row 0
 bar 33,55,60,64,71, 76,0,72,0
 bar 31,54,59,62,69, 74,0,71,0
 bar 29,52,57,60,67, 72,0,69,0
 bar 40,56,62,65,71, 71,0,68,0
 verse
 ; Drum break and a half-time response on the keys
 bar 38,53,57,60,64, 74,77,81,72
 bar 43,53,59,62,69, 79,77,74,71
 bar 36,52,55,59,62, 76,79,83,86
 bar 41,52,57,60,67, 81,79,76,72
 bar 38,53,57,60,64, 77,74,72,69
 bar 35,54,57,62,69, 74,78,81,83
 bar 40,56,62,65,71, 80,77,74,71
 bar 33,55,60,64,71, 72,76,79,81
 verse
 ; Send the final chorus up a fourth before turning back to C
 bar 38,53,57,60,64, 77,81,84,86
 bar 43,53,59,62,69, 83,81,79,74
 bar 36,52,55,59,62, 76,79,83,86
 bar 41,52,57,60,67, 84,81,79,76
 bar 38,53,57,60,64, 81,84,86,89
 bar 43,53,59,62,69, 86,83,81,79
 bar 36,52,55,59,62, 84,79,76,74
 bar 40,56,62,65,71, 77,74,71,68
 bar 29,52,57,60,67, 76,0,72,0
 bar 31,53,59,62,69, 74,0,71,0
 bar 36,52,59,62,67, 72,0,79,0
; The final two seconds leave room for the last coin to settle.
%if row != 624
 %error unexpected duration
%endif
%assign row 0
 n 37,6,83,3
 n 39,6,89,3
 n 64,6,84,3
 n 66,6,88,3
 n 68,6,91,4
 n 80,6,94,4
 n 87,6,93,4
 n 94,6,90,4
 n 112,8,32,10
 n 128,8,36,9
 n 139,8,28,12
 n 155,8,34,12
 n 173,8,32,10
%assign row 320
%rep 8
 n 0,7,82,1
 n 6,7,68,1
 %assign row row+8
%endrep
%rep 12
 n 0,7,83,1
 n 3,7,66,1
 %assign row row+4
%endrep
%assign row 0
 n 528,6,96,3
 n 532,6,96,3
 n 536,6,96,3
 n 556,6,91,3
 n 562,6,86,3
 n 569,6,82,3
 n 575,6,79,3
 n 622,6,92,5
 dw -1
