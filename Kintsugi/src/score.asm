; Pure NASM x86-64 procedural audio synthesizer for Kintsugi (48 kHz stereo float32)
; Hirajoshi plucked Koto (Karplus-Strong), Orin bronze bells, drone, stoneware shatter & gold foley

%define KINTSUGI_AUDIO_RATE 48000
%define KINTSUGI_SECS 72
%define KINTSUGI_AUDIO_SAMPLES 3456000

; KotoVoice struct offsets (4144 bytes total)
%define KV_BUF     0      ; float[1024] (4096 bytes)
%define KV_IDX     4096   ; int32
%define KV_LEN     4100   ; int32
%define KV_FRAC    4104   ; float
%define KV_PREV    4108   ; float
%define KV_DAMP    4112   ; float
%define KV_DECAY   4116   ; float
%define KV_PAN     4120   ; float
%define KV_AMP     4124   ; float
%define KV_BP1     4128   ; float
%define KV_BP2     4132   ; float
%define KV_ACTIVE  4136   ; int32
%define KV_SIZE    4144

%define N_D2  73.416
%define N_A2  110.000
%define N_D3  146.832
%define N_E3  164.814
%define N_F3  174.614
%define N_A3  220.000
%define N_Bb3 233.082
%define N_D4  293.665
%define N_E4  329.628
%define N_F4  349.228
%define N_A4  440.000
%define N_Bb4 466.164
%define N_D5  587.330

section .rodata
align 16
g_notes:
    ; Act I
    dd  1.40, N_D3,  0.34, -0.15, 0.30
    dd  3.10, N_A3,  0.28,  0.22, 0.32
    dd  4.80, N_F4,  0.26, -0.25, 0.36
    dd  6.30, N_E4,  0.22,  0.12, 0.34
    dd  7.90, N_D4,  0.25, -0.08, 0.32
    dd 10.20, N_A3,  0.24,  0.28, 0.30
    dd 11.40, N_Bb3, 0.25, -0.18, 0.34
    dd 12.60, N_A3,  0.26,  0.10, 0.36
    dd 14.10, N_E4,  0.24, -0.22, 0.42
    dd 15.10, N_F4,  0.26,  0.20, 0.45
    ; Act II
    dd 17.80, N_D5,  0.20,  0.35, 0.48
    dd 19.40, N_Bb4, 0.22, -0.35, 0.44
    dd 21.20, N_A4,  0.21,  0.25, 0.40
    dd 23.30, N_F4,  0.20, -0.28, 0.36
    dd 25.50, N_E4,  0.19,  0.18, 0.34
    dd 27.60, N_D4,  0.22, -0.15, 0.32
    dd 29.80, N_Bb3, 0.23,  0.30, 0.35
    dd 31.90, N_A3,  0.22, -0.24, 0.34
    dd 34.20, N_F4,  0.21,  0.22, 0.38
    ; Act III
    dd 36.40, N_D3,  0.30, -0.20, 0.35
    dd 37.80, N_E3,  0.25,  0.18, 0.36
    dd 39.00, N_F3,  0.26, -0.14, 0.38
    dd 40.20, N_A3,  0.28,  0.22, 0.40
    dd 41.50, N_Bb3, 0.26, -0.26, 0.40
    dd 42.80, N_D4,  0.29,  0.15, 0.42
    dd 44.00, N_F4,  0.27, -0.20, 0.42
    dd 45.20, N_A4,  0.28,  0.28, 0.44
    dd 46.40, N_D5,  0.24, -0.30, 0.48
    dd 47.80, N_Bb4, 0.25,  0.24, 0.44
    dd 49.10, N_A4,  0.26, -0.18, 0.42
    dd 50.40, N_F4,  0.27,  0.14, 0.40
    dd 51.70, N_E4,  0.25, -0.12, 0.38
    dd 53.00, N_D4,  0.28,  0.10, 0.36
    dd 54.40, N_A3,  0.30, -0.08, 0.35
    ; Act IV
    dd 57.60, N_A4,  0.24,  0.22, 0.38
    dd 59.40, N_F4,  0.24, -0.20, 0.36
    dd 61.10, N_E4,  0.23,  0.14, 0.34
    dd 62.80, N_D4,  0.28, -0.10, 0.32
    dd 64.90, N_A3,  0.22,  0.12, 0.30
    dd 66.80, N_D3,  0.24,  0.00, 0.28
%define NUM_NOTES 40

g_bells:
    dd 146.832,  0.80, 0.22,  0.05, 11.0
    dd  73.416, 16.05, 0.28, -0.08, 14.0
    dd 220.000, 24.50, 0.14,  0.18, 11.0
    dd 110.000, 36.20, 0.24, -0.12, 13.0
    dd 146.832, 55.60, 0.32,  0.00, 15.0
    dd 220.000, 56.10, 0.15,  0.14, 12.0
%define NUM_BELLS 6

sealScale: dd N_D4, N_E4, N_F4, N_A4, N_Bb4, N_D5

