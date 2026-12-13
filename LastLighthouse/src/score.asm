; Soundings. One row every 6000 samples. Each oscillator owns a 32-bit
; wrapping phase, increment, level, filter memory and decay coefficient.
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
panL dd 0.00108,0.00058,0.00155,0.00102
panR dd 0.00071,0.00097,0.00148,0.00102
attack dd 0.016,0.026,0.04,0.064
tame dd 0.17,0.14,0.23,0.65
fall dd 0.999968,0.99982,0.999939,0.99924
storm dd 0.00000000048
air dd 0.108
boom dd 0.019
tail dd 0.999966
gain dd 1.83
echo dd 0.132

one dd 1.
fade dd 0.00001041667
%include "song.inc"
section .bss
phase resd 4
level resd 4
env resd 4
filter resd 4
noiseState resd 1
thunder resd 1
wind resd 1
bassNoise resd 1
section .text
synth:
 mov dword [noiseState],197
 xor r12d,r12d
 xor r13d,r13d
.row:
 ; A zero continues the last gate. 255 releases it.
 xor ebx,ebx
.load:
 movzx eax,byte [song+r13*4+rbx]
 test eax,eax
 jz .next
 cmp eax,255
 je .off
 movss xmm0,[levels+rbx*4]
 cmp ebx,3
 jne .save
 cvtsi2ss xmm0,eax
 jmp .save
.off:
 xorps xmm0,xmm0
.save:
 movss [level+rbx*4],xmm0
 cmp eax,255
 je .next
 mov eax,[increments+rax*4]
 mov [delta+rbx*4],eax
.next:
 inc ebx
 cmp ebx,4
 jb .load
 ; Thunder follows the optical flash by a quarter of a second.
 cmp r13d,26
 je .rumble
 cmp r13d,98
 je .rumble
 cmp r13d,194
 je .rumble
 cmp r13d,290
 je .rumble
 cmp r13d,306
 jne .start
.rumble:
 mov dword [thunder],__float32__(1.24)
.start:
 mov r14d,6000
.sample:
 xorps xmm6,xmm6
 xorps xmm7,xmm7
 xor ebx,ebx
.channel:
 mov eax,[delta+rbx*4]
 add [phase+rbx*4],eax
 mov eax,[phase+rbx*4]
 cmp ebx,2
 je .triangle
 ja .drum
 ; Zero-mean pulses at 25% and 12.5% duty.
 mov edx,0x40000000
 mov ecx,ebx
 shr edx,cl
 cmp eax,edx
 sbb eax,eax
 and eax,8
 sub eax,2
 add eax,ebx
 cvtsi2ss xmm0,eax
 mulss xmm0,[pulse]
 jmp .gain
.triangle:
 shr eax,27
 cmp eax,16
 jb .low
 xor eax,31
.low:
 lea eax,[rax*2-15]
 cvtsi2ss xmm0,eax
 mulss xmm0,[tri]
 jmp .gain
.drum:
 imul eax,[noiseState],1664525
 add eax,1013904223
 mov [noiseState],eax
 cvtsi2ss xmm0,eax
 mulss xmm0,[storm]
 cmp byte [musicOnly],0
 jne .gain
 movaps xmm4,xmm0
 subss xmm4,[wind]
 mulss xmm4,[air]
 addss xmm4,[wind]
 movss [wind],xmm4
 movaps xmm5,xmm4
 subss xmm5,[bassNoise]
 mulss xmm5,[boom]
 addss xmm5,[bassNoise]
 movss [bassNoise],xmm5
 mulss xmm5,[thunder]
 mulss xmm4,[rainLevel+r13*4]
 addss xmm4,xmm5
 addss xmm6,xmm4
 addss xmm7,xmm4
 movss xmm5,[thunder]
 mulss xmm5,[tail]
 movss [thunder],xmm5
.gain:
 movss xmm1,[level+rbx*4]
 movaps xmm2,xmm1
 subss xmm2,[env+rbx*4]
 mulss xmm2,[attack+rbx*4]
 addss xmm2,[env+rbx*4]
 movss [env+rbx*4],xmm2
 mulss xmm1,[fall+rbx*4]
 movss [level+rbx*4],xmm1
 mulss xmm0,xmm2
 subss xmm0,[filter+rbx*4]
 mulss xmm0,[tame+rbx*4]
 addss xmm0,[filter+rbx*4]
 movss [filter+rbx*4],xmm0
 movaps xmm1,xmm0
 mulss xmm0,[panL+rbx*4]
 mulss xmm1,[panR+rbx*4]
 addss xmm6,xmm0
 addss xmm7,xmm1
 inc ebx
 cmp ebx,4
 jb .channel
 unpcklps xmm6,xmm7
 cmp r12d,9000
 jb .mix
 movq xmm2,[music+r12*8-9000*8]
 shufps xmm2,xmm2,1
 movss xmm0,[echo]
 shufps xmm0,xmm0,0
 mulps xmm2,xmm0
 addps xmm6,xmm2
.mix:
 mov eax,N
 sub eax,r12d
 cvtsi2ss xmm2,eax
 mulss xmm2,[fade]
 minss xmm2,[one]
 shufps xmm2,xmm2,0
 mulps xmm6,xmm2
 movss xmm3,[gain]
 shufps xmm3,xmm3,0
 mulps xmm6,xmm3
 movq [music+r12*8],xmm6
 inc r12d
 dec r14d
 jnz .sample
 inc r13d
 cmp r13d,512
 jb .row
 ret
section .rodata
pulse dd 0.155
tri dd 0.06666667
levels dd 117.,87.,105.,0.
section .bss
delta resd 4
