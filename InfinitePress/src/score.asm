; InfinitePress - Pure NASM x86-64 Acoustic Jazz Trio + Letterpress Foley Synth
; Zero libc, zero libm: hardware x87 fsin/f2xm1/fscale + SSE2 mastering

%define AUDIO_SR      48000
%define AUDIO_SECS    64
%define AUDIO_FRAMES  3072000
%define AUDIO_CH      2
%define AUDIO_FLOATS  6144000
%define BEAT_SAMPLES  24000
%define SWING_SAMPLES 15719

; Struct sizes & field offsets
%define PV_STRIDE  32
%define PV_MAX     12
%define PV_ACT     0
%define PV_PH      4
%define PV_DPH     8
%define PV_AGE     12
%define PV_DUR     16
%define PV_AMP     20
%define PV_PAN     24

%define BV_ACT     0
%define BV_PH      4
%define BV_DPH     8
%define BV_TDPH    12
%define BV_AGE     16
%define BV_AMP     20

%define RV_STRIDE  80
%define RV_MAX     2
%define RV_ACT     0
%define RV_T       4
%define RV_DEC     8
%define RV_AMP     12
%define RV_PAN     16
%define RV_PHASES  20    ; 7 floats (20..44)
%define RV_FREQS   48    ; 7 floats (48..72)

%define DV_STRIDE  48
%define DV_ACT     0
%define DV_T       4
%define DV_F0      8
%define DV_F1      12
%define DV_DEC     16
%define DV_NOISE   20
%define DV_RIM     24
%define DV_AMP     28
%define DV_PAN     32
%define DV_PH1     36
%define DV_PH2     40
%define DV_HPP     44

%define FV_STRIDE  32
%define FV_MAX     6
%define FV_ACT     0
%define FV_KIND    4
%define FV_T       8
%define FV_AMP     12
%define FV_PAN     16
%define FV_PH      20
%define FV_HPP     24
%define FV_LPP     28

section .rodata
align 16
c_27:          dd 27.0, 27.0, 27.0, 27.0
c_9:           dd 9.0, 9.0, 9.0, 9.0
c_3:           dd 3.0, 3.0, 3.0, 3.0
c_clamp_hi:    dd 0.995, 0.995, 0.995, 0.995
c_clamp_lo:    dd -0.995, -0.995, -0.995, -0.995

c_inv_2p23:    dd 1.1920928955e-7
c_1:           dd 1.0
c_0:           dd 0.0
c_neg87:       dd -87.0
c_ln2_div12:   dd 0.05776226504666211
c_440:         dd 440.0
c_pi:          dd 3.14159265358979
c_tau:         dd 6.28318530717959
c_inv_sr:      dd 2.08333333333333e-5
c_tau_div_sr:  dd 1.30899693899575e-4
c_9_f:         dd 9.0
c_2_f:         dd 2.0

c_0p95:        dd 0.95
c_0p05:        dd 0.05
c_0p42:        dd 0.42
c_0p06:        dd 0.06
c_338:         dd 338.0
c_0p25:        dd 0.25
c_0p68:        dd 0.68
c_0p0045:      dd 0.0045
c_neg320:      dd -320.0
c_neg3p1:      dd -3.1
c_neg16:       dd -16.0
c_neg110:      dd -110.0
c_108:         dd 108.0
c_0p22:        dd 0.22
c_0p78:        dd 0.78
c_0p28:        dd 0.28
c_0p09:        dd 0.09
c_0p53:        dd 0.53
c_0p47:        dd 0.47
c_2p2:         dd 2.2
c_neg420:      dd -420.0
c_neg9p5:      dd -9.5
c_neg240:      dd -240.0
c_0p12:        dd 0.12
c_0p36:        dd 0.36
c_0p14:        dd 0.14
c_0p04:        dd 0.04
c_2p8:         dd 2.8
c_neg900:      dd -900.0
c_0p025:       dd 0.025
c_neg1p4:      dd -1.4
c_0p45:        dd 0.45
c_0p55:        dd 0.55
c_1p4:         dd 1.4
c_neg1100:     dd -1100.0
c_neg55:       dd -55.0
c_1p62:        dd 1.62
c_neg25:       dd -25.0
c_0p35:        dd 0.35
c_1050:        dd 1050.0
c_neg140:      dd -140.0
c_0p65:        dd 0.65
c_neg260:      dd -260.0
c_2150:        dd 2150.0
c_4350:        dd 4350.0
c_0p6:         dd 0.6
c_0p06f:       dd 0.06
c_neg36:       dd -36.0
c_48:          dd 48.0
c_78:          dd 78.0
c_neg70:       dd -70.0
c_neg160:      dd -160.0
c_0p28f:       dd 0.28
c_inv_0p22:    dd 4.54545454545455
c_0p80:        dd 0.80
c_1p6:         dd 1.6
c_0p08:        dd 0.08
c_0p15:        dd 0.15
c_0p9974:      dd 0.9974
c_0p92:        dd 0.92
c_inv_720:     dd 0.00138888888889
c_inv_93600:   dd 1.068376068376e-5
c_1p028:       dd 1.028

c_0p18:        dd 0.18
c_0p24:        dd 0.24
c_6p5:         dd 6.5
c_12p0:        dd 12.0
c_5100:        dd 5100.0
c_44p0:        dd 44.0
c_0p20:        dd 0.20
c_0p34:        dd 0.34
c_96p0:        dd 96.0
c_46p0:        dd 46.0
c_24p0:        dd 24.0
c_0p50:        dd 0.50
c_195p0:       dd 195.0
c_145p0:       dd 145.0
c_19p0:        dd 19.0
c_0p72:        dd 0.72
c_190p0:       dd 190.0
c_148p0:       dd 148.0
c_22p0:        dd 22.0
c_0p40:        dd 0.40
c_0p46:        dd 0.46
c_1p8:         dd 1.8
c_0p17:        dd 0.17
c_18p0:        dd 18.0
c_155p0:       dd 155.0
c_26p0:        dd 26.0
c_0p11:        dd 0.11
c_0p44:        dd 0.44
c_235p0:       dd 235.0
c_168p0:       dd 168.0
%define c_14p0 c_14
c_14:          dd 14.0
c_0p30:        dd 0.30
c_0p38:        dd 0.38
c_178p0:       dd 178.0
c_122p0:       dd 122.0
c_0p32:        dd 0.32
c_0p52:        dd 0.52
c_132p0:       dd 132.0
c_86p0:        dd 86.0
c_0p64:        dd 0.64
c_0p16:        dd 0.16
c_0p8:         dd 0.8
c_4p4:         dd 4.4
c_106p5:       dd 106.5
c_110p5:       dd 110.5
c_0p26:        dd 0.26

ride_ratios:   dd 1.0, 1.483, 2.137, 2.971, 3.893, 5.141, 6.731

align 4
chords_tbl:
    dd 56, 60, 63, 67
    dd 56, 60, 63, 67
    dd 56, 60, 61, 65
    dd 55, 58, 61, 65
    dd 55, 59, 60, 64
    dd 53, 56, 60, 67
    dd 53, 59, 63, 68
    dd 52, 58, 61, 64

