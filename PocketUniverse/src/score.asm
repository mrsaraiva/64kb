; Refraction. Phase increments for MIDI 1 through 108 at 48 kHz.
section .rodata
align 16
increments:
 dd 0,775059,821146,869974,921705,976513,1034579,1096099,1161276,1230329,1303488,1380998,1463116,1550118,1642292,1739948,1843411,1953026,2069159,2192197,2322552,2460658,2606977,2761996,2926232,3100235,3284585,3479896,3686822,3906052,4138318,4384395,4645104,4921317,5213953,5523991,5852465,6200470,6569170,6959793,7373644,7812103,8276635,8768789,9290209,9842633,10427907,11047982,11704930,12400941,13138339,13919586,14747287,15624207,16553270,17537579,18580418,19685267,20855814,22095965,23409859,24801882,26276679,27839171,29494575,31248413,33106541,35075158,37160835,39370534,41711627,44191930,46819719,49603764,52553357,55678342,58989149,62496826,66213081,70150316,74321671,78741067,83423255,88383859,93639437,99207528,105106715,111356685,117978298,124993653,132426162,140300631,148643341,157482134,166846509,176767719,187278874,198415056,210213429,222713370,235956596,249987305,264852324,280601263,297286682,314964268,333693018,353535438,374557749
%include "song.inc"
; Bell, triangle, rounded pluck, harmony, pulse, high response and water.
left dd 0.112,0.119,0.066,0.051,0.048,0.046,0.027
right dd 0.101,0.119,0.099,0.067,0.032,0.067,0.032
decay dd 0.999934,0.999943,0.99989,0.99997,0.999875,0.999893,0.999922
modulation dd 0.49,0.,0.32,0.25,0.23,0.52,0.15
rise dd 0.003,0.002,0.004,0.00018,0.004,0.002,0.0004
tau dd 6.2831853
release dd 0.00055
one dd 1.
pulse dd 0.55
tri dd 0.06666667
glide dd 1.000023
wet dd 0.21
gain dd 2.05
section .bss
waves resd 4096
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
 mov r13d,song
.event:
 movzx r12d,word [r13]
 cmp r12d,65535
 je .mix
 imul r12d,6000
 movzx ebx,byte [r13+2]
 cmp ebx,6
 jne .play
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
 ; A second, delayed image on the opposite side of the stereo field.
 mov r14d,2
.pass:
 mov r8d,r12d
 mov ecx,edi
.osc:
 add esi,edx
 mov eax,esi
 shr eax,20
 movss xmm0,[waves+rax*4]
 cmp ebx,1
 je .bass
 cmp ebx,4
 je .square
 ; A bright upper partial fades faster than the fundamental.
 lea eax,[rsi+rsi*2]
 shr eax,20
 movss xmm1,[waves+rax*4]
 mulss xmm1,[modulation+rbx*4]
 mulss xmm1,xmm5
 addss xmm0,xmm1
 cmp ebx,6
 jne .amp
 cvtsi2ss xmm1,edx
 mulss xmm1,[glide]
 cvtss2si edx,xmm1
 jmp .amp
.bass:
 shr eax,7
 cmp eax,16
 jb .ramp
 xor eax,31
.ramp:
 lea eax,[rax*2-15]
 cvtsi2ss xmm0,eax
 mulss xmm0,[tri]
 jmp .amp
.square:
 shr eax,11
 lea eax,[rax*2-1]
 cvtsi2ss xmm0,eax
 mulss xmm0,[pulse]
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
 jb .within
 xor r8d,r8d
.within:
 dec ecx
 jnz .osc
 dec r14d
 jz .next
 add r12d,9000
 cmp r12d,N
 jb .echo
 sub r12d,N
.echo:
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
