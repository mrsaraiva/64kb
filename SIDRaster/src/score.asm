; MOS 6581 SID 3-voice + noise analog-style synthesizer — 64s @ 48 kHz stereo float32.
;   Voice 0: Sweeping PWM Pulse lead (continuous zero-mean duty-cycle modulation)
;   Voice 1: Fast 50 Hz 3-note chord arpeggiator + SID Ring Modulation chimes
;   Voice 2: Sawtooth bass through resonant 6581 State-Variable Filter (LP + BP sweep)
;   Voice 3: 23-bit SID LFSR noise percussion (hi-hat / snare / crash)
;   Audio mode adds: classic SID pitch-swept triangle kick accent
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
panL dd 0.00145,0.00058,0.00138,0.00085
panR dd 0.00075,0.00132,0.00135,0.00110
attack dd 0.032,0.045,0.055,0.14
fall dd 0.999925,0.99985,0.999935,0.99920
levels dd 115.,82.,126.,0.
noiseRate dd 0, 1500000000, 680000000, 400000000
noiseLvl dd 0.0, 52.0, 112.0, 134.0
noiseFall dd 0.9992, 0.9981, 0.99920, 0.99962
inv2G dd 0.0000000004656612873
inv32k dd 0.000030517578125
pwmBase dd 0.16
pwmDepth dd 0.34
fltBase dd 0.075
fltDepth dd 0.31
svfQ dd 0.44
lpMix dd 0.78
bpMix dd 0.32
triScale dd 0.06666667
kickGain dd 0.28
kickDecay dd 0.99938
kickPitchDecay dd 0.99950
kickMinDelta dd 4100000.0
gain dd 1.55
echo dd 0.13
one dd 1.0
negOne dd -1.0
fade dd 0.00001041667
%include "song.inc"
section .bss
phase resd 4
delta resd 4
level resd 4
env resd 4
curNoiseFall resd 1
lfsr resd 1
v2Root resd 1
arpCount resd 1
arpStep resd 1
pwmPhase resd 1
fltPhase resd 1
svfLP resd 1
svfBP resd 1
kickPhase resd 1
kickDelta resd 1
kickEnv resd 1
section .text
synth:
 mov dword [lfsr],0x7ffff8
 mov dword [arpCount],0
 mov dword [arpStep],0
 mov dword [pwmPhase],0
 mov dword [fltPhase],0
 mov dword [svfLP],0
 mov dword [svfBP],0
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
 cmp ebx,1
 jne .setPitch
 mov [v2Root],eax
 mov dword [arpStep],0
 mov dword [arpCount],0
.setPitch:
 mov eax,[increments+rax*4]
 mov [delta+rbx*4],eax
 jmp .next
.setNoise:
 mov edx,[noiseRate+rax*4]
 mov [delta+12],edx
 movss xmm0,[noiseLvl+rax*4]
 movss [level+12],xmm0
 mov edx,[noiseFall+rax*4]
 mov [curNoiseFall],edx
 jmp .next
.off:
 xorps xmm0,xmm0
 movss [level+rbx*4],xmm0
.next:
 inc ebx
 cmp ebx,4
 jb .load

 ; Trigger SID pitch-swept kick accent in 'audio' mode on beats 0 & 8 (bars 4..30)
 cmp byte [musicOnly],0
 jne .start
 cmp r13d,64
 jb .start
 cmp r13d,496
 jae .start
 mov eax,r13d
 and eax,7
 jnz .start
 mov dword [kickPhase],0
 mov dword [kickDelta],__float32__(16500000.0)
 mov dword [kickEnv],__float32__(1.0)
.start:
 mov r14d,6000
.sample:
 ; Advance 50 Hz chord arpeggiator (every 960 samples @ 48 kHz)
 mov eax,[arpCount]
 inc eax
 cmp eax,960
 jb .arpDone
 xor eax,eax
 mov edx,[arpStep]
 inc edx
 cmp edx,3
 jb .arpSave
 xor edx,edx
.arpSave:
 mov [arpStep],edx
 mov ecx,[v2Root]
 test ecx,ecx
 jz .arpDone
 mov ebx,r13d
 shr ebx,4
 cmp edx,1
 je .arp1
 cmp edx,2
 je .arp2
 jmp .arpSet
.arp1:
 movzx edx,byte [arpInt1+rbx]
 add ecx,edx
 jmp .arpSet
.arp2:
 movzx edx,byte [arpInt2+rbx]
 add ecx,edx
.arpSet:
 cmp ecx,108
 jbe .arpOk
 mov ecx,108
.arpOk:
 mov edx,[increments+rcx*4]
 mov [delta+4],edx
.arpDone:
 mov [arpCount],eax

 ; Advance PWM LFO (~0.42 Hz) and 6581 Filter Cutoff LFO (~0.21 Hz)
 add dword [pwmPhase],37500
 add dword [fltPhase],18750

 xorps xmm6,xmm6
 xorps xmm7,xmm7
 xor ebx,ebx