; Audio scalar constants
ca_fs:        dd 48000.0
ca_inv32768:  dd 0.000030517578125
ca_700:       dd 700.0
ca_09965:     dd 0.9965
ca_00020:     dd 0.0020
ca_045:       dd 0.45
ca_055:       dd 0.55
ca_065:       dd 0.65
ca_035:       dd 0.35
ca_094:       dd 0.94
ca_006:       dd 0.06
ca_0985:      dd 0.985
ca_0015:      dd 0.015
ca_085:       dd 0.85
ca_1e_6:      dd 1.0e-6
ca_0707:      dd 0.707
ca_052:       dd 0.52
ca_024:       dd 0.24
ca_011:       dd 0.11
ca_neg42:     dd -42.0
ca_neg032:    dd -0.32
ca_neg065:    dd -0.65
ca_neg130:    dd -1.30
ca_2756:      dd 2.756
ca_5404:      dd 5.404
ca_64:        dd 64.0
ca_52:        dd 52.0
ca_neg04:     dd -0.4
ca_neg018:    dd -0.18
ca_018:       dd 0.18
ca_00005:     dd 0.0005
ca_0055:      dd 0.055
ca_0025:      dd 0.025
ca_0014:      dd 0.014
ca_096:       dd 0.96
ca_004:       dd 0.04
ca_0012:      dd 0.012
ca_0010:      dd 0.010
ca_13_2:      dd 13.2
ca_15_95:     dd 15.95
ca_13_85:     dd 13.85
ca_14_92:     dd 14.92
ca_15_65:     dd 15.65
ca_003:       dd 0.03
ca_neg180:    dd -180.0
ca_neg160:    dd -160.0
ca_neg140:    dd -140.0
ca_3400:      dd 3400.0
ca_4250:      dd 4250.0
ca_2950:      dd 2950.0
ca_014:       dd 0.14
ca_16_0:      dd 16.0
ca_24_5:      dd 24.5
ca_neg48:     dd -48.0
ca_1420:      dd 1420.0
ca_2890:      dd 2890.0
ca_4620:      dd 4620.0
ca_08:        dd 0.8
ca_06:        dd 0.6
ca_13:        dd 1.3
ca_034:       dd 0.34
ca_104:       dd 1.04
ca_16_06:     dd 16.06
ca_008:       dd 0.08
ca_1550:      dd 1550.0
ca_4200:      dd 4200.0
ca_075:       dd 0.75
ca_neg55:     dd -55.0
ca_173:       dd 1.73
ca_0085:      dd 0.085
ca_07:        dd 0.7
ca_neg5:      dd -5.0
ca_091:       dd 0.91
ca_009:       dd 0.09
ca_092:       dd 0.92
ca_35_8:      dd 35.8
ca_56_2:      dd 56.2
ca_20_0:      dd 20.0
ca_0032:      dd 0.032
ca_587_33:    dd 587.33
ca_880:       dd 880.0
ca_1174_66:   dd 1174.66
ca_2_1:       dd 2.1
ca_015:       dd 0.15
ca_02:        dd 0.2
ca_43_5:      dd 43.5
ca_092f:      dd 0.92
ca_1_2:       dd 1.2
ca_neg4_5:    dd -4.5
ca_04:        dd 0.4
ca_058:       dd 0.58
ca_095:       dd 0.95
ca_68_5:      dd 68.5
ca_2_5:       dd 2.5
ca_09995:     dd 0.9995
ca_71_7:      dd 71.7
ca_71_95:     dd 71.95
ca_025:       dd 0.25
ca_neg1:      dd -1.0
ca_03:        dd 0.3
ca_1_1:       dd 1.1
ca_2_3:       dd 2.3
ca_1_0:       dd 1.0

section .bss
alignb 16
a_rng:      resd 1
k_voices:   resb (KV_SIZE * 8)
rev0:       resd 1621
rev1:       resd 2089
rev2:       resd 2713
rev3:       resd 3347
clinkT:     resd 18
clinkF:     resd 18
clinkPan:   resd 18
sealT:      resd 12
sealF:      resd 12
sealPan:    resd 12

section .text

; float arand_signed() -> xmm0 (preserves GPRs except eax)
arand_signed:
    mov eax, [rel a_rng]
    mov ecx, eax
    shl ecx, 13
    xor eax, ecx
    mov ecx, eax
    shr ecx, 17
    xor eax, ecx
    mov ecx, eax
    shl ecx, 5
    xor eax, ecx
    mov [rel a_rng], eax
    and eax, 0xFFFF
    cvtsi2ss xmm0, eax
    mulss xmm0, [rel ca_inv32768]
    subss xmm0, [rel c_one]
    ret

; void koto_trigger(rdi=KotoVoice*, xmm0=freq, xmm1=amp, xmm2=pan, xmm3=bright)
koto_trigger:
    push rbx
    push r12
    push r13
    sub rsp, 32
    movss [rsp], xmm0      ; freq
    movss [rsp+4], xmm1    ; amp
    movss [rsp+8], xmm2    ; pan
    movss [rsp+12], xmm3   ; bright

    movss xmm4, [rel ca_fs]
    divss xmm4, xmm0
    subss xmm4, [rel c_half] ; exact
    cvttss2si ebx, xmm4      ; len
    cmp ebx, 16
    jge .len_ge
    mov ebx, 16
.len_ge:
    cmp ebx, 1000
    jle .len_le
    mov ebx, 1000
.len_le:
    mov [rdi+KV_LEN], ebx
    cvtsi2ss xmm5, ebx
    subss xmm4, xmm5
    movss [rdi+KV_FRAC], xmm4
    mov dword [rdi+KV_IDX], 0
    mov dword [rdi+KV_PREV], 0
    movss [rdi+KV_DAMP], xmm3

    ; decay = 0.9965 + 0.0020 * (1 - min(freq/700, 1))
    movss xmm4, [rsp]
    divss xmm4, [rel ca_700]
    minss xmm4, [rel c_one]
    movss xmm5, [rel c_one]
    subss xmm5, xmm4
    mulss xmm5, [rel ca_00020]
    addss xmm5, [rel ca_09965]
    movss [rdi+KV_DECAY], xmm5

    movss [rdi+KV_PAN], xmm2
    movss [rdi+KV_AMP], xmm1
    mov dword [rdi+KV_BP1], 0
    mov dword [rdi+KV_BP2], 0
    mov dword [rdi+KV_ACTIVE], 1

    ; Pluck burst loop
    mov r12, rdi             ; v
    xor r13d, r13d           ; i
    xorps xmm6, xmm6         ; mean = 0
    xorps xmm7, xmm7         ; lp = 0
.fill_loop:
    cmp r13d, ebx
    jge .fill_done
    movss [rsp+16], xmm6
    movss [rsp+20], xmm7
    call arand_signed        ; xmm0 = w
    movss xmm7, [rsp+20]
    mulss xmm7, [rel ca_045]
    mulss xmm0, [rel ca_055]
    addss xmm7, xmm0         ; lp
    movss [rsp+20], xmm7
    ; env = sin(pi * i / len)
    cvtsi2ss xmm0, r13d
    cvtsi2ss xmm1, ebx
    divss xmm0, xmm1
    mulss xmm0, [rel c_pi]
    call sinf_m              ; xmm0 = env
    mulss xmm0, [rel ca_035]
    addss xmm0, [rel ca_065]
    mulss xmm0, [rsp+20]     ; lp * (0.65 + 0.35 * env)
    movss [r12 + KV_BUF + r13*4], xmm0
    movss xmm6, [rsp+16]
    addss xmm6, xmm0         ; mean += buf[i]
    inc r13d
    jmp .fill_loop
