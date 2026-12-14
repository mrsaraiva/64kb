; Chão de Espera
section .rodata
%include "part.inc"
align 4
bell:
 dd 91,139200
 dd 1.,0.027,0.999963
 dd 1.042,0.015,0.999951
 dd 1.583,0.012,0.99994
 dd 2.731,0.012,0.999923
 dd 4.29,0.011,0.999819
 dd 0
wing:
 dd 1150,4850
 dd 1.,0.088,0.99956
 dd 2.002,0.031,0.99953
 dd 0
insect:
 dd 578,2260
 dd 1.,0.028,0.99981
 dd 1.019,0.016,0.99979
 dd 0
bird:
 dd 741,9370
 dd 1.,0.072,0.99992
 dd 2.,0.013,0.99986
 dd 0
frequency dd 0.0010701989
ratio dd 1.059463094
unit dd 1.
release dd 0.00005208333
fadeRate dd 0.00000520833333
gain dd 4.12
feedback dd 0.71,0.68,0.62,0.57
wet dd 0.089
left dd 1.0,0.44,0.81,0.64
right dd 0.49,1.,0.82,0.94
; Samples, attack length, filter coefficient, level, fall per sample.
wind dd 449999,143000,0.009,0.000000000137,0.999995
grass dd 191240,71530,0.135,0.000000000020,0.99999
flutter dd 2070,745,0.18,0.00000000035,0.99972
detune dd 1.0018,0.9982,1.0,1.0
headPitch dd 1.111
drumDrop dd 0.999943
sweep dd 0.999974
tau dd 6.283185
half dd 0.5
mainvol dd 0.025
second dd 0.012
third dd 0.007
steel dd 0.004
seven dd 7.
five dd 5.
damp dd 0.492
bassDamp dd 0.473
bassPick dd 0.43
bassGain dd 0.81
woodPan dd 0.62
nail dd 0.000000000004
; Each partial has its own tuning, level and loss per sample.
bass:
 dd 196,124800
 dd 1.,0.066,0.999984
 dd 2.001,0.036,0.999976
 dd 3.006,0.011,0.99991
 dd 4.01,0.011,0.99981
 dd 5.,0.009,0.99972
 dd 7.012,0.005,0.99954
 dd 0
strings:
 dd 14400,176000
 dd 1.,0.01625,0.999998
 dd 0.994,0.0125,0.999998
 dd 1.005,0.01375,0.999998
 dd 1.997,0.01,0.999997
 dd 2.008,0.00875,0.999997
 dd 2.991,0.00625,0.999996
 dd 3.013,0.00625,0.999996
 dd 4.002,0.00375,0.999997
 dd 5.013,0.003375,0.999996
 dd 5.976,0.003,0.999995
 dd 7.024,0.002,0.999995
 dd 8.008,0.00125,0.999994
 dd 0
flute:
 dd 1150,145000
 dd 1.,0.07285,0.999992
 dd 2.001,0.02635,0.999987
 dd 3.002,0.01085,0.999984
 dd 4.,0.00248,0.999966
 dd 0
skin:
 dd 58,25100
 dd 1.,0.065,0.99978
 dd 1.52,0.034,0.99963
 dd 2.07,0.024,0.99958
 dd 2.82,0.017,0.99935
 dd 3.82,0.009,0.99921
 dd 0
tip dd 1860,18,0.57,0.000000000009,0.994
fret dd 3700,160,0.41,0.0000000000026,0.9983
shaker dd 5800,92,0.83,0.000000000018,0.99936
breath dd 6420,730,0.29,0.000000000012,0.99968
; Two close shell modes beat against the tongue. The high, short
; components supply the clapper attack.
iron:
 dd 20,43400
 dd 1.,0.033,0.999911
 dd 1.029,0.017,0.999874
 dd 1.519,0.021,0.999796
 dd 2.077,0.021,0.99978
 dd 2.604,0.011,0.99968
 dd 3.714,0.009,0.99962
 dd 4.93,0.007,0.9987
 dd 6.45,0.005,0.998
 dd 0
