; Shibuya 1994 — 36 bars in sixteenths at 120 bpm (72.0s exact).
; Late-night 1994 Tokyo city-pop / kissaten jazz-lounge for NEC PC-9801 OPNA (YM2608).
; Channels: 0=FM Rhodes EP, 1=FM fretless bass, 2=warm strings, 3=soft kick,
;           4=brushed snare, 5=brushed hi-hat, 6=FM Tokyo lead, 7=FM vibraphone, 8=rain/train FX
%macro hit 4
 dw row+%1
 db %2,%3,%4
%endmacro

; Act I: Rainy Scramble — Twilight City-Pop Groove (9 bars, 0-18s)
; Args: bass, c1, c2, c3, c4 (4-note jazz chord), mel1, mel2, mel3
%macro scrambleBar 8
 ; Lush Rhodes 9th chord comping (syncopated city-pop voicings)
 hit 0,0,%2,10
 hit 0,0,%3,10
 hit 0,0,%4,10
 hit 0,0,%5,10
 hit 10,0,%2,6
 hit 10,0,%3,6
 hit 10,0,%4,6
 hit 10,0,%5,6
 ; Warm strings pad underneath
 hit 0,2,%2+12,15
 hit 0,2,%4+12,15
 ; Melodic fretless FM bass
 hit 0,1,%1,6
 hit 6,1,%1+7,4
 hit 10,1,%1+5,3
 hit 13,1,%1+7,3
 ; Soft city-pop drums (fade in from bar 1)
 %if row>=16
  hit 0,3,42,3
  hit 6,3,42,2
  hit 10,3,42,3
  hit 4,4,52,2
  hit 12,4,52,2
  %assign j 0
  %rep 8
   hit j*2,5,72,1
   %assign j j+1
  %endrep
 %endif
 ; Tokyo synth lead motif
 hit 0,6,%6,6
 hit 6,6,%7,4
 hit 10,6,%8,6
 ; Shimmering vibraphone accent
 hit 4,7,%5+12,6
 %assign row row+16
%endmacro

; Act II: The 5th-Floor Cafe — Intimate Kissaten Jazz Lounge (10 bars, 18-38s)
%macro cafeBar 8
 ; Warm Rhodes jazz ballad voicing
 hit 0,0,%2,12
 hit 0,0,%3,12
 hit 0,0,%4,12
 hit 0,0,%5,12
 hit 12,0,%3,4
 hit 12,0,%5,4
 ; Soft fretless walking bass
 hit 0,1,%1,5
 hit 5,1,%1+7,4
 hit 9,1,%1+10,4
 hit 13,1,%1+12,3
 ; Gentle brushed jazz kit
 hit 0,3,40,3
 hit 10,3,40,2
 hit 4,4,50,2
 hit 12,4,50,2
 hit 0,5,70,1
 hit 3,5,70,1
 hit 4,5,70,1
 hit 7,5,70,1
 hit 8,5,70,1
 hit 11,5,70,1
 hit 12,5,70,1
 hit 15,5,70,1
 ; Intimate vibraphone + silky lead
 hit 0,7,%6,7
 hit 8,7,%7,5
 hit 2,6,%8,8
 hit 12,6,%7,4
 %assign row row+16
%endmacro

; Act III: Yamanote Line Passing — Gliding Nocturnal Motion (9 bars, 38-56s)
%macro trainBar 8
 ; Gliding Rhodes & wide string pad
 hit 0,0,%2,14
 hit 0,0,%3,14
 hit 0,0,%4,14
 hit 0,0,%5,14
 hit 0,2,%2+12,15
 hit 0,2,%3+12,15
 hit 0,2,%5+12,15
 ; Driving nocturnal fretless bass
 hit 0,1,%1,4
 hit 4,1,%1+7,3
 hit 7,1,%1+12,3
 hit 10,1,%1+7,3
 hit 13,1,%1+5,3
 ; Steady nocturnal train-rhythm brushes
 %assign j 0
 %rep 4
  hit j,3,41,2
  hit j+1,5,71,1
  hit j+2,5,74,1
  hit j+3,5,71,1
  %if j=4 || j=12
   hit j,4,53,2
  %endif
  %assign j j+4
 %endrep
 ; Soaring late-night city-pop lead + glass chimes
 hit 0,6,%6,5
 hit 5,6,%7,5
 hit 10,6,%8,6
 hit 2,7,%5+12,5
 hit 10,7,%4+12,5
 %assign row row+16
%endmacro

; Act IV: Last Cup & Midnight Rain — Nostalgic Clearing Reprise (7 bars + cadence, 56-72s)
%macro midnightBar 8
 hit 0,0,%2,13
 hit 0,0,%3,13
 hit 0,0,%4,13
 hit 0,0,%5,13
 hit 0,2,%3+12,14
 hit 0,1,%1,8
 hit 8,1,%1+7,7
 %if row<544
  hit 0,3,40,3
  hit 10,3,40,2
  hit 4,4,50,2
  hit 12,4,50,2
  hit 0,5,70,1
  hit 4,5,70,1
  hit 8,5,70,1
  hit 12,5,70,1
 %endif
 hit 0,6,%6,7
 hit 7,6,%7,5
 hit 12,6,%8,4
 hit 4,7,%5+12,8
 %assign row row+16
%endmacro

%assign row 0
song:
 ; === ACT I: RAINY SCRAMBLE (Bars 0-8, 0s-18s, Fmaj9 -> Em7 -> Dm9 -> G13) ===
 scrambleBar 41,53,57,60,64, 76,74,72
 scrambleBar 40,52,55,59,62, 74,72,71
 scrambleBar 38,50,53,57,60, 72,74,76
 scrambleBar 43,53,57,59,64, 79,76,74
 scrambleBar 41,53,57,60,64, 76,79,81
 scrambleBar 40,52,55,59,62, 79,76,74
 scrambleBar 38,50,53,57,60, 72,76,79
 scrambleBar 43,53,57,59,64, 76,74,71
 scrambleBar 36,48,52,55,59, 72,74,76

 ; === ACT II: THE 5TH-FLOOR CAFE (Bars 9-18, 18s-38s, Cmaj9 / Am9 / Dm9 / G13 / Fm9) ===
 cafeBar 36,48,52,55,59, 79,76,72
 cafeBar 33,45,48,52,55, 76,74,72
 cafeBar 38,50,53,57,60, 74,72,69
 cafeBar 43,53,57,59,64, 74,76,79
 cafeBar 36,48,52,55,59, 83,79,76
 cafeBar 41,53,56,60,63, 80,79,75
 cafeBar 38,50,53,57,60, 76,74,72
 cafeBar 43,53,57,59,64, 74,71,74
 cafeBar 36,48,52,55,59, 76,79,81
 cafeBar 33,45,48,52,55, 79,76,74

 ; === ACT III: YAMANOTE LINE PASSING (Bars 19-27, 38s-56s, Ebmaj9 / Cm9 / Fm9 / Bb13) ===
 trainBar 39,51,55,58,62, 79,77,75
 trainBar 36,48,51,55,58, 77,75,74
 trainBar 41,53,56,60,63, 75,77,79
 trainBar 34,46,50,53,56, 82,79,77
 trainBar 39,51,55,58,62, 79,82,84
 trainBar 36,48,51,55,58, 82,79,77
 trainBar 41,53,56,60,63, 79,77,75
 trainBar 34,46,50,53,56, 77,75,74
 trainBar 43,53,57,59,64, 74,76,79

 ; === ACT IV: LAST CUP & MIDNIGHT RAIN (Bars 28-34, 56s-70s, Cmaj9 / Am9 / Dm9 / G13) ===
 midnightBar 36,48,52,55,59, 79,76,74
 midnightBar 33,45,48,52,55, 76,74,72
 midnightBar 38,50,53,57,60, 74,76,79
 midnightBar 43,53,57,59,64, 76,74,71
 midnightBar 41,53,57,60,64, 76,79,81
 midnightBar 38,50,53,57,60, 79,76,74
 midnightBar 43,53,57,59,64, 74,72,71

%if row!=560
 %error arrangement length
%endif
 ; Bar 35 (70s-72s): Final Cmaj9 kissaten cadence decaying cleanly to silence
 hit 0,0,48,10
 hit 0,0,52,10
 hit 0,0,55,10
 hit 0,0,59,10
 hit 0,0,62,10
 hit 0,1,36,10
 hit 0,2,64,10
 hit 0,7,79,9

 ; Gentle Tokyo rain ambience throughout (audio mode only; excluded in music mode).
 ; Ends cleanly at row 564 so the final 0.75s decays to pure silence.
 %assign row 4
 %rep 17
  hit 0,8,1,32
  %assign row row+32
 %endrep
 ; Distant Yamanote Line rail rumble during Act III (rows 312..440)
 %assign row 312
 hit 0,8,29,36
 %assign row 364
 hit 0,8,31,40
 %assign row 412
 hit 0,8,28,28
 dw -1
