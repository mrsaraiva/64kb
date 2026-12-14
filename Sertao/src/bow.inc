; Two travelling-wave delay lines meet at the hair. The bridge end
; reflects with a two-tap loss and the finger end moves continuously.
section .rodata
contact dd 0.115,0.144,0.132,0.157
tuning dd 0.9981,1.0025,1.0016,0.9978
bowL dd 0.082,0.027,0.047,0.022
bowR dd 0.025,0.074,0.023,0.049
loss dd -0.987
finger dd -0.999
friction dd 3.1
stick dd 0.75
speed dd 0.208
vib dd 0.0074
slide dd 0.045
settle dd 0.99956
grow dd 0.000045
rise dd 0.000138
fall dd 0.000135
rosin dd 0.0000000000017
pressure dd 0.25
span dd 4.0
swelling dd 0.47
soft dd 0.53
section .bss
bridge resd 512
neck resd 512
bowLeft resd N
bowRight resd N
durationInv resd 1
slope resd 1
section .text
bowed:
 movss xmm8,[tau]
 divss xmm8,[frequency]
.pitch:
 divss xmm8,[ratio]
 dec edx
 jnz .pitch
 mulss xmm8,[tuning+rbx*4]
 movaps xmm0,xmm8
 mulss xmm0,[contact+rbx*4]
 cvtss2si r8d,xmm0
 cvtsi2ss xmm0,r8d
 subss xmm8,xmm0
 subss xmm8,[half]
 mov edi,bridge
 mov ecx,1024
 xor eax,eax
 rep stosd
 mov edi,r12d
 mov r9d,[gate]
 cvtsi2ss xmm1,r9d
 movss xmm0,[unit]
 divss xmm0,xmm1
 movss [durationInv],xmm0
 add r9d,edi
 mov eax,N
 cmp r9d,eax
 cmova r9d,eax
 imul r10d,edi,132721
 mov r11d,r10d
 and r11d,65535
 add r11d,451000
 mov edx,edi
 xorps xmm9,xmm9
 movss xmm10,[slide]
 test byte [r13+6],1
 jz .lower
 xorps xmm1,xmm1
 subss xmm1,xmm10
 movaps xmm10,xmm1
.lower:
 movss xmm11,[unit]
 movss xmm12,[dynamic]
 mulss xmm12,[speed]
 xorps xmm13,xmm13
 xorps xmm14,xmm14
.loop:
 mov eax,edi
 sub eax,r12d
 cvtsi2ss xmm0,eax
 ; A bell-shaped pressure curve through each stroke, 4u(1-u).
 movaps xmm6,xmm0
 mulss xmm6,[durationInv]
 movaps xmm7,xmm11
 subss xmm7,xmm6
 mulss xmm6,xmm7
 mulss xmm6,[span]
 movaps xmm7,xmm6
 mulss xmm7,[pressure]
 addss xmm7,[friction]
 movss [slope],xmm7
 mulss xmm6,[swelling]
 addss xmm6,[soft]
 movaps xmm1,xmm0
 mulss xmm1,[grow]
 minss xmm1,xmm11
 mulss xmm1,xmm1
 mulss xmm0,[rise]
 minss xmm0,xmm11
 mov eax,r9d
 sub eax,edi
 cvtsi2ss xmm2,eax
 mulss xmm2,[fall]
 minss xmm0,xmm2
 ; Smooth bow change, delayed vibrato and a small upward portamento.
 movaps xmm15,xmm0
 mulss xmm15,xmm6
 mulss xmm1,xmm6
 mov eax,r10d
 shr eax,20
 add r10d,r11d
 mulss xmm1,[sines+rax*4]
 mulss xmm1,[vib]
 addss xmm1,xmm10
 mulss xmm10,[settle]
 addss xmm1,xmm11
 mulss xmm1,xmm8
 cvttss2si ecx,xmm1
 cvtsi2ss xmm2,ecx
 subss xmm1,xmm2
 mov eax,edi
 sub eax,ecx
 and eax,511
 movss xmm3,[neck+rax*4]
 dec eax
 and eax,511
 movss xmm4,[neck+rax*4]
 subss xmm4,xmm3
 mulss xmm4,xmm1
 addss xmm3,xmm4
 mulss xmm3,[finger]
 mov eax,edi
 sub eax,r8d
 and eax,511
 movss xmm4,[bridge+rax*4]
 movaps xmm5,xmm4
 addss xmm4,xmm9
 movaps xmm9,xmm5
 mulss xmm4,[half]
 mulss xmm4,[loss]
 ; Difference between bow velocity and returning string velocity.
 imul edx,1664525
 add edx,1013904223
 cvtsi2ss xmm6,edx
 mulss xmm6,[rosin]
 movaps xmm0,xmm12
 addss xmm0,xmm6
 subss xmm0,xmm3
 subss xmm0,xmm4
 movaps xmm1,xmm0
 pslld xmm1,1
 psrld xmm1,1
 mulss xmm1,[slope]
 addss xmm1,[stick]
 mulss xmm1,xmm1
 mulss xmm1,xmm1
 maxss xmm1,xmm11
 divss xmm0,xmm1
 addss xmm3,xmm0
 addss xmm4,xmm0
 mov eax,edi
 and eax,511
 movss [bridge+rax*4],xmm3
 movss [neck+rax*4],xmm4
 ; Remove DC and roll off the very highest partials.
 subss xmm3,xmm13
 movaps xmm0,xmm3
 mulss xmm0,[dcRate]
 addss xmm13,xmm0
 subss xmm3,xmm14
 mulss xmm3,[toneRate]
 addss xmm14,xmm3
 mulss xmm15,xmm14
 movaps xmm0,xmm15
 mulss xmm0,[bowL+rbx*4]
 addss xmm0,[bowLeft+rdi*4]
 movss [bowLeft+rdi*4],xmm0
 mulss xmm15,[bowR+rbx*4]
 addss xmm15,[bowRight+rdi*4]
 movss [bowRight+rdi*4],xmm15
 inc edi
 cmp edi,r9d
 jb .loop
 ret