bass_walk_tbl:
    dd 41, 44, 48, 46
    dd 41, 43, 44, 45
    dd 46, 49, 53, 52
    dd 51, 49, 46, 45
    dd 44, 48, 51, 50
    dd 49, 48, 44, 42
    dd 43, 47, 50, 49
    dd 48, 52, 46, 40

section .bss
alignb 16
synth_bss_start:
pv_arr:        resb PV_MAX * PV_STRIDE
bv_st:         resb 24
rv_arr:        resb RV_MAX * RV_STRIDE
drums_arr:     resb 4 * DV_STRIDE
fv_arr:        resb FV_MAX * FV_STRIDE
roomL:         resd 2048
roomR:         resd 2048
st_rng:        resd 1
st_last_beat:  resd 1
st_last_swing: resd 1
st_last_grid:  resd 1
st_room_idx:   resd 1
st_dc_xL:      resd 1
st_dc_yL:      resd 1
st_dc_xR:      resd 1
st_dc_yR:      resd 1
st_dryL:       resd 1
st_dryR:       resd 1
st_noise:      resd 1
st_t_sec:      resd 1
synth_bss_end:

section .text

; uint32_t xorshift32_asm(uint32_t *state)
xorshift32_asm:
    mov eax, [rdi]
    test eax, eax
    jnz .nz
    mov eax, 0x6D2B79F5
.nz:
    mov ecx, eax
    shl ecx, 13
    xor eax, ecx
    mov ecx, eax
    shr ecx, 17
    xor eax, ecx
    mov ecx, eax
    shl ecx, 5
    xor eax, ecx
    mov [rdi], eax
    ret

; float frand_bipolar_asm(void) -> xmm0 (uses st_rng)
frand_bipolar_asm:
    lea rdi, [rel st_rng]
    call xorshift32_asm
    shr eax, 8
    cvtsi2ss xmm0, eax
    mulss xmm0, [rel c_inv_2p23]
    subss xmm0, [rel c_1]
    ret

; float sinf_x87(float x in xmm0) -> xmm0
sinf_x87:
    movss [rsp - 4], xmm0
    fld dword [rsp - 4]
    fsin
    fstp dword [rsp - 4]
    movss xmm0, [rsp - 4]
    ret

; float expf_x87(float x in xmm0) -> xmm0
expf_x87:
    comiss xmm0, [rel c_neg87]
    jae .ok
    xorps xmm0, xmm0
    ret
.ok:
    movss [rsp - 4], xmm0
    fld dword [rsp - 4]
    fldl2e
    fmulp st1, st0
    fld st0
    frndint
    fsub st1, st0
    fxch st1
    f2xm1
    fld1
    faddp st1, st0
    fscale
    fstp st1
    fstp dword [rsp - 4]
    movss xmm0, [rsp - 4]
    ret

; float midi_hz_x87(int edi = note) -> xmm0
midi_hz_x87:
    sub edi, 69
    cvtsi2ss xmm0, edi
    mulss xmm0, [rel c_ln2_div12]
    call expf_x87
    mulss xmm0, [rel c_440]
    ret

; void master_soft_limit_asm(float *rdi, size_t rsi)
master_soft_limit_asm:
    test rsi, rsi
    jz .done
    movaps xmm4, [rel c_27]
    movaps xmm5, [rel c_9]
    movaps xmm6, [rel c_clamp_hi]
    movaps xmm7, [rel c_clamp_lo]
    movaps xmm3, [rel c_3]
.loop4:
    cmp rsi, 4
    jb .tail
    movups xmm0, [rdi]
    minps xmm0, xmm3
    pxor xmm1, xmm1
    subps xmm1, xmm3
    maxps xmm0, xmm1
    movaps xmm1, xmm0
    mulps xmm1, xmm1
    movaps xmm2, xmm4
    addps xmm2, xmm1
    mulps xmm0, xmm2
    mulps xmm1, xmm5
    addps xmm1, xmm4
    divps xmm0, xmm1
    minps xmm0, xmm6
    maxps xmm0, xmm7
    movups [rdi], xmm0
    add rdi, 16
    sub rsi, 4
    jmp .loop4
.tail:
    test rsi, rsi
    jz .done
.tloop:
    movss xmm0, [rdi]
    minss xmm0, [rel c_clamp_hi]
    maxss xmm0, [rel c_clamp_lo]
    movss [rdi], xmm0
    add rdi, 4
    dec rsi
    jnz .tloop
.done:
    ret

; trigger_piano_chord(edi = bar, xmm0 = amp, xmm1 = dur)
trigger_piano_chord:
    push rbx
    push r12
    push r13
    sub rsp, 16
    movss [rsp], xmm0      ; amp
    movss [rsp + 4], xmm1  ; dur
    and edi, 7
    shl edi, 4             ; bar * 16 bytes
    lea r12, [rel chords_tbl]
    add r12, rdi
    xor r13d, r13d         ; n = 0..3
.note_loop:
    ; find free or oldest slot in pv_arr
    lea rbx, [rel pv_arr]
    xor eax, eax           ; slot = 0
    movss xmm2, [rel c_neg1p4] ; oldest = -1.4 (negative)
    xor ecx, ecx           ; i = 0
.find_slot:
    mov edx, ecx
    shl edx, 5
    cmp dword [rbx + rdx + PV_ACT], 0
    je .use_ecx
    movss xmm3, [rbx + rdx + PV_AGE]
    comiss xmm3, xmm2
    jbe .next_slot
    movss xmm2, xmm3
    mov eax, ecx
.next_slot:
    inc ecx
    cmp ecx, PV_MAX
    jb .find_slot
    jmp .got_slot
.use_ecx:
    mov eax, ecx
.got_slot:
    shl eax, 5
    add rbx, rax
    mov dword [rbx + PV_ACT], 1
    mov dword [rbx + PV_PH], 0
    mov dword [rbx + PV_AGE], 0
    movss xmm0, [rsp + 4]
    movss [rbx + PV_DUR], xmm0
    ; dphase = TAU * midi_hz(notes[n]) / AUDIO_SR
    mov edi, [r12 + r13 * 4]
    call midi_hz_x87
    mulss xmm0, [rel c_tau_div_sr]
    movss [rbx + PV_DPH], xmm0
    ; amp = amp * (0.95 - 0.05 * n)
    cvtsi2ss xmm0, r13d
    movss xmm1, xmm0
    mulss xmm0, [rel c_0p05]
    movss xmm2, [rel c_0p95]
    subss xmm2, xmm0
    mulss xmm2, [rsp]
    movss [rbx + PV_AMP], xmm2
    ; pan = 0.42 + 0.06 * n
    mulss xmm1, [rel c_0p06]
    addss xmm1, [rel c_0p42]
    movss [rbx + PV_PAN], xmm1

    inc r13d
    cmp r13d, 4
    jb .note_loop

    add rsp, 16
    pop r13
    pop r12
    pop rbx
    ret