.fill_done:
    cvtsi2ss xmm1, ebx
    divss xmm6, xmm1         ; mean /= len
    xor r13d, r13d
.sub_loop:
    cmp r13d, ebx
    jge .done
    movss xmm0, [r12 + KV_BUF + r13*4]
    subss xmm0, xmm6
    movss [r12 + KV_BUF + r13*4], xmm0
    inc r13d
    jmp .sub_loop
.done:
    add rsp, 32
    pop r13
    pop r12
    pop rbx
    ret

; float koto_step(rdi=KotoVoice*) -> xmm0 (preserves rbx, r12..r15)
koto_step:
    cmp dword [rdi+KV_ACTIVE], 0
    jne .active
    xorps xmm0, xmm0
    ret
.active:
    mov eax, [rdi+KV_IDX]
    lea edx, [eax+1]
    mov ecx, [rdi+KV_LEN]
    cmp edx, ecx
    jl .ok_i1
    xor edx, edx
.ok_i1:
    movss xmm0, [rdi + KV_BUF + rax*4] ; s0
    movss xmm1, [rdi + KV_BUF + rdx*4] ; s1
    subss xmm1, xmm0
    mulss xmm1, [rdi+KV_FRAC]
    addss xmm0, xmm1                   ; cur
    movss xmm2, xmm0
    addss xmm2, [rdi+KV_PREV]
    mulss xmm2, [rel c_half]           ; 0.5*(cur + prev)
    movss xmm3, [rel c_one]
    movss xmm4, [rdi+KV_DAMP]
    subss xmm3, xmm4                   ; 1 - damp
    mulss xmm2, xmm3
    mulss xmm4, xmm0
    addss xmm2, xmm4
    mulss xmm2, [rdi+KV_DECAY]         ; filt
    movss [rdi+KV_PREV], xmm0
    movss [rdi + KV_BUF + rax*4], xmm2
    mov [rdi+KV_IDX], edx

    ; bp1 = bp1*0.94 + filt*0.06; bp2 = bp2*0.985 + bp1*0.015
    movss xmm3, [rdi+KV_BP1]
    mulss xmm3, [rel ca_094]
    movss xmm4, xmm2
    mulss xmm4, [rel ca_006]
    addss xmm3, xmm4
    movss [rdi+KV_BP1], xmm3

    movss xmm4, [rdi+KV_BP2]
    mulss xmm4, [rel ca_0985]
    movss xmm5, xmm3
    mulss xmm5, [rel ca_0015]
    addss xmm4, xmm5
    movss [rdi+KV_BP2], xmm4

    ; out = (filt*0.85 + (bp1 - bp2)*0.45) * amp
    movss xmm0, xmm3
    subss xmm0, xmm4
    mulss xmm0, [rel ca_045]
    movss xmm1, xmm2
    mulss xmm1, [rel ca_085]
    addss xmm0, xmm1
    mulss xmm0, [rdi+KV_AMP]

    andps xmm2, [rel c_abs_mask]
    comiss xmm2, [rel ca_1e_6]
    jae .keep
    andps xmm3, [rel c_abs_mask]
    comiss xmm3, [rel ca_1e_6]
    jae .keep
    mov dword [rdi+KV_ACTIVE], 0
.keep:
    ret

; void kintsugi_audio_render(rdi=out_stereo, esi=num_frames, edx=include_sfx)
; Stack layout for locals:
%define SA_OUT      0     ; qword out_stereo
%define SA_NFRAMES  8     ; dword num_frames
%define SA_SFX      12    ; dword include_sfx
%define SA_N        16    ; dword sample idx
%define SA_NOTEIDX  20    ; dword noteIdx
%define SA_NXTV     24    ; dword nextVoice
%define SA_R0       28    ; dword r0
%define SA_R1       32    ; dword r1
%define SA_R2       36    ; dword r2
%define SA_R3       40    ; dword r3
%define SA_RLP0     44    ; float
%define SA_RLP1     48    ; float
%define SA_RLP2     52    ; float
%define SA_RLP3     56    ; float
%define SA_ROOMLP   60    ; float
%define SA_SHLPL    64    ; float
%define SA_SHLPR    68    ; float
%define SA_DCINL    72    ; float
%define SA_DCOUTL   76    ; float
%define SA_DCINR    80    ; float
%define SA_DCOUTR   84    ; float
%define SA_T        88    ; float t
%define SA_DRYL     92    ; float
%define SA_DRYR     96    ; float
%define SA_SFXL     100   ; float
%define SA_SFXR     104   ; float
%define SA_WN       108   ; float
%define SA_TMP1     112   ; float
%define SA_TMP2     116   ; float
%define SA_TMP3     120   ; float
%define SA_TMP4     124   ; float
%define SA_STACK    152

kintsugi_audio_render:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, SA_STACK

    mov [rsp+SA_OUT], rdi
    mov [rsp+SA_NFRAMES], esi
    mov [rsp+SA_SFX], edx

    mov dword [rel a_rng], 0x9E3779B9

    ; Zero k_voices (8 * KV_SIZE) and rev0..3
    lea rdi, [rel k_voices]
    mov ecx, (KV_SIZE * 8) / 4
    xor eax, eax
    rep stosd

    lea rdi, [rel rev0]
    mov ecx, 1621 + 2089 + 2713 + 3347
    rep stosd

    ; Zero audio state scalars SA_NOTEIDX .. SA_TMP4
    xor eax, eax
    lea rdi, [rsp+SA_NOTEIDX]
    mov ecx, (SA_STACK - SA_NOTEIDX) / 4
    rep stosd

    ; Precompute clinkT/F/Pan (18)
    xor ebx, ebx
