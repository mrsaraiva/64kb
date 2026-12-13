; Refraction, six variations on an eight-second phrase.
; Index of a sixteenth note, instrument, pitch, length in sixteenths.
%macro note 4
 dw row+%1
 db %2,%3,%4
%endmacro
%macro chord 9
 note 0,0,%5,7
 note 6,0,%6,4
 note 9,0,%7,5
 note 13,0,%8,4
 %if layer>=1
  note 0,1,%1,7
  note 8,1,%1+7,4
  note 12,1,%1+12,4
 %endif
 %if layer>=2
  note 2,2,%2,5
  note 5,2,%3,4
  note 8,2,%4,5
  note 11,2,%3,3
  note 15,2,%2,4
 %endif
 %if layer>=3
  note 0,3,%3,16
  note 3,3,%4,13
 %endif
 %if layer>=4
  note 1,4,%4+12,2
  note 4,4,%3+12,2
  note 7,4,%2+12,2
  note 10,4,%3+12,2
  note 12,4,%4+12,2
 %endif
 %if layer=5
  note 2,5,%5+12,4
  note 8,5,%6+12,4
  note 11,5,%7+12,4
 %endif
 note 3,6,%9,3
 note 14,6,%9+7,3
 %assign row row+16
%endmacro
song:
%assign row 0
%assign layer 0
%rep 6
 chord 36,52,55,59, 76,79,83,81, 74
 chord 33,52,57,60, 79,76,72,69, 81
 chord 41,53,57,60, 72,76,81,84, 77
 chord 43,55,59,62, 83,81,79,74, 79
 %assign layer layer+1
%endrep
%if row!=384
 %error song length
%endif
 dw -1