; trigger_ride(xmm0 = decay, xmm1 = amp)
trigger_ride:
    lea rax, [rel rv_arr]
    xor ecx, ecx
    cmp dword [rax + RV_ACT], 0
    je .slot0
    movss xmm2, [rax + RV_T]
    comiss xmm2, [rax + RV_STRIDE + RV_T]
    jae .slot0
    mov ecx, RV_STRIDE
.slot0:
    add rax, rcx
    mov dword [rax + RV_ACT], 1
    mov dword [rax + RV_T], 0
    movss [rax + RV_DEC], xmm0
    movss [rax + RV_AMP], xmm1
    movss xmm2, [rel c_0p68]
    movss [rax + RV_PAN], xmm2
    lea rdx, [rel ride_ratios]
    xor ecx, ecx
.k_loop:
    movss xmm2, [rdx + rcx * 4]
    mulss xmm2, [rel c_338]
    movss [rax + RV_FREQS + rcx * 4], xmm2
    cvtsi2ss xmm2, ecx
    mulss xmm2, [rel c_0p25]
    movss [rax + RV_PHASES + rcx * 4], xmm2
    inc ecx
    cmp ecx, 7
    jb .k_loop
    ret

; trigger_drum(rdi = DrumVoice *dv, xmm0..xmm6 = f0, f1, decay, noise, rim, amp, pan)
trigger_drum:
    mov dword [rdi + DV_ACT], 1
    mov dword [rdi + DV_T], 0
    movss [rdi + DV_F0], xmm0
    movss [rdi + DV_F1], xmm1
    movss [rdi + DV_DEC], xmm2
    movss [rdi + DV_NOISE], xmm3
    movss [rdi + DV_RIM], xmm4
    movss [rdi + DV_AMP], xmm5
    movss [rdi + DV_PAN], xmm6
    mov dword [rdi + DV_PH1], 0
    mov dword [rdi + DV_PH2], 0
    mov dword [rdi + DV_HPP], 0
    ret

; trigger_foley(edi = kind, xmm0 = amp, xmm1 = pan)
trigger_foley:
    lea rdx, [rel fv_arr]
    xor eax, eax
    movss xmm2, [rel c_neg1p4]
    xor ecx, ecx
.floop:
    mov esi, ecx
    shl esi, 5
    cmp dword [rdx + rsi + FV_ACT], 0
    je .fuse
    movss xmm3, [rdx + rsi + FV_T]
    comiss xmm3, xmm2
    jbe .fnext
    movss xmm2, xmm3
    mov eax, ecx
.fnext:
    inc ecx
    cmp ecx, FV_MAX
    jb .floop
    jmp .fgot
.fuse:
    mov eax, ecx
.fgot:
    shl eax, 5
    add rdx, rax
    mov dword [rdx + FV_ACT], 1
    mov dword [rdx + FV_KIND], edi
    mov dword [rdx + FV_T], 0
    movss [rdx + FV_AMP], xmm0
    movss [rdx + FV_PAN], xmm1
    mov dword [rdx + FV_PH], 0
    mov dword [rdx + FV_HPP], 0
    mov dword [rdx + FV_LPP], 0
    ret

; void synth_infinite_press_audio(float *rdi = out_stereo, int esi = with_sfx)
synth_infinite_press_audio:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, 40            ; 6 pushes (48) + 8 ret + 40 = 96 -> rsp % 16 == 0!

    mov rbx, rdi           ; out_stereo
    mov r12d, esi          ; with_sfx

    ; Zero synth_bss_start .. synth_bss_end
    lea rdi, [rel synth_bss_start]
    lea rcx, [rel synth_bss_end]
    sub rcx, rdi
    shr rcx, 2
    xor eax, eax
    rep stosd

    mov dword [rel st_rng], 0x19581964
    mov dword [rel st_last_beat], -1
    mov dword [rel st_last_swing], -1
    mov dword [rel st_last_grid], -1

    xor r13d, r13d         ; sample s = 0 .. AUDIO_FRAMES - 1

.sample_loop:
    ; t_sec = s / 48000.0
    cvtsi2ss xmm0, r13d
    mulss xmm0, [rel c_inv_sr]
    movss [rel st_t_sec], xmm0

    ; beat_idx = s / BEAT_SAMPLES, beat_pos = s % BEAT_SAMPLES
    mov eax, r13d
    xor edx, edx
    mov ecx, BEAT_SAMPLES
    div ecx
    mov r14d, eax          ; beat_idx
    mov r15d, edx          ; beat_pos

    ; Stack locals: [rsp+0] = bar, [rsp+4] = b_in_bar, [rsp+8] = act
    mov eax, r14d
    mov ecx, eax
    shr eax, 2
    and ecx, 3
    mov [rsp + 0], eax     ; bar = beat_idx / 4
    mov [rsp + 4], ecx     ; b_in_bar = beat_idx & 3
    mov edx, r14d
    shr edx, 5
    mov [rsp + 8], edx     ; act = beat_idx / 32

    ; --- Quarter-note downbeat triggers ---
    cmp r14d, [rel st_last_beat]
    je .after_downbeat
    cmp r14d, 126
    jae .after_downbeat
    mov [rel st_last_beat], r14d

    ; 1. Ride cymbal
    cmp r14d, 123
    jae .skip_ride_q
    mov eax, [rsp + 8]     ; act
    mov ecx, [rsp + 0]     ; bar
    mov edx, [rsp + 4]     ; b_in_bar
    movss xmm0, [rel c_6p5]
    movss xmm1, [rel c_0p24]
    test eax, eax
    jnz .ride_norm
    test ecx, ecx
    jnz .ride_norm
    movss xmm1, [rel c_0p14]
    jmp .ride_dec_chk
.ride_norm:
    test edx, 1
    jz .ride_trig
    movss xmm1, [rel c_0p18]
.ride_dec_chk:
    test edx, 1
    jz .ride_trig
    movss xmm0, [rel c_12p0]
.ride_trig:
    call trigger_ride
.skip_ride_q:

    ; 2. Hi-hat foot chik on beats 2 & 4
    cmp r14d, 2
    jb .skip_hat_q
    cmp r14d, 123
    jae .skip_hat_q
    mov edx, [rsp + 4]
    test edx, 1
    jz .skip_hat_q
    lea rdi, [rel drums_arr + 2 * DV_STRIDE]
    movss xmm0, [rel c_5100]
    movss xmm1, xmm0
    movss xmm2, [rel c_44p0]
    movss xmm3, [rel c_1]
    xorps xmm4, xmm4
    movss xmm5, [rel c_0p20]
    movss xmm6, [rel c_0p34]
    call trigger_drum
.skip_hat_q:

    ; 3. Feathered kick
    cmp r14d, 4
    jb .skip_kick_q
    cmp r14d, 122
    jae .skip_kick_q
    mov eax, [rsp + 8]     ; act
    mov edx, [rsp + 4]     ; b_in_bar
    test edx, edx
    jz .do_kick
    cmp eax, 2
    jne .skip_kick_q
    cmp edx, 2
    jne .skip_kick_q