.clink_init:
    cmp ebx, 18
    jge .seal_init_prep
    call arand_signed
    mulss xmm0, [rel c_half]
    addss xmm0, [rel c_half]
    mulss xmm0, [rel ca_006]
    cvtsi2ss xmm1, ebx
    mulss xmm1, [rel ca_008]
    addss xmm1, [rel ca_16_06]
    addss xmm0, xmm1
    lea rcx, [rel clinkT]
    movss [rcx + rbx*4], xmm0

    call arand_signed
    mulss xmm0, [rel c_half]
    addss xmm0, [rel c_half]
    mulss xmm0, [rel ca_4200]
    addss xmm0, [rel ca_1550]
    lea rcx, [rel clinkF]
    movss [rcx + rbx*4], xmm0

    call arand_signed
    mulss xmm0, [rel ca_075]
    lea rcx, [rel clinkPan]
    movss [rcx + rbx*4], xmm0
    inc ebx
    jmp .clink_init

.seal_init_prep:
    xor ebx, ebx
.seal_init:
    cmp ebx, 12
    jge .main_loop_prep
    cvtsi2ss xmm0, ebx
    mulss xmm0, [rel ca_092f]
    addss xmm0, [rel ca_43_5]
    lea rcx, [rel sealT]
    movss [rcx + rbx*4], xmm0

    mov eax, ebx
    xor edx, edx
    mov ecx, 6
    div ecx                  ; edx = k % 6
    lea rcx, [rel sealScale]
    movss xmm0, [rcx + rdx*4]
    cmp ebx, 6
    jl .seal_no_oct
    addss xmm0, xmm0
.seal_no_oct:
    lea rcx, [rel sealF]
    movss [rcx + rbx*4], xmm0

    cvtsi2ss xmm0, ebx
    mov eax, 12
    cvtsi2ss xmm1, eax
    divss xmm0, xmm1
    mulss xmm0, [rel ca_06]
    addss xmm0, [rel ca_04]
    test ebx, 1
    jz .seal_even
    mulss xmm0, [rel ca_035]
    jmp .seal_pan_st
.seal_even:
    mulss xmm0, [rel ca_035]
    xorps xmm0, [rel c_sign_mask]
.seal_pan_st:
    lea rcx, [rel sealPan]
    movss [rcx + rbx*4], xmm0
    inc ebx
    jmp .seal_init

.main_loop_prep:
    xor r12d, r12d           ; n = 0

.sample_loop:
    cmp r12d, [rsp+SA_NFRAMES]
    jge .done_render

    cvtsi2ss xmm0, r12d
    divss xmm0, [rel ca_fs]
    movss [rsp+SA_T], xmm0

    ; Trigger Koto notes
.note_trig_loop:
    mov eax, [rsp+SA_NOTEIDX]
    cmp eax, NUM_NOTES
    jge .note_trig_done
    imul rcx, rax, 20
    lea rdx, [rel g_notes]
    add rdx, rcx
    movss xmm1, [rdx]        ; note.t
    movss xmm0, [rsp+SA_T]
    comiss xmm0, xmm1
    jb .note_trig_done
    mov ecx, [rsp+SA_NXTV]
    imul rdi, rcx, KV_SIZE
    lea rax, [rel k_voices]
    add rdi, rax
    movss xmm0, [rdx+4]      ; freq
    movss xmm1, [rdx+8]      ; amp
    movss xmm2, [rdx+12]     ; pan
    movss xmm3, [rdx+16]     ; bright
    call koto_trigger
    inc dword [rsp+SA_NXTV]
    and dword [rsp+SA_NXTV], 7
    inc dword [rsp+SA_NOTEIDX]
    jmp .note_trig_loop
.note_trig_done:

    xorps xmm8, xmm8         ; dryL = 0
    xorps xmm9, xmm9         ; dryR = 0
    mov dword [rsp+SA_DRYL], 0
    mov dword [rsp+SA_DRYR], 0

    ; Sum 8 Koto voices
    xor ebx, ebx
    lea r13, [rel k_voices]
.koto_sum_loop:
    cmp ebx, 8
    jge .koto_sum_done
    cmp dword [r13+KV_ACTIVE], 0
    je .koto_sum_next
    mov rdi, r13
    call koto_step           ; xmm0 = s
    movss xmm1, [r13+KV_PAN]
    mulss xmm1, [rel ca_055] ; pan * 0.55
    movss xmm2, [rel c_one]
    subss xmm2, xmm1
    mulss xmm2, [rel ca_0707]
    mulss xmm2, xmm0
    addss xmm2, [rsp+SA_DRYL]
    movss [rsp+SA_DRYL], xmm2

    movss xmm2, [rel c_one]
    addss xmm2, xmm1
    mulss xmm2, [rel ca_0707]
    mulss xmm2, xmm0
    addss xmm2, [rsp+SA_DRYR]
    movss [rsp+SA_DRYR], xmm2
.koto_sum_next:
    add r13, KV_SIZE
    inc ebx
    jmp .koto_sum_loop
.koto_sum_done:

    ; Sum Bronze Singing Bowls (6 events)
    xor ebx, ebx
    lea r13, [rel g_bells]