section .rodata
dcRate dd 0.011
toneRate dd 0.38
section .text

; Parallel body modes, four at a time. Each group holds coefficients
; for y = 2r cos(w) y1 - r^2 y2 + gain (1-r) (x - x2).
section .rodata
align 16
modes:
 ; 281, 462, 542, 732 Hz
 dd 1.996351126,1.991705736,1.990809993,1.980256308
 dd 0.997703715,0.995358830,0.995835306,0.989409965
 dd 0.000654817,0.000859615,0.001063105,0.003238558
 ; 1040, 1540, 2530, 3320 Hz
 dd 1.964707686,1.934967636,1.814624469,1.736938671
 dd 0.983127010,0.975116633,0.920540707,0.916752819
 dd 0.005761222,0.009139643,0.057583661,0.046780692

woodModes:
 ; Air cavity and top plate, then shorter upper resonances.
 ; 98, 188, 226, 342 Hz
 dd 1.998410713,1.997345330,1.996662210,1.992413646
 dd 0.998575663,0.997951340,0.997537759,0.994419666
 dd 0.000227975,0.000297208,0.000369564,0.000698518
 ; 485, 702, 1098, 1940 Hz
 dd 1.989645037,1.981420686,1.951132134,1.875372356
 dd 0.993671475,0.989841771,0.971663651,0.938486928
 dd 0.000982478,0.002036832,0.004709097,0.010935628
dryBow dd 0.65
section .text
body:
 mov esi,bowLeft
 mov edi,modes
 movss xmm10,[dryBow]
 call resonate
 mov esi,bowRight
 call resonate
 mov esi,woodBus
 mov edi,woodModes
 xorps xmm10,xmm10
resonate:
 xor eax,eax
 xorps xmm4,xmm4
 xorps xmm5,xmm5
 xorps xmm6,xmm6
 xorps xmm7,xmm7
 xorps xmm8,xmm8
 xorps xmm9,xmm9
.next:
 movss xmm0,[rsi+rax*4]
 movaps xmm1,xmm0
 subss xmm1,xmm9
 movaps xmm9,xmm8
 movaps xmm8,xmm0
 shufps xmm1,xmm1,0
%macro bank 3
 movaps xmm2,%1
 mulps xmm2,[rdi+%3]
 mulps %2,[rdi+%3+16]
 subps xmm2,%2
 movaps xmm3,xmm1
 mulps xmm3,[rdi+%3+32]
 addps xmm2,xmm3
 movaps %2,%1
 movaps %1,xmm2
%endmacro
 bank xmm4,xmm5,0
 bank xmm6,xmm7,48
 addps xmm2,xmm4
 movhlps xmm3,xmm2
 addps xmm2,xmm3
 movaps xmm3,xmm2
 shufps xmm3,xmm3,1
 addss xmm2,xmm3
 mulss xmm0,xmm10
 addss xmm0,xmm2
 movss [rsi+rax*4],xmm0
 inc eax
 cmp eax,N
 jb .next
 ret