.do_kick:
    movss xmm5, [rel c_0p25]
    cmp eax, 2
    jne .kick_go
    movss xmm5, [rel c_0p42]
.kick_go:
    lea rdi, [rel drums_arr]
    movss xmm0, [rel c_96p0]
    movss xmm1, [rel c_46p0]
    movss xmm2, [rel c_24p0]
    movss xmm3, [rel c_0p06]
    xorps xmm4, xmm4
    movss xmm6, [rel c_0p50]
    call trigger_drum
.skip_kick_q:

    ; 4. Snare rimshots & comping
    cmp r14d, 12
    jb .skip_snare_q
    cmp r14d, 121
    jae .skip_snare_q
    mov eax, [rsp + 8]     ; act
    mov ecx, [rsp + 0]     ; bar
    mov edx, [rsp + 4]     ; b_in_bar
    cmp eax, 2
    jne .snare_act1
    test edx, 1
    jz .skip_snare_q
    lea rdi, [rel drums_arr + DV_STRIDE]
    movss xmm0, [rel c_195p0]
    movss xmm1, [rel c_145p0]
    movss xmm2, [rel c_19p0]
    movss xmm3, [rel c_0p72]
    movss xmm4, [rel c_0p55]
    movss xmm5, [rel c_0p34]
    movss xmm6, [rel c_0p45]
    call trigger_drum
    jmp .skip_snare_q
.snare_act1:
    cmp eax, 1
    jne .skip_snare_q
    cmp edx, 3
    jne .skip_snare_q
    test ecx, 1
    jz .skip_snare_q
    lea rdi, [rel drums_arr + DV_STRIDE]
    movss xmm0, [rel c_190p0]
    movss xmm1, [rel c_148p0]
    movss xmm2, [rel c_22p0]
    movss xmm3, [rel c_0p65]
    movss xmm4, [rel c_0p40]
    movss xmm5, [rel c_0p22]
    movss xmm6, [rel c_0p45]
    call trigger_drum
.skip_snare_q:

    ; 5. Walking Upright Double Bass
    cmp r14d, 124
    jae .skip_bass_q
    mov eax, [rsp + 8]     ; act
    mov ecx, [rsp + 0]     ; bar
    mov edx, [rsp + 4]     ; b_in_bar
    mov edi, ecx
    and edi, 7
    shl edi, 2
    add edi, edx
    lea rsi, [rel bass_walk_tbl]
    mov edi, [rsi + rdi * 4]
    movss xmm7, [rel c_0p46]
    test eax, eax
    jnz .bass_chk_act3
    test ecx, ecx
    jnz .bass_play
    test edx, 1
    jnz .skip_bass_q
    mov edi, 41
    movss xmm7, [rel c_0p40]
    jmp .bass_play
.bass_chk_act3:
    cmp eax, 3
    jne .bass_play
    cmp ecx, 30
    jb .bass_play
    cmp ecx, 30
    jne .skip_bass_q
    test edx, edx
    jnz .skip_bass_q
    mov edi, 41
    movss xmm7, [rel c_0p50]
.bass_play:
    mov dword [rel bv_st + BV_ACT], 1
    mov dword [rel bv_st + BV_AGE], 0
    mov dword [rel bv_st + BV_PH], 0
    movss [rel bv_st + BV_AMP], xmm7
    call midi_hz_x87
    mulss xmm0, [rel c_tau_div_sr]
    movss [rel bv_st + BV_TDPH], xmm0
    mulss xmm0, [rel c_1p028]
    movss [rel bv_st + BV_DPH], xmm0
.skip_bass_q:

    ; 6. Bebop Piano Stabs
    cmp r14d, 122
    jae .skip_piano_q
    mov eax, [rsp + 8]     ; act
    mov ecx, [rsp + 0]     ; bar
    mov edx, [rsp + 4]     ; b_in_bar
    test edx, edx
    jnz .piano_chk_b2
    cmp ecx, 1
    jae .piano_b0
    test eax, eax
    jz .piano_chk_b2
.piano_b0:
    movss xmm1, [rel c_0p36]
    cmp eax, 3
    jne .p_chk_intro
    cmp ecx, 30
    jb .p_chk_intro
    movss xmm1, [rel c_1p8]
    jmp .p_amp
.p_chk_intro:
    test eax, eax
    jnz .p_amp
    cmp ecx, 1
    jne .p_amp
    movss xmm1, [rel c_0p65]
.p_amp:
    movss xmm0, [rel c_0p17]
    cmp eax, 2
    jne .p_fire
    movss xmm0, [rel c_0p22]
.p_fire:
    mov edi, ecx
    call trigger_piano_chord
    jmp .skip_piano_q
.piano_chk_b2:
    cmp eax, 2
    jne .skip_piano_q
    cmp edx, 2
    jne .skip_piano_q
    test ecx, 1
    jz .skip_piano_q
    mov edi, ecx
    movss xmm0, [rel c_0p18]
    movss xmm1, [rel c_0p24]
    call trigger_piano_chord
.skip_piano_q:

    ; 7. Letterpress SFX in audio mode only
    test r12d, r12d
    jz .after_downbeat
    mov eax, [rsp + 8]     ; act
    test eax, eax
    jnz .sfx_act2
    cmp r14d, 4
    je .sfx_act0_hit
    cmp r14d, 6
    je .sfx_act0_hit
    cmp r14d, 8
    je .sfx_act0_hit
    cmp r14d, 10
    je .sfx_act0_hit
    cmp r14d, 12
    je .sfx_act0_hit
    cmp r14d, 16
    jne .sfx_act2
.sfx_act0_hit:
    mov eax, r14d
    xor edx, edx
    mov ecx, 3
    div ecx
    cvtsi2ss xmm1, edx
    mulss xmm1, [rel c_0p04]
    addss xmm1, [rel c_0p45]
    mov edi, 1
    movss xmm0, [rel c_0p36]
    call trigger_foley
    jmp .sfx_wipe
.sfx_act2:
    cmp dword [rsp + 8], 2
    jne .sfx_wipe
    cmp r14d, 64
    je .sfx_act2_hit
    cmp r14d, 70
    je .sfx_act2_hit
    cmp r14d, 76
    je .sfx_act2_hit
    cmp r14d, 82
    je .sfx_act2_hit
    cmp r14d, 88
    jne .sfx_wipe
.sfx_act2_hit:
    mov edi, 1
    movss xmm0, [rel c_0p42]
    movss xmm1, [rel c_0p50]
    call trigger_foley
.sfx_wipe:
    cmp r14d, 30
    je .do_wipe
    cmp r14d, 62
    je .do_wipe
    cmp r14d, 94
    jne .after_downbeat
.do_wipe:
    mov edi, 2
    movss xmm0, [rel c_0p26]
    movss xmm1, [rel c_0p55]
    call trigger_foley