.bell_loop:
    cmp ebx, NUM_BELLS
    jge .bell_done
    movss xmm0, [rsp+SA_T]
    subss xmm0, [r13+4]      ; dt = t - t0
    xorps xmm1, xmm1
    comiss xmm0, xmm1
    jb .bell_next
    comiss xmm0, [r13+16]    ; dt > dur
    ja .bell_next
    movss [rsp+SA_TMP1], xmm0 ; dt

    ; atk = 1 - exp(-dt * 42)
    mulss xmm0, [rel ca_neg42]
    call expf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    movss [rsp+SA_TMP2], xmm1 ; atk

    ; e1 = exp(-dt * 0.32), e2 = exp(-dt * 0.65), e3 = exp(-dt * 1.30)
    movss xmm0, [rsp+SA_TMP1]
    mulss xmm0, [rel ca_neg032]
    call expf_m
    movss [rsp+SA_TMP3], xmm0 ; e1

    ; 0.52 * e1 * (sin(2pi*f0*dt) + 0.65*sin(2pi*(f0+0.55)*dt))
    movss xmm0, [r13]        ; f0
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rsp+SA_TMP1]
    call sinf_m
    movss [rsp+SA_TMP4], xmm0
    movss xmm0, [r13]
    addss xmm0, [rel ca_055]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rsp+SA_TMP1]
    call sinf_m
    mulss xmm0, [rel ca_065]
    addss xmm0, [rsp+SA_TMP4]
    mulss xmm0, [rsp+SA_TMP3]
    mulss xmm0, [rel ca_052]
    movss [rsp+SA_TMP3], xmm0 ; s accum

    ; + 0.24 * exp(-dt*0.65) * sin(2pi*f0*2.756*dt)
    movss xmm0, [rsp+SA_TMP1]
    mulss xmm0, [rel ca_neg065]
    call expf_m
    movss [rsp+SA_TMP4], xmm0
    movss xmm0, [r13]
    mulss xmm0, [rel ca_2756]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rsp+SA_TMP1]
    call sinf_m
    mulss xmm0, [rsp+SA_TMP4]
    mulss xmm0, [rel ca_024]
    addss xmm0, [rsp+SA_TMP3]
    movss [rsp+SA_TMP3], xmm0

    ; + 0.11 * exp(-dt*1.30) * sin(2pi*f0*5.404*dt)
    movss xmm0, [rsp+SA_TMP1]
    mulss xmm0, [rel ca_neg130]
    call expf_m
    movss [rsp+SA_TMP4], xmm0
    movss xmm0, [r13]
    mulss xmm0, [rel ca_5404]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rsp+SA_TMP1]
    call sinf_m
    mulss xmm0, [rsp+SA_TMP4]
    mulss xmm0, [rel ca_011]
    addss xmm0, [rsp+SA_TMP3]

    mulss xmm0, [rsp+SA_TMP2] ; * atk
    mulss xmm0, [r13+8]       ; * amp
    movss xmm1, [r13+12]      ; pan
    mulss xmm1, [rel ca_035]
    movss xmm2, [rel ca_0707]
    subss xmm2, xmm1
    mulss xmm2, xmm0
    addss xmm2, [rsp+SA_DRYL]
    movss [rsp+SA_DRYL], xmm2

    movss xmm2, [rel ca_0707]
    addss xmm2, xmm1
    mulss xmm2, xmm0
    addss xmm2, [rsp+SA_DRYR]
    movss [rsp+SA_DRYR], xmm2
.bell_next:
    add r13, 20
    inc ebx
    jmp .bell_loop
.bell_done:

    ; Low bamboo/earth drone (t < 64)
    movss xmm0, [rsp+SA_T]
    comiss xmm0, [rel ca_64]
    jae .drone_done
    mulss xmm0, [rel ca_neg04]
    call expf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    movss [rsp+SA_TMP1], xmm1 ; 1 - exp(-t*0.4)
    movss xmm0, [rsp+SA_T]
    subss xmm0, [rel ca_52]
    xorps xmm1, xmm1
    maxss xmm0, xmm1
    mulss xmm0, [rel ca_neg018]
    call expf_m
    mulss xmm0, [rsp+SA_TMP1] ; droneEnv
    comiss xmm0, [rel ca_00005]
    jbe .drone_done
    movss [rsp+SA_TMP1], xmm0 ; droneEnv

    ; mod = 1 + 0.18 * sin(2pi * 0.11 * t)
    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel ca_011]
    mulss xmm0, [rel c_two_pi]
    call sinf_m
    mulss xmm0, [rel ca_018]
    addss xmm0, [rel c_one]
    mulss xmm0, [rsp+SA_TMP1]
    movss [rsp+SA_TMP1], xmm0 ; droneEnv * mod

    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel c_two_pi]
    mov eax, __float32__(N_D2)
    movd xmm1, eax
    mulss xmm0, xmm1
    call sinf_m
    mulss xmm0, [rel ca_0055]
    movss [rsp+SA_TMP2], xmm0

    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel c_two_pi]
    mov eax, __float32__(N_A2)
    movd xmm1, eax
    mulss xmm0, xmm1
    addss xmm0, [rel c_half]
    call sinf_m
    mulss xmm0, [rel ca_0025]
    addss xmm0, [rsp+SA_TMP2]
    movss [rsp+SA_TMP2], xmm0

    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel c_two_pi]
    mov eax, __float32__(N_D3)
    movd xmm1, eax
    addss xmm1, [rel ca_03]
    mulss xmm0, xmm1
    call sinf_m
    mulss xmm0, [rel ca_0014]
    addss xmm0, [rsp+SA_TMP2]
    mulss xmm0, [rsp+SA_TMP1]
    movss xmm1, xmm0
    addss xmm1, [rsp+SA_DRYL]
    movss [rsp+SA_DRYL], xmm1
    addss xmm0, [rsp+SA_DRYR]
    movss [rsp+SA_DRYR], xmm0
.drone_done:
    mov dword [rsp+SA_SFXL], 0
    mov dword [rsp+SA_SFXR], 0
    cmp dword [rsp+SA_SFX], 0
    je .sfx_done

    call arand_signed
    movss [rsp+SA_WN], xmm0
    movss xmm1, [rsp+SA_ROOMLP]
    mulss xmm1, [rel ca_096]
    mulss xmm0, [rel ca_004]
    addss xmm1, xmm0
    movss [rsp+SA_ROOMLP], xmm1
    movss xmm0, xmm1
    mulss xmm0, [rel ca_0012]
    addss xmm0, [rsp+SA_SFXL]
    movss [rsp+SA_SFXL], xmm0
    mulss xmm1, [rel ca_0010]
    movss xmm0, [rsp+SA_SFXR]
    subss xmm0, xmm1
    movss [rsp+SA_SFXR], xmm0

    ; Pre-crack tension pings (13.2..15.95)
    movss xmm0, [rsp+SA_T]
    comiss xmm0, [rel ca_13_2]
    jb .no_pre_crack
    comiss xmm0, [rel ca_15_95]
    ja .no_pre_crack
    mov dword [rsp+SA_TMP3], 0 ; ping = 0
    ; p1
    movss xmm0, [rsp+SA_T]
    subss xmm0, [rel ca_13_85]
    andps xmm0, [rel c_abs_mask]
    comiss xmm0, [rel ca_003]
    jae .no_p1
    mulss xmm0, [rel ca_neg180]
    call expf_m
    movss [rsp+SA_TMP1], xmm0
    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rel ca_3400]
    call sinf_m
    mulss xmm0, [rsp+SA_TMP1]
    movss [rsp+SA_TMP3], xmm0
