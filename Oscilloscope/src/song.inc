; Oscilloscope XY — 32 bars in sixteenths at 120 bpm (64.0s exact, 8 bars/act).
; Channels: 0=XY Lissajous pad, 1=sub-bass, 2=analog lead, 3=kick, 4=snare,
;           5=clock hat, 6=crystal ping, 7=triangle arp, 8=calibration sweep FX
%macro hit 4
 dw row+%1
 db %2,%3,%4
%endmacro

; Act I (rows 0..127): Calibration & Lissajous (D minor / Dorian harmonic ratios)
%macro act1Bar 6
 ; XY Lissajous quadrature pad (long sustained harmonic tones)
 hit 0,0,%2,14
 hit 0,0,%3,14
 ; Warm sub-bass pulse
 %if row>=32
  hit 0,1,%1,6
  hit 8,1,%1,6
 %endif
 ; Soft clock tick + kick from bar 3
 %if row>=32
  hit 0,3,42,2
  hit 8,3,42,2
  hit 4,5,74,1
  hit 12,5,74,1
 %endif
 ; Crystal harmonic pings (1:1, 3:2, 5:4, 7:5 feel)
 hit 0,6,%4,6
 hit 6,6,%5,5
 hit 12,6,%6,4
 ; Subtle triangle arp from bar 5
 %if row>=64
  hit 2,7,%2+12,2
  hit 6,7,%3+12,2
  hit 10,7,%4,2
  hit 14,7,%5,2
 %endif
%endmacro

; Act II (rows 128..255): Wireframe Vector Starfighter & Trench (driving pulse)
%macro act2Bar 8
 ; Driving sub-bass octaves
 hit 0,1,%1,3
 hit 3,1,%1,2
 hit 6,1,%1+12,2
 hit 8,1,%1,3
 hit 11,1,%1,2
 hit 14,1,%1+12,2
 ; 4-on-the-floor kick, crisp snare, 16th clock hats
 %assign j 0
 %rep 4
  hit j,3,43,2
  hit j+2,5,76,1
  %if j=4 || j=12
   hit j,4,54,2
  %endif
  %assign j j+4
 %endrep
 ; Fast Vectrex triangle arpeggios
 hit 0,7,%2,2
 hit 2,7,%3,2
 hit 4,7,%4,2
 hit 6,7,%3,2
 hit 8,7,%2,2
 hit 10,7,%3,2
 hit 12,7,%4,2
 hit 14,7,%2+12,2
 ; Heroic analog lead
 hit 0,2,%5,4
 hit 4,2,%6,4
 hit 8,2,%7,4
 hit 12,2,%8,4
%endmacro

; Act III (rows 256..383): Amber Harmonograph & Torus (warm hypnotic weave)
%macro act3Bar 7
 ; Lush XY Lissajous quadrature chords
 hit 0,0,%2,15
 hit 0,0,%3,15
 hit 8,0,%4,8
 ; Deep rolling sub-bass
 hit 0,1,%1,8
 hit 8,1,%1+7,4
 hit 12,1,%1,4
 ; Gentle pulse
 hit 0,3,40,2
 hit 6,5,72,1
 hit 8,3,40,2
 hit 12,4,50,2
 hit 14,5,72,1
 ; Shimmering harmonograph crystal pings
 hit 0,6,%5,6
 hit 4,6,%6,6
 hit 10,6,%7,6
 ; Lyrical analog lead
 hit 2,2,%5-12,6
 hit 10,2,%6-12,6
%endmacro

