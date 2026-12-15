; "Nocturne on the Pocket Line" — 32 bars (512 rows, 125ms/row = 64.0s) for DMG-01 APU.
; Act I  (bars 0..7):  Rain-Streaked Station — wistful E minor rain nocturne.
; Act II (bars 8..15): Inside the Carriage — cozy rolling night-train groove.
; Act III(bars 16..23):Viaduct Over the Storm Sea — dramatic driving storm climax.
; Act IV (bars 24..31):Dawn Tunnel & Arrival — radiant G major / E major sunrise cadence.

%assign row 0
; bar bass, arp1, arp2, arp3, m0, m1, m2, m3, m4, m5, m6, m7
%macro bar 12
 %assign j 0
 %rep 16
  %assign p1 0
  %assign p2 0
  %assign wv 0
  %assign ns 0
  ; CH1 Pulse 1: 8-step melodic line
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
  ; CH3 Wave RAM bass: evolves from gentle pulses to driving storm octaves
  %if row<128
   %if j=0
    %assign wv %1
   %elif j=8
    %assign wv %1+7
   %elif j=12
    %assign wv %1+12
   %endif
  %elif row<256
   %if j % 4=0
    %assign wv %1
   %elif j % 4=2
    %assign wv %1+12
   %endif
  %elif row<384
   %if j % 2=0
    %assign wv %1 + 12*((j/2) % 2)
   %endif
  %else
   %if j=0
    %assign wv %1
   %elif j=6
    %assign wv %1+7
   %elif j=8
    %assign wv %1+12
   %elif j=12
    %assign wv %1+7
   %endif
  %endif
  ; CH2 Pulse 2: raindrop arpeggios & harmonic counterpoint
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
  ; CH4 LFSR Noise percussion
  %if row>=64 && row<480
   %if j=4 || j=12
    %assign ns 2
   %elif j % 2=0
    %assign ns 1
   %elif row>=256 && row<384 && (j=14 || j=15)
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
  ; Clean release on final half-bar
  %if row=502
   %assign p1 255
   %assign p2 255
   %assign wv 255
  %endif
  db p1,p2,wv,ns
  %assign j j+1
  %assign row row+1
 %endrep
%endmacro

song:
 ; === ACT I: RAIN-STREAKED STATION (Bars 0..7, E minor) ===
 bar 40,52,59,64,  64, 0,67,71,  72,71,67,64
 bar 36,52,55,60,  67, 0,64,60,  64, 0,67,71
 bar 38,50,57,62,  69,71,72,69,  66, 0,69,74
 bar 35,51,59,63,  71, 0,66,63,  66,69,71,75
 bar 40,52,59,67,  76, 0,71,67,  64,67,71,76
 bar 36,55,60,64,  72,71,67,64,  67,71,72,76
 bar 33,52,57,60,  69,72,76,72,  69,67,64,69
 bar 35,54,59,63,  71, 0,75, 0,  78,75,71,66

 ; === ACT II: INSIDE THE CARRIAGE (Bars 8..15, rolling night-train groove) ===
 bar 40,52,59,64,  76,76,79,76,  74,72,71,67
 bar 36,55,60,64,  72,72,76,72,  71,67,64,67
 bar 38,54,57,62,  74,74,78,74,  72,69,66,69
 bar 43,55,59,62,  71,74,79,78,  76,74,71,67
 bar 40,52,59,64,  76,79,83,79,  76,74,72,71
 bar 33,52,57,60,  72,76,81,79,  76,72,69,72
 bar 36,55,60,64,  79,76,72,76,  79,83,84,79
 bar 35,54,59,63,  78,75,71,75,  78,81,83,78

 ; === ACT III: VIADUCT OVER THE STORM SEA (Bars 16..23, urgent storm climax) ===
 bar 40,52,59,64,  76,75,76,71,  72,71,72,67
 bar 40,52,59,67,  69,67,69,64,  66,67,69,71
 bar 36,55,60,64,  72,71,72,76,  79,78,79,76
 bar 35,54,59,63,  78,76,75,78,  83,81,78,75
 bar 40,52,59,64,  76,79,83,81,  79,76,74,72
 bar 33,52,57,60,  69,72,76,79,  81,79,76,72
 bar 35,54,59,63,  78,75,71,66,  71,75,78,83
 bar 35,54,59,63,  87,83,78,75,  78,81,83,87

 ; === ACT IV: DAWN TUNNEL & ARRIVAL (Bars 24..31, radiant G major -> E major) ===
 bar 43,55,59,62,  83,83,86,83,  81,79,78,74
 bar 38,54,57,62,  81,81,86,81,  78,74,78,81
 bar 40,52,59,64,  76,79,83,88,  86,83,79,76
 bar 36,55,60,64,  84,83,79,76,  72,76,79,84
 bar 43,55,59,62,  83,86,91,90,  88,86,83,79
 bar 38,54,57,62,  86,81,78,81,  86,88,90,86
 bar 35,54,59,63,  83,78,75,78,  83,87,90,87
 bar 40,56,59,64,  88, 0, 0, 0,   0, 0, 0, 0

%if row!=512
 %error expected 32 bars (512 rows)
%endif

; Duty cycle per bar (0=12.5%, 1=25%, 2=50%) for CH1 and CH2.
dutyP1:
 db 1,1,1,1, 2,2,1,1
 db 2,2,2,2, 1,1,2,2
 db 0,0,0,0, 0,0,1,0
 db 2,2,2,2, 2,2,1,2
dutyP2:
 db 0,0,0,0, 0,0,1,1
 db 1,1,1,1, 0,0,1,1
 db 1,1,0,0, 1,1,0,0
 db 1,1,2,2, 2,2,1,1
