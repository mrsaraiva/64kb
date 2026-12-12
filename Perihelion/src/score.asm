; 120 BPM, 16 bars. Each row holds bass, four pad tones and a lead.
section .rodata
%define D 146.832
%define A 220.000
%define Bf 233.082
%define C 130.813
%define E 164.814
%define G 195.998
%define Fa 174.614
chords:
 dd D,D,Fa,A,261.626,440.0
 dd D,D,Fa,A,329.628,392.0
 dd Bf,Fa,A,293.665,349.228,349.228
 dd Bf,D,Fa,A,261.626,293.665
 dd Fa,Fa,A,261.626,392.0,523.251
 dd C,E,G,261.626,293.665,392.0
 dd D,Fa,A,293.665,329.628,440.0
 dd Bf,Fa,A,261.626,293.665,587.33
 dd G,G,Bf,293.665,440.0,698.456
 dd Bf,Fa,Bf,293.665,349.228,587.33
 dd D,D,Fa,A,329.628,659.255
 dd C,E,G,261.626,293.665,523.251
 dd Bf,D,Fa,A,293.665,440.0
 dd C,E,G,261.626,329.628,392.0
 dd D,D,Fa,A,329.628,293.665
 dd D,D,Fa,A,261.626,0.0
pattern db 1,3,2,4,3,2,1,4,1,3,2,4,2,3,4,3
align 64
indices dd 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15
interleave dd 0,16,1,17,2,18,3,19,4,20,5,21,6,22,7,23
section .bss
mix resq N
section .text
; Schedule a voice at r8 samples into the track, duration in samples.
%macro note 5
 mov edi,r8d
 mov ecx,%1
 F zmm13,%2
 F zmm14,%3
 F zmm15,%4
 mov eax,%5
 call voice
%endmacro
synth:
 vpxord zmm31,zmm31,zmm31
 F zmm30,1.0
 vmovaps zmm22,[indices]
 vcvtdq2ps zmm22,zmm22
 vmovaps zmm23,[interleave]
 xor r10d,r10d
 mov r11d,chords
 xor r8d,r8d
.bar:
 vbroadcastss zmm12,[r11]
 mul zmm12,zmm12,0.25
 note 96000,0.23,0.23,1.0,0
 mov r9d,4
.pad:
 vbroadcastss zmm12,[r11+r9*4]
 note 144000,0.056,0.023,0.9981,0
 note 144000,0.023,0.056,1.002,0
 dec r9d
 jnz .pad
 vbroadcastss zmm12,[r11+20]
 note 150000,0.137,0.118,1.0,1
 xor r9d,r9d
.beat:
 cmp r10d,2
 jb .next
 cmp r10d,14
 jae .next
 test r9d,1
 jz .pluck
 cmp r10d,6
 jb .next
 cmp r10d,12
 jae .next
.pluck:
 movzx edx,byte [pattern+r9]
 vbroadcastss zmm12,[r11+rdx*4]
 note 28800,0.056,0.083,2.0,1
 test r9d,3
 jnz .hat
 cmp r10d,6
 jb .next
 F zmm12,48.0
 note 19200,0.49,0.49,1.0,2
.hat:
 cmp r10d,6
 jb .next
 cmp r10d,12
 jae .next
 test r9d,1
 jnz .next
 mov edx,r9d
 and edx,7
 cmp edx,4
 jne .short
 note 9600,0.14,0.13,1.0,3
 jmp .next
.short:
 note 3600,0.052,0.061,1.0,3
.next:
 add r8d,6000
 inc r9d
 cmp r9d,16
 jne .beat
 add r11d,24
 inc r10d
 cmp r10d,16
 jne .bar
 ; ping pong echo, soft limiter and fade
 xor edi,edi
.echo:
 vmovups zmm0,[mix+rdi*8]
 cmp edi,18000
 jb .dry
 vpermilps zmm1,[mix+rdi*8-144000],0xb1
 mul zmm1,zmm1,0.41
 addf zmm0,zmm0,zmm1
 vmovups [mix+rdi*8],zmm0
.dry:
 mul zmm0,zmm0,1.42
 mul zmm1,zmm0,zmm0
 addf zmm1,zmm1,zmm30
 vrsqrt14ps zmm1,zmm1
 mul zmm0,zmm0,zmm1
 mov edx,N
 sub edx,edi
 vpbroadcastd zmm2,edx
 vcvtdq2ps zmm2,zmm2
 mul zmm2,zmm2,0.000011
 sat zmm2
 mul zmm0,zmm0,zmm2
 vmovups [music+rdi*8],zmm0
 add edi,8
 cmp edi,N
 jb .echo
 vzeroupper
 ret

voice:
 mul zmm16,zmm12,zmm15
 mul zmm16,zmm16,0.000020833333
 vpbroadcastd zmm17,ecx
 vcvtdq2ps zmm17,zmm17
 vrcp14ps zmm17,zmm17
 xor edx,edx
.group:
 vpbroadcastd zmm0,edx
 vcvtdq2ps zmm0,zmm0
 addf zmm0,zmm0,zmm22
 mul zmm1,zmm0,zmm17
 subf zmm2,zmm30,zmm1
 mul zmm3,zmm0,zmm16
 cmp eax,1
 je .bell
 cmp eax,2
 je .kick
 cmp eax,3
 je .noise
 mul zmm4,zmm1,0.5
 wave zmm4,zmm4
 mul zmm5,zmm3,2.0
 wave zmm5,zmm5
 mul zmm5,zmm5,0.29
 wave zmm6,zmm3
 addf zmm6,zmm6,zmm5
 mul zmm6,zmm6,zmm4
 jmp .mix
.bell:
 mul zmm4,zmm1,88.0
 sat zmm4
 mul zmm2,zmm2,zmm2
 mul zmm2,zmm2,zmm2
 mul zmm5,zmm3,2.006
 wave zmm5,zmm5
 mul zmm5,zmm5,0.12
 vfmadd231ps zmm3,zmm5,zmm2
 wave zmm6,zmm3
 mul zmm6,zmm6,zmm2
 mul zmm6,zmm6,zmm4
 jmp .mix
.kick:
 glow zmm4,zmm1,26.0
 mul zmm5,zmm4,2.8
 vfmadd231ps zmm3,zmm5,zmm3
 wave zmm6,zmm3
 mul zmm2,zmm2,zmm2
 mul zmm6,zmm6,zmm2
 jmp .mix
.noise:
 mov esi,edi
 and esi,0x1ffff
 vmovups zmm6,[noise+rsi*4]
 vsubps zmm6,zmm6,[noise+rsi*4+4]
 mul zmm2,zmm2,zmm2
 mul zmm2,zmm2,zmm2
 mul zmm6,zmm6,zmm2
.mix:
 mul zmm7,zmm6,zmm13
 mul zmm8,zmm6,zmm14
 vmovaps zmm9,zmm23
 vpermi2ps zmm9,zmm7,zmm8
 vaddps zmm9,zmm9,[mix+rdi*8]
 vmovups [mix+rdi*8],zmm9
 vshuff32x4 zmm7,zmm7,zmm7,0x4e
 vshuff32x4 zmm8,zmm8,zmm8,0x4e
 vmovaps zmm9,zmm23
 vpermi2ps zmm9,zmm7,zmm8
 vaddps zmm9,zmm9,[mix+rdi*8+64]
 vmovups [mix+rdi*8+64],zmm9
 add edi,16
 add edx,16
 cmp edi,N
 jae .done
 cmp edx,ecx
 jb .group
.done:
 ret