.after_downbeat:
    ; --- Swung eighth-note (&) triggers at SWING_SAMPLES ---
    cmp r15d, SWING_SAMPLES
    jne .after_swing
    cmp r14d, [rel st_last_swing]
    je .after_swing
    cmp r14d, 121
    jae .after_swing
    mov [rel st_last_swing], r14d

    mov eax, [rsp + 8]     ; act
    mov ecx, [rsp + 0]     ; bar
    mov edx, [rsp + 4]     ; b_in_bar

    ; Ride skip note on 2+ and 4+
    cmp r14d, 4
    jb .sw_piano
    test edx, 1
    jz .sw_piano
    movss xmm0, [rel c_18p0]
    movss xmm1, [rel c_0p15]
    call trigger_ride

.sw_piano:
    cmp r14d, 8
    jb .sw_drums
    mov eax, [rsp + 8]
    mov ecx, [rsp + 0]
    mov edx, [rsp + 4]
    cmp edx, 1
    jne .sw_p_chk3
    test ecx, 1
    jz .sw_p_fire
.sw_p_chk3:
    cmp edx, 3
    jne .sw_drums
    test ecx, 1
    jz .sw_drums
.sw_p_fire:
    mov edi, ecx
    movss xmm0, [rel c_0p15]
    movss xmm1, [rel c_0p22]
    call trigger_piano_chord

.sw_drums:
    mov eax, [rsp + 8]
    mov ecx, [rsp + 0]
    mov edx, [rsp + 4]
    cmp eax, 1
    jne .sw_toms
    test edx, edx
    jnz .after_swing
    test ecx, 1
    jz .after_swing
    lea rdi, [rel drums_arr + DV_STRIDE]
    movss xmm0, [rel c_190p0]
    movss xmm1, [rel c_155p0]
    movss xmm2, [rel c_26p0]
    movss xmm3, [rel c_0p6]
    movss xmm4, [rel c_0p20]
    movss xmm5, [rel c_0p11]
    movss xmm6, [rel c_0p44]
    call trigger_drum
    jmp .after_swing

.sw_toms:
    cmp eax, 2
    jne .after_swing
    test ecx, 1
    jz .after_swing
    cmp edx, 1
    je .tom1
    cmp edx, 2
    je .tom2
    cmp edx, 3
    je .tom3
    jmp .after_swing
.tom1:
    lea rdi, [rel drums_arr + 3 * DV_STRIDE]
    movss xmm0, [rel c_235p0]
    movss xmm1, [rel c_168p0]
    movss xmm2, [rel c_14]
    movss xmm3, [rel c_0p12]
    xorps xmm4, xmm4
    movss xmm5, [rel c_0p30]
    movss xmm6, [rel c_0p38]
    call trigger_drum
    jmp .after_swing
.tom2:
    lea rdi, [rel drums_arr + 3 * DV_STRIDE]
    movss xmm0, [rel c_178p0]
    movss xmm1, [rel c_122p0]
    movss xmm2, [rel c_14]
    movss xmm3, [rel c_0p12]
    xorps xmm4, xmm4
    movss xmm5, [rel c_0p32]
    movss xmm6, [rel c_0p52]
    call trigger_drum
    jmp .after_swing
.tom3:
    lea rdi, [rel drums_arr + 3 * DV_STRIDE]
    movss xmm0, [rel c_132p0]
    movss xmm1, [rel c_86p0]
    movss xmm2, [rel c_12p0]
    movss xmm3, [rel c_0p14]
    xorps xmm4, xmm4
    movss xmm5, [rel c_0p35]
    movss xmm6, [rel c_0p64]
    call trigger_drum

.after_swing:
    ; Fine mechanical grid & registration stamp ticks (with_sfx != 0)
    test r12d, r12d
    jz .synth_voices
    movss xmm0, [rel st_t_sec]
    mulss xmm0, [rel c_9_f]
    cvttss2si eax, xmm0
    cmp eax, [rel st_last_grid]
    je .synth_voices
    mov [rel st_last_grid], eax
    movss xmm1, [rel st_t_sec]
    mulss xmm1, [rel c_2_f]      ; beat_f
    comiss xmm1, [rel c_0p8]
    jb .grid_chk2
    comiss xmm1, [rel c_4p4]
    ja .grid_chk2
    xor edx, edx
    mov ecx, 7
    div ecx
    jmp .grid_t1
.grid_chk2:
    comiss xmm1, [rel c_106p5]
    jb .synth_voices
    comiss xmm1, [rel c_110p5]
    ja .synth_voices
    xor edx, edx
    mov ecx, 5
    div ecx
    cvtsi2ss xmm1, edx
    mulss xmm1, [rel c_0p30]
    mulss xmm1, [rel c_0p25]     ; / 4.0
    addss xmm1, [rel c_0p35]
    xor edi, edi
    movss xmm0, [rel c_0p20]
    call trigger_foley
    jmp .synth_voices
.grid_t1:
    ; recompute / 6.0 cleanly: 0.30 + 0.40 * ((grid_step % 7) / 6.0)
    mov eax, [rel st_last_grid]
    xor edx, edx
    mov ecx, 7
    div ecx
    cvtsi2ss xmm1, edx
    mov eax, 6
    cvtsi2ss xmm2, eax
    divss xmm1, xmm2
    mulss xmm1, [rel c_0p40]
    addss xmm1, [rel c_0p30]
    xor edi, edi
    movss xmm0, [rel c_0p16]
    call trigger_foley

.synth_voices:
    mov dword [rel st_dryL], 0
    mov dword [rel st_dryR], 0
    call frand_bipolar_asm
    movss [rel st_noise], xmm0

    ; --- Step Upright Double Bass ---
    cmp dword [rel bv_st + BV_ACT], 0
    je .step_piano
    movss xmm0, [rel bv_st + BV_AGE]
    addss xmm0, [rel c_inv_sr]
    movss [rel bv_st + BV_AGE], xmm0
    movss xmm1, [rel bv_st + BV_TDPH]
    movss xmm2, [rel bv_st + BV_DPH]
    subss xmm1, xmm2
    mulss xmm1, [rel c_0p0045]
    addss xmm2, xmm1
    movss [rel bv_st + BV_DPH], xmm2
    addss xmm2, [rel bv_st + BV_PH]
    comiss xmm2, [rel c_tau]
    jbe .bv_ph_ok
    subss xmm2, [rel c_tau]
