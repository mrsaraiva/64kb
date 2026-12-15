; Nintendo Game Boy DMG-01 4-Channel APU synthesizer — 64s @ 48 kHz stereo float32.
; Channels:
;   0: CH1 Pulse 1 (12.5% / 25% / 50% duty + NR10 pitch sweep accents)
;   1: CH2 Pulse 2 (12.5% / 25% / 50% duty, opposite NR51 stereo pan)
;   2: CH3 4-bit Custom Wave RAM (32-step wavetable: warm bass / storm grit)
;   3: CH4 LFSR Noise (15-bit normal & 7-bit metallic percussion)
;   + 'audio' mode: filtered LFSR rainbed, rhythmic rail-clack & Act III storm rumble
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
; Authentic DMG stereo panning (NR51-style left/right separation)
panL dd 0.00125,0.00052,0.00148,0.00086
panR dd 0.00062,0.00112,0.00142,0.00108
attack dd 0.022,0.032,0.055,0.14
tame dd 0.22,0.19,0.26,0.68
fall dd 0.999930,0.99976,0.999955,0.99912
; CH4 LFSR clock rates: 1=hihat(7-bit), 2=snare(15-bit), 3=crash(15-bit)
noiseRate dd 0, 1520000000, 640000000, 360000000
noiseLvl dd 0.0, 50.0, 102.0, 128.0
noiseFall dd 0.9992, 0.9981, 0.99922, 0.99964
pulse dd 0.145
waveScale dd 0.072
levels dd 114.,82.,112.,0.
; Authentic 32-step 4-bit DMG Wave RAM (0..15)
; Warm rounded bass/pad wave (Acts I, II, IV)
waveSoft db 8,10,12,14,15,15,14,13,12,11,10,9,8,8,7,7, 7,5,3,1,0,0,1,2,3,4,5,6,7,7,8,8
; Gritty resonant storm bass wave (Act III)
waveStorm db 8,12,15,14,11,13,15,12,9,10,8,6,4,7,5,3, 7,3,0,1,4,2,0,3,6,5,7,9,11,8,10,12
; NR10 pitch sweep factor for subtle pocket-train whistle bend
sweepMul dd 0.999975
; Atmospheric rain & rail-clack (audio mode only)
rainGainAct dd 0.055, 0.042, 0.088, 0.016
rainLP dd 0.085
clackGain dd 0.095
clackDecay dd 0.9988
thunderGain dd 0.14
thunderDecay dd 0.99982
thunderLP dd 0.014
gain dd 1.68
echo dd 0.12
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
sweepOn resd 1
; Audio-mode atmosphere state (rainbed + rail-clack + storm thunder)
rainLfsr resd 1
rainFiltL resd 1
rainFiltR resd 1
clackEnv resd 1
thunderEnv resd 1
thunderFilt resd 1
section .text
synth:
 mov dword [lfsr],0x4A31
 mov dword [rainLfsr],0x7F1D
 xor r12d,r12d
 xor r13d,r13d
.row:
 ; Load 4 DMG channels for current row r13d (0..511)
 mov dword [sweepOn],0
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
 ; Subtle NR10 downward pitch sweep on CH1 long sustain accents at act starts
 cmp ebx,0
 jne .next
 mov edx,r13d
 and edx,63
 cmp edx,0
 jne .next
 mov dword [sweepOn],1
 jmp .next
.setNoise:
 ; eax = 1 (hihat/7-bit), 2 (snare/15-bit), 3 (crash/15-bit)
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

 ; Trigger rhythmic rail-clack & Act III storm thunder in 'audio' mode
 cmp byte [musicOnly],0
 jne .start
 ; Rail-clack (ka-chunk ... ka-chunk) in Acts II & III (rows 128..383)
 cmp r13d,128
 jb .chkThunder
 cmp r13d,384
 jae .chkThunder
 mov eax,r13d
 and eax,7
 cmp eax,0
 je .trigClack
 cmp eax,2
 jne .chkThunder
.trigClack:
 mov dword [clackEnv],__float32__(1.0)
.chkThunder:
 ; Distant thunder rumble on lightning beats in Act III (rows 256..383, every 32 rows)
 cmp r13d,256
 jb .start
 cmp r13d,384
 jae .start
 mov eax,r13d
 and eax,31
 jnz .start
 mov dword [thunderEnv],__float32__(1.0)
.start:
 mov r14d,6000
