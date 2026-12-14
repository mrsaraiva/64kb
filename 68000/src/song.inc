; Blast Bus 68K — 36 bars in sixteenths at 120 bpm (72.0s exact).
; Channels: 0=FM brass, 1=FM slap bass, 2=FM lead, 3=kick, 4=snare, 5=PSG hat, 6=PSG square arp, 7=FM bell, 8=bus FX
%macro hit 4
 dw row+%1
 db %2,%3,%4
%endmacro

; Act I & IV: High-speed Blast Processing groove
%macro blastBar 8
 ; FM Brass stabs
 hit 0,0,%2,6
 hit 0,0,%3,6
 hit 0,0,%4,6
 hit 8,0,%2,4
 hit 8,0,%3,4
 hit 8,0,%4,4
 ; Driving Mega Drive FM slap bass (syncopated 16th octaves)
 hit 0,1,%1,3
 hit 3,1,%1,2
 hit 6,1,%1+12,2
 hit 8,1,%1,3
 hit 11,1,%1,2
 hit 14,1,%1+12,2
 ; Punchy 4-on-the-floor kick + snappy snare + crisp PSG hats
 %assign j 0
 %rep 4
  %if row>=16 && row<560
   hit j,3,45,2
   hit j+2,5,72,1
   %if j=4 || j=12
    hit j,4,55,2
   %endif
  %endif
  %if row>=432 && row<560
   hit j+1,5,68,1
   hit j+3,5,68,1
  %endif
  %assign j j+4
 %endrep
 ; FM Metallic Lead melody
 hit 0,2,%5,5
 hit 5,2,%6,3
 hit 8,2,%7,4
 hit 12,2,%8,4
 ; Sparkling SN76489 PSG square arpeggios
 %if row>=32
  hit 0,6,%2+12,2
  hit 2,6,%3+12,2
  hit 4,6,%4+12,2
  hit 6,6,%3+12,2
  hit 8,6,%2+12,2
  hit 10,6,%3+12,2
  hit 12,6,%4+12,2
  hit 14,6,%2+24,2
 %endif
 %assign row row+16
%endmacro

; Act II: Neon Waterline night-harbor groove with FM Bells
%macro waterBar 8
 hit 0,0,%2,12
 hit 0,0,%3,12
 hit 0,0,%4,12
 ; Syncopated slap bass
 hit 0,1,%1,3
 hit 4,1,%1,2
 hit 7,1,%1+12,2
 hit 10,1,%1,3
 hit 14,1,%1+12,2
 ; Laid-back punchy breakbeat
 hit 0,3,44,2
 hit 6,3,44,2
 hit 10,3,44,2
 hit 4,4,54,2
 hit 12,4,54,2
 %assign j 0
 %rep 8
  hit j*2,5,70,1
  %assign j j+1
 %endrep
 ; Glassy YM2612 FM Bell motif
 hit 0,7,%5,6
 hit 6,7,%6,4
 hit 10,7,%7,3
 hit 13,7,%8,3
 ; Subtle FM lead counter-line
 hit 2,2,%5-12,4
 hit 12,2,%8-12,4
 %assign row row+16
%endmacro

; Act III: Chrome Spheres rapid PSG arp & demoscene lead
%macro chromeBar 8
 hit 0,0,%2,14
 hit 0,0,%3,14
 hit 0,0,%4,14
 %assign j 0
 %rep 4
  hit j,1,%1,2
  hit j+2,1,%1+12,2
  hit j,3,46,2
  hit j+1,5,69,1
  hit j+2,5,72,1
  hit j+3,5,69,1
  %if j=4 || j=12
   hit j,4,56,2
  %endif
  %assign j j+4
 %endrep
 ; Rapid 16th-note SN76489 PSG square arpeggio
 %assign k 0
 %rep 4
  hit k,6,%2+12,1
  hit k+1,6,%3+12,1
  hit k+2,6,%4+12,1
  hit k+3,6,%2+24,1
  %assign k k+4
 %endrep
 ; Soaring FM lead + bell accent
 hit 0,2,%5,4
 hit 4,2,%6,4
 hit 8,2,%7,5
 hit 13,2,%8,3
 hit 0,7,%5+12,4
 %assign row row+16
%endmacro

%assign row 0
song:
 ; === ACT I: BLAST CORRIDOR (Bars 0-8, 0s-18s, E minor) ===
 blastBar 40,52,55,59, 76,74,71,74
 blastBar 36,48,52,55, 72,74,76,79
 blastBar 38,50,54,57, 74,76,78,81
 blastBar 35,47,51,54, 71,74,76,74
 blastBar 40,52,55,59, 76,79,83,79
 blastBar 36,48,52,55, 79,76,74,72
 blastBar 38,50,54,57, 74,78,81,78
 blastBar 35,47,51,54, 78,76,74,71
 blastBar 40,52,55,59, 83,79,76,74

 ; === ACT II: NEON WATERLINE (Bars 9-17, 18s-36s, C minor) ===
 waterBar 36,48,51,55, 79,75,72,74
 waterBar 32,44,48,51, 75,72,68,72
 waterBar 34,46,50,53, 74,77,79,77
 waterBar 31,43,47,50, 74,71,67,71
 waterBar 36,48,51,55, 84,79,75,79
 waterBar 32,44,48,51, 80,79,75,72
 waterBar 34,46,50,53, 77,74,70,74
 waterBar 31,43,47,50, 79,74,71,74
 waterBar 36,48,51,55, 79,75,74,72

 ; === ACT III: CHROME SPHERES (Bars 18-26, 36s-54s, A minor) ===
 chromeBar 33,45,48,52, 76,72,71,69
 chromeBar 29,41,45,48, 72,76,77,81
 chromeBar 31,43,47,50, 79,76,74,71
 chromeBar 33,45,48,52, 81,79,76,72
 chromeBar 29,41,45,48, 81,77,76,72
 chromeBar 31,43,47,50, 79,83,86,83
 chromeBar 36,48,52,55, 84,83,79,76
 chromeBar 38,50,53,57, 81,77,74,77
 chromeBar 40,52,56,59, 83,80,76,71

 ; === ACT IV: 68000 BUS FINALE (Bars 27-34, 54s-70s, E minor climax) ===
 blastBar 40,52,55,59, 83,79,76,79
 blastBar 36,48,52,55, 84,83,79,76
 blastBar 38,50,54,57, 81,78,74,78
 blastBar 35,47,51,54, 83,78,74,71
 blastBar 40,52,55,59, 88,86,83,79
 blastBar 36,48,52,55, 84,81,79,76
 blastBar 38,50,54,57, 86,83,81,78
 blastBar 35,47,51,54, 83,81,78,74

%if row!=560
 %error arrangement length
%endif
 ; Bar 35 (70s-72s): Final E minor cadence decaying cleanly to silence
 hit 0,0,52,10
 hit 0,0,55,10
 hit 0,0,59,10
 hit 0,1,40,9
 hit 0,2,88,10
 hit 0,7,76,9

 ; Bus/raster transition sweeps (audio mode only; excluded in music mode)
 %assign row 140
 hit 0,8,48,6
 %assign row 284
 hit 0,8,52,6
 %assign row 428
 hit 0,8,55,6
 %assign row 554
 hit 0,8,60,6
 dw -1