.no_p1:
    ; p2
    movss xmm0, [rsp+SA_T]
    subss xmm0, [rel ca_14_92]
    andps xmm0, [rel c_abs_mask]
    comiss xmm0, [rel ca_003]
    jae .no_p2
    mulss xmm0, [rel ca_neg160]
    call expf_m
    movss [rsp+SA_TMP1], xmm0
    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rel ca_4250]
    call sinf_m
    mulss xmm0, [rsp+SA_TMP1]
    addss xmm0, [rsp+SA_TMP3]
    movss [rsp+SA_TMP3], xmm0
.no_p2:
    ; p3
    movss xmm0, [rsp+SA_T]
    subss xmm0, [rel ca_15_65]
    andps xmm0, [rel c_abs_mask]
    comiss xmm0, [rel ca_004]
    jae .no_p3
    mulss xmm0, [rel ca_neg140]
    call expf_m
    movss [rsp+SA_TMP1], xmm0
    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rel ca_2950]
    call sinf_m
    mulss xmm0, [rsp+SA_TMP1]
    addss xmm0, [rsp+SA_TMP3]
    movss [rsp+SA_TMP3], xmm0
.no_p3:
    movss xmm0, [rsp+SA_TMP3]
    movss xmm1, xmm0
    mulss xmm0, [rel ca_014]
    addss xmm0, [rsp+SA_SFXL]
    movss [rsp+SA_SFXL], xmm0
    mulss xmm1, [rel ca_018]
    addss xmm1, [rsp+SA_SFXR]
    movss [rsp+SA_SFXR], xmm1
.no_pre_crack:

    ; Act II Shatter crack & clinks & air whoosh (16.0..24.5)
    movss xmm0, [rsp+SA_T]
    comiss xmm0, [rel ca_16_0]
    jb .no_shatter
    comiss xmm0, [rel ca_24_5]
    ja .no_shatter
    subss xmm0, [rel ca_16_0]
    movss [rsp+SA_TMP1], xmm0 ; dt
    comiss xmm0, [rel ca_045]
    jae .no_crack_body
    mulss xmm0, [rel ca_neg48]
    call expf_m
    mulss xmm0, [rel ca_034]
    movss [rsp+SA_TMP2], xmm0 ; crackEnv * 0.34

    movss xmm0, [rsp+SA_TMP1]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rel ca_1420]
    call sinf_m
    movss [rsp+SA_TMP3], xmm0

    movss xmm0, [rsp+SA_TMP1]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rel ca_2890]
    call sinf_m
    mulss xmm0, [rel ca_08]
    addss xmm0, [rsp+SA_TMP3]
    movss [rsp+SA_TMP3], xmm0

    movss xmm0, [rsp+SA_TMP1]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rel ca_4620]
    call sinf_m
    mulss xmm0, [rel ca_06]
    addss xmm0, [rsp+SA_TMP3]

    movss xmm1, [rsp+SA_WN]
    mulss xmm1, [rel ca_13]
    addss xmm0, xmm1
    mulss xmm0, [rsp+SA_TMP2] ; crackBody
    movss xmm1, xmm0
    mulss xmm0, [rel ca_104]
    addss xmm0, [rsp+SA_SFXL]
    movss [rsp+SA_SFXL], xmm0
    mulss xmm1, [rel ca_096]
    addss xmm1, [rsp+SA_SFXR]
    movss [rsp+SA_SFXR], xmm1
.no_crack_body:

    ; 18 shard scatter clinks
    xor ebx, ebx
.clink_loop:
    cmp ebx, 18
    jge .clink_done
    lea rcx, [rel clinkT]
    movss xmm0, [rsp+SA_T]
    subss xmm0, [rcx + rbx*4] ; dc
    xorps xmm1, xmm1
    comiss xmm0, xmm1
    jb .clink_next
    comiss xmm0, [rel ca_018]
    jae .clink_next
    movss [rsp+SA_TMP2], xmm0 ; dc
    mulss xmm0, [rel ca_neg55]
    call expf_m
    mulss xmm0, [rel ca_0085]
    movss [rsp+SA_TMP3], xmm0 ; amp

    lea rcx, [rel clinkF]
    movss xmm0, [rcx + rbx*4]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rsp+SA_TMP2]
    call sinf_m
    movss [rsp+SA_TMP4], xmm0

    lea rcx, [rel clinkF]
    movss xmm0, [rcx + rbx*4]
    mulss xmm0, [rel ca_173]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rsp+SA_TMP2]
    call sinf_m
    mulss xmm0, [rel ca_045]
    addss xmm0, [rsp+SA_TMP4]
    mulss xmm0, [rsp+SA_TMP3] ; cl

    lea rcx, [rel clinkPan]
    movss xmm1, [rcx + rbx*4]
    mulss xmm1, [rel c_half]
    movss xmm2, [rel ca_07]
    subss xmm2, xmm1
    mulss xmm2, xmm0
    addss xmm2, [rsp+SA_SFXL]
    movss [rsp+SA_SFXL], xmm2
    movss xmm2, [rel ca_07]
    addss xmm2, xmm1
    mulss xmm2, xmm0
    addss xmm2, [rsp+SA_SFXR]
    movss [rsp+SA_SFXR], xmm2
.clink_next:
    inc ebx
    jmp .clink_loop
