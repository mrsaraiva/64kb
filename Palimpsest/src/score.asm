; 32 bars at 120 BPM. The press, bell and train share the picture clock.
section .rodata
; Bass, three strings, and four notes picked across the chord.
bars:
 db 40,52,55,59, 76,71,67,71   ;  4
 db 40,52,55,59, 64,67,71,74
 db 36,48,55,60, 76,72,67,64
 db 43,50,55,59, 67,74,71,67
 db 38,50,54,57, 69,66,62,66
 db 40,52,55,59, 64,71,67,76
 db 36,48,55,60, 72,76,79,76   ; 16
 db 43,50,55,59, 74,71,67,71
 db 38,50,54,57, 69,74,78,74
 db 40,52,55,59, 76,71,79,78
 db 36,48,52,55, 76,72,67,72
 db 33,48,52,57, 69,72,76,81
 db 35,47,54,59, 78,74,71,66
 db 40,47,55,59, 67,71,76,79
 db 36,48,55,60, 79,76,72,67   ; 32
 db 38,50,54,57, 69,74,78,81
 db 35,47,53,59, 83,77,71,74
 db 35,47,54,63, 78,75,71,66
 db 28,40,47,53, 0,0,0,0      ; 40
 db 28,40,47,50, 0,0,0,0
 db 28,35,47,47, 0,0,0,0
 db 28,40,40,47, 0,0,0,0
 db 40,47,52,55, 76,0,0,0     ; 48
 db 36,48,52,55, 72,0,67,0
 db 43,50,55,59, 71,74,67,0
 db 38,50,54,57, 69,66,62,66
 db 40,52,55,59, 64,71,67,76   ; 56
 db 36,48,55,60, 79,76,72,0
 db 40,47,52,59, 71,64,0,0
 db 40,47,52,59, 0,0,0,0
align 4
; Attack in samples, duration, then frequency ratio / level / decay.
string:
 dd 24500,187200
 dd 1.,0.044,0.999990
 dd 1.0031,0.026,0.999989
 dd 1.997,0.013,0.999988
 dd 3.002,0.005,0.999984
 dd 4.001,0.003,0.999979
 dd 0
pluck:
 dd 144,117600
 dd 1.,0.076,0.999945
 dd 2.002,0.044,0.999921
 dd 3.011,0.026,0.999872
 dd 4.024,0.021,0.999824
 dd 5.033,0.012,0.999681
 dd 8.067,0.016,0.999285
 dd 0
bell:
 dd 215,264000
 dd 0.5,0.058,0.999989
 dd 1.,0.093,0.999978
 dd 1.002,0.041,0.999977
 dd 1.196,0.035,0.999970
 dd 2.005,0.031,0.999953
 dd 2.716,0.025,0.999911
 dd 4.2,0.021,0.999805
 dd 0
whistle:
 dd 9500,82400
 dd 0.5,0.061,0.999987
 dd 1.,0.088,0.999991
 dd 1.008,0.048,0.999991
 dd 1.196,0.055,0.999991
 dd 2.005,0.024,0.999991
 dd 2.716,0.012,0.999991
 dd 4.2,0.009,0.99999
 dd 0
thud:
 dd 39,29000
 dd 1.,0.211,0.99977
 dd 1.52,0.13,0.99979
 dd 2.163,0.077,0.99955
 dd 4.431,0.083,0.99969
 dd 7.798,0.059,0.99964
 dd 0
bass:
 dd 3400,104000
 dd 1.,0.094,0.999991
 dd 2.,0.036,0.99999
 dd 2.999,0.014,0.999987
 dd 0
frequency dd 0.0010701989
ratio dd 1.059463094
unit dd 1.
release dd 0.00005208333
fadeRate dd 0.00001041667
gain dd 1.67
feedback dd 0.71,0.68,0.62,0.57
wet dd 0.163
left dd 1.0,0.44,0.81,0.64
right dd 0.49,1.,0.82,0.94
; Samples, attack length, filter coefficient, level, fall per sample.
scrape dd 184000,20000,0.117,0.000000000056,0.999994
strike dd 19000,58,0.49,0.000000000115,0.99947
peel dd 30100,3400,0.16,0.000000000068,0.999819
piston dd 10330,211,0.188,0.000000000083,0.999686
storm dd 605000,248000,0.013,0.00000000081,0.999998
rain dd 549000,177000,0.47,0.000000000054,0.999998
section .bss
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
 inc eax
 cmp eax,r9d
 jb .osc
 add esi,12
 cmp dword [rsi],0
 jne .partial
.done:
 ret

; Explicitly band-limit the press and water, with separate noise per side.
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
synth:
 mov r12d,9000
 fx 0,scrape
 mov r12d,48000*39
 fx 0,storm
 fx 7200,rain
 mov r12d,48000*6
 sound 0,bell,76,1
 mov r12d,48000*12
 sound 0,bell,71,0
 mov r12d,48000*34
 sound 0,whistle,71,0
 sound 86000,whistle,76,1
 mov r12d,48000*49
 sound 0,bell,71,0
 mov r12d,48000*59
 sound 48000,bell,76,1
 mov r12d,192000
 mov r13d,bars
.bar:
 cmp r12d,40*48000
 jae .harmony
 sound 0,thud,35,2
 fx 0,strike
 fx 15600,peel
 cmp r12d,16*48000
 jb .harmony
 sound 48000,thud,42,3
 fx 48000,strike
 cmp r12d,28*48000
 jb .harmony
 xor r14d,r14d
.train:
 imul edi,r14d,12000
 add edi,r12d
 mov esi,piston
 call noise
 inc r14d
 cmp r14d,8
 jb .train
.harmony:
 movzx edx,byte [r13]
 sound 0,bass,edx,2
 mov r14d,1
.chord:
 movzx edx,byte [r13+r14]
 mov edi,r12d
 mov esi,string
 mov ebx,r14d
 dec ebx
 call note
 inc r14d
 cmp r14d,4
 jb .chord
 xor r14d,r14d
.theme:
 movzx edx,byte [r13+r14+4]
 mov esi,pluck
 imul edi,r14d,24000
 add edi,r12d
 mov ebx,r14d
 call note
 cmp r12d,20*48000
 jb .next
 cmp r12d,40*48000
 jae .next
 movzx edx,byte [r13+r14]
 add edx,12
 add edi,12000
 mov esi,pluck
 xor ebx,1
 call note
.next:
 inc r14d
 cmp r14d,4
 jb .theme
 add r13d,8
 add r12d,96000
 cmp r12d,48000*64
 jb .bar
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
