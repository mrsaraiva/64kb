; Shared audiovisual clock for Demo 40: DOSSEL (68s, 16 events).
; Columns: time (s), type, locus (0..5 puddle/bough id), strength.
; tools/events.py exports ripples & canopy gusts to GLSL; score.asm includes this file directly.
%define EV_DRIP   0
%define EV_SABIA  1
%define EV_CICADA 2
%define EV_GUST   3
%macro event 4
    dd %1
    dd %2, %3
    dd %4
%endmacro
    event  2.2, EV_DRIP,   0, 1.0
    event  5.0, EV_DRIP,   1, 0.9
    event  7.4, EV_DRIP,   2, 1.0
    event 10.5, EV_DRIP,   3, 0.85
    event 13.5, EV_DRIP,   1, 0.95
    event 15.2, EV_SABIA,  0, 0.9
    event 18.5, EV_DRIP,   4, 0.85
    event 22.0, EV_SABIA,  1, 1.0
    event 26.5, EV_CICADA, 2, 0.95
    event 31.0, EV_SABIA,  3, 1.0
    event 35.5, EV_GUST,   4, 1.0
    event 38.5, EV_SABIA,  2, 0.95
    event 44.0, EV_GUST,   5, 1.2
    event 47.5, EV_CICADA, 3, 0.9
    event 54.5, EV_SABIA,  4, 1.0
    event 60.5, EV_SABIA,  5, 0.85
