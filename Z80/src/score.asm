; SN76489 PSG 4-channel synthesizer (3 square tone + 15-bit LFSR noise + SFX)
; Phase increments for MIDI 1 through 108 at 48 kHz.
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
%include "song.inc"
; Voices: 0=PSG Tone0 Lead, 1=PSG Tone1 Arp, 2=PSG Tone2 Bass, 3=PSG LFSR Noise, 4=Clock/HSync SFX
left  dd 0.135, 0.082, 0.145, 0.095, 0.115
right dd 0.092, 0.128, 0.145, 0.115, 0.090
decay dd 0.99986, 0.99974, 0.99981, 0.99945, 0.99962
rise  dd 0.008, 0.012, 0.010, 0.025, 0.015
release dd 0.0012
one dd 1.0
half dd 0.5
wet dd 0.17
gain dd 1.85
sweepDown dd 0.99968
sweepUp dd 1.00018
fadeInLen dd 2400.0
fadeOutLen dd 48000.0
section .text
synth:
 xor r15d,r15d
 mov r13d,song
.event:
 movzx r12d,word [r13]
 cmp r12d,65535
 je .mix
 imul r12d,6000
 movzx ebx,byte [r13+2]
 cmp ebx,4
 jne .play
 cmp byte [musicOnly],0
 jne .next
.play:
 movzx eax,byte [r13+3]
 mov r10d,eax
 mov edx,[increments+rax*4]
 movzx edi,byte [r13+4]
 imul edi,6000
 movss xmm6,[left+rbx*4]
 movss xmm7,[right+rbx*4]
 ; Melodic PSG channels get a subtle stereo echo; bass & noise stay punchy.
 mov r14d,2
 cmp ebx,2
 je .noEcho
 cmp ebx,3
 jne .startPass
.noEcho:
 mov r14d,1
.startPass:
 ; Alternate initial square-wave polarity per note to eliminate exponential-decay DC bias.
 xor r15d,0x80000000
 mov esi,r15d
 xorps xmm4,xmm4
 movss xmm5,[one]
 mov r9d,0x5A35
 mov r11d,edx
.pass:
 mov r8d,r12d
 mov ecx,edi
 mov edx,r11d
.osc:
 cmp ebx,3
 je .noise
 ; Pure SN76489 50% duty square wave.
 add esi,edx
 mov eax,esi
 shr eax,31
 lea eax,[rax*2-1]
 cvtsi2ss xmm0,eax
 ; Voice 4 (SFX): upward H-sync sweep when pitch >= 72, sharp clock tick otherwise.
 cmp ebx,4
 jne .amp
 cmp r10d,72
 jb .amp
 cvtsi2ss xmm1,edx
 mulss xmm1,[sweepUp]
 cvtss2si edx,xmm1
 jmp .amp
.noise:
 ; Pitch < 52: tight downward-swept kick pulse; pitch >= 52: SN76489 15-bit LFSR white noise.
 cmp r10d,52
 jb .kick
 add esi,edx
 jnc .lfsrHold
 ; SN76489 SMS tapped-bit LFSR (bits 0 and 3 XOR -> bit 15).
 mov eax,r9d
 shr eax,3
 xor eax,r9d
 and eax,1
 shl eax,15
 shr r9d,1
 or r9d,eax
.lfsrHold:
 mov eax,r9d
 and eax,1
 lea eax,[rax*2-1]
 cvtsi2ss xmm0,eax
 jmp .amp
.kick:
 add esi,edx
 mov eax,esi
 shr eax,31
 lea eax,[rax*2-1]
 cvtsi2ss xmm0,eax
 cvtsi2ss xmm1,edx
 mulss xmm1,[sweepDown]
 cvtss2si edx,xmm1
.amp:
 addss xmm4,[rise+rbx*4]
 minss xmm4,[one]
 cvtsi2ss xmm1,ecx
 mulss xmm1,[release]
 minss xmm1,xmm4
 mulss xmm0,xmm1
 mulss xmm0,xmm5
 mulss xmm5,[decay+rbx*4]
 cmp r8d,N
 jae .skipSample
 movaps xmm1,xmm0
 mulss xmm0,xmm6
 mulss xmm1,xmm7
 addss xmm0,[music+r8*8]
 addss xmm1,[music+r8*8+4]
 movss [music+r8*8],xmm0
 movss [music+r8*8+4],xmm1
.skipSample:
 inc r8d
 dec ecx
 jnz .osc
 dec r14d
 jz .next
 add r12d,9000
 cmp r12d,N
 jae .next
 mov esi,r15d
 xor esi,0x80000000
 xorps xmm4,xmm4
 movss xmm5,[one]
 mov r9d,0x25CA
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
 movss xmm3,[one]
 shufps xmm3,xmm3,0
 xor eax,eax
.limit:
 movaps xmm0,[music+rax*8]
 mulps xmm0,xmm1
 movaps xmm2,xmm0
 mulps xmm2,xmm2
 addps xmm2,xmm3
 sqrtps xmm2,xmm2
 divps xmm0,xmm2
 ; Clean fade-in (first 2400 samples) and fade-out (last 48000 samples).
 cmp eax,2400
 jae .checkOut
 cvtsi2ss xmm4,eax
 divss xmm4,[fadeInLen]
 shufps xmm4,xmm4,0
 mulps xmm0,xmm4
 jmp .store
.checkOut:
 mov ecx,N
 sub ecx,eax
 cmp ecx,48000
 jae .store
 cvtsi2ss xmm4,ecx
 divss xmm4,[fadeOutLen]
 shufps xmm4,xmm4,0
 mulps xmm0,xmm4
.store:
 movaps [music+rax*8],xmm0
 add eax,2
 cmp eax,N
 jb .limit
 ret
