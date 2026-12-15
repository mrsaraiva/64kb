; Copperlist — 36 bars in sixteenths at 120 bpm (72.0s exact), Paula 4-channel ProTracker style.
; Voices: 0=CH1 L MOD Bass, 1=CH2 R Chord Stab, 2=CH3 R Synth Lead, 3=CH4 L Amiga Chime,
;         4=CH1 L Break Kick, 5=CH2 R Break Snare, 6=CH4 L Tracker Hat, 7=Copper/Boing SFX
%macro hit 4
 dw row+%1
 db %2,%3,%4
%endmacro

; Act I & IV: Classic Amiga 500 ProTracker Demomusic Groove (L-R-R-L)
%macro copperBar 8
 ; CH2 R: Crisp Amiga chord stabs (syncopated rave/demoscene rhythm)
 hit 0,1,%2,5
 hit 0,1,%3,5
 hit 0,1,%4,5
 hit 6,1,%2,3
 hit 6,1,%3,3
 hit 6,1,%4,3
 hit 10,1,%2,4
 hit 10,1,%3,4
 hit 10,1,%4,4
 ; CH1 L: Punchy bouncy MOD bassline
 hit 0,0,%1,3
 hit 3,0,%1,2
 hit 6,0,%1+12,2
 hit 8,0,%1,3
 hit 11,0,%1,2
 hit 14,0,%1+12,2
 ; Breakbeat percussion (CH1 L Kick, CH2 R Snare, CH4 L Hats)
 %if row>=16 && row<560
  hit 0,4,44,2
  hit 4,5,54,2
  hit 6,4,44,2
  hit 10,4,44,2
  hit 12,5,54,2
  %assign j 0
  %rep 8
   hit j*2,6,72,1
   %assign j j+1
  %endrep
 %endif
 %if row>=432 && row<560
  ; Extra 16th-note ProTracker hi-hat drive in Act IV climax
  %assign j 0
  %rep 8
   hit j*2+1,6,69,1
   %assign j j+1
  %endrep
 %endif
 ; CH3 R: Soaring Amiga synth lead
 hit 0,2,%5,5
 hit 5,2,%6,3
 hit 8,2,%7,4
 hit 12,2,%8,4
 ; CH4 L: Arpeggiated Amiga chime (0xx ProTracker style)
 %if row>=32
  hit 0,3,%2+12,2
  hit 2,3,%3+12,2
  hit 4,3,%4+12,2
  hit 6,3,%3+12,2
  hit 8,3,%2+12,2
  hit 10,3,%3+12,2
  hit 12,3,%4+12,2
  hit 14,3,%2+24,2
 %endif
 %assign row row+16
%endmacro

; Act II: Dual Playfield Citadel — atmospheric Amiga breakbeat & shimmering chimes
%macro citadelBar 8
 ; CH2 R: Sustained atmospheric chord pads/stabs
 hit 0,1,%2,10
 hit 0,1,%3,10
 hit 0,1,%4,10
 hit 10,1,%2,5
 hit 10,1,%3,5
 hit 10,1,%4,5
 ; CH1 L: Deep rolling tracker bass
 hit 0,0,%1,4
 hit 4,0,%1,2
 hit 7,0,%1+12,2
 hit 10,0,%1,3
 hit 14,0,%1+12,2
 ; Syncopated Amiga breakbeat
 hit 0,4,43,2
 hit 4,5,53,2
 hit 7,4,43,2
 hit 10,4,43,2
 hit 12,5,53,2
 hit 15,5,56,1
 %assign j 0
 %rep 8
  hit j*2,6,71,1
  %assign j j+1
 %endrep
 ; CH4 L: Shimmering Amiga bell chime motif
 hit 0,3,%5,5
 hit 4,3,%6,4
 hit 8,3,%7,4
 hit 12,3,%8,4
 ; CH3 R: Counter-melody lead
 hit 2,2,%5-12,4
 hit 10,2,%7-12,5
 %assign row row+16
%endmacro