.bv_ph_ok:
    movss [rel bv_st + BV_PH], xmm2

    ; env = (1 - exp(-age * 320)) * exp(-age * 3.1)
    movss xmm0, [rel bv_st + BV_AGE]
    mulss xmm0, [rel c_neg320]
    call expf_x87
    movss xmm1, [rel c_1]
    subss xmm1, xmm0
    movss [rsp + 12], xmm1
    movss xmm0, [rel bv_st + BV_AGE]
    mulss xmm0, [rel c_neg3p1]
    call expf_x87
    mulss xmm0, [rsp + 12]
    mulss xmm0, [rel bv_st + BV_AMP]
    movss [rsp + 12], xmm0     ; env * amp

    movss xmm0, [rel bv_st + BV_AGE]
    mulss xmm0, [rel c_neg16]
    call expf_x87
    movss [rsp + 16], xmm0     ; br

    ; thump = sin(age * TAU * 108) * exp(-age * 110) * 0.22
    movss xmm0, [rel bv_st + BV_AGE]
    mulss xmm0, [rel c_tau]
    mulss xmm0, [rel c_108]
    call sinf_x87
    movss [rsp + 20], xmm0
    movss xmm0, [rel bv_st + BV_AGE]
    mulss xmm0, [rel c_neg110]
    call expf_x87
    mulss xmm0, [rsp + 20]
    mulss xmm0, [rel c_0p22]
    movss [rsp + 20], xmm0     ; thump

    movss xmm0, [rel bv_st + BV_PH]
    call sinf_x87
    mulss xmm0, [rel c_0p78]
    addss xmm0, [rsp + 20]
    movss [rsp + 20], xmm0

    movss xmm0, [rel bv_st + BV_PH]
    addss xmm0, xmm0
    call sinf_x87
    mulss xmm0, [rsp + 16]
    mulss xmm0, [rel c_0p28]
    addss xmm0, [rsp + 20]
    movss [rsp + 20], xmm0

    movss xmm0, [rel bv_st + BV_PH]
    mulss xmm0, [rel c_3]
    call sinf_x87
    movss xmm1, [rsp + 16]
    mulss xmm1, xmm1
    mulss xmm0, xmm1
    mulss xmm0, [rel c_0p09]
    addss xmm0, [rsp + 20]
    mulss xmm0, [rsp + 12]     ; sig

    movss xmm1, xmm0
    mulss xmm1, [rel c_0p53]
    addss xmm1, [rel st_dryL]
    movss [rel st_dryL], xmm1
    mulss xmm0, [rel c_0p47]
    addss xmm0, [rel st_dryR]
    movss [rel st_dryR], xmm0

    movss xmm0, [rel bv_st + BV_AGE]
    comiss xmm0, [rel c_2p2]
    jbe .step_piano
    mov dword [rel bv_st + BV_ACT], 0

.step_piano:
    xor r14d, r14d
.pv_loop:
    mov eax, r14d
    shl eax, 5
    lea r15, [rel pv_arr]
    add r15, rax
    cmp dword [r15 + PV_ACT], 0
    je .pv_next
    movss xmm0, [r15 + PV_AGE]
    addss xmm0, [rel c_inv_sr]
    movss [r15 + PV_AGE], xmm0
    movss xmm1, [r15 + PV_PH]
    addss xmm1, [r15 + PV_DPH]
    comiss xmm1, [rel c_tau]
    jbe .pv_ph_ok
    subss xmm1, [rel c_tau]
.pv_ph_ok:
    movss [r15 + PV_PH], xmm1

    ; env = (1 - exp(-age * 420)) * exp(-age * (1/dur) * 2.2)
    mulss xmm0, [rel c_neg420]
    call expf_x87
    movss xmm1, [rel c_1]
    subss xmm1, xmm0
    movss [rsp + 12], xmm1
    movss xmm0, [r15 + PV_AGE]
    divss xmm0, [r15 + PV_DUR]
    mulss xmm0, [rel c_2p2]
    xorps xmm1, xmm1
    subss xmm1, xmm0
    movaps xmm0, xmm1
    call expf_x87
    mulss xmm0, [rsp + 12]
    mulss xmm0, [r15 + PV_AMP]
    movss [rsp + 12], xmm0     ; env * amp

    movss xmm0, [r15 + PV_AGE]
    mulss xmm0, [rel c_neg9p5]
    call expf_x87
    movss [rsp + 16], xmm0     ; br

    movss xmm0, [r15 + PV_AGE]
    mulss xmm0, [rel c_neg240]
    call expf_x87
    mulss xmm0, [rel st_noise]
    mulss xmm0, [rel c_0p12]
    movss [rsp + 20], xmm0     ; hammer

    movss xmm0, [r15 + PV_PH]
    call sinf_x87
    addss xmm0, [rsp + 20]
    movss [rsp + 20], xmm0

    movss xmm0, [r15 + PV_PH]
    addss xmm0, xmm0
    call sinf_x87
    mulss xmm0, [rsp + 16]
    mulss xmm0, [rel c_0p36]
    addss xmm0, [rsp + 20]
    movss [rsp + 20], xmm0

    movss xmm0, [r15 + PV_PH]
    mulss xmm0, [rel c_3]
    call sinf_x87
    movss xmm1, [rsp + 16]
    mulss xmm1, xmm1
    mulss xmm0, xmm1
    mulss xmm0, [rel c_0p14]
    addss xmm0, [rsp + 20]
    movss [rsp + 20], xmm0

    mov eax, 4
    cvtsi2ss xmm0, eax
    mulss xmm0, [r15 + PV_PH]
    call sinf_x87
    movss xmm1, [rsp + 16]
    mulss xmm1, xmm1
    mulss xmm1, [rsp + 16]
    mulss xmm0, xmm1
    mulss xmm0, [rel c_0p04]
    addss xmm0, [rsp + 20]
    mulss xmm0, [rsp + 12]     ; sig

    movss xmm1, [rel c_1]
    subss xmm1, [r15 + PV_PAN]
    mulss xmm1, xmm0
    addss xmm1, [rel st_dryL]
    movss [rel st_dryL], xmm1
    mulss xmm0, [r15 + PV_PAN]
    addss xmm0, [rel st_dryR]
    movss [rel st_dryR], xmm0

    movss xmm0, [r15 + PV_DUR]
    mulss xmm0, [rel c_2p8]
    movss xmm1, [r15 + PV_AGE]
    comiss xmm1, xmm0
    jbe .pv_next
    mov dword [r15 + PV_ACT], 0
.pv_next:
    inc r14d
    cmp r14d, PV_MAX
    jb .pv_loop

    ; --- Step Ride Cymbal ---
    xor r14d, r14d
.rv_loop:
    imul eax, r14d, RV_STRIDE
    lea r15, [rel rv_arr]
    add r15, rax
    cmp dword [r15 + RV_ACT], 0
    je .rv_next
    movss xmm0, [r15 + RV_T]
    addss xmm0, [rel c_inv_sr]
    movss [r15 + RV_T], xmm0

    mulss xmm0, [rel c_neg900]
    call expf_x87
    movss xmm1, [rel c_1]
    subss xmm1, xmm0
    movss [rsp + 12], xmm1
    movss xmm0, [r15 + RV_T]
    mulss xmm0, [r15 + RV_DEC]
    xorps xmm1, xmm1
    subss xmm1, xmm0
    movaps xmm0, xmm1
    call expf_x87
    mulss xmm0, [rsp + 12]
    mulss xmm0, [r15 + RV_AMP]
    movss [rsp + 12], xmm0     ; env * amp

    mov dword [rsp + 16], 0    ; metal = 0.0
    xor ecx, ecx               ; k = 0..6
.rv_k:
    mov [rsp + 24], ecx
    movss xmm0, [r15 + RV_FREQS + rcx * 4]
    mulss xmm0, [rel c_tau_div_sr]
    addss xmm0, [r15 + RV_PHASES + rcx * 4]
    comiss xmm0, [rel c_tau]
    jbe .rv_ph_ok
    subss xmm0, [rel c_tau]
