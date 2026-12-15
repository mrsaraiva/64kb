; Shibuya 1994 — NEC PC-9801 OPNA YM2608 FM + SSG + Rhythm synth at 48 kHz stereo.
; Phase increments for MIDI 1 through 108 at 48 kHz.
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
%include "song.inc"
; 0:FM Rhodes EP, 1:FM fretless bass, 2:warm strings pad, 3:soft kick,
; 4:brushed snare, 5:brushed hi-hat, 6:FM Tokyo lead, 7:FM vibraphone, 8:rain & train FX
left  dd 0.056,0.155,0.038,0.165,0.058,0.028,0.095,0.052,0.044
right dd 0.044,0.155,0.048,0.165,0.068,0.022,0.078,0.068,0.048
decay dd 0.999968,0.999955,0.999982,0.99976,0.99978,0.99945,0.999965,0.999945,0.999988
indexDepth dd 1150.,680.,520.,0.,0.,0.,980.,1950.,0.
rise  dd 0.0085,0.0022,0.00018,0.032,0.012,0.018,0.0014,0.012,0.00008
tau dd 6.2831853
release dd 0.00055
one dd 1.
kickDrop dd 0.99974
noiseScale dd 0.00000000046566
brushTone dd 0.24
rainLP dd 0.14
rainKeep dd 0.86
trainMix dd 0.22
wet dd 0.30
gain dd 1.42
section .bss
waves resd 4096
seed resd 1
lpState resd 1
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
 mov dword [seed],19949801
 mov dword [lpState],0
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
 ; Stereo ping-pong echo on FM Electric Piano (0), Lead (6), Vibraphone (7).
 mov r14d,1
 cmp ebx,0
 je .delayOn
 cmp ebx,6
 je .delayOn
 cmp ebx,7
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
 cmp ebx,8
 je .rain
 ; OPNA YM2608-style 2-op FM with smooth city-pop / jazz-lounge ratios.
 lea eax,[rsi*2]           ; 2:1 warm default (EP, fretless bass, strings)
 cmp ebx,6
 jne .chkVib
 lea eax,[rsi+rsi*2]       ; 3:1 silky Tokyo synth lead
 jmp .mod
.chkVib:
 cmp ebx,7
 jne .mod
 lea eax,[rsi*4]           ; 4:1 crystal vibraphone / chime
.mod:
 shr eax,20
 movss xmm1,[waves+rax*4]
 mulss xmm1,[indexDepth+rbx*4]
 mulss xmm1,xmm5
 mulss xmm1,xmm5
 cmp ebx,0
 jne .phase
 ; Fast tine shimmer decay for authentic Rhodes / DX7 electric piano.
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
 mulss xmm0,[brushTone]
 cmp ebx,4
 je .snap
 xorps xmm0,xmm0
.snap:
 addss xmm0,xmm1
 jmp .amp
.rain:
 ; One-pole low-passed Tokyo rain ambience + optional low train rumble (note > 24).
 imul eax,[seed],1664525
 add eax,1013904223
 mov [seed],eax
 cvtsi2ss xmm1,eax
 mulss xmm1,[noiseScale]
 mulss xmm1,[rainLP]
 movss xmm2,[lpState]
 mulss xmm2,[rainKeep]
 addss xmm1,xmm2
 movss [lpState],xmm1
 mulss xmm0,[trainMix]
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