; Act IV (rows 384..511): Dual-Trace Symphony (full dual-beam finale)
%macro act4Bar 8
 ; Dual-trace XY pad
 hit 0,0,%2,14
 hit 0,0,%3,14
 ; Driving sub-bass
 hit 0,1,%1,4
 hit 4,1,%1+12,2
 hit 6,1,%1,2
 hit 8,1,%1,4
 hit 12,1,%1+12,2
 hit 14,1,%1,2
 ; Full electronic percussion (stops cleanly before finale collapse)
 %if row<480
  %assign j 0
  %rep 4
   hit j,3,43,2
   hit j+1,5,78,1
   hit j+2,5,74,1
   %if j=4 || j=12
    hit j,4,55,2
   %endif
   %assign j j+4
  %endrep
 %endif
 ; Fast orbital triangle arp + crystal pings
 hit 0,7,%2+12,2
 hit 4,7,%3+12,2
 hit 8,7,%4+12,2
 hit 12,7,%3+12,2
 hit 2,6,%5+12,4
 hit 10,6,%7+12,4
 ; Soaring finale lead
 hit 0,2,%5,4
 hit 4,2,%6,4
 hit 8,2,%7,4
 hit 12,2,%8,4
%endmacro

song:
%assign row 0
; Calibration beam wake FX (omitted in 'music' mode)
hit 0,8,48,14

; === ACT I: Calibration & Lissajous (rows 0..127, 0..16s) ===
act1Bar 38,50,57,62,69,74
%assign row row+16
act1Bar 38,50,57,65,69,76
%assign row row+16
act1Bar 34,46,53,62,65,70
%assign row row+16
act1Bar 36,48,55,64,67,72
%assign row row+16
act1Bar 38,50,57,69,74,77
%assign row row+16
act1Bar 41,53,60,69,72,77
%assign row row+16
act1Bar 34,46,53,65,70,74
%assign row row+16
act1Bar 33,45,52,64,69,73
hit 12,8,55,6
%assign row row+16

; === ACT II: Wireframe Vector Starfighter & Trench (rows 128..255, 16..32s) ===
act2Bar 38,50,57,62,62,65,69,74
%assign row row+16
act2Bar 38,50,57,62,72,69,65,64
%assign row row+16
act2Bar 34,46,53,58,62,65,70,74
%assign row row+16
act2Bar 36,48,55,60,72,67,64,67
%assign row row+16
act2Bar 38,50,57,62,74,72,69,65
%assign row row+16
act2Bar 41,53,60,65,69,72,77,76
%assign row row+16
act2Bar 34,46,53,58,74,70,65,69
%assign row row+16
act2Bar 33,45,52,57,69,73,76,81
hit 12,8,60,6
%assign row row+16

; === ACT III: Amber Harmonograph & Torus (rows 256..383, 32..48s) ===
act3Bar 38,50,57,62,74,69,65
%assign row row+16
act3Bar 36,48,55,60,72,67,64
%assign row row+16
act3Bar 34,46,53,58,70,65,62
%assign row row+16
act3Bar 33,45,52,57,69,64,61
%assign row row+16
act3Bar 38,50,57,62,77,74,69
%assign row row+16
act3Bar 41,53,60,65,76,72,69
%assign row row+16
act3Bar 34,46,53,58,74,70,65
%assign row row+16
act3Bar 36,48,55,60,72,76,79
hit 12,8,62,6
%assign row row+16

; === ACT IV: Dual-Trace Symphony (rows 384..511, 48..64s) ===
act4Bar 38,50,57,62,74,77,81,77
%assign row row+16
act4Bar 34,46,53,58,74,70,74,77
%assign row row+16
act4Bar 36,48,55,60,76,72,76,79
%assign row row+16
act4Bar 33,45,52,57,73,76,81,76
%assign row row+16
act4Bar 38,50,57,62,74,77,81,86
%assign row row+16
act4Bar 41,53,60,65,84,81,77,76
%assign row row+16
; Bar 31: Final harmonic cadence (rows 480..495)
hit 0,0,50,14
hit 0,0,57,14
hit 0,1,38,12
hit 0,2,74,10
hit 0,6,81,10
hit 8,6,74,8
%assign row row+16
; Bar 32: Beam collapse to pure dot & silence (rows 496..511)
hit 0,0,50,6
hit 0,8,50,6
dw 65535