; Act III: Blitter Bob Swarm — high-speed 16th-note MOD arpeggios & heroic lead
%macro swarmBar 8
 ; CH2 R: Driving chord hits
 hit 0,1,%2,8
 hit 0,1,%3,8
 hit 0,1,%4,8
 hit 8,1,%2,6
 hit 8,1,%3,6
 hit 8,1,%4,6
 ; CH1 L: Rolling octave bass + 4-on-the-floor break kick
 %assign j 0
 %rep 4
  hit j,0,%1,2
  hit j+2,0,%1+12,2
  hit j,4,45,2
  hit j+2,6,73,1
  %if j=4 || j=12
   hit j,5,55,2
  %endif
  %assign j j+4
 %endrep
 ; CH4 L: Fast 16th-note Amiga 0xx arpeggio chime
 %assign k 0
 %rep 4
  hit k,3,%2+12,1
  hit k+1,3,%3+12,1
  hit k+2,3,%4+12,1
  hit k+3,3,%2+24,1
  %assign k k+4
 %endrep
 ; CH3 R: Heroic soaring lead
 hit 0,2,%5,4
 hit 4,2,%6,4
 hit 8,2,%7,5
 hit 13,2,%8,3
 %assign row row+16
%endmacro

%assign row 0
song:
 ; === ACT I: COPPER HORIZON (Bars 0-8, 0s-18s, D minor) ===
 copperBar 38,50,53,57, 74,72,69,72
 copperBar 34,46,50,53, 70,72,74,77
 copperBar 36,48,52,55, 72,74,76,79
 copperBar 33,45,49,52, 69,72,74,72
 copperBar 38,50,53,57, 74,77,81,77
 copperBar 34,46,50,53, 77,74,72,70
 copperBar 36,48,52,55, 72,76,79,76
 copperBar 33,45,49,52, 76,74,72,69
 copperBar 38,50,53,57, 81,77,74,72

 ; === ACT II: DUAL PLAYFIELD CITADEL (Bars 9-17, 18s-36s, B minor) ===
 citadelBar 35,47,50,54, 78,74,71,73
 citadelBar 31,43,47,50, 74,71,67,71
 citadelBar 33,45,49,52, 73,76,78,76
 citadelBar 30,42,46,49, 73,70,66,70
 citadelBar 35,47,50,54, 83,78,74,78
 citadelBar 31,43,47,50, 79,78,74,71
 citadelBar 33,45,49,52, 76,73,69,73
 citadelBar 30,42,46,49, 78,73,70,73
 citadelBar 35,47,50,54, 78,74,73,71

 ; === ACT III: BLITTER BOB SWARM (Bars 18-26, 36s-54s, G minor) ===
 swarmBar 31,43,46,50, 74,70,69,67
 swarmBar 27,39,43,46, 70,74,75,79
 swarmBar 29,41,45,48, 77,74,72,69
 swarmBar 31,43,46,50, 79,77,74,70
 swarmBar 27,39,43,46, 79,75,74,70
 swarmBar 29,41,45,48, 77,81,84,81
 swarmBar 34,46,50,53, 82,81,77,74
 swarmBar 36,48,51,55, 79,75,72,75
 swarmBar 38,50,54,57, 81,78,74,69

 ; === ACT IV: OCS FINALE & GREETS (Bars 27-34, 54s-70s, D minor climax) ===
 copperBar 38,50,53,57, 81,77,74,77
 copperBar 34,46,50,53, 82,81,77,74
 copperBar 36,48,52,55, 79,76,72,76
 copperBar 33,45,49,52, 81,76,72,69
 copperBar 38,50,53,57, 86,84,81,77
 copperBar 34,46,50,53, 82,79,77,74
 copperBar 36,48,52,55, 84,81,79,76
 copperBar 33,45,49,52, 81,79,76,72

%if row!=560
 %error arrangement length
%endif
 ; Bar 35 (70s-72s): Final D minor cadence decaying cleanly to silence before 72.0s
 hit 0,1,50,10
 hit 0,1,53,10
 hit 0,1,57,10
 hit 0,0,38,9
 hit 0,2,86,10
 hit 0,3,74,9

 ; Copperlist / Boing transition SFX (audio mode only; excluded in music mode)
 %assign row 140
 hit 0,7,46,6
 %assign row 284
 hit 0,7,50,6
 %assign row 428
 hit 0,7,53,6
 %assign row 554
 hit 0,7,58,6
 dw -1
