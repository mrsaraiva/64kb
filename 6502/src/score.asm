; Ricoh 2A03 APU synthesizer — 64s @ 48 kHz stereo float32.
; Channels:
;   0: Pulse 1 (dynamic 12.5% / 25% / 50% duty cycle)
;   1: Pulse 2 (dynamic 12.5% / 25% / 50% duty cycle)
;   2: 4-bit quantized 32-step Triangle bass
;   3: 15-bit LFSR Noise percussion (normal & metallic short mode)
;   4: 7-bit DPCM-style pitch-swept kick/bass accent (in 'audio' mode)
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
panL dd 0.00122,0.00055,0.00155,0.00088
panR dd 0.00068,0.00105,0.00150,0.00112
attack dd 0.025,0.035,0.06,0.12
tame dd 0.24,0.20,0.28,0.72
fall dd 0.999935,0.99978,0.999965,0.99915
; Noise clock rates for 1=hihat, 2=snare, 3=crash
noiseRate dd 0, 1450000000, 620000000, 380000000
noiseLvl dd 0.0, 54.0, 108.0, 132.0
noiseFall dd 0.9992, 0.9982, 0.99925, 0.99965
pulse dd 0.145
tri dd 0.06666667
levels dd 118.,84.,108.,0.
dpcmGain dd 0.26
dpcmDecay dd 0.99942
dpcmPitchDecay dd 0.99955
dpcmMinDelta dd 4200000.0
dpcmQuant dd 64.0
dpcmInvQuant dd 0.015625
gain dd 1.65
echo dd 0.11
one dd 1.0
negOne dd -1.0
fade dd 0.00001041667
%include "song.inc"
section .bss
phase resd 4
delta resd 4
level resd 4
env resd 4
filter resd 4
lfsr resd 1
noiseShort resd 1
curNoiseFall resd 1
dpcmPhase resd 1
dpcmDelta resd 1
dpcmEnv resd 1
section .text
synth:
 mov dword [lfsr],1
 xor r12d,r12d
 xor r13d,r13d
.row:
 ; Load 4 channels for current row r13d (0..511)
 xor ebx,ebx
.load:
 movzx eax,byte [song+r13*4+rbx]
 test eax,eax
 jz .next
 cmp eax,255
 je .off
 cmp ebx,3
 je .setNoise
 movss xmm0,[levels+rbx*4]
 movss [level+rbx*4],xmm0
 mov eax,[increments+rax*4]
 mov [delta+rbx*4],eax
 jmp .next
.setNoise:
 ; eax = 1 (hihat/short), 2 (snare/long), 3 (crash/long)
 mov edx,[noiseRate+rax*4]
 mov [delta+12],edx
 movss xmm0,[noiseLvl+rax*4]
 movss [level+12],xmm0
 mov edx,[noiseFall+rax*4]
 mov [curNoiseFall],edx
 xor edx,edx
 cmp eax,1
 sete dl
 mov [noiseShort],edx
 jmp .next
.off:
 xorps xmm0,xmm0
 movss [level+rbx*4],xmm0
.next:
 inc ebx
 cmp ebx,4
 jb .load

 ; Trigger DPCM 7-bit kick/bass accent in 'audio' mode on beats 0 and 8 (from bar 4 onward)
 cmp byte [musicOnly],0
 jne .start
 cmp r13d,64
 jb .start
 cmp r13d,496
 jae .start
 mov eax,r13d
 and eax,7
 jnz .start
 mov dword [dpcmPhase],0
 mov dword [dpcmDelta],__float32__(14500000.0)
 mov dword [dpcmEnv],__float32__(1.0)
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
 ja .noise
 ; Pulse 1 & 2: authentic 12.5% / 25% / 50% duty from dutyP1/dutyP2[bar]
 mov edx,r13d
 shr edx,4
 test ebx,ebx
 jnz .p2duty
 movzx ecx,byte [dutyP1+rdx]
 jmp .pulseGen
.p2duty:
 movzx ecx,byte [dutyP2+rdx]
.pulseGen:
 mov edx,0x20000000
 shl edx,cl
 cmp eax,edx
 sbb eax,eax
 and eax,8
 mov edx,1
 shl edx,cl
 sub eax,edx
 cvtsi2ss xmm0,eax
 mulss xmm0,[pulse]
 jmp .gain
.triangle:
 ; 4-bit quantized 32-step 2A03 triangle
 shr eax,27
 cmp eax,16
 jb .low
 xor eax,31
.low:
 lea eax,[rax*2-15]
 cvtsi2ss xmm0,eax
 mulss xmm0,[tri]
 jmp .gain
.noise:
 ; 15-bit 2A03 LFSR stepped on phase overflow
 mov edx,[phase+12]
 sub edx,[delta+12]
 cmp [phase+12],edx
 jae .lfsrOut
 mov eax,[lfsr]
 mov edx,eax
 cmp dword [noiseShort],0
 jnz .shortTap
 shr edx,1
 jmp .lfsrStep
.shortTap:
 shr edx,6
.lfsrStep:
 xor edx,eax
 and edx,1
 shl edx,14
 shr eax,1
 or eax,edx
 mov [lfsr],eax
.lfsrOut:
 mov eax,[lfsr]
 and eax,1
 lea eax,[rax*2-1]
 cvtsi2ss xmm0,eax
.gain:
 movss xmm1,[level+rbx*4]
 movaps xmm2,xmm1
 subss xmm2,[env+rbx*4]
 mulss xmm2,[attack+rbx*4]
 addss xmm2,[env+rbx*4]
 movss [env+rbx*4],xmm2
 cmp ebx,3
 jne .stdFall
 mulss xmm1,[curNoiseFall]
 jmp .saveFall
.stdFall:
 mulss xmm1,[fall+rbx*4]
.saveFall:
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

 ; Channel 4: 7-bit quantized DPCM kick/bass accent (audio mode only)
 cmp byte [musicOnly],0
 jne .pack
 movss xmm0,[dpcmEnv]
 movss xmm1,[dpcmDelta]
 cvttss2si eax,xmm1
 add [dpcmPhase],eax
 mulss xmm1,[dpcmPitchDecay]
 maxss xmm1,[dpcmMinDelta]
 movss [dpcmDelta],xmm1
 ; 4-bit triangle core quantized through 7-bit DMC DAC
 mov eax,[dpcmPhase]
 shr eax,27
 cmp eax,16
 jb .dlow
 xor eax,31
.dlow:
 lea eax,[rax*2-15]
 cvtsi2ss xmm2,eax
 mulss xmm2,[tri]
 mulss xmm2,xmm0
 ; Quantize to 7-bit DMC steps
 mulss xmm2,[dpcmQuant]
 cvttss2si eax,xmm2
 cvtsi2ss xmm2,eax
 mulss xmm2,[dpcmInvQuant]
 mulss xmm2,[dpcmGain]
 addss xmm6,xmm2
 addss xmm7,xmm2
 mulss xmm0,[dpcmDecay]
 movss [dpcmEnv],xmm0
.pack:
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
 ; Hard safety clamp to [-1.0, 1.0]
 movss xmm4,[one]
 shufps xmm4,xmm4,0
 minps xmm6,xmm4
 movss xmm4,[negOne]
 shufps xmm4,xmm4,0
 maxps xmm6,xmm4
 movq [music+r12*8],xmm6
 inc r12d
 dec r14d
 jnz .sample
 inc r13d
 cmp r13d,512
 jb .row
 ret