.clink_done:

    ; Slow-motion air whoosh
    movss xmm0, [rsp+SA_TMP1]
    mulss xmm0, [rel ca_neg5]
    call expf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    movss [rsp+SA_TMP2], xmm1
    movss xmm0, [rsp+SA_TMP1]
    mulss xmm0, [rel ca_045]
    xorps xmm0, [rel c_sign_mask]
    call expf_m
    mulss xmm0, [rsp+SA_TMP2]
    mulss xmm0, [rel ca_024] ; airEnv * 0.24

    movss xmm1, [rsp+SA_SHLPL]
    mulss xmm1, [rel ca_091]
    movss xmm2, [rsp+SA_WN]
    mulss xmm2, [rel ca_009]
    addss xmm1, xmm2
    movss [rsp+SA_SHLPL], xmm1
    mulss xmm1, xmm0
    addss xmm1, [rsp+SA_SFXL]
    movss [rsp+SA_SFXL], xmm1

    movss xmm1, [rsp+SA_SHLPR]
    mulss xmm1, [rel ca_092]
    movss xmm2, [rsp+SA_WN]
    mulss xmm2, [rel ca_008]
    subss xmm1, xmm2
    movss [rsp+SA_SHLPR], xmm1
    mulss xmm1, xmm0
    addss xmm1, [rsp+SA_SFXR]
    movss [rsp+SA_SFXR], xmm1
.no_shatter:

    ; Act III Liquid Gold shimmer & seal chimes (35.8..56.2)
    movss xmm0, [rsp+SA_T]
    comiss xmm0, [rel ca_35_8]
    jb .sfx_done
    comiss xmm0, [rel ca_56_2]
    ja .sfx_done
    subss xmm0, [rel ca_35_8]
    divss xmm0, [rel ca_20_0]
    xorps xmm1, xmm1
    maxss xmm0, xmm1
    minss xmm0, [rel c_one]
    mulss xmm0, [rel c_pi]
    call sinf_m
    mulss xmm0, [rel ca_0032]
    movss [rsp+SA_TMP1], xmm0 ; 0.032 * gEnv

    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rel ca_587_33]
    call sinf_m
    mulss xmm0, [rel c_half]
    movss [rsp+SA_TMP2], xmm0

    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rel ca_880]
    addss xmm0, [rel ca_1_1]
    call sinf_m
    mulss xmm0, [rel ca_035]
    addss xmm0, [rsp+SA_TMP2]
    movss [rsp+SA_TMP2], xmm0

    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rel ca_1174_66]
    addss xmm0, [rel ca_2_3]
    call sinf_m
    mulss xmm0, [rel ca_02]
    addss xmm0, [rsp+SA_TMP2]
    mulss xmm0, [rsp+SA_TMP1]
    movss [rsp+SA_TMP2], xmm0 ; shimmer

    movss xmm0, [rsp+SA_T]
    mulss xmm0, [rel ca_2_1]
    call sinf_m
    mulss xmm0, [rel ca_015]
    movss xmm1, [rel ca_085]
    addss xmm1, xmm0
    mulss xmm1, [rsp+SA_TMP2]
    addss xmm1, [rsp+SA_SFXL]
    movss [rsp+SA_SFXL], xmm1
    movss xmm1, [rel ca_085]
    subss xmm1, xmm0
    mulss xmm1, [rsp+SA_TMP2]
    addss xmm1, [rsp+SA_SFXR]
    movss [rsp+SA_SFXR], xmm1

    ; 12 seal chimes
    xor ebx, ebx
.seal_loop:
    cmp ebx, 12
    jge .sfx_done
    lea rcx, [rel sealT]
    movss xmm0, [rsp+SA_T]
    subss xmm0, [rcx + rbx*4] ; ds
    xorps xmm1, xmm1
    comiss xmm0, xmm1
    jb .seal_next
    comiss xmm0, [rel ca_1_2]
    jae .seal_next
    movss [rsp+SA_TMP1], xmm0 ; ds
    mulss xmm0, [rel ca_neg4_5]
    call expf_m
    movss [rsp+SA_TMP2], xmm0
    movss xmm0, [rsp+SA_TMP1]
    mulss xmm0, [rel ca_neg180]
    call expf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    mulss xmm1, [rsp+SA_TMP2]
    mulss xmm1, [rel ca_0055]
    movss [rsp+SA_TMP2], xmm1

    lea rcx, [rel sealF]
    movss xmm0, [rcx + rbx*4]
    mulss xmm0, [rel c_two_pi]
    mulss xmm0, [rsp+SA_TMP1]
    call sinf_m
    mulss xmm0, [rsp+SA_TMP2] ; seal

    lea rcx, [rel sealPan]
    movss xmm1, [rcx + rbx*4]
    mulss xmm1, [rel ca_04]
    movss xmm2, [rel ca_07]
    subss xmm2, xmm1
    mulss xmm2, xmm0
    addss xmm2, [rsp+SA_SFXL]
    movss [rsp+SA_SFXL], xmm2
    movss xmm2, [rel ca_07]
    addss xmm2, xmm1
    mulss xmm2, xmm0
    addss xmm2, [rsp+SA_SFXR]
    movss [rsp+SA_SFXR], xmm2
.seal_next:
    inc ebx
    jmp .seal_loop
