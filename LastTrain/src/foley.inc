 mov r12d,1
.rain:
 fx 0,wind
 fx 5300,grass
 add r12d,166037
 cmp r12d,48000*35
 jb .rain
 mov r12d,2400
.joint:
 sound 0,wing,38,0
 sound 5620,wing,39,1
 add r12d,24000
 cmp r12d,N-24000
 jb .joint
 mov r12d,48000*41
 sound 0,bell,76,1
 sound 48100,bell,80,0
 mov r12d,48000*46
.calls:
 sound 0,bird,93,1
 sound 9911,bird,98,1
 sound 20100,bird,97,1
 add r12d,141428
 cmp r12d,N-50000
 jb .calls
