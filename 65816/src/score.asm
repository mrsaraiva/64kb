; 65816 / SPC700-inspired 8-voice synthesizer with warm filtered stereo echo
section .rodata
%include "song.inc"
align 4
; Voice spectra: attack_samples, max_length_samples, then (ratio, amp, decay) triples, 0 terminated.
bass:
 dd 420,96000
 dd 1.,0.062,0.999976
 dd 2.001,0.026,0.999952
 dd 3.004,0.010,0.99990
 dd 4.,0.005,0.99976
 dd 0
strings:
 dd 15600,192000
 dd 1.,0.015,0.999998
 dd 0.995,0.012,0.999998
 dd 1.005,0.012,0.999998
 dd 1.997,0.009,0.999997
 dd 2.006,0.008,0.999997
 dd 2.993,0.006,0.999996
 dd 3.009,0.005,0.999996
 dd 4.002,0.0035,0.999996
 dd 5.011,0.0025,0.999995
 dd 6.004,0.0018,0.999995
 dd 0
flute:
 dd 1680,148000
 dd 1.,0.052,0.999992
 dd 2.001,0.011,0.999986
 dd 3.002,0.004,0.999982
 dd 4.,0.0018,0.999964
 dd 0
choir:
 dd 19200,216000
 dd 1.,0.022,0.999998
 dd 0.996,0.014,0.999998
 dd 1.004,0.014,0.999998
 dd 2.001,0.016,0.999997
 dd 3.003,0.011,0.999996
 dd 3.997,0.006,0.999995
 dd 5.008,0.0035,0.999994
 dd 0
bell:
 dd 96,120000
 dd 1.,0.044,0.999966
 dd 2.002,0.021,0.999942
 dd 3.005,0.011,0.99990
 dd 4.18,0.007,0.99983
 dd 5.42,0.004,0.99974
 dd 0
timpani:
 dd 140,36000
 dd 1.,0.072,0.99982
 dd 1.498,0.036,0.99968
 dd 1.995,0.018,0.99952
 dd 0
chime:
 dd 180,88000
 dd 1.,0.034,0.999955
 dd 2.756,0.016,0.99991
 dd 5.404,0.008,0.99982
 dd 0
; Noise definitions: samples, attack, filter_coef, level, decay.
wind dd 480000,144000,0.065,0.000000000072,0.999995
water dd 520000,120000,0.14,0.000000000058,0.999996
breath dd 6200,720,0.20,0.000000000006,0.99966
voices dd 0,bass,strings,flute,choir,bell,timpani,chime
frequency dd 0.0010701989
ratio dd 1.059463094
unit dd 1.
release dd 0.0000480
fadeRate dd 0.00001041667
gain dd 4.4
; SPC700-style warm stereo echo taps and low-pass feedback damping.
feedback dd 0.64,0.61,0.56,0.52
wet dd 0.195
echoLpCoef dd 0.26
left dd 1.0,0.42,0.80,0.62
right dd 0.44,1.0,0.80,0.94
detune dd 1.0014,0.9986,1.0005,0.9995
tau dd 6.283185
half dd 0.5
mainvol dd 0.033
second dd 0.015
third dd 0.006
five dd 5.
damp dd 0.4962
velocityScale dd 0.01
phaseScale dd 683565275.576
vibratoDepth dd 0.0042
fastOut dd 0.00045
slowOut dd 0.0000320
ambientLevel dd 0.62
section .data
dynamic dd 1.
gate dd N
tailGain dd 0.0000480
section .bss
sines resd 4096
line resd 1024
echoLp resd 4
alignb 16
echoes resd N*4
section .text
; edx = MIDI pitch, edi = first sample, esi = spectrum, ebx = pan index.
note:
 test edx,edx
 jz .done
 movss xmm10,[frequency]
.hz:
 mulss xmm10,[ratio]
 dec edx
 jnz .hz
 mov eax,[rsi+4]
 cmp eax,[gate]
 cmova eax,[gate]
 add eax,edi
 cmp eax,N
 mov ecx,N
 cmova eax,ecx
 mov r9d,eax
 movss xmm9,[unit]
 cvtsi2ss xmm8,dword [rsi]
 divss xmm9,xmm8
 movss xmm6,[left+rbx*4]
 movss xmm7,[right+rbx*4]
 mov r11d,esi
 add esi,8
