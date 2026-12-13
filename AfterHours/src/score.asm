; Last Credit. Phase increments for MIDI 1 through 108 at 48 kHz.
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
%include "song.inc"
; FM piano, slap bass, brass lead, kick, snare, hi-hat, token, bat, motor.
left dd 0.049,0.126,0.097,0.174,0.089,0.047,0.063,0.084,0.052
right dd 0.065,0.119,0.083,0.174,0.089,0.035,0.071,0.071,0.038
decay dd 0.999937,0.999945,0.999966,0.99971,0.99973,0.99933,0.99988,0.99949,0.999964
indexDepth dd 1360.,2190.,770.,0.,0.,0.,2240.,1090.,1720.
rise dd 0.005,0.011,0.0014,0.04,0.026,0.016,0.06,0.022,0.002
tau dd 6.2831853
release dd 0.00088
one dd 1.
kickDrop dd 0.99976
rev dd 1.000027
noiseScale dd 0.00000000046566
tone dd 0.48
wet dd 0.18
gain dd 1.68
section .bss
waves resd 4096
seed resd 1
section .text
synth:
 xor eax,eax
.table:
 cvtsi2ss xmm0,eax
 mulss xmm0,[tau]
 mov ecx,4096
 cvtsi2ss xmm1,ecx
 divss xmm0,xmm1
 movss [rsp-8],xmm0
 fld dword [rsp-8]
 fsin
 fstp dword [rsp-8]
 movss xmm0,[rsp-8]
 movss [waves+rax*4],xmm0
 inc eax
 cmp eax,4096
 jb .table
 mov dword [seed],137
 mov r13d,song
.event:
 movzx r12d,word [r13]
 cmp r12d,65535
 je .mix
 imul r12d,6000
 movzx ebx,byte [r13+2]
 cmp ebx,6
 jb .play
 cmp byte [musicOnly],0
 jne .next
.play:
 movzx eax,byte [r13+3]
 mov edx,[increments+rax*4]
 movzx edi,byte [r13+4]
 imul edi,6000
 xor esi,esi
 xorps xmm4,xmm4
 movss xmm5,[one]
 movss xmm6,[left+rbx*4]
 movss xmm7,[right+rbx*4]
 ; A second, delayed image on the opposite side of the stereo field.
 mov r14d,2
 cmp ebx,3
 jb .pass
 mov r14d,1
.pass:
 mov r8d,r12d
 mov ecx,edi
.osc:
 add esi,edx
 mov eax,esi
 shr eax,20
 movss xmm0,[waves+rax*4]
 cmp ebx,3
 je .kick
 cmp ebx,4
 je .noise
 cmp ebx,5
 je .noise
 ; Two-operator FM. Fast index decay gives the bass a sharp attack.
 lea eax,[rsi+rsi*2]
 cmp ebx,1
 jne .mod
 lea eax,[rsi*8]
.mod:
 shr eax,20
 movss xmm1,[waves+rax*4]
 mulss xmm1,[indexDepth+rbx*4]
 mulss xmm1,xmm5
 mulss xmm1,xmm5
 cmp ebx,1
 jne .phase
 mulss xmm1,xmm5
 mulss xmm1,xmm5
 mulss xmm1,xmm5
.phase:
 cvtss2si eax,xmm1
 mov r9d,esi
 shr r9d,20
 add eax,r9d
 and eax,4095
 movss xmm0,[waves+rax*4]
 cmp ebx,8
 jne .amp
 cvtsi2ss xmm1,edx
 mulss xmm1,[rev]
 cvtss2si edx,xmm1
 jmp .amp
.kick:
 cvtsi2ss xmm1,edx
 mulss xmm1,[kickDrop]
 cvtss2si edx,xmm1
 jmp .amp
.noise:
 imul eax,[seed],1664525
 add eax,1013904223
 mov [seed],eax
 cvtsi2ss xmm1,eax
 mulss xmm1,[noiseScale]
 mulss xmm0,[tone]
 cmp ebx,4
 je .snap
 xorps xmm0,xmm0
.snap:
 addss xmm0,xmm1
.amp:
 addss xmm4,[rise+rbx*4]
 minss xmm4,[one]
 cvtsi2ss xmm1,ecx
 mulss xmm1,[release]
 minss xmm1,xmm4
 mulss xmm0,xmm1
 mulss xmm0,xmm5
 mulss xmm5,[decay+rbx*4]
 movaps xmm1,xmm0
 mulss xmm0,xmm6
 mulss xmm1,xmm7
 addss xmm0,[music+r8*8]
 addss xmm1,[music+r8*8+4]
 movss [music+r8*8],xmm0
 movss [music+r8*8+4],xmm1
 inc r8d
 cmp r8d,N
 jae .next
 dec ecx
 jnz .osc
 dec r14d
 jz .next
 add r12d,9000
 cmp r12d,N
 jae .next
 xor esi,esi
 xorps xmm4,xmm4
 movss xmm5,[one]
 movss xmm6,[right+rbx*4]
 movss xmm7,[left+rbx*4]
 mulss xmm6,[wet]
 mulss xmm7,[wet]
 jmp .pass
.next:
 add r13d,5
 jmp .event
.mix:
 movss xmm1,[gain]
 shufps xmm1,xmm1,0
 xor eax,eax
.limit:
 movaps xmm0,[music+rax*8]
 mulps xmm0,xmm1
 movaps xmm2,xmm0
 mulps xmm2,xmm2
 movss xmm3,[one]
 shufps xmm3,xmm3,0
 addps xmm2,xmm3
 sqrtps xmm2,xmm2
 divps xmm0,xmm2
 movaps [music+rax*8],xmm0
 add eax,2
 cmp eax,N
 jb .limit
 ret
