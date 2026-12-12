 mov r12d,25000
.stroke:
 fx 0,grass
 add r12d,48000
 cmp r12d,155000
 jb .stroke
 mov r12d,48000*4
.open:
 fx 0,wind
 fx 9201,grass
 add r12d,29018
 cmp r12d,48000*9
 jb .open
 mov r12d,48000*10+30000
.step:
 fx 0,grass
 sound 0,wing,46,2
 add r12d,60000
 cmp r12d,48000*28
 jb .step
 mov r12d,48000*30
.close:
 fx 0,wind
 fx 5921,grass
 add r12d,23300
 cmp r12d,48000*37
 jb .close