.partial:
 movaps xmm0,xmm10
 mulss xmm0,[rsi]
 movaps xmm11,xmm0
 mulss xmm11,[phaseScale]
 cvtss2si r8d,xmm11
 mov r10d,esi
 sub r10d,r11d
 imul r10d,8439191
 xor ecx,ecx
 movss [rsp-8],xmm0
 fld dword [rsp-8]
 fsincos
 fstp dword [rsp-8]
 fstp dword [rsp-4]
 movss xmm2,[rsp-8]
 movss xmm3,[rsp-4]
 mulss xmm2,[rsi+8]
 mulss xmm3,[rsi+8]
 xorps xmm0,xmm0
 movss xmm1,[rsi+4]
 mulss xmm1,[dynamic]
 mov eax,edi
.osc:
 mov edx,eax
 sub edx,edi
 cvtsi2ss xmm4,edx
 mulss xmm4,xmm9
 mov edx,r9d
 sub edx,eax
 cvtsi2ss xmm5,edx
 mulss xmm5,[tailGain]
 minss xmm4,xmm5
 minss xmm4,[unit]
 cmp r11d,strings
 je .vibrato
 cmp r11d,flute
 je .vibrato
 cmp r11d,choir
 jne .level
.vibrato:
 mov edx,r10d
 shr edx,20
 movss xmm12,[sines+rdx*4]
 mulss xmm12,[vibratoDepth]
 mulss xmm12,xmm4
 mulss xmm12,xmm11
 cvtss2si edx,xmm12
 add ecx,r8d
 add ecx,edx
 add r10d,452107
 mov edx,ecx
 shr edx,20
 movss xmm0,[sines+rdx*4]
 mulss xmm0,xmm1
.level:
 mulss xmm4,xmm0
 movaps xmm5,xmm4
 mulss xmm4,xmm6
 mulss xmm5,xmm7
 addss xmm4,[music+rax*8]
 addss xmm5,[music+rax*8+4]
 movss [music+rax*8],xmm4
 movss [music+rax*8+4],xmm5
 cmp r11d,strings
 je .bow
 cmp r11d,flute
 je .bow
 cmp r11d,choir
 jne .ring
.bow:
 mulss xmm1,[rsi+8]
 jmp .same
.ring:
 movaps xmm4,xmm0
 movaps xmm5,xmm1
 mulss xmm0,xmm2
 mulss xmm1,xmm2
 mulss xmm4,xmm3
 mulss xmm5,xmm3
 addss xmm0,xmm5
 subss xmm1,xmm4
.same:
 inc eax
 cmp eax,r9d
 jb .osc
 add esi,12
 cmp dword [rsi],0
 jne .partial
.done:
 ret

; Band-limited stereo noise for celestial wind, water shimmer, and flute breath.
noise:
 mov eax,edi
 add eax,[rsi]
 mov ecx,N
 cmp eax,ecx
 cmova eax,ecx
 mov ecx,eax
 mov edx,edi
 lea r10d,[music]
 xorps xmm0,xmm0
 xorps xmm1,xmm1
 movss xmm2,[rsi+12]
 mulss xmm2,[dynamic]
 movss xmm3,[unit]
 cvtsi2ss xmm4,dword [rsi+4]
 divss xmm3,xmm4
 mov eax,edi
.next:
 imul edx,1664525
 add edx,1013904223
 cvtsi2ss xmm4,edx
 mulss xmm4,xmm2
 subss xmm4,xmm0
 mulss xmm4,[rsi+8]
 addss xmm0,xmm4
 addss xmm1,xmm3
 minss xmm1,[unit]
 mov r8d,ecx
 sub r8d,eax
 cvtsi2ss xmm5,r8d
 mulss xmm5,[tailGain]
 minss xmm5,xmm1
 mulss xmm5,xmm0
 addss xmm5,[r10+rax*8]
 movss [r10+rax*8],xmm5
 mulss xmm2,[rsi+16]
 inc eax
 cmp eax,ecx
 jb .next
 cmp r10d,music
 jne .end
 add r10d,4
 mov eax,edi
 xorps xmm0,xmm0
 xorps xmm1,xmm1
 movss xmm2,[rsi+12]
 mulss xmm2,[dynamic]
 jmp .next
