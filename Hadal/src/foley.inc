; Reflected clicks and the downward calls on the two passes.
 mov r12d,24000
.click:
 sound 0,bell,88,1
 sound 8201,bell,81,0
 add r12d,163457
 cmp r12d,N-139200
 jb .click
 mov r12d,48000*18
 sound 0,bird,49,1
 sound 81000,bird,45,0
 mov r12d,48000*36
 sound 0,bird,54,2
 sound 64000,bird,42,1
 mov r12d,1
.wash:
 fx 0,wind
 add r12d,231125
 cmp r12d,N-450000
 jb .wash