.rv_ph_ok:
    movss [r15 + RV_PHASES + rcx * 4], xmm0
    call sinf_x87
    mov ecx, [rsp + 24]
    cvtsi2ss xmm1, ecx
    mulss xmm1, [rel c_0p025]
    movss xmm2, [rel c_0p28]
    subss xmm2, xmm1
    mulss xmm0, xmm2
    addss xmm0, [rsp + 16]
    movss [rsp + 16], xmm0
    inc ecx
    cmp ecx, 7
    jb .rv_k

    ; stick + shimmer
    movss xmm0, [r15 + RV_T]
    mulss xmm0, [rel c_neg320]
    call expf_x87
    mulss xmm0, [rel st_noise]
    mulss xmm0, [rel c_0p45]
    movss [rsp + 20], xmm0

    movss xmm0, [r15 + RV_T]
    mulss xmm0, [r15 + RV_DEC]
    mulss xmm0, [rel c_1p4]
    xorps xmm1, xmm1
    subss xmm1, xmm0
    movaps xmm0, xmm1
    call expf_x87
    mulss xmm0, [rel st_noise]
    mulss xmm0, [rel c_0p25]
    addss xmm0, [rsp + 20]
    movss xmm1, [rsp + 16]
    mulss xmm1, [rel c_0p55]
    addss xmm0, xmm1
    mulss xmm0, [rsp + 12]

    movss xmm1, [rel c_1]
    subss xmm1, [r15 + RV_PAN]
    mulss xmm1, xmm0
    addss xmm1, [rel st_dryL]
    movss [rel st_dryL], xmm1
    mulss xmm0, [r15 + RV_PAN]
    addss xmm0, [rel st_dryR]
    movss [rel st_dryR], xmm0

    movss xmm0, [r15 + RV_T]
    comiss xmm0, [rel c_1p4]
    jbe .rv_next
    mov dword [r15 + RV_ACT], 0
.rv_next:
    inc r14d
    cmp r14d, RV_MAX
    jb .rv_loop

    ; --- Step Kick, Snare, Hat, Tom ---
    xor r14d, r14d
.dv_loop:
    imul eax, r14d, DV_STRIDE
    lea r15, [rel drums_arr]
    add r15, rax
    cmp dword [r15 + DV_ACT], 0
    je .dv_next
    movss xmm0, [r15 + DV_T]
    addss xmm0, [rel c_inv_sr]
    movss [r15 + DV_T], xmm0

    mulss xmm0, [rel c_neg1100]
    call expf_x87
    movss xmm1, [rel c_1]
    subss xmm1, xmm0
    movss [rsp + 12], xmm1
    movss xmm0, [r15 + DV_T]
    mulss xmm0, [r15 + DV_DEC]
    xorps xmm1, xmm1
    subss xmm1, xmm0
    movaps xmm0, xmm1
    call expf_x87
    mulss xmm0, [rsp + 12]
    mulss xmm0, [r15 + DV_AMP]
    movss [rsp + 12], xmm0     ; env * amp

    movss xmm0, [r15 + DV_T]
    mulss xmm0, [rel c_neg55]
    call expf_x87
    movss xmm1, [r15 + DV_F0]
    subss xmm1, [r15 + DV_F1]
    mulss xmm0, xmm1
    addss xmm0, [r15 + DV_F1]  ; f
    movss [rsp + 16], xmm0

    mulss xmm0, [rel c_tau_div_sr]
    addss xmm0, [r15 + DV_PH1]
    comiss xmm0, [rel c_tau]
    jbe .dv_p1_ok
    subss xmm0, [rel c_tau]
.dv_p1_ok:
    movss [r15 + DV_PH1], xmm0

    movss xmm0, [rsp + 16]
    mulss xmm0, [rel c_1p62]
    mulss xmm0, [rel c_tau_div_sr]
    addss xmm0, [r15 + DV_PH2]
    comiss xmm0, [rel c_tau]
    jbe .dv_p2_ok
    subss xmm0, [rel c_tau]
.dv_p2_ok:
    movss [r15 + DV_PH2], xmm0

    ; body = sin(p1) + 0.35 * sin(p2) * exp(-t * 25)
    movss xmm0, [r15 + DV_PH1]
    call sinf_x87
    movss [rsp + 16], xmm0
    movss xmm0, [r15 + DV_PH2]
    call sinf_x87
    mulss xmm0, [rel c_0p35]
    movss [rsp + 20], xmm0
    movss xmm0, [r15 + DV_T]
    mulss xmm0, [rel c_neg25]
    call expf_x87
    mulss xmm0, [rsp + 20]
    addss xmm0, [rsp + 16]     ; body
    movss xmm1, [r15 + DV_NOISE]
    mulss xmm1, [rel c_0p55]
    movss xmm2, [rel c_1]
    subss xmm2, xmm1
    mulss xmm0, xmm2
    movss [rsp + 16], xmm0

    ; rim = rim_amt * sin(t * TAU * 1050) * exp(-t * 140)
    movss xmm0, [r15 + DV_T]
    mulss xmm0, [rel c_tau]
    mulss xmm0, [rel c_1050]
    call sinf_x87
    movss [rsp + 20], xmm0
    movss xmm0, [r15 + DV_T]
    mulss xmm0, [rel c_neg140]
    call expf_x87
    mulss xmm0, [rsp + 20]
    mulss xmm0, [r15 + DV_RIM]
    addss xmm0, [rsp + 16]

    ; hp_n = noise - 0.78 * hp_prev
    movss xmm1, [r15 + DV_HPP]
    mulss xmm1, [rel c_0p78]
    movss xmm2, [rel st_noise]
    movss [r15 + DV_HPP], xmm2
    subss xmm2, xmm1
    mulss xmm2, [r15 + DV_NOISE]
    addss xmm0, xmm2
    mulss xmm0, [rsp + 12]

    movss xmm1, [rel c_1]
    subss xmm1, [r15 + DV_PAN]
    mulss xmm1, xmm0
    addss xmm1, [rel st_dryL]
    movss [rel st_dryL], xmm1
    mulss xmm0, [r15 + DV_PAN]
    addss xmm0, [rel st_dryR]
    movss [rel st_dryR], xmm0

    movss xmm0, [r15 + DV_T]
    comiss xmm0, [rel c_0p65]
    jbe .dv_next
    mov dword [r15 + DV_ACT], 0
.dv_next:
    inc r14d
    cmp r14d, 4
    jb .dv_loop

    ; --- Step Letterpress Foley ---
    xor r14d, r14d