.end:
 ret

%macro fx 2
 lea edi,[r12+%1]
 mov esi,%2
 call noise
%endmacro
%macro sound 4
 lea edi,[r12+%1]
 mov esi,%2
 mov edx,%3
 mov ebx,%4
 call note
%endmacro

; Fractional-delay Karplus-Strong celestial harp.
pluck:
 movss xmm8,[tau]
 divss xmm8,[frequency]
.hz:
 divss xmm8,[ratio]
 dec edx
 jnz .hz
 mulss xmm8,[detune+rbx*4]
 subss xmm8,[half]
 cvttss2si ecx,xmm8
 cvtsi2ss xmm9,ecx
 subss xmm8,xmm9
 movss xmm5,[unit]
 subss xmm5,xmm8
 movss xmm2,[tau]
 divss xmm2,xmm9
 movss xmm3,[left+rbx*4]
 movss xmm4,[right+rbx*4]
 mov r8d,edi
 add r8d,[gate]
 mov eax,N
 cmp r8d,eax
 cmova r8d,eax
 xor edx,edx
.seed:
 cvtsi2ss xmm0,edx
 mulss xmm0,xmm2
 movss [rsp-8],xmm0
 fld dword [rsp-8]
 fsin
 fmul dword [mainvol]
 fld dword [rsp-8]
 fadd st0,st0
 fsin
 fmul dword [second]
 faddp
 fld dword [rsp-8]
 fmul dword [five]
 fsin
 fmul dword [third]
 faddp
 fstp dword [line+rdx*4]
 inc edx
 cmp edx,ecx
 jb .seed
 xor edx,edx
 xorps xmm7,xmm7
 xorps xmm6,xmm6
.run:
 movss xmm0,[line+rdx*4]
 movaps xmm1,xmm0
 mulss xmm1,xmm5
 mulss xmm7,xmm8
 addss xmm1,xmm7
 movaps xmm7,xmm0
 movaps xmm9,xmm1
 addss xmm1,xmm6
 movaps xmm6,xmm9
 mulss xmm1,[damp]
 movss [line+rdx*4],xmm1
 mov eax,r8d
 sub eax,edi
 cvtsi2ss xmm1,eax
 mulss xmm1,[release]
 minss xmm1,[unit]
 mulss xmm0,xmm1
 mulss xmm0,[dynamic]
 movaps xmm1,xmm0
 mulss xmm0,xmm3
 mulss xmm1,xmm4
 addss xmm0,[music+rdi*8]
 addss xmm1,[music+rdi*8+4]
 movss [music+rdi*8],xmm0
 movss [music+rdi*8+4],xmm1
 inc edx
 cmp edx,ecx
 jb .more
 xor edx,edx
.more:
 inc edi
 cmp edi,r8d
 jb .run
 ret

synth:
 xor eax,eax
.table:
 cvtsi2ss xmm0,eax
 mulss xmm0,[tau]
 mov edx,4096
 cvtsi2ss xmm1,edx
 divss xmm0,xmm1
 movss [rsp-8],xmm0
 fld dword [rsp-8]
 fsin
 fstp dword [sines+rax*4]
 inc eax
 cmp eax,edx
 jb .table

 mov r13d,score
.event:
 movzx r12d,word [r13]
 cmp r12d,65535
 je .ambient
 imul r12d,6000
 mov eax,r13d
 sub eax,score
 imul eax,719
 and eax,255
 add r12d,eax
 movzx eax,byte [r13+4]
 cvtsi2ss xmm0,eax
 mulss xmm0,[velocityScale]
 movss [dynamic],xmm0
 movzx eax,byte [r13+3]
 imul eax,6000
 mov [gate],eax
 movzx ebx,byte [r13+6]
 movzx r14d,byte [r13+5]
 mov edi,r12d
 movss xmm0,[release]
 cmp r14d,6
 jne .chkSlow
 movss xmm0,[fastOut]
 jmp .set
