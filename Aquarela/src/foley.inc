 mov r12d,48000*9
 fx 0,wind
 mov r12d,48000*51
.calls:
 sound 0,bird,89,0
 sound 9300,bird,98,0
 sound 21600,bird,93,0
 add r12d,187320
 cmp r12d,48000*63
 jb .calls
 mov r12d,48000*78
.surf:
 fx 0,wind
 fx 74270,grass
 add r12d,209431
 cmp r12d,48000*92
 jb .surf
