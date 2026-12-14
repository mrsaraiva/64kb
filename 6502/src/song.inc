; "Fugue in 6502" — 32 bars (512 rows, 125ms/row = 64.0s) for the Ricoh 2A03 APU.
; Act 1 (bars 0..7):  Silicon Die — D minor fugue exposition, sparse clock pulse.
; Act 2 (bars 8..15): Circuit-City — driving 8-bit groove, Pulse 2 counter-subject.
; Act 3 (bars 16..23): Register Castles — Castlevania-style baroque fugue in D/A minor.
; Act 4 (bars 24..31): Raster-Split Horizon — triumphant F major -> D minor -> D major climax.

%assign row 0
; bar bass, arp1, arp2, arp3, m0, m1, m2, m3, m4, m5, m6, m7
; 8 melodic slots (even rows 0,2,4,6,8,10,12,14) for brisk baroque/chiptune counterpoint.
%macro bar 12
 %assign j 0
 %rep 16
  %assign p1 0
  %assign p2 0
  %assign tr 0
  %assign ns 0
  ; Pulse 1: 8-step melodic line
  %if j=0
   %assign p1 %5
  %elif j=2
   %assign p1 %6
  %elif j=4
   %assign p1 %7
  %elif j=6
   %assign p1 %8
  %elif j=8
   %assign p1 %9
  %elif j=10
   %assign p1 %10
  %elif j=12
   %assign p1 %11
  %elif j=14
   %assign p1 %12
  %endif
  ; Triangle bass: driving octaves / fifths
  %if row<128
   ; Act 1: steady pulse on beats 0, 8, 12
   %if j=0
    %assign tr %1
   %elif j=8
    %assign tr %1+7
   %elif j=12
    %assign tr %1+12
   %endif
  %elif row<256
   ; Act 2: driving 8th-note synthwave/Mega Man octave bass
   %if j % 4=0
    %assign tr %1
   %elif j % 4=2
    %assign tr %1+12
   %endif
  %elif row<384
   ; Act 3: baroque walking bass
   %if j=0
    %assign tr %1
   %elif j=4
    %assign tr %1+12
   %elif j=8
    %assign tr %1+7
   %elif j=12
    %assign tr %1+10
   %elif j=14
    %assign tr %1+12
   %endif
  %else
   ; Act 4: full-throttle octave pumping bass
   %if j % 2=0
    %assign tr %1 + 12*((j/2) % 2)
   %endif
  %endif
  ; Pulse 2: running 16th/8th arpeggio & counter-subject
  %if row<64
   %if j=0 || j=8
    %assign p2 %2
   %elif j=4 || j=12
    %assign p2 %3
   %endif
  %elif row<496
   %if j % 4=0
    %assign p2 %2
   %elif j % 4=1
    %assign p2 %3
   %elif j % 4=2
    %assign p2 %4
   %else
    %assign p2 %3
   %endif
  %else
   %if j=0
    %assign p2 %2
   %elif j=8
    %assign p2 255
   %endif
  %endif
  ; LFSR Noise percussion: 1=hihat (short metallic), 2=snare (long crunch), 3=accent crash
  %if row>=64 && row<496
   %if j=4 || j=12
    %assign ns 2
   %elif j % 2=0
    %assign ns 1
   %elif row>=384 && (j=14 || j=15)
    %assign ns 2
   %endif
   %if j=0 && (row=128 || row=256 || row=384)
    %assign ns 3
   %endif
  %elif row>=32 && row<64
   %if j % 4=2
    %assign ns 1
   %endif
  %endif
  ; Release at end of final bar
  %if row=504
   %assign p1 255
   %assign p2 255
   %assign tr 255
  %endif
  db p1,p2,tr,ns
  %assign j j+1
  %assign row row+1
 %endrep
%endmacro

song:
 ; === ACT 1: SILICON DIE (Bars 0..7, D minor fugue exposition) ===
 bar 38,50,57,62,  62, 0,65,69,  70,69,65,62
 bar 34,53,58,62,  65, 0,62,58,  62, 0,65,69
 bar 36,52,55,60,  67,69,70,67,  64, 0,67,72
 bar 33,52,57,61,  69, 0,64,61,  64,67,69,73
 bar 38,50,57,65,  74, 0,69,65,  62,65,69,74
 bar 34,53,58,62,  70,69,65,62,  65,69,70,74
 bar 31,50,55,58,  67,70,74,70,  67,65,62,67
 bar 33,52,57,61,  69, 0,73, 0,  76,73,69,64

 ; === ACT 2: NOCTURNAL CIRCUIT-CITY (Bars 8..15, driving 8-bit groove) ===
 bar 38,50,57,62,  74,74,77,74,  72,70,69,65
 bar 34,53,58,62,  70,70,74,70,  69,65,62,65
 bar 36,52,55,60,  72,72,76,72,  70,67,64,67
 bar 41,53,57,60,  69,72,77,76,  74,72,69,65
 bar 38,50,57,62,  74,77,81,77,  74,72,70,69
 bar 31,50,55,58,  70,74,79,77,  74,70,67,70
 bar 34,53,58,62,  77,74,70,74,  77,81,82,77
 bar 33,52,57,61,  76,73,69,73,  76,79,81,76

 ; === ACT 3: THE REGISTER CASTLES (Bars 16..23, baroque harpsichord fugue) ===
 bar 38,50,57,62,  74,73,74,69,  70,69,70,65
 bar 38,50,57,65,  67,65,67,62,  64,65,67,69
 bar 34,53,58,62,  70,69,70,74,  77,76,77,74
 bar 33,52,57,61,  76,74,73,76,  81,79,76,73
 bar 38,50,57,62,  74,77,81,79,  77,74,72,70
 bar 31,50,55,58,  67,70,74,77,  79,77,74,70
 bar 33,52,57,61,  76,73,69,64,  69,73,76,81
 bar 33,52,57,61,  85,81,76,73,  76,79,81,85

 ; === ACT 4: RASTER-SPLIT HORIZON FINALE (Bars 24..31, heroic climax) ===
 bar 41,53,57,60,  81,81,84,81,  79,77,76,72
 bar 36,52,55,60,  79,79,84,79,  76,72,76,79
 bar 38,50,57,62,  74,77,81,86,  84,81,77,74
 bar 34,53,58,62,  82,81,77,74,  70,74,77,82
 bar 41,53,57,60,  81,84,89,88,  86,84,81,77
 bar 36,52,55,60,  84,79,76,79,  84,86,88,84
 bar 33,52,57,61,  81,76,73,76,  81,85,88,85
 bar 38,54,57,62,  86, 0, 0, 0,   0, 0, 0, 0

%if row!=512
 %error expected 32 bars (512 rows)
%endif

; Duty cycle per bar (0=12.5%, 1=25%, 2=50%) for Pulse 1 and Pulse 2.
dutyP1:
 db 1,1,1,1, 2,2,1,1
 db 2,2,2,2, 1,1,2,2
 db 0,0,0,0, 0,0,1,0
 db 2,2,1,1, 2,2,1,2
dutyP2:
 db 0,0,0,0, 0,0,1,1
 db 1,1,1,1, 0,0,1,1
 db 1,1,0,0, 1,1,0,0
 db 0,1,0,1, 2,2,1,1
