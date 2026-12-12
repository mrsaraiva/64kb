; SERTÃO. Time in eighths, eight pulses every three seconds.
section .rodata
phrase:
 db 0,38, 1,57, 2,66, 3,69, 5,71, 6,69
 db 8,43, 9,59, 10,66, 11,62, 14,64
 db 16,38, 17,57, 18,66, 19,69, 20,73, 21,74, 23,69
 db 24,45, 25,61, 26,67, 28,64, 31,61
 db 32,38, 33,50, 34,57, 35,66, 36,62, 255
nocturne:
 db 0,47, 2,54, 3,66, 6,74, 8,42, 10,61, 11,69
 db 16,43, 18,59, 19,66, 22,71, 24,38, 26,57, 27,62, 28,69
 db 32,40, 33,55, 34,59, 36,66, 40,45, 42,64, 45,61
 db 48,38, 49,57, 51,66, 53,74, 255
dawn:
 db 0,38, 1,57, 2,66, 3,69, 5,71, 6,69, 8,43, 9,59, 10,66, 11,62
 db 12,64, 14,69, 16,45, 17,55, 18,61, 19,67, 20,64, 22,61
 db 24,38, 25,57, 26,62, 27,66, 28,69, 30,74, 255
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
 dd 1.,0.047,0.99981
 dd 1.019,0.026,0.99979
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
fadeRate dd 0.00001041667
gain dd 3.19
feedback dd 0.71,0.68,0.62,0.57
wet dd 0.163
left dd 1.0,0.44,0.81,0.64
right dd 0.49,1.,0.82,0.94
; Samples, attack length, filter coefficient, level, fall per sample.
wind dd 449999,143000,0.009,0.000000000137,0.999995
grass dd 191240,71530,0.135,0.000000000020,0.99999
flutter dd 2070,745,0.18,0.00000000035,0.99972
detune dd 1.0018,0.9982
sweep dd 0.999974
tau dd 6.283185
half dd 0.5
mainvol dd 0.056
second dd 0.027
third dd 0.013
five dd 5.
damp dd 0.494
section .bss
line resd 1024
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
 mov eax,edi
.osc:
 mov edx,eax
 sub edx,edi
 cvtsi2ss xmm4,edx
 mulss xmm4,xmm9
 mov edx,r9d
 sub edx,eax
 cvtsi2ss xmm5,edx
 mulss xmm5,[release]
 minss xmm4,xmm5
 minss xmm4,[unit]
 mulss xmm4,xmm0
 movaps xmm5,xmm4
 mulss xmm4,xmm6
 mulss xmm5,xmm7
 addss xmm4,[music+rax*8]
 addss xmm5,[music+rax*8+4]
 movss [music+rax*8],xmm4
 movss [music+rax*8+4],xmm5
 movaps xmm4,xmm0
 movaps xmm5,xmm1
 mulss xmm0,xmm2
 mulss xmm1,xmm2
 mulss xmm4,xmm3
 mulss xmm5,xmm3
 addss xmm0,xmm5
 subss xmm1,xmm4
 cmp r11d,bird
 jne .same
 ; Sweep the frequency during the call.
 mulss xmm3,[sweep]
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
 ret

; Explicitly band-limit the wind and wings, with separate noise per side.
noise:
 mov eax,edi
 add eax,[rsi]
 mov ecx,eax
 mov edx,edi
 lea r10d,[music]
 xorps xmm0,xmm0
 xorps xmm1,xmm1
 movss xmm2,[rsi+12]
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
 mulss xmm5,[release]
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
 mov r8d,edi
 add r8d,160000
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

playLine:
 movzx eax,byte [r13]
 cmp eax,255
 je .done
 imul eax,18000
 lea r14d,[r12+rax]
 mov edi,r14d
 movzx edx,byte [r13+1]
 xor ebx,ebx
 call pluck
 lea edi,[r14+356]
 movzx edx,byte [r13+1]
 mov ebx,1
 call pluck
 add r13,2
 jmp playLine
.done:
 ret

synth:
 mov r12d,48000*9
 mov r13d,phrase
 call playLine
 mov r12d,48000*32
 mov r13d,nocturne
 call playLine
 mov r12d,48000*66
 mov r13d,dawn
 call playLine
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
 xor eax,eax
.room:
 movss xmm0,[music+rax*8]
 movss xmm1,[music+rax*8+4]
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