.channel:
 mov eax,[delta+rbx*4]
 add [phase+rbx*4],eax
 mov eax,[phase+rbx*4]
 cmp ebx,0
 je .v0pwm
 cmp ebx,1
 je .v1arp
 cmp ebx,2
 je .v2bass
 jmp .v3noise

.v0pwm:
 ; Continuous zero-mean PWM pulse wave
 mov edx,[pwmPhase]
 shr edx,16
 test edx,0x8000
 jz .pwmUp
 xor edx,0xffff
.pwmUp:
 cvtsi2ss xmm1,edx
 mulss xmm1,[inv32k]
 mulss xmm1,[pwmDepth]
 addss xmm1,[pwmBase] ; duty in [0.16, 0.50]
 ; Convert phase to [0, 1) float via unsigned top 15 bits
 shr eax,17
 cvtsi2ss xmm2,eax
 mulss xmm2,[inv32k]
 ; Zero-mean PWM: (ph < duty) ? (1.0 - duty) : -duty
 xorps xmm0,xmm0
 subss xmm0,xmm1
 comiss xmm2,xmm1
 jae .gain
 addss xmm0,[one]
 jmp .gain

.v1arp:
 ; Fast 50 Hz arpeggio: triangle wave + optional SID Ring Modulation from Voice 2 MSB
 shr eax,27
 cmp eax,16
 jb .v1low
 xor eax,31
.v1low:
 lea eax,[rax*2-15]
 cvtsi2ss xmm0,eax
 mulss xmm0,[triScale]
 ; Check ringMode[bar]
 mov edx,r13d
 shr edx,4
 cmp byte [ringMode+rdx],0
 je .gain
 test dword [phase+8],0x80000000
 jz .gain
 mulss xmm0,[negOne]
 jmp .gain

.v2bass:
 ; Zero-mean sawtooth routed through 6581 State-Variable Resonant Filter (LP + BP)
 cvtsi2ss xmm0,eax ; signed int32 -> [-2^31, 2^31)
 mulss xmm0,[inv2G] ; [-1.0, 1.0)
 ; Compute sweeping cutoff f in [0.075, 0.385]
 mov edx,[fltPhase]
 shr edx,16
 test edx,0x8000
 jz .fltUp
 xor edx,0xffff
.fltUp:
 cvtsi2ss xmm1,edx
 mulss xmm1,[inv32k]
 mulss xmm1,[fltDepth]
 addss xmm1,[fltBase]
 ; SVF: hp = in - lp - q*bp; bp += f*hp; lp += f*bp
 movss xmm2,[svfLP]
 movss xmm3,[svfBP]
 movaps xmm4,xmm3
 mulss xmm4,[svfQ]
 subss xmm0,xmm2
 subss xmm0,xmm4 ; xmm0 = hp
 mulss xmm0,xmm1
 addss xmm3,xmm0 ; new bp
 movss [svfBP],xmm3
 movaps xmm4,xmm3
 mulss xmm4,xmm1
 addss xmm2,xmm4 ; new lp
 movss [svfLP],xmm2
 ; Blend LP + resonant BP
 mulss xmm2,[lpMix]
 mulss xmm3,[bpMix]
 addss xmm2,xmm3
 movaps xmm0,xmm2
 jmp .gain

.v3noise:
 ; 23-bit SID LFSR stepped on phase overflow (taps bit 22 ^ bit 17)
 mov edx,[phase+12]
 sub edx,[delta+12]
 cmp [phase+12],edx
 jae .lfsrOut
 mov eax,[lfsr]
 mov edx,eax
 shr eax,22
 shr edx,17
 xor eax,edx
 and eax,1
 mov edx,[lfsr]
 shl edx,1
 or edx,eax
 and edx,0x7fffff
 mov [lfsr],edx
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
 movaps xmm1,xmm0
 mulss xmm0,[panL+rbx*4]
 mulss xmm1,[panR+rbx*4]
 addss xmm6,xmm0
 addss xmm7,xmm1
 inc ebx
 cmp ebx,4
 jb .channel

 ; Audio mode: SID pitch-swept triangle kick accent
 cmp byte [musicOnly],0
 jne .pack
 movss xmm0,[kickEnv]
 movss xmm1,[kickDelta]
 cvttss2si eax,xmm1
 add [kickPhase],eax
 mulss xmm1,[kickPitchDecay]
 maxss xmm1,[kickMinDelta]
 movss [kickDelta],xmm1
 mov eax,[kickPhase]
 shr eax,27
 cmp eax,16
 jb .klow
 xor eax,31
.klow:
 lea eax,[rax*2-15]
 cvtsi2ss xmm2,eax
 mulss xmm2,[triScale]
 mulss xmm2,xmm0
 mulss xmm2,[kickGain]
 addss xmm6,xmm2
 addss xmm7,xmm2
 mulss xmm0,[kickDecay]
 movss [kickEnv],xmm0

.pack:
 unpcklps xmm6,xmm7
 cmp r12d,12000
 jb .mix
 movq xmm2,[music+r12*8-12000*8]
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
