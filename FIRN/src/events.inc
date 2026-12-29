; Shared event clock for #39 · FIRN: time (s), type, slot, strength.
; Included directly by src/score.asm; tools/events.py & web/web.py export to GLSL & C.
%define EV_GUST    0
%define EV_GROAN   1
%define EV_PLUNGE  2
%define EV_DROP    3
%define EV_AURORA  4
%macro event 4
    dd %1
    dd %2, %3
    dd %4
%endmacro
    event  3.5, EV_GUST,   0, 0.85
    event  7.5, EV_GROAN,  1, 0.95
    event 12.0, EV_PLUNGE, 0, 1.05
    event 16.0, EV_PLUNGE, 1, 1.30
    event 21.0, EV_GROAN,  2, 1.10
    event 26.5, EV_PLUNGE, 2, 1.20
    event 31.0, EV_GROAN,  3, 1.05
    event 35.5, EV_DROP,   0, 1.00
    event 38.6, EV_DROP,   1, 1.15
    event 42.5, EV_GROAN,  4, 1.05
    event 45.5, EV_DROP,   2, 1.20
    event 49.0, EV_DROP,   3, 1.05
    event 52.0, EV_GUST,   2, 1.10
    event 56.0, EV_AURORA, 0, 1.15
    event 59.2, EV_AURORA, 1, 1.45
    event 64.5, EV_GROAN,  5, 1.10
