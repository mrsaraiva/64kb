; Damped coupled oscillators for the upright piano. Four partials per note,
; slightly mistuned unison strings, and a separate noise source for the wind.
%define AUDIO_SR 48000
%define AUDIO_CH 2
%define AUDIO_FLOATS 6144000
section .rodata
align 16
ratios: dd 1.0, 1.0023, 2.001, 3.009
hammer: dd 0.00110, 0.00065, 0.00078, 0.00035
decay: dd 0.99994, 0.99991, 0.99984, 0.99965
stereo: dd -0.004, 0.004, 0.0, 0.0
unity: dd 1.32, 0.68, 0.0, 0.0
edge: dd 0.00390625
one: dd 1.0
wind: dd 0.000000000072
filter: dd 0.27
; Slide whistle: accelerate upwards then descend under gravity.
slope: dd 0.0000037
gravity: dd 0.000000000084
sustain: dd 0.999995
keys: incbin "rag.bin"
score_end:
section .text
synth_night_shift_audio:
    mov r8,rdi
    xor eax,eax
    mov ecx,AUDIO_FLOATS/2
    rep stosq
    lea r9,[keys+400]
    lea r10,[keys]
    lea r11,[score_end]
    mov edx,31
.next:
    movzx eax,byte [r9+7]
    test eax,eax
    jz .play
    test esi,esi
    jz .skip
.play:
    movzx edi,word [r9]
    imul edi,48
    lea rdi,[r8+rdi*8]
    movzx ecx,word [r9+2]
    imul ecx,48
    movzx eax,byte [r9+4]
    movss xmm0,[r10+rax*4]
    shufps xmm0,xmm0,0
    mulps xmm0,[ratios]
    movzx eax,byte [r9+5]
    cvtsi2ss xmm1,eax
    shufps xmm1,xmm1,0
    mulps xmm1,[hammer]
    xorps xmm2,xmm2
    movzx eax,byte [r9+6]
    cvtsi2ss xmm3,eax
    shufps xmm3,xmm3,0
    mulps xmm3,[stereo]
    addps xmm3,[unity]
    xorps xmm7,xmm7
    xorps xmm8,xmm8
    xorps xmm9,xmm9
    movss xmm10,[slope]
.sample:
    cmp byte [r9+7],3
    jne .piano
    addss xmm0,xmm10
    subss xmm10,[gravity]
    movaps xmm4,xmm1
    mulss xmm4,xmm0
    addss xmm2,xmm4
    movaps xmm4,xmm2
    mulss xmm4,xmm0
    subss xmm1,xmm4
    mulss xmm1,[sustain]
    mulss xmm2,[sustain]
    movaps xmm4,xmm2
    jmp .window
.piano:
    movaps xmm4,xmm1
    mulps xmm4,xmm0
    addps xmm2,xmm4
    movaps xmm4,xmm2
    mulps xmm4,xmm0
    subps xmm1,xmm4
    mulps xmm1,[decay]
    mulps xmm2,[decay]
    movhlps xmm4,xmm2
    addps xmm4,xmm2
    movaps xmm5,xmm4
    shufps xmm5,xmm5,1
    addss xmm4,xmm5
    cmp byte [r9+7],2
    jne .window
    imul edx,1664525
    add edx,1013904223
    cvtsi2ss xmm4,edx
    mulss xmm4,[wind]
    subss xmm4,xmm8
    mulss xmm4,[filter]
    addss xmm8,xmm4
    movss xmm4,xmm8
    mulss xmm4,xmm9
    addss xmm9,[edge]
    minss xmm9,[one]
    mulss xmm9,[rel decay+2*4]
    ; low pass breath fades over the whole event
    cvtsi2ss xmm5,ecx
    mulss xmm5,[rel windscale]
    mulss xmm4,xmm5
.window:
    addss xmm7,[edge]
    minss xmm7,[one]
    cvtsi2ss xmm5,ecx
    mulss xmm5,[edge]
    minss xmm5,xmm7
    mulss xmm4,xmm5
    shufps xmm4,xmm4,0
    mulps xmm4,xmm3
    movq xmm6,[rdi]
    addps xmm4,xmm6
    movq [rdi],xmm4
    add rdi,8
    dec ecx
    jnz .sample
.skip:
    add r9,8
    cmp r9,r11
    jb .next
    ret
section .rodata
windscale: dd 0.0000425
