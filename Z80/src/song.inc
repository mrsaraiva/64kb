; "3.58 MHz Nocturne" — 64-second SN76489 PSG score (32 bars = 512 sixteenths @ 120 BPM)
; Format: word sixteenth_index, byte voice(0..4), byte midi_pitch, byte length_in_sixteenths
%macro note 4
 dw row+%1
 db %2,%3,%4
%endmacro

; Bar generator: root bass, chord triad (a,b,c), lead motif (m0,m1,m2,m3), act(0..3)
%macro bar 9
 ; Voice 2: Driving Master System octave-jumping square bass
 note 0,2,%1,2
 note 2,2,%1+12,1
 note 3,2,%1,1
 note 4,2,%1,2
 note 6,2,%1+12,1
 note 8,2,%1,2
 note 10,2,%1+7,2
 note 12,2,%1+12,2
 note 14,2,%1+10,2

 ; Voice 1: Crisp 16th-note SN76489 arpeggio
 %if %9>=0
  note 0,1,%2,1
  note 1,1,%3,1
  note 2,1,%4,1
  note 3,1,%2+12,1
  note 4,1,%3,1
  note 5,1,%4,1
  note 6,1,%2+12,1
  note 7,1,%4,1
  note 8,1,%2,1
  note 9,1,%3,1
  note 10,1,%4,1
  note 11,1,%3+12,1
  note 12,1,%4,1
  note 13,1,%3,1
  note 14,1,%2+12,1
  note 15,1,%4,1
 %endif

 ; Voice 0: Iconic sharp SMS square lead
 note 0,0,%5,3
 note 3,0,%6,2
 note 6,0,%7,3
 note 10,0,%8,3
 note 13,0,%7,2

 ; Voice 3: Kick (pitch 44), Snare (pitch 68), Hi-hat (pitch 94)
 note 0,3,44,2
 note 2,3,94,1
 note 4,3,68,2
 note 6,3,94,1
 note 8,3,44,2
 note 10,3,44,1
 note 11,3,94,1
 note 12,3,68,2
 note 14,3,94,1
 note 15,3,90,1

 ; Voice 4: Mechanical clockwork ticks & H-Sync sweeps (audio-only layer)
 %if %9==0
  note 0,4,84,1
  note 8,4,81,1
 %elif %9==1
  note 4,4,88,1
  note 12,4,84,1
 %elif %9==2
  note 0,4,86,1
  note 4,4,81,1
  note 8,4,86,1
  note 12,4,91,1
 %else
  note 0,4,74,4
  note 8,4,79,4
 %endif
 %assign row row+16
%endmacro

song:
%assign row 0

; Act I (00:00 - 00:16, bars 0..7): Nocturnal Clockwork Factory (D minor driving pulse)
%rep 2
 bar 38, 50,53,57, 74,77,81,79, 0
 bar 34, 46,50,53, 74,72,70,69, 0
 bar 36, 48,52,55, 72,76,79,77, 0
 bar 33, 45,48,52, 76,74,72,69, 0
%endrep

; Act II (00:16 - 00:32, bars 8..15): 1986 Tokyo Neon District (Bright F / G / Am / Dm arcade uplift)
%rep 2
 bar 41, 53,57,60, 77,81,84,81, 1
 bar 43, 55,59,62, 79,83,86,83, 1
 bar 45, 57,60,64, 81,84,88,86, 1
 bar 38, 50,53,57, 81,79,77,74, 1
%endrep

; Act III (00:32 - 00:48, bars 16..23): Interlocking T-State Gears (Syncopated chromatic tension)
%rep 2
 bar 38, 50,53,57, 86,84,81,77, 2
 bar 37, 49,52,55, 85,81,79,76, 2
 bar 36, 48,53,57, 84,81,77,76, 2
 bar 33, 45,49,52, 81,79,76,73, 2
%endrep

; Act IV (00:48 - 01:04, bars 24..31): Z80 Silicon Architecture & H-Sync Sweep (Triumphant resolution)
%rep 2
 bar 38, 50,57,62, 74,81,86,84, 3
 bar 34, 46,53,58, 70,77,82,81, 3
 bar 36, 48,55,60, 72,79,84,86, 3
 bar 38, 50,57,62, 86,81,77,74, 3
%endrep

%if row!=512
 %error song length must be 512 sixteenths (64 seconds)
%endif
 dw -1