; Upper partials bloom later than the fundamental as the chord opens.
brass:
 dd 40500,300000
 dd 1.,0.0132,0.9999996
 dd 2.002,0.0162,0.9999994
 dd 2.998,0.0114,0.9999995
 dd 4.001,0.0096,0.9999991
 dd 4.999,0.0078,0.999999
 dd 6.002,0.0066,0.999999
 dd 6.999,0.0054,0.999998
 dd 8.001,0.0042,0.999998
 dd 9.,0.0024,0.999998
 dd 10.,0.0018,0.999998
 dd 0
snare:
 dd 34,8200
 dd 1.88,0.037,0.99922
 dd 3.09,0.022,0.99917
 dd 5.18,0.017,0.9989
 dd 7.13,0.012,0.9985
 dd 0
hand:
 dd 87,14600
 dd 0.78,0.06068,0.99958
 dd 1.23,0.03936,0.9994
 dd 1.64,0.02788,0.99927
 dd 2.73,0.01804,0.99903
 dd 0
wires dd 7220,42,0.76,0.000000000038,0.99932
voices dd 0,bass,strings,flute,skin,iron,0,0,brass,snare,hand
velocityScale dd 0.01
phaseScale dd 683565275.576
vibratoDepth dd 0.0045
scoop dd 0.011
glide dd 0.99885
brassOut dd 0.00065
fastOut dd 0.00091
outsideLevel dd 0.66
slowOut dd 0.0000400
section .data
dynamic dd 1.
gate dd N
tailGain dd 0.00005208333
section .bss
sines resd 4096
line resd 2048
woodBus resd N
alignb 16
echoes resd N*4
section .text
; edx = MIDI pitch, edi = first sample, esi = spectrum, ebx = pan index.
note:
 push r15 ; preserve the cricket sequence across calls
 test edx,edx
 jz .done
 movss xmm10,[frequency]
.hz:
 mulss xmm10,[ratio]
 dec edx
 jnz .hz
 cmp esi,skin
 jne .tuned
 mulss xmm10,[headPitch]
.tuned:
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
 ; Frequency modulation for the breath and bow. The depth grows
 ; through the attack. Independent starting phases spread the section.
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
 ; A short pitch approach for blown instruments. Start the vibrato
 ; at a different phase and rate for each attack.
 movaps xmm13,xmm11
 mulss xmm13,[scoop]
 mov r15d,edi
 imul r15d,31373
 add r10d,r15d
 and r15d,65535
 add r15d,429000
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
 cmp r11d,brass
 jne .bowOrAir
 cmp dword [rsi],0x40800000
 jb .vibrato
 mulss xmm4,xmm4
 mulss xmm4,[dynamic]
 jmp .vibrato
.bowOrAir:
 cmp r11d,strings
 je .vibrato
 cmp r11d,flute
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
 cmp r11d,strings
 je .steady
 cvtss2si edx,xmm13
 sub ecx,edx
 mulss xmm13,[glide]
.steady:
 add r10d,r15d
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
 cmp r11d,brass
 je .bow
 cmp r11d,strings
 je .bow
 cmp r11d,flute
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
 cmp r11d,skin
 jne .ambient
 mov edx,eax
 sub edx,edi
 cmp edx,1870
 jae .same
 mulss xmm3,[drumDrop]
 jmp .cosine
.ambient:
 cmp r11d,bird
 jne .same
 ; Sweep the frequency during the call.
 mulss xmm3,[sweep]
.cosine:
 movss xmm5,[unit]
 movaps xmm4,xmm3
 mulss xmm4,xmm4
 subss xmm5,xmm4
 sqrtss xmm2,xmm5
 mulss xmm2,[rsi+8]
.same:
 inc eax
 cmp eax,r9d
 jb .osc
 add esi,12
 cmp dword [rsi],0
 jne .partial