.sfx_done:

    ; inL = dryL + sfxL, inR = dryR + sfxR
    movss xmm4, [rsp+SA_DRYL]
    addss xmm4, [rsp+SA_SFXL]
    movss xmm5, [rsp+SA_DRYR]
    addss xmm5, [rsp+SA_SFXR]

    ; 4-tap FDN stereo reverb
    mov eax, [rsp+SA_R0]
    lea rcx, [rel rev0]
    movss xmm0, [rcx + rax*4]
    movss xmm10, [rsp+SA_RLP0]
    mulss xmm10, [rel ca_045]
    mulss xmm0, [rel ca_055]
    addss xmm10, xmm0
    movss [rsp+SA_RLP0], xmm10

    mov eax, [rsp+SA_R1]
    lea rcx, [rel rev1]
    movss xmm0, [rcx + rax*4]
    movss xmm11, [rsp+SA_RLP1]
    mulss xmm11, [rel ca_045]
    mulss xmm0, [rel ca_055]
    addss xmm11, xmm0
    movss [rsp+SA_RLP1], xmm11

    mov eax, [rsp+SA_R2]
    lea rcx, [rel rev2]
    movss xmm0, [rcx + rax*4]
    movss xmm12, [rsp+SA_RLP2]
    mulss xmm12, [rel ca_045]
    mulss xmm0, [rel ca_055]
    addss xmm12, xmm0
    movss [rsp+SA_RLP2], xmm12

    mov eax, [rsp+SA_R3]
    lea rcx, [rel rev3]
    movss xmm0, [rcx + rax*4]
    movss xmm13, [rsp+SA_RLP3]
    mulss xmm13, [rel ca_045]
    mulss xmm0, [rel ca_055]
    addss xmm13, xmm0
    movss [rsp+SA_RLP3], xmm13

    movss xmm6, xmm10
    addss xmm6, xmm11
    addss xmm6, xmm12
    addss xmm6, xmm13
    mulss xmm6, [rel c_half] ; sum4

    movss xmm7, xmm4
    mulss xmm7, [rel ca_035] ; inL*0.35
    movss xmm8, xmm5
    mulss xmm8, [rel ca_035] ; inR*0.35

    movss xmm0, xmm6
    subss xmm0, xmm10
    mulss xmm0, [rel ca_058]
    addss xmm0, xmm7
    mov eax, [rsp+SA_R0]
    lea rcx, [rel rev0]
    movss [rcx + rax*4], xmm0
    inc eax
    cmp eax, 1621
    jl .ok_r0
    xor eax, eax
.ok_r0:
    mov [rsp+SA_R0], eax

    movss xmm0, xmm6
    subss xmm0, xmm11
    mulss xmm0, [rel ca_058]
    addss xmm0, xmm8
    mov eax, [rsp+SA_R1]
    lea rcx, [rel rev1]
    movss [rcx + rax*4], xmm0
    inc eax
    cmp eax, 2089
    jl .ok_r1
    xor eax, eax
.ok_r1:
    mov [rsp+SA_R1], eax

    movss xmm0, xmm6
    subss xmm0, xmm12
    mulss xmm0, [rel ca_058]
    addss xmm0, xmm7
    mov eax, [rsp+SA_R2]
    lea rcx, [rel rev2]
    movss [rcx + rax*4], xmm0
    inc eax
    cmp eax, 2713
    jl .ok_r2
    xor eax, eax
.ok_r2:
    mov [rsp+SA_R2], eax

    movss xmm0, xmm6
    subss xmm0, xmm13
    mulss xmm0, [rel ca_058]
    addss xmm0, xmm8
    mov eax, [rsp+SA_R3]
    lea rcx, [rel rev3]
    movss [rcx + rax*4], xmm0
    inc eax
    cmp eax, 3347
    jl .ok_r3
    xor eax, eax
.ok_r3:
    mov [rsp+SA_R3], eax

    ; mixL = inL + 0.34*(rLp0 + rLp2), mixR = inR + 0.34*(rLp1 + rLp3)
    addss xmm10, xmm12
    mulss xmm10, [rel ca_034]
    addss xmm4, xmm10
    addss xmm11, xmm13
    mulss xmm11, [rel ca_034]
    addss xmm5, xmm11

    movss [rsp+SA_TMP2], xmm5 ; save mixR
    movss xmm0, xmm4
    mulss xmm0, [rel ca_095]
    call tanhf_m
    movss [rsp+SA_TMP1], xmm0 ; mixL = tanh(mixL*0.95)
    movss xmm0, [rsp+SA_TMP2]
    mulss xmm0, [rel ca_095]
    call tanhf_m
    movss [rsp+SA_TMP2], xmm0 ; mixR = tanh(mixR*0.95)

    ; Master envelope
    movss xmm1, [rel c_one]
    movss xmm0, [rsp+SA_T]
    comiss xmm0, [rel ca_015]
    jae .env_chk_end
    divss xmm0, [rel ca_015]
    movss xmm1, xmm0
    jmp .env_apply
.env_chk_end:
    comiss xmm0, [rel ca_68_5]
    jbe .env_apply
    subss xmm0, [rel ca_68_5]
    divss xmm0, [rel ca_2_5]
    comiss xmm0, [rel c_one]
    jb .env_quad
    xorps xmm1, xmm1
    jmp .env_apply
.env_quad:
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    mulss xmm1, xmm1
.env_apply:
    movss xmm4, [rsp+SA_TMP1]
    mulss xmm4, xmm1
    movss xmm5, [rsp+SA_TMP2]
    mulss xmm5, xmm1

    ; 1-pole DC blocker
    movss xmm6, xmm4
    subss xmm6, [rsp+SA_DCINL]
    movss xmm0, [rsp+SA_DCOUTL]
    mulss xmm0, [rel ca_09995]
    addss xmm6, xmm0
    movss [rsp+SA_DCINL], xmm4
    movss [rsp+SA_DCOUTL], xmm6

    movss xmm7, xmm5
    subss xmm7, [rsp+SA_DCINR]
    movss xmm0, [rsp+SA_DCOUTR]
    mulss xmm0, [rel ca_09995]
    addss xmm7, xmm0
    movss [rsp+SA_DCINR], xmm5
    movss [rsp+SA_DCOUTR], xmm7

    ; Final micro-tail ramp (t > 71.7)
    movss xmm0, [rsp+SA_T]
    comiss xmm0, [rel ca_71_7]
    jbe .clamp_out
    movss xmm1, [rel ca_71_95]
    subss xmm1, xmm0
    divss xmm1, [rel ca_025]
    xorps xmm0, xmm0
    maxss xmm1, xmm0
    mulss xmm6, xmm1
    mulss xmm7, xmm1
.clamp_out:
    maxss xmm6, [rel ca_neg1]
    minss xmm6, [rel c_one]
    maxss xmm7, [rel ca_neg1]
    minss xmm7, [rel c_one]

    mov rdi, [rsp+SA_OUT]
    movss [rdi + r12*8], xmm6
    movss [rdi + r12*8 + 4], xmm7

    inc r12d
    jmp .sample_loop

.done_render:
    add rsp, SA_STACK
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret
