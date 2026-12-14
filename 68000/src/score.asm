; Blast Bus 68K — YM2612 FM + SN76489 PSG synth at 48 kHz stereo.
; Phase increments for MIDI 1 through 108 at 48 kHz.
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
%include "song.inc"
; 0:FM brass, 1:FM slap bass, 2:FM lead, 3:FM kick, 4:snare, 5:PSG hat, 6:PSG square, 7:FM bell, 8:bus FX
left  dd 0.044,0.168,0.104,0.190,0.096,0.048,0.056,0.072,0.046
right dd 0.058,0.168,0.086,0.190,0.096,0.036,0.044,0.088,0.034
decay dd 0.999972,0.999935,0.999970,0.99970,0.99972,0.99928,0.999915,0.999925,0.999950
indexDepth dd 780.,1650.,1420.,0.,0.,0.,0.,2280.,1850.
rise  dd 0.00075,0.011,0.0032,0.045,0.030,0.020,0.018,0.014,0.0025
tau dd 6.2831853
release dd 0.00092
one dd 1.
negOne dd -1.
kickDrop dd 0.99972
busSweep dd 1.000018
noiseScale dd 0.00000000046566
tone dd 0.50
wet dd 0.28
gain dd 1.48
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
 mov dword [seed],68000
 mov r13d,song
.event:
 movzx r12d,word [r13]
 cmp r12d,65535
 je .mix
 imul r12d,6000
 movzx ebx,byte [r13+2]
 cmp ebx,8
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
 ; Stereo ping-pong repeat on FM brass (0) and FM lead (2).
 mov r14d,1
 cmp ebx,0
 je .delayOn
 cmp ebx,2
 jne .pass
.delayOn:
 mov r14d,2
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
 cmp ebx,6
 je .psgSquare
 ; YM2612-style 2-operator FM with channel-specific harmonic ratios.
 lea eax,[rsi+rsi*2]       ; 3:1 default (lead, slap bass)
 cmp ebx,0
 jne .chkBell
 lea eax,[rsi*2]           ; 2:1 for FM brass
 jmp .mod
.chkBell:
 cmp ebx,7
 jne .mod
 lea eax,[rsi+rsi*4]       ; 5:1 metallic FM bell
.mod:
 shr eax,20
 movss xmm1,[waves+rax*4]
 mulss xmm1,[indexDepth+rbx*4]
 mulss xmm1,xmm5
 mulss xmm1,xmm5
 cmp ebx,1
 jne .phase
 ; Fast modulation index decay gives the Mega Drive slap bass its metallic twang.
 mulss xmm1,xmm5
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
 mulss xmm1,[busSweep]
 cvtss2si edx,xmm1
 jmp .amp
.psgSquare:
 ; Authentic SN76489 50% duty square wave.
 movss xmm0,[one]
 test esi,esi
 jns .amp
 movss xmm0,[negOne]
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
 add r12d,18000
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
