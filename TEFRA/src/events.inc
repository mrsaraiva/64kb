; The film's only event table: time (s), type, vent (7 = all), extra height (m).
; tools/events.py turns the bursts into GLSL. The score will include this file.
%define EV_CRACK  0
%define EV_STEAM  1
%define EV_BURST  2
%define EV_PLATE  3
%define EV_FALL   4
%macro event 4
    dd %1
    dd %2, %3
    dd %4
%endmacro
    event  4.0, EV_CRACK, 3,  0.0
    event  8.5, EV_STEAM, 3,  0.0
    event 12.0, EV_BURST, 7, 10.0
    event 16.0, EV_BURST, 4,  9.0
    event 21.0, EV_BURST, 3,  8.0
    event 24.0, EV_BURST, 3,  6.0
    event 28.0, EV_PLATE, 7,  0.0
    event 30.0, EV_PLATE, 7,  0.0
    event 32.0, EV_BURST, 2,  9.0
    event 36.0, EV_BURST, 4, 11.0
    event 40.0, EV_BURST, 5,  5.0
    event 43.2, EV_BURST, 7, 14.0
    event 48.0, EV_BURST, 3,  9.0
    event 52.0, EV_FALL,  7,  0.0
    event 58.0, EV_STEAM, 7,  0.0
    event 61.0, EV_CRACK, 7,  0.0
