; Solar Run. 36 bars, in sixteenths at 120 bpm.
%macro hit 4
 dw row+%1
 db %2,%3,%4
%endmacro
%macro drive 8
 hit 0,0,%2,16
 hit 0,0,%3,16
 hit 0,0,%4,16
 %assign j 0
 %rep 4
  hit j,1,%1,3
  %if row>=32 && row<528
   hit j+2,1,%1+12,2
   hit j,3,46,2
   hit j+2,5,69,1
   %if j=4 || j=12
    hit j,4,56,2
   %endif
  %endif
  %if row>=192 && row<416
   hit j+1,5,65,1
   hit j+3,5,65,1
  %endif
  %assign j j+4
 %endrep
 %if row<112 || row>=192
  hit 0,2,%5,6
  hit 6,2,%6,2
  hit 8,2,%7,5
  hit 13,2,%8,3
 %else
  ; Reflections in the tunnel
  %assign k 0
  %rep 4
   hit k,2,%2+12,2
   hit k+2,2,%4+12,2
   %assign k k+4
  %endrep
 %endif
 %if row>=416 && row<528
  hit 2,0,%5+12,4
  hit 9,0,%7+12,5
 %endif
 %assign row row+16
%endmacro
%macro chorus 0
 drive 33,52,57,60, 76,72,71,69
 drive 29,53,57,60, 72,76,77,81
 drive 36,52,55,60, 79,76,72,67
 drive 31,50,55,59, 71,74,79,83
%endmacro
%assign row 0
song:
 chorus
 drive 33,52,57,60, 81,79,76,72
 drive 29,53,57,60, 77,76,72,69
 drive 38,53,57,62, 74,77,81,84
 drive 40,52,56,59, 83,80,76,71
 chorus
 ; Break into daylight
 drive 29,53,57,60, 81,79,77,76
 drive 31,55,59,62, 79,83,86,83
 drive 33,52,57,60, 84,83,81,76
 drive 36,52,55,60, 79,76,72,67
 drive 38,53,57,62, 74,77,81,84
 drive 33,52,57,60, 81,76,72,69
 drive 31,50,55,59, 71,74,79,83
 drive 40,52,56,59, 80,76,71,68
 ; Runway
 drive 33,52,57,60, 69,72,76,79
 drive 36,52,55,60, 72,76,79,83
 drive 38,53,57,62, 74,77,81,84
 drive 40,52,56,59, 76,80,83,86
 drive 29,53,57,60, 89,88,84,81
 drive 31,55,59,62, 86,83,79,74
 chorus
 drive 33,52,57,60, 84,83,81,76
 drive 29,53,57,60, 81,79,77,72
 drive 36,52,55,60, 79,76,72,67
 drive 31,50,55,59, 71,74,79,83
 drive 33,52,57,60, 81,76,72,69
%if row!=560
 %error arrangement length
%endif
 hit 0,0,52,12
 hit 0,0,57,12
 hit 0,0,60,12
 hit 0,1,33,10
 hit 0,2,81,11
 ; Motor and passing vehicles in the full mix
 %assign row 0
 %rep 35
  hit 0,8,36,16
  hit 1,8,24,15
  %assign row row+16
 %endrep
 %assign row 55
 %rep 9
  hit 0,8,49,5
  %assign row row+56
 %endrep
 dw -1