.done:
 pop r15
 ret

; Explicitly band-limit the wind and wings, with separate noise per side.
noise:
 xorps xmm6,xmm6
 mov eax,edi
 add eax,[rsi]
 mov ecx,N
 cmp eax,ecx
 cmovb ecx,eax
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
 cmp esi,shaker
 jne .low
 ; Differentiate the hat to keep it above the hand drums.
 movaps xmm4,xmm0
 subss xmm4,xmm6
 movaps xmm6,xmm0
 mulss xmm5,xmm4
 jmp .store
.low:
 mulss xmm5,xmm0
.store:
 addss xmm5,[r10+rax*8]
 movss [r10+rax*8],xmm5
 mulss xmm2,[rsi+16]
 inc eax
 cmp eax,ecx
 jb .next
 cmp r10d,music
 jne .end
 add r10d,4
 xorps xmm6,xmm6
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
; A pair of fractional-delay strings. Seed each loop with a short
; harmonic excitation, then damp the upper partials at every round trip.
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
 movss xmm10,[damp]
 movss xmm11,[dynamic]
 cmp r14d,1
 jne .nylon
 movss xmm10,[bassDamp]
 mulss xmm11,[bassPick]
.nylon:
 mov r10d,edi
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
 fld dword [rsp-8]
 fmul dword [seven]
 fsin
 fmul dword [steel]
 faddp
 ; A different, short burst of finger noise circulates with the string.
 imul r10d,1664525
 add r10d,1013904223
 mov [rsp-8],r10d
 fild dword [rsp-8]
 fmul dword [nail]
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
 mulss xmm1,xmm10
 movss [line+rdx*4],xmm1
 mov eax,r8d
 sub eax,edi
 cvtsi2ss xmm1,eax
 mulss xmm1,[release]
 minss xmm1,[unit]
 mulss xmm0,xmm1
 mulss xmm0,xmm11
 movaps xmm1,xmm0
 addss xmm1,[woodBus+rdi*4]
 movss [woodBus+rdi*4],xmm1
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

%include "bow.inc"
; Precompute one sine period for the wind and string oscillators.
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
 je .outside
 ; floor(t * 240000 / 31) at both ends of every note.
 movzx eax,byte [r13+3]
 add eax,r12d
 imul eax,240000
 xor edx,edx
 mov ecx,31
 div ecx
 mov [gate],eax
 imul eax,r12d,240000
 xor edx,edx
 div ecx
 mov r12d,eax
 sub [gate],eax
 ; A small deterministic offset for each player's timing.
 mov eax,r13d
 sub eax,score
 imul eax,719
 and eax,511
 add r12d,eax
 ; Relax the offbeats. The bass anticipates the guitar.
 test byte [r13],1
 jz .even
 add r12d,204
.even:
 cmp byte [r13+5],1
 jne .onset
 sub r12d,328
 jnc .onset
 xor r12d,r12d
.onset:
 movzx eax,byte [r13+4]
 cvtsi2ss xmm0,eax
 mulss xmm0,[velocityScale]
 movss [dynamic],xmm0
 movzx ebx,byte [r13+6]
 movzx r14d,byte [r13+5]
 mov edi,r12d
 movss xmm0,[release]
 cmp r14d,7
 jne .other
 ; Two fiddles and two lower strings. Each has a different finger
 ; position, bow contact point, vibrato phase and starting time.
 xor ebx,ebx
.desk:
 movzx edx,byte [r13+2]
 cmp ebx,2
 jb .play
 sub edx,12
.play:
 call bowed
 add r12d,377
 inc ebx
 cmp ebx,4
 jb .desk
 jmp .advance
.other:
 cmp r14d,8
 jne .short
 movss xmm0,[brassOut]
 jmp .set
.short:
 cmp r14d,4
 jb .sustain
 movss xmm0,[fastOut]
.sustain:
 cmp r14d,2
 jne .set
 movss xmm0,[slowOut]
