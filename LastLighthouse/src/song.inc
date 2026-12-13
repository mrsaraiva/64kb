; Each bar specifies the bass, an arpeggio and a four-note call.
; The answer rises from D minor to F major as the lamp comes on.
%assign row 0
%macro bar 8
 %assign j 0
 %rep 16
  %assign a 0
  %assign b 0
  %assign c 0
  %assign d 0
  %if j=0
   %assign a %5
   %assign c %1
  %elif j=6
   %assign a %6
  %elif j=8
   %assign a %7
   %assign c %1+7
  %elif j=12
   %assign a %8
   %assign c %1+12
  %endif
  %if j=15
   %assign a 255
  %endif
  %if row>=64 && row<272 || row>=368 && row<496
   %if j % 4=0
    %assign b %2
   %elif j % 4=2
    %assign b %4
   %else
    %assign b %3
   %endif
   %if j % 4=0
    %assign d 96
   %elif j % 2=0
    %assign d 57
   %endif
   %if row>=141 && row<=267
    %assign d 44+36*(j % 2)
   %endif
  %elif j=2
   %assign b %2
  %elif j=10
   %assign b %4
  %endif
  %if row>=272 && row<320
   %assign b 255
   %assign d 255
  %endif
  db a,b,c,d
  %assign j j+1
  %assign row row+1
 %endrep
%endmacro
song:
 bar 38,50,57,65, 69,0,65,62
 bar 34,53,58,62, 65,0,0,0
 bar 41,53,57,60, 69,72,77,76
 bar 36,52,55,60, 67,0,0,64
 bar 38,50,57,65, 69,67,65,62
 bar 34,53,58,62, 70,69,65,62
 bar 31,50,55,58, 67,69,70,74
 bar 33,52,57,61, 73,0,69,64
 bar 38,53,57,62, 65,67,69,72
 bar 38,50,57,65, 74,72,69,65
 bar 36,52,55,60, 72,70,67,64
 bar 34,50,53,58, 70,69,65,62
 bar 33,52,57,61, 64,65,67,69
 bar 31,50,55,58, 70,74,77,79
 bar 34,53,58,62, 82,81,77,74
 bar 33,52,57,61, 76,77,79,81
 bar 33,52,57,61, 85,0,81,79
 bar 38,50,57,62, 62,0,0,0
 bar 34,50,53,58, 58,0,0,0
 bar 33,52,57,61, 57,0,0,0
 bar 31,50,55,58, 67,0,70,74
 bar 34,53,58,62, 77,0,74,70
 bar 36,52,55,60, 72,76,79,84
 bar 41,53,57,60, 81,79,77,72
 bar 36,52,55,60, 79,76,72,67
 bar 38,53,57,62, 74,76,77,81
 bar 34,53,58,62, 82,0,77,74
 bar 41,53,57,60, 81,84,89,88
 bar 36,52,55,60, 84,79,76,72
 bar 34,53,58,62, 77,74,70,65
 bar 36,52,55,60, 67,72,76,79
 bar 41,53,57,60, 77,0,0,0
%if row!=512
 %error expected 32 bars
%endif
rainLevel:
 times 140 dd 0.163
 times 132 dd 0.046
 times 48 dd 0.19
 times 48 dd 0.042
 times 64 dd 0.098
 times 80 dd 0.026