.sample:
 xorps xmm6,xmm6
 xorps xmm7,xmm7
 xor ebx,ebx
.channel:
 ; Optional NR10 pitch sweep on CH1
 cmp ebx,0
 jne .stepPhase
 cmp dword [sweepOn],0
 je .stepPhase
 cvtsi2ss xmm0,[delta]
 mulss xmm0,[sweepMul]
 cvttss2si eax,xmm0
 mov [delta],eax
.stepPhase:
 mov eax,[delta+rbx*4]
 add [phase+rbx*4],eax
 mov eax,[phase+rbx*4]
 cmp ebx,2
 je .wave
 ja .noise
 ; CH1 & CH2: authentic DMG 12.5% / 25% / 50% duty cycle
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
.wave:
 ; CH3: 4-bit quantized 32-step DMG Wave RAM
 shr eax,27
 cmp r13d,256
 jb .useSoft
 cmp r13d,384
 jae .useSoft
 movzx eax,byte [waveStorm+rax]
 jmp .waveCenter
.useSoft:
 movzx eax,byte [waveSoft+rax]
.waveCenter:
 lea eax,[rax*2-15]
 cvtsi2ss xmm0,eax
 mulss xmm0,[waveScale]
 jmp .gain
.noise:
 ; CH4: 15-bit / 7-bit DMG LFSR stepped on phase overflow
 mov edx,[phase+12]
 sub edx,[delta+12]
 cmp [phase+12],edx
 jae .lfsrOut
 mov eax,[lfsr]
 mov edx,eax
 shr edx,1
 xor edx,eax
 and edx,1
 shr eax,1
 mov ecx,edx
 shl ecx,14
 or eax,ecx
 cmp dword [noiseShort],0
 jz .lfsrSave
 ; 7-bit metallic mode also writes feedback into bit 6
 and eax,~(1<<6)
 shl edx,6
 or eax,edx
.lfsrSave:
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

 ; Atmospheric rainbed, rail-clack & thunder rumble ('audio' mode only)
 cmp byte [musicOnly],0
 jne .pack
 ; Step dedicated 15-bit rain LFSR every sample for silky white/pink rain
 mov eax,[rainLfsr]
 mov edx,eax
 shr edx,1
 xor edx,eax
 and edx,1
 shl edx,14
 shr eax,1
 or eax,edx
 mov [rainLfsr],eax
 ; Stereo decorrelated bits (bit 0 -> L, bit 3 -> R)
 mov edx,eax
 and edx,1
 lea edx,[rdx*2-1]
 cvtsi2ss xmm0,edx
 subss xmm0,[rainFiltL]
 mulss xmm0,[rainLP]
 addss xmm0,[rainFiltL]
 movss [rainFiltL],xmm0

 mov edx,eax
 shr edx,3
 and edx,1
 lea edx,[rdx*2-1]
 cvtsi2ss xmm1,edx
 subss xmm1,[rainFiltR]
 mulss xmm1,[rainLP]
 addss xmm1,[rainFiltR]
 movss [rainFiltR],xmm1

 ; Act-dependent rain intensity (r13d / 128 = act 0..3)
 mov edx,r13d
 shr edx,7
 movss xmm2,[rainGainAct+rdx*4]
 mulss xmm0,xmm2
 mulss xmm1,xmm2
 addss xmm6,xmm0
 addss xmm7,xmm1

 ; Rail-clack percussive thud (low-passed noise burst)
 movss xmm3,[clackEnv]
 movss xmm4,[rainFiltL]
 mulss xmm4,xmm3
 mulss xmm4,[clackGain]
 addss xmm6,xmm4
 addss xmm7,xmm4
 mulss xmm3,[clackDecay]
 movss [clackEnv],xmm3

 ; Distant storm thunder rumble (deeply low-passed noise)
 movss xmm3,[thunderEnv]
 mov edx,eax
 and edx,1
 lea edx,[rdx*2-1]
 cvtsi2ss xmm4,edx
 subss xmm4,[thunderFilt]
 mulss xmm4,[thunderLP]
 addss xmm4,[thunderFilt]
 movss [thunderFilt],xmm4
 mulss xmm4,xmm3
 mulss xmm4,[thunderGain]
 addss xmm6,xmm4
 addss xmm7,xmm4
 mulss xmm3,[thunderDecay]
 movss [thunderEnv],xmm3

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
