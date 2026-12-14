; Astral Mode 7 — 36 bars @ 120 BPM (72 seconds), 16 sixteenths per bar.
; Format: tick (word), MIDI note, duration (ticks), velocity, voice, pan.
; Voices: 0=harp, 1=bass, 2=strings, 3=flute, 4=choir, 5=bell, 6=timpani
%macro n 6
 dw t+%1
 db %2,%3,%4,%5,%6
%endmacro
score:
%assign t 0
; bar bass, c1, c2, c3, c4, m0, m4, m8, m12
%macro bar 9
 %assign act1 (t<144)
 %assign act2 (t>=144 && t<288)
 %assign act3 (t>=288 && t<464)
 %assign act4 (t>=464)

 ; Deep bass foundation
 %if act4
  n 0,%1,16,58,1,2
 %elif act2
  n 0,%1,7,84,1,2
  n 8,%1+7,4,68,1,2
  n 12,%1,4,72,1,2
 %else
  n 0,%1,14,76,1,2
  n 12,%1+7,4,54,1,2
 %endif

 ; Flowing 16-bit Celestial Harp arpeggios
 %if act4
  n 0,%2,14,72,0,0
  n 4,%3,12,66,0,1
  n 8,%4,10,64,0,0
  n 12,%5,10,62,0,1
 %elif act2
  n 0,%2,5,76,0,0
  n 2,%3,5,68,0,1
  n 4,%4,5,72,0,0
  n 6,%5,5,68,0,1
  n 8,%2+12,5,74,0,0
  n 10,%4,5,66,0,1
  n 12,%3,5,70,0,0
  n 14,%5,5,64,0,1
 %else
  n 0,%2,8,74,0,0
  n 3,%3,8,66,0,1
  n 6,%4,8,68,0,0
  n 9,%5,8,64,0,1
  n 12,%3+12,6,62,0,0
  n 14,%4,6,58,0,1
 %endif

 ; Warm SPC700 Choir Pad & Lush Strings
 %if t>=32 && t<544
  n 0,%3,16,54,4,0
  n 0,%5,16,52,4,1
 %endif
 %if act2 || act3
  n 0,%2,16,46,2,1
  n 0,%4,16,48,2,0
 %endif

 ; Soft Timpani & Crystal Bell accents
 %if act2
  n 0,%1,4,72,6,2
  n 10,%1+7,3,54,6,2
  n 4,%5+12,8,52,5,1
  n 12,%4+12,8,48,5,0
 %elif act3
  n 0,%5+12,10,56,5,0
  n 8,%3+12,10,50,5,1
  %if t>=352
   n 0,%1,4,66,6,2
  %endif
 %endif

 ; Melody voice: Flute in Act 1 & Act 3, Bell+Flute in Act 2, Bell in Act 4
 %assign lead 3
 %if act4
  %assign lead 5
 %elif act2 && ((t/16)%2==1)
  %assign lead 5
 %endif
 %if %6
  n 0,%6,6,86,lead,2
 %endif
 %if %7
  n 4,%7,4,74,lead,2
 %endif
 %if %8
  n 8,%8,6,84,lead,2
 %endif
 %if %9
  n 12,%9,4,72,lead,2
 %endif
 %assign t t+16
%endmacro

; Act 1: Cloud Sea & Rising Observatory (Bars 1-9, 0:00 - 0:18, D Lydian)
bar 38,54,57,61,64,  0, 0,69,73
bar 40,55,59,62,66, 74,73,71,69
bar 42,57,61,64,69, 73, 0,76,78
bar 43,55,59,62,66, 79,78,74,71
bar 38,54,57,61,64, 76,73,69,73
bar 40,55,59,62,66, 74,76,78,81
bar 42,57,61,64,69, 80,76,73,69
bar 43,55,59,62,66, 74,78,81,78
bar 45,57,61,64,67, 76, 0,73, 0

; Act 2: Celestial Astrolabe Hall (Bars 10-18, 0:18 - 0:36, B minor / D major)
bar 35,54,57,62,66, 74,78,81,78
bar 43,55,59,62,66, 79,78,74,71
bar 45,57,61,64,69, 73,76,81,76
bar 42,54,57,61,66, 78,76,73,69
bar 35,54,57,62,66, 71,74,78,83
bar 43,55,59,62,66, 81,79,78,74
bar 40,55,59,62,64, 76,74,71,74
bar 42,54,57,61,66, 73,76,78,81
bar 45,57,61,64,67, 79,76,73, 0

; Act 3: The Sunken Temple (Bars 19-29, 0:36 - 0:58, Ethereal Gmaj7 -> Dmaj7)
bar 43,55,59,62,66, 78, 0,74,71
bar 42,54,57,61,64, 73, 0,69,73
bar 40,55,59,62,66, 74,76,78,74
bar 38,54,57,61,64, 73, 0,69, 0
bar 43,55,59,62,66, 79,78,74,78
bar 45,57,61,64,69, 81,76,73,76
bar 35,54,57,62,66, 78,81,83,81
bar 40,55,59,62,66, 79,78,76,74
bar 43,55,59,62,66, 78,81,83,86
bar 45,57,61,64,69, 85,81,78,76
bar 38,54,57,61,64, 81, 0,78, 0

; Act 4: Serene SNES Title Plate 65816 (Bars 30-36, 0:58 - 1:12, Dmaj9 resolution)
bar 38,54,57,61,64, 78, 0,76, 0
bar 45,57,61,64,69, 73, 0,76, 0
bar 43,55,59,62,66, 74, 0,78, 0
bar 38,54,57,61,64, 81, 0, 0, 0
bar 43,55,59,62,66, 78, 0,74, 0
bar 38,54,57,61,64, 73, 0,76, 0
bar 38,54,57,61,64, 86, 0, 0, 0

%if t!=576
 %error wrong bar count for 72s
%endif
 dw -1
