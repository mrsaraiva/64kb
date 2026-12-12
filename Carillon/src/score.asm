; One row per half second. Signed MIDI numbers alternate between the
; two sides of a lane. The answer enters 12,000 samples behind the lead.
section .rodata
; D minor, two-bar subjects and their answers
lead db 74,81,77,76,74,69,72,76
 db 74,77,81,84,86,81,77,76, 72,76,79,84,88,84,79,76
 db 70,74,77,81,82,77,74,72, 69,73,76,79,81,76,73,69
 db 74,81,86,89,88,86,81,77, 79,82,86,89,91,89,86,82
 db 81,77,76,74
answer db 65,62,69,65, 64,60,67,64, 62,58,65,62, 61,57,64,67
 db 65,69,74,72, 70,67,65,62, 65,64,62,57
bass db 48,55,46,53,45,52, 50,57,43,50,38,45
align 16
; frequency multipliers, amplitudes, per-sample retention
partials:
 dd 0.5008,0.036,0.999987
 dd 1.0,0.088,0.999978
 dd 1.002,0.030,0.999974
 dd 1.193,0.021,0.999968
 dd 1.502,0.017,0.999961
 dd 2.003,0.049,0.999949
 dd 2.728,0.020,0.999902
 dd 3.756,0.014,0.99964
 dd 5.440,0.011,0.9985
panL dd 0.83,1.14,0.52,1.65
panR dd 0.83,0.52,1.14,1.65
baseHz dd 0.0010701989 ; 2*pi*8.1757989/48000
twelfth dd 1.059463094
unity dd 1.0
slow dd 0.34
gain dd 1.90
feedback dd 0.79,0.77,0.74,0.71
wet dd 0.19
fadeRate dd 0.000020833333
roughness dd 0.000000000013
contact dd 0.000000000034
damping dd 0.996
lowpass dd 0.073
friction dd 0.000011574074
release dd 0.00008333333
align 16
section .bss
alignb 16
notes resd 96*4
echoes resd N*4
section .text
sequence:
 xor ecx,ecx
 mov r8d,1
 mov r9d,1
 mov r10d,1
.loop:
 mov eax,ecx
 shl eax,4
 lea rdi,[notes+rax]
 cmp ecx,8
 jb .next
 cmp ecx,80
 jae .end
 cmp ecx,24
 jb .sparse
 cmp ecx,72
 jae .sparse
 lea edx,[rcx-16]
 jmp .melody
.sparse:
 test cl,1
 jnz .next
 lea edx,[rcx-8]
 shr edx,1
 cmp ecx,72
 jb .melody
 add edx,24
.melody:
 movzx eax,byte [lead+rdx]
 imul eax,r8d
 neg r8d
 mov [rdi],eax
 cmp ecx,24
 jb .next
 test cl,1
 jnz .next
 lea edx,[rcx-24]
 shr edx,1
 movzx eax,byte [answer+rdx]
 imul eax,r9d
 neg r9d
 mov [rdi+4],eax
 cmp ecx,32
 jb .next
 test cl,3
 jnz .next
 lea edx,[rcx-32]
 shr edx,2
 movzx eax,byte [bass+rdx]
 imul eax,r10d
 neg r10d
 mov [rdi+8],eax
 jmp .next
.end:
 cmp ecx,88
 jne .next
 mov dword [rdi+12],38
.next:
 inc ecx
 cmp ecx,96
 jb .loop
 ret

; Damped complex rotations. Normalize only the final stereo mix.
synth:
 ; The bead accelerates along the brass groove. Filter the surface noise
 ; and excite the two rails with a train of increasingly frequent ticks.
 mov eax,38400
 mov ecx,1234567
 xorps xmm0,xmm0
 xorps xmm1,xmm1
 xorps xmm2,xmm2
 xorps xmm3,xmm3
 mov edi,38400
 mov esi,8200
.roll:
 imul ecx,1664525
 add ecx,1013904223
 cvtsi2ss xmm4,ecx
 mulss xmm4,[roughness]
 cmp eax,edi
 jne .between
 movss xmm3,[unity]
 imul esi,93
 shr esi,7
 add esi,470
 add edi,esi
.between:
 mulss xmm3,[damping]
 movaps xmm5,xmm4
 mulss xmm5,xmm3
 subss xmm4,xmm0
 mulss xmm4,[lowpass]
 addss xmm0,xmm4
 addss xmm5,xmm0
 addss xmm2,[friction]
 mulss xmm5,xmm2
 mov edx,144000
 sub edx,eax
 cvtsi2ss xmm1,edx
 mulss xmm1,[release]
 minss xmm1,[unity]
 mulss xmm5,xmm1
 movss [music+rax*8],xmm5
 mulss xmm5,[slow]
 movss [music+rax*8+4],xmm5
 inc eax
 cmp eax,144000
 jb .roll
 xor r8d,r8d
.note:
 mov eax,[notes+r8*4]
 test eax,eax
 jz .next
 jns .pitch
 neg eax
.pitch:
 movss xmm10,[baseHz]
.hz:
 mulss xmm10,[twelfth]
 dec eax
 jnz .hz
 mov r9d,r8d
 and r9d,3
 mov r10d,r8d
 shr r10d,2
 imul r10d,24000
 cmp r9d,1
 jne .ontime
 add r10d,12000
.ontime:
 ; A short hammer transient at the exact first sample of each note.
 mov eax,r10d
 mov ecx,124231
 movss xmm0,[contact]
.hit:
 imul ecx,1664525
 add ecx,1013904223
 cvtsi2ss xmm1,ecx
 mulss xmm1,xmm0
 movaps xmm2,xmm1
 mulss xmm1,[panL+r9*4]
 mulss xmm2,[panR+r9*4]
 addss xmm1,[music+rax*8]
 addss xmm2,[music+rax*8+4]
 movss [music+rax*8],xmm1
 movss [music+rax*8+4],xmm2
 mulss xmm0,[damping]
 inc eax
 lea edx,[r10+1600]
 cmp eax,edx
 jb .hit
 mov esi,partials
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
 movss xmm4,[rsi+8]
 cmp r9d,2
 jb .fast
 subss xmm4,[unity]
 mulss xmm4,[slow]
 addss xmm4,[unity]
.fast:
 mulss xmm2,xmm4
 mulss xmm3,xmm4
 xorps xmm0,xmm0
 movss xmm1,[rsi+4]
 movss xmm6,[panL+r9*4]
 movss xmm7,[panR+r9*4]
 mov eax,r10d
 lea edx,[rax+288000]
 mov ecx,N
 cmp edx,ecx
 cmova edx,ecx
.osc:
 movaps xmm4,xmm0
 mov ecx,edx
 sub ecx,eax
 cvtsi2ss xmm5,ecx
 mulss xmm5,[release]
 minss xmm5,[unity]
 mulss xmm4,xmm5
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
 cmp eax,edx
 jb .osc
 add esi,12
 cmp esi,partials+9*12
 jb .partial
.next:
 inc r8d
 cmp r8d,96*4
 jb .note
 xor eax,eax
 ; Stereo reflections, four different lengths in samples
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
 movss xmm2,[unity]
 shufps xmm2,xmm2,0
 addps xmm3,xmm2
 sqrtps xmm3,xmm3
 divps xmm0,xmm3
 mov edx,N
 sub edx,eax
 cvtsi2ss xmm3,edx
 mulss xmm3,[fadeRate]
 minss xmm3,[unity]
 shufps xmm3,xmm3,0
 mulps xmm0,xmm3
 movq [music+rax*8],xmm0
 inc eax
 cmp eax,N
 jb .room
 ret