.chkSlow:
 cmp r14d,2
 je .slow
 cmp r14d,4
 jne .set
.slow:
 movss xmm0,[slowOut]
.set:
 movss [tailGain],xmm0
 test r14d,r14d
 jz .harp
 cmp r14d,3
 jne .tone
 fx 0,breath
.tone:
 mov edi,r12d
 movzx edx,byte [r13+2]
 mov esi,[voices+r14*4]
 call note
 jmp .advance
.harp:
 movzx edx,byte [r13+2]
 call pluck
 lea edi,[r12+211]
 movzx edx,byte [r13+2]
 xor ebx,1
 call pluck
.advance:
 add r13,7
 jmp .event

.ambient:
 cmp byte [musicOnly],0
 jne .mix
 mov dword [gate],N
 movss xmm0,[ambientLevel]
 movss [dynamic],xmm0
 movss xmm0,[release]
 movss [tailGain],xmm0
 ; High-altitude celestial breeze over the Mode 7 cloud sea.
 mov r12d,48000*2
 fx 0,wind
 ; Crystal dome opening chimes.
 mov r12d,48000*13
 sound 0,chime,86,0
 sound 11000,chime,90,1
 sound 22000,chime,93,2
 ; Submerged temple water ambience & harmonic chimes.
 mov r12d,48000*37
 fx 0,water
 mov r12d,48000*46
 fx 0,water
 sound 0,chime,81,1
 sound 16000,chime,88,0
 ; Serene closing breeze.
 mov r12d,48000*59
 fx 0,wind

.mix:
 xor eax,eax
.room:
 movss xmm0,[music+rax*8]
 movss xmm1,[music+rax*8+4]
 movaps xmm7,xmm0
 addss xmm7,xmm1
 ; 4-tap warm SPC700-style low-pass filtered stereo echo.
%assign lane 0
%rep 4
%if lane=0
 %assign delay 6733
%elif lane=1
 %assign delay 8629
%elif lane=2
 %assign delay 10937
%else
 %assign delay 13411
%endif
 xorps xmm2,xmm2
 cmp eax,delay
 jb .skip%+lane
 movss xmm2,[echoes+(lane*N-delay)*4+rax*4]
.skip%+lane:
 ; One-pole low-pass filter on echo return (warm SPC700 FIR character).
 movss xmm4,[echoLp+lane*4]
 subss xmm2,xmm4
 mulss xmm2,[echoLpCoef]
 addss xmm2,xmm4
 movss [echoLp+lane*4],xmm2
 movaps xmm3,xmm2
 mulss xmm3,[feedback+lane*4]
 addss xmm3,xmm7
 movss [echoes+lane*N*4+rax*4],xmm3
 mulss xmm2,[wet]
%if lane&1
 addss xmm1,xmm2
%else
 addss xmm0,xmm2
%endif
%assign lane lane+1
%endrep
 unpcklps xmm0,xmm1
 movq xmm2,[gain]
 shufps xmm2,xmm2,0
 mulps xmm0,xmm2
 ; Soft saturation curve x / sqrt(1 + x^2) guarantees [-1, 1].
 movaps xmm3,xmm0
 mulps xmm3,xmm3
 movss xmm2,[unit]
 shufps xmm2,xmm2,0
 addps xmm3,xmm2
 sqrtps xmm3,xmm3
 divps xmm0,xmm3
 ; Smooth tail fade-out over the final 2 seconds.
 mov edx,N
 sub edx,eax
 cvtsi2ss xmm3,edx
 mulss xmm3,[fadeRate]
 minss xmm3,[unit]
 shufps xmm3,xmm3,0
 mulps xmm0,xmm3
 movq [music+rax*8],xmm0
 inc eax
 cmp eax,N
 jb .room
 ret
