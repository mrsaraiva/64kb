; Copperlist — Amiga 500 Paula 4-channel ProTracker synth at 48 kHz stereo.
; Hard-panned L-R-R-L Paula channels with subtle Amiga LED-filter warmth.
; Phase increments for MIDI 1 through 108 at 48 kHz.
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
%include "song.inc"
; Paula 4-channel L-R-R-L topology (wide stereo with subtle crossfeed):
; 0:CH1 L MOD Bass, 1:CH2 R Chord Stab, 2:CH3 R Synth Lead, 3:CH4 L Amiga Chime,
; 4:CH1 L Break Kick, 5:CH2 R Break Snare, 6:CH4 L Tracker Hat, 7:Copper/Boing SFX
left  dd 0.215,0.032,0.036,0.128,0.220,0.045,0.068,0.088
right dd 0.052,0.118,0.145,0.030,0.075,0.135,0.018,0.036
decay dd 0.999930,0.999945,0.999968,0.999920,0.99968,0.99970,0.99924,0.999940
indexDepth dd 1520.,920.,1340.,2100.,0.,0.,0.,1900.
rise  dd 0.014,0.0085,0.0038,0.018,0.050,0.035,0.025,0.0030
tau dd 6.2831853
release dd 0.00095
one dd 1.
kickDrop dd 0.99970
copperSweep dd 1.000016
noiseScale dd 0.00000000046566
tone dd 0.45
wet dd 0.30
ledAlpha dd 0.58
gain dd 1.44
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
 mov dword [seed],50087
 mov r13d,song
.event:
 movzx r12d,word [r13]
 cmp r12d,65535
 je .mix
 imul r12d,6000
 movzx ebx,byte [r13+2]
 cmp ebx,7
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
 ; Classic ProTracker stereo echo on CH3 Lead (2) and CH4 Chime (3).
 mov r14d,1
 cmp ebx,2
 je .delayOn
 cmp ebx,3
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
 cmp ebx,4
 je .kick
 cmp ebx,5
 je .noise
 cmp ebx,6
 je .noise
 ; Harmonic synthesis for Amiga MOD-sampled bass, chord stabs, synth lead and chimes.
 lea eax,[rsi+rsi*2]       ; 3:1 harmonic (lead & bass punch)
 cmp ebx,1
 jne .chkChime
 lea eax,[rsi*2]           ; 2:1 warm chord stab overtone
 jmp .mod
.chkChime:
 cmp ebx,3
 jne .mod
 lea eax,[rsi*4]           ; 4:1 sparkling Amiga chime
.mod:
 shr eax,20
 movss xmm1,[waves+rax*4]
 mulss xmm1,[indexDepth+rbx*4]
 mulss xmm1,xmm5
 mulss xmm1,xmm5
 cmp ebx,0
 jne .phase
 ; Fast filter-pluck decay on CH1 MOD bass.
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
 cmp ebx,7
 jne .amp
 cvtsi2ss xmm1,edx
 mulss xmm1,[copperSweep]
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
 cmp ebx,5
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
 ; Subtle Amiga 500 LED low-pass filter (1-pole LPF) + soft headroom limiter.
 xorps xmm4,xmm4           ; LPF state L
 xorps xmm5,xmm5           ; LPF state R
 movss xmm6,[ledAlpha]
 movss xmm7,[gain]
 movss xmm3,[one]
 xor eax,eax
.limit:
 ; Left channel
 movss xmm0,[music+rax*8]
 subss xmm0,xmm4
 mulss xmm0,xmm6
 addss xmm4,xmm0
 movaps xmm0,xmm4
 mulss xmm0,xmm7
 movaps xmm2,xmm0
 mulss xmm2,xmm2
 addss xmm2,xmm3
 sqrtss xmm2,xmm2
 divss xmm0,xmm2
 movss [music+rax*8],xmm0
 ; Right channel
 movss xmm0,[music+rax*8+4]
 subss xmm0,xmm5
 mulss xmm0,xmm6
 addss xmm5,xmm0
 movaps xmm0,xmm5
 mulss xmm0,xmm7
 movaps xmm2,xmm0
 mulss xmm2,xmm2
 addss xmm2,xmm3
 sqrtss xmm2,xmm2
 divss xmm0,xmm2
 movss [music+rax*8+4],xmm0
 inc eax
 cmp eax,N
 jb .limit
 ret