.fv_loop:
    mov eax, r14d
    shl eax, 5
    lea r15, [rel fv_arr]
    add r15, rax
    cmp dword [r15 + FV_ACT], 0
    je .fv_next
    movss xmm0, [r15 + FV_T]
    addss xmm0, [rel c_inv_sr]
    movss [r15 + FV_T], xmm0

    mov eax, [r15 + FV_KIND]
    test eax, eax
    jnz .fv_kind12
    ; kind 0: tick
    mulss xmm0, [rel c_neg260]
    call expf_x87
    movss [rsp + 12], xmm0
    movss xmm0, [r15 + FV_T]
    mulss xmm0, [rel c_tau]
    mulss xmm0, [rel c_2150]
    call sinf_x87
    mulss xmm0, [rel c_0p6]
    movss [rsp + 16], xmm0
    movss xmm0, [r15 + FV_T]
    mulss xmm0, [rel c_tau]
    mulss xmm0, [rel c_4350]
    call sinf_x87
    mulss xmm0, [rel c_0p35]
    addss xmm0, [rsp + 16]
    movss xmm1, [rel st_noise]
    mulss xmm1, [rel c_0p35]
    addss xmm0, xmm1
    mulss xmm0, [rsp + 12]
    mulss xmm0, [r15 + FV_AMP]
    movss xmm2, [r15 + FV_T]
    comiss xmm2, [rel c_0p06f]
    jbe .fv_mix
    mov dword [r15 + FV_ACT], 0
    jmp .fv_mix

.fv_kind12:
    cmp eax, 1
    jne .fv_kind2
    ; kind 1: platen slam
    mulss xmm0, [rel c_neg36]
    call expf_x87
    movss [rsp + 12], xmm0     ; env
    movss xmm0, [r15 + FV_T]
    mulss xmm0, [rel c_neg70]
    call expf_x87
    mulss xmm0, [rel c_78]
    addss xmm0, [rel c_48]
    mulss xmm0, [rel c_tau_div_sr]
    addss xmm0, [r15 + FV_PH]
    movss [r15 + FV_PH], xmm0
    call sinf_x87
    mulss xmm0, [rsp + 12]
    movss [rsp + 16], xmm0

    movss xmm0, [r15 + FV_T]
    mulss xmm0, [rel c_neg160]
    call expf_x87
    movss xmm1, [rel st_noise]
    movss xmm2, [r15 + FV_HPP]
    movss [r15 + FV_HPP], xmm1
    mulss xmm2, [rel c_0p6]
    subss xmm1, xmm2
    mulss xmm0, xmm1
    mulss xmm0, [rel c_0p55]
    addss xmm0, [rsp + 16]
    mulss xmm0, [r15 + FV_AMP]
    movss xmm2, [r15 + FV_T]
    comiss xmm2, [rel c_0p28f]
    jbe .fv_mix
    mov dword [r15 + FV_ACT], 0
    jmp .fv_mix

.fv_kind2:
    ; kind 2: paper swish
    mulss xmm0, [rel c_inv_0p22]
    minss xmm0, [rel c_1]
    mulss xmm0, [rel c_pi]
    call sinf_x87
    movss xmm1, [rel st_noise]
    movss xmm2, [r15 + FV_LPP]
    subss xmm1, xmm2
    mulss xmm1, [rel c_0p22]
    addss xmm2, xmm1
    movss [r15 + FV_LPP], xmm2
    movss xmm3, [r15 + FV_HPP]
    movss [r15 + FV_HPP], xmm2
    mulss xmm3, [rel c_0p80]
    subss xmm2, xmm3
    mulss xmm0, xmm0
    mulss xmm0, xmm2
    mulss xmm0, [r15 + FV_AMP]
    mulss xmm0, [rel c_1p6]
    movss xmm2, [r15 + FV_T]
    comiss xmm2, [rel c_0p22]
    jbe .fv_mix
    mov dword [r15 + FV_ACT], 0

.fv_mix:
    movss xmm1, [rel c_1]
    subss xmm1, [r15 + FV_PAN]
    mulss xmm1, xmm0
    addss xmm1, [rel st_dryL]
    movss [rel st_dryL], xmm1
    mulss xmm0, [r15 + FV_PAN]
    addss xmm0, [rel st_dryR]
    movss [rel st_dryR], xmm0

.fv_next:
    inc r14d
    cmp r14d, FV_MAX
    jb .fv_loop

    ; --- Zurich early reflections + DC block + master envelope ---
    mov eax, [rel st_room_idx]
    mov ecx, eax
    sub ecx, 792
    and ecx, 2047              ; tap1
    mov edx, eax
    sub edx, 1344
    and edx, 2047              ; tap2

    lea rsi, [rel roomR]
    lea rdi, [rel roomL]
    movss xmm0, [rsi + rcx * 4]
    mulss xmm0, [rel c_0p08]
    movss xmm1, [rdi + rdx * 4]
    mulss xmm1, [rel c_0p06]
    addss xmm0, xmm1           ; wetL

    movss xmm2, [rdi + rcx * 4]
    mulss xmm2, [rel c_0p08]
    movss xmm3, [rsi + rdx * 4]
    mulss xmm3, [rel c_0p06]
    addss xmm2, xmm3           ; wetR

    movss xmm4, xmm0
    mulss xmm4, [rel c_0p15]
    addss xmm4, [rel st_dryL]
    movss [rdi + rax * 4], xmm4

    movss xmm4, xmm2
    mulss xmm4, [rel c_0p15]
    addss xmm4, [rel st_dryR]
    movss [rsi + rax * 4], xmm4

    inc eax
    and eax, 2047
    mov [rel st_room_idx], eax

    addss xmm0, [rel st_dryL]  ; mixL
    addss xmm2, [rel st_dryR]  ; mixR

    ; DC blocker
    movss xmm1, [rel st_dc_yL]
    mulss xmm1, [rel c_0p9974]
    addss xmm1, xmm0
    subss xmm1, [rel st_dc_xL]
    movss [rel st_dc_xL], xmm0
    movss [rel st_dc_yL], xmm1 ; outL

    movss xmm3, [rel st_dc_yR]
    mulss xmm3, [rel c_0p9974]
    addss xmm3, xmm2
    subss xmm3, [rel st_dc_xR]
    movss [rel st_dc_xR], xmm2
    movss [rel st_dc_yR], xmm3 ; outR

    ; Master envelope
    movss xmm4, [rel c_1]
    cmp r13d, 720
    jae .env_chk_tail
    cvtsi2ss xmm4, r13d
    mulss xmm4, [rel c_inv_720]
    jmp .env_apply
.env_chk_tail:
    cmp r13d, 2966400
    jb .env_apply
    cmp r13d, 3060000
    jae .env_zero
    mov eax, 3060000
    sub eax, r13d
    cvtsi2ss xmm4, eax
    mulss xmm4, [rel c_inv_93600]
    mulss xmm4, xmm4
    jmp .env_apply
.env_zero:
    xorps xmm4, xmm4
.env_apply:
    mulss xmm4, [rel c_0p92]
    mulss xmm1, xmm4
    mulss xmm3, xmm4

    movss [rbx + r13 * 8 + 0], xmm1
    movss [rbx + r13 * 8 + 4], xmm3

    inc r13d
    cmp r13d, AUDIO_FRAMES
    jb .sample_loop

    mov rdi, rbx
    mov rsi, AUDIO_FLOATS
    call master_soft_limit_asm

    add rsp, 40
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret
