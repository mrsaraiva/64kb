; "SID & Raster" — 32 bars (512 rows, 125ms/row = 64.0s) for the MOS 6581 SID.
; Key: C minor -> Eb major -> F minor -> G7 -> C minor / C major climax (Rob Hubbard / Martin Galway style).
; Act 1 (bars 0..7):  SYS 2064 Boot & Border Break — C minor arpeggio pulse, PWM lead entry.
; Act 2 (bars 8..15): Woven Rasterbars & DYCP — driving 16th-note octave bass & soaring PWM melody.
; Act 3 (bars 16..23): 6581 Filter Plasma — resonant filter sweeps & metallic ring-mod chimes.
; Act 4 (bars 24..31): Cracktro Finale — triumphant Eb major / C minor / C major heroic anthem.

%assign row 0
; bar bass, arpRoot, m0, m1, m2, m3, m4, m5, m6, m7
%macro bar 10
 %assign j 0
 %rep 16
  %assign v1 0
  %assign v2 0
  %assign v3 0
  %assign ns 0
  ; Voice 1: PWM Lead (8 melodic slots per bar)
  %if j=0
   %assign v1 %3
  %elif j=2
   %assign v1 %4
  %elif j=4
   %assign v1 %5
  %elif j=6
   %assign v1 %6
  %elif j=8
   %assign v1 %7
  %elif j=10
   %assign v1 %8
  %elif j=12
   %assign v1 %9
  %elif j=14
   %assign v1 %10
  %endif
  ; Voice 2: Fast 50 Hz Chord Arpeggio (retriggered on beats to breathe with the groove)
  %if row<64
   %if j=0 || j=8
    %assign v2 %2
   %endif
  %elif row<496
   %if j=0 || j=4 || j=8 || j=12
    %assign v2 %2
   %endif
  %else
   %if j=0
    %assign v2 %2
   %elif j=8
    %assign v2 255
   %endif
  %endif
  ; Voice 3: Resonant 6581 Filtered Sawtooth Bass
  %if row<128
   ; Act 1: pulsing C64 loader bass
   %if j=0
    %assign v3 %1
   %elif j=6
    %assign v3 %1+12
   %elif j=8
    %assign v3 %1
   %elif j=12
    %assign v3 %1+7
   %endif
  %elif row<256
   ; Act 2: classic Hubbard pumping octave bass
   %if j % 2=0
    %assign v3 %1 + 12*((j/2) % 2)
   %endif
  %elif row<384
   ; Act 3: syncopated acid/filter-plasma bassline
   %if j=0 || j=6 || j=10
    %assign v3 %1
   %elif j=3 || j=8 || j=14
    %assign v3 %1+12
   %elif j=12
    %assign v3 %1+7
   %endif
  %else
   ; Act 4: full-throttle cracktro anthem bass
   %if j % 2=0
    %assign v3 %1 + 12*((j/2) % 2)
   %endif
  %endif
  ; Noise percussion (23-bit SID LFSR: 1=hihat, 2=snare, 3=accent hit)
  %if row>=48 && row<496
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
  %elif row>=16 && row<48
   %if j % 4=2
    %assign ns 1
   %endif
  %endif
  ; Clean release before end
  %if row=504
   %assign v1 255
   %assign v2 255
   %assign v3 255
  %endif
  db v1,v2,v3,ns
  %assign j j+1
  %assign row row+1
 %endrep
%endmacro

song:
 ; === ACT 1: SYS 2064 BOOT & BORDER BREAK (Bars 0..7, C minor) ===
 bar 36,48,  60, 0,63,67,  72,67,63,60
 bar 32,44,  63, 0,67,68,  67,63,60,63
 bar 34,46,  65, 0,67,70,  74,70,67,65
 bar 31,43,  67, 0,71,74,  79,74,71,67
 bar 36,48,  72, 0,75,79,  75,72,67,72
 bar 32,44,  75,74,72,68,  67,68,72,75
 bar 29,41,  77,75,72,68,  65,68,72,77
 bar 31,43,  74, 0,79, 0,  83,79,74,71

 ; === ACT 2: WOVEN RASTERBARS & DYCP (Bars 8..15, driving C64 groove) ===
 bar 36,48,  72,72,75,72,  79,75,72,67
 bar 39,51,  75,75,79,75,  82,79,75,70
 bar 32,44,  72,75,80,79,  75,72,68,72
 bar 34,46,  74,77,82,79,  77,74,70,74
 bar 36,48,  72,75,79,84,  82,79,75,72
 bar 29,41,  77,80,84,80,  77,72,68,72
 bar 32,44,  75,79,80,75,  72,75,79,80
 bar 31,43,  79,74,71,74,  79,83,86,79

 ; === ACT 3: 6581 FILTER PLASMA (Bars 16..23, ring-mod & resonant sweeps) ===
 bar 36,48,  84,79,75,79,  84,82,79,75
 bar 34,46,  82,77,74,77,  82,79,77,74
 bar 32,44,  80,75,72,75,  80,79,75,72
 bar 31,43,  79,74,71,74,  79,83,86,83
 bar 29,41,  77,72,68,72,  77,80,84,80
 bar 36,48,  79,75,72,75,  79,84,87,84
 bar 34,46,  82,77,74,77,  82,86,89,86
 bar 31,43,  86,83,79,74,  79,83,86,91

 ; === ACT 4: CRACKTRO FINALE (Bars 24..31, triumphant anthem) ===
 bar 39,51,  87,87,91,87,  86,82,79,75
 bar 34,46,  86,86,89,86,  82,77,82,86
 bar 36,48,  84,87,91,96,  91,87,84,79
 bar 32,44,  87,84,80,75,  80,84,87,92
 bar 39,51,  91,87,82,87,  91,94,96,91
 bar 34,46,  89,86,82,86,  89,91,94,89
 bar 31,43,  86,83,79,83,  86,91,95,91
 bar 36,48,  84, 0, 0, 0,   0, 0, 0, 0

%if row!=512
 %error expected 32 bars (512 rows)
%endif

; 50 Hz chord arpeggio intervals (semitones above arpRoot) per bar (32 bars)
arpInt1:
 db 3,4,4,4, 3,4,3,4
 db 3,4,4,4, 3,3,4,4
 db 3,4,4,4, 3,3,4,4
 db 4,4,3,4, 4,4,4,4
arpInt2:
 db 7,7,7,7, 7,7,7,7
 db 7,7,7,7, 7,7,7,7
 db 7,7,7,7, 7,7,7,7
 db 7,7,7,7, 7,7,7,7

; Ring modulation flag per bar (1 = metallic SID 6581 ring-mod on Voice 2)
ringMode:
 db 0,0,0,0, 0,0,0,1
 db 0,0,0,0, 0,0,1,1
 db 1,1,1,1, 1,1,1,1
 db 0,0,1,0, 1,0,1,0