.set:
 movss [tailGain],xmm0
 test r14d,r14d
 jz .guitar
 cmp r14d,1
 jne .percussion
 movzx edx,byte [r13+2]
 call pluck
 movss xmm0,[dynamic]
 mulss xmm0,[bassGain]
 movss [dynamic],xmm0
 jmp .tone
.percussion:
 cmp r14d,9
 jne .hat
 fx 0,wires
 jmp .tone
.hat:
 cmp r14d,6
 je .brush
 cmp r14d,4
 jb .wind
 fx 0,tip
 jmp .tone
.wind:
 cmp r14d,3
 jne .tone
 fx 0,breath
.tone:
 mov edi,r12d
 movzx edx,byte [r13+2]
 mov esi,[voices+r14*4]
 call note
 jmp .advance
.brush:
 fx 0,shaker
 jmp .advance
.guitar:
 fx 0,fret
 mov edi,r12d
 movzx edx,byte [r13+2]
 call pluck
 lea edi,[r12+293]
 movzx edx,byte [r13+2]
 mov ebx,1
 call pluck
.advance:
 add r13,7
 jmp .event
.outside:
 cmp byte [musicOnly],0
 jne .mix
 mov dword [gate],N
 movss xmm0,[outsideLevel]
 movss [dynamic],xmm0
 movss xmm0,[release]
 movss [tailGain],xmm0
 xor r12d,r12d
 sound 81000,bell,76,1
 sound 99650,bell,76,1
 sound 249100,bell,73,2
 sound 305000,bell,76,1
 sound 371000,bell,76,1
 mov r12d,1
.gust:
 fx 0,wind
 fx 12619,grass
 add r12d,187033
 cmp r12d,N-461000
 jb .gust
 mov r12d,N-450000
 fx 0,wind
 ; Interlocking cricket trains
 mov r12d,48000*21
 mov r15d,124526
.chorus:
 imul r15d,1664525
 add r15d,1013904223
 mov r14d,r15d
 and r14d,3
 mov r13d,r15d
 shr r13d,8
 and r13d,3
 add r13d,104
 sound 0,insect,r13d,r14d
 sound 3040,insect,r13d,r14d
 sound 5620,insect,r13d,r14d
 mov eax,r15d
 and eax,32767
 lea r12d,[r12+rax+10576]
 cmp r12d,48000*68
 jb .chorus
 mov r12d,48000*57
.flap:
 sound 0,wing,39,0
 fx 0,flutter
 add r12d,2356
 cmp r12d,48000*65
 jb .flap
 mov r12d,48000*65+9100
.calls:
 sound 0,bird,91,1
 sound 9960,bird,96,1
 sound 18600,bird,94,1
 sound 59380,bird,88,0
 sound 69800,bird,93,0
 add r12d,207970
 cmp r12d,48000*78
 jb .calls
.mix:
 call body
 xor eax,eax
.room:
 movss xmm0,[music+rax*8]
 movss xmm1,[music+rax*8+4]
 movss xmm7,[woodBus+rax*4]
 addss xmm0,xmm7
 mulss xmm7,[woodPan]
 addss xmm1,xmm7
 addss xmm0,[bowLeft+rax*4]
 addss xmm1,[bowRight+rax*4]
 movaps xmm7,xmm0
 addss xmm7,xmm1
%assign lane 0
%rep 4
%if lane=0
 %assign delay 3217
%elif lane=1
 %assign delay 4241
%elif lane=2
 %assign delay 5501
%else
 %assign delay 6917
%endif
 xorps xmm2,xmm2
 cmp eax,delay
 jb .skip%+lane
 movss xmm2,[echoes+(lane*N-delay)*4+rax*4]
.skip%+lane:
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
 movaps xmm3,xmm0
 mulps xmm3,xmm3
 movss xmm2,[unit]
 shufps xmm2,xmm2,0
 addps xmm3,xmm2
 sqrtps xmm3,xmm3
 divps xmm0,xmm3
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
