; Pure x86-64 NASM 48 kHz Stereo Procedural Score & Atmospheric SFX Synthesizer
; Zero libc, zero libm — uses hardware x87 (fsin, fldl2e/f2xm1/fscale) & SSE2.

%define AUDIO_SAMPLE_RATE 48000
%define AUDIO_DURATION_SEC 72
%define AUDIO_TOTAL_FRAMES (AUDIO_SAMPLE_RATE * AUDIO_DURATION_SEC)
%define D0 1429
%define D1 1877
%define D2 2447
%define D3 3163

section .bss
    rb0: resd D0
    rb1: resd D1
    rb2: resd D2
    rb3: resd D3

section .rodata
    align 16
    c_abs_mask:  dd 0x7FFFFFFF, 0, 0, 0
    c_tau:       dd 6.28318530718
    c_dt:        dd 0.0000208333333333  ; 1.0 / 48000.0
    c_sr:        dd 48000.0
    c_zero:      dd 0.0
    c_half:      dd 0.5
    c_one:       dd 1.0
    c_two:       dd 2.0
    c_three:     dd 3.0
    c_nine:      dd 9.0
    c_440:       dd 440.0
    c_69:        dd 69.0
    c_ln2_12:    dd 0.05776226505
    c_qtr:       dd 0.25
    c_rand_sc:   dd 4.65661287e-10
    c_exp_min:   dd -87.0
    c_tanh_lim:  dd 9.0
    c_tanh_sm:   dd 0.001
    c_third:     dd 0.333333333
    c_7p6:       dd 7.6
    c_4p6:       dd 4.6
    c_1p1:       dd 1.1
    c_0022:      dd 0.0022
    c_065:       dd 0.65
    c_035:       dd 0.35
    c_015:       dd 0.15
    c_085:       dd 0.85
    c_038:       dd 0.38
    c_v_gain:    dd 0.24, 0.18, 0.13, 0.13, 0.13
    c_detune:    dd 0.9962, 1.0, 1.0038
    c_pan_o:     dd -0.65, 0.0, 0.65
    c_4p0:       dd 4.0
    c_22p0:      dd 22.0
    c_20p0:      dd 20.0
    c_42p0:      dd 42.0
    c_53p0:      dd 53.0
    c_61p0:      dd 61.0
    c_54p0:      dd 54.0
    c_59p0:      dd 59.0
    c_63p0:      dd 63.0
    c_71p0:      dd 71.0
    c_260:       dd 260.0
    c_420:       dd 420.0
    c_1200:      dd 1200.0
    c_550:       dd 550.0
    c_680:       dd 680.0
    c_001:       dd 0.01
    c_1p5:       dd 1.5
    c_2p0:       dd 2.0
    c_16p0:      dd 16.0
    c_49p0:      dd 49.0
    c_54p5:      dd 54.5
    c_n5p2:      dd -5.2
    c_028:       dd 0.28
    c_58p0:      dd 58.0
    c_68p5:      dd 68.5
    c_71p5:      dd 71.5
    c_0001:      dd 0.001
    c_2p25:      dd 2.25
    c_055:       dd 0.55
    c_n1p45:     dd -1.45
    c_0035:      dd 0.035
    c_011:       dd 0.11
    c_030:       dd 0.30
    c_040:       dd 0.40
    c_072:       dd 0.72
    c_pk0:       dd 0.99765
    c_pk0w:      dd 0.0990460
    c_pk1:       dd 0.96300
    c_pk1w:      dd 0.2965164
    c_pk2:       dd 0.57000
    c_pk2w:      dd 1.0526913
    c_pkw:       dd 0.1848
    c_016:       dd 0.16
    c_220:       dd 220.0
    c_180:       dd 180.0
    c_045:       dd 0.45
    c_52p0:      dd 52.0
    c_60p0:      dd 60.0
    c_18p0:      dd 18.0
    c_38p0:      dd 38.0
    c_0005:      dd 0.005
    c_540:       dd 540.0
    c_280:       dd 280.0
    c_44p0:      dd 44.0
    c_62p0:      dd 62.0
    c_17p0:      dd 17.0
    c_24p0:      dd 24.0
    c_26p0:      dd 26.0
    c_042:       dd 0.42
    c_010:       dd 0.10
    c_037:       dd 0.37
    c_4p5:       dd 4.5
    c_n22p0:     dd -22.0
    c_n2p6:      dd -2.6
    c_n0p95:     dd -0.95
    c_036:       dd 0.36
    c_048:       dd 0.48
    c_046:       dd 0.46
    c_024:       dd 0.24
    c_022:       dd 0.22
    c_060:       dd 0.60
    c_078:       dd 0.78
    c_032:       dd 0.32
    c_69p8:      dd 69.8
    c_71p75:     dd 71.75
    c_71p92:     dd 71.92
    c_dc_a:      dd 0.9994
    c_out_max:   dd 0.999
    c_out_min:   dd -0.999

    chords:
        dd 26.0, 38.0, 45.0, 52.0, 53.0
        dd 22.0, 34.0, 45.0, 50.0, 57.0
        dd 31.0, 43.0, 50.0, 57.0, 58.0
        dd 33.0, 45.0, 52.0, 55.0, 62.0
        dd 26.0, 38.0, 45.0, 53.0, 60.0
        dd 24.0, 36.0, 43.0, 50.0, 58.0
        dd 26.0, 38.0, 45.0, 54.0, 61.0
        dd 26.0, 38.0, 45.0, 54.0, 64.0

    arp_notes:
        dd 74.0, 78.0, 81.0, 85.0, 88.0, 93.0

    th_air: dd 0.14
    th_low: dd 0.012
    th_dc: dd 0.003
    th_body: dd 6.0
    th_roll: dd 16.0
    ; Arrival times include propagation from the visible discharge.
    thunders:
        dd 13.27, 0.35, -0.25, 0.25
        dd 29.31, 0.55,  0.30, 0.45
        dd 37.91, 0.85, -0.35, 0.85
        dd 42.05, 0.90,  0.20, 0.95
        dd 44.17, 1.25,  0.05, 1.00
        dd 49.21, 0.95, -0.15, 0.90
        dd 57.54, 0.40,  0.10, 0.18

section .text

; float sin_ss(float x) : xmm0 -> xmm0
sin_ss:
    sub     rsp, 8
    movss   [rsp], xmm0
    fld     dword [rsp]
    fsin
    fstp    dword [rsp]
    movss   xmm0, [rsp]
    add     rsp, 8
    ret

; float exp_ss(float x) : xmm0 -> xmm0
exp_ss:
    comiss  xmm0, [rel c_exp_min]
    jbe     .zero
    sub     rsp, 8
    movss   [rsp], xmm0
    fld     dword [rsp]
    fldl2e
    fmulp   st1, st0
    fld     st0
    frndint
    fsub    st1, st0
    fxch    st1
    f2xm1
    fld1
    faddp   st1, st0
    fscale
    fstp    st1
    fstp    dword [rsp]
    movss   xmm0, [rsp]
    add     rsp, 8
    ret
.zero:
    xorps   xmm0, xmm0
    ret

; float tanh_ss(float x) : xmm0 -> xmm0
tanh_ss:
    movss   xmm1, [rel c_tanh_lim]
    minss   xmm0, xmm1
    movss   xmm2, xmm0
    xorps   xmm0, xmm0
    subss   xmm0, xmm1          ; -9.0
    maxss   xmm0, xmm2          ; clamped x
    movaps  xmm1, xmm0
    andps   xmm1, [rel c_abs_mask]
    comiss  xmm1, [rel c_tanh_sm]
    jb      .small
    movaps  xmm1, xmm0
    addss   xmm0, xmm1          ; 2*x
    call    exp_ss
    movaps  xmm1, xmm0
    subss   xmm0, [rel c_one]
    addss   xmm1, [rel c_one]
    divss   xmm0, xmm1
    ret
.small:
    movaps  xmm1, xmm0
    mulss   xmm1, xmm1
    mulss   xmm1, [rel c_third]
    movss   xmm2, [rel c_one]
    subss   xmm2, xmm1
    mulss   xmm0, xmm2
    ret

; float smoothstep_ss(float a=xmm0, float b=xmm1, float x=xmm2) -> xmm0
smoothstep_ss:
    subss   xmm2, xmm0
    subss   xmm1, xmm0
    divss   xmm2, xmm1
    xorps   xmm0, xmm0
    maxss   xmm2, xmm0
    minss   xmm2, [rel c_one]
    movss   xmm0, [rel c_three]
    movss   xmm1, [rel c_two]
    mulss   xmm1, xmm2
    subss   xmm0, xmm1
    mulss   xmm0, xmm2
    mulss   xmm0, xmm2
    ret

; float midi_hz_ss(float m=xmm0) -> xmm0
midi_hz_ss:
    subss   xmm0, [rel c_69]
    mulss   xmm0, [rel c_ln2_12]
    call    exp_ss
    mulss   xmm0, [rel c_440]
    ret

; float fmod_ss(float x=xmm0, float y=xmm1) -> xmm0 (x>=0, y>0)
fmod_ss:
    movaps  xmm2, xmm0
    divss   xmm2, xmm1
    cvttss2si eax, xmm2
    cvtsi2ss xmm2, eax
    mulss   xmm2, xmm1
    subss   xmm0, xmm2
    ret

; Stack frame offsets relative to rbp for render_audio_buffer
%define S_OUT       8
%define S_FRAMES    16
%define S_SFX       24
%define S_RNG       28
%define S_PH        88      ; 15*4 = 60 bytes (rbp-88..rbp-29)
%define S_CH_PH     104     ; 4*4 = 16 bytes (rbp-104..rbp-89)
%define S_CH_MOD    120     ; 4*4 = 16 bytes (rbp-120..rbp-105)
%define S_PULSE_PH  128
%define S_LP_L      132
%define S_LP_R      136
%define S_PINK0     140
%define S_PINK1     144
%define S_PINK2     148
%define S_WLP1      152
%define S_WBP1      156
%define S_WLP2      160
%define S_WBP2      164
%define S_AIR       168
%define S_MID       332
%define S_LOW       336
%define S_DEEP      340
%define S_DC        344
%macro thunder_pole 3
    movss   xmm0, [rbp - %1]
    subss   xmm0, [rbp - %2]
    mulss   xmm0, [rel %3]
    addss   xmm0, [rbp - %2]
    movss   [rbp - %2], xmm0
%endmacro
%define S_RD0       172
%define S_RD1       176
%define S_RD2       180
%define S_RD3       184
%define S_DCXL      188
%define S_DCYL      192
%define S_DCXR      196
%define S_DCYR      200
%define S_I0        204
%define S_I1        208
%define S_I2        212
%define S_I3        216
%define S_T         220
%define S_BAR       224
%define S_NBAR      228
%define S_GLIDE     232
%define S_STRL      236
%define S_STRR      240
%define S_MUSL      244
%define S_MUSR      248
%define S_SFXL      252
%define S_SFXR      256
%define S_W         260
%define S_PINK      264
%define S_SUBP      268
%define S_ACT4      272
%define S_VGAIN     276
%define S_VIB       280
%define S_F0        284
%define S_T0        288
%define S_T1        292
%define S_T2        296
%define S_T3        300
%define S_FRAME_SZ  320

; void render_audio_buffer(float *out=rdi, uint64_t total_frames=rsi, int include_sfx=edx)
render_audio_buffer:
    push    rbp
    push    rbx
    push    r12
    push    r13
    push    r14
    push    r15
    mov     rbp, rsp
    sub     rsp, 360                ; 8 (ret) + 48 (6 regs) + 360 = 416 (16-byte aligned)

    mov     [rbp - S_OUT], rdi
    mov     [rbp - S_FRAMES], rsi
    mov     [rbp - S_SFX], edx

    ; Zero local state block [rbp - 360 .. rbp - 29]
    lea     rdi, [rbp - 360]
    xor     eax, eax
    mov     ecx, (360 - 28) / 4
    rep     stosd

    ; Zero reverb buffers rb0..rb3
    lea     rdi, [rel rb0]
    mov     ecx, D0 + D1 + D2 + D3
    rep     stosd

    mov     dword [rbp - S_RNG], 0x54484552
    xor     r12d, r12d              ; r12 = sample frame n

.sample_loop:
    cmp     r12, [rbp - S_FRAMES]
    jae     .done

    ; t = (float)n * dt
    cvtsi2ss xmm0, r12
    mulss   xmm0, [rel c_dt]
    movss   [rbp - S_T], xmm0

    ; bar = min((int)(t / 9.0f), 7)
    divss   xmm0, [rel c_nine]
    cvttss2si eax, xmm0
    cmp     eax, 7
    jle     .bar_ok
    mov     eax, 7
.bar_ok:
    mov     [rbp - S_BAR], eax
    mov     ecx, eax
    cmp     eax, 7
    jge     .nbar_7
    inc     ecx
.nbar_7:
    mov     [rbp - S_NBAR], ecx

    ; bar_t = t - bar * 9.0
    cvtsi2ss xmm1, eax
    mulss   xmm1, [rel c_nine]
    movss   xmm2, [rbp - S_T]
    subss   xmm2, xmm1
    movss   xmm0, [rel c_7p6]
    movss   xmm1, [rel c_nine]
    call    smoothstep_ss
    movss   [rbp - S_GLIDE], xmm0

    xorps   xmm0, xmm0
    movss   [rbp - S_STRL], xmm0
    movss   [rbp - S_STRR], xmm0

    ; 5 voices x 3 detuned oscillators
    xor     r13d, r13d              ; v = 0..4
.voice_loop:
    mov     eax, [rbp - S_BAR]
    imul    eax, 5
    add     eax, r13d
    lea     rbx, [rel chords]
    movss   xmm0, [rbx + rax*4]
    mov     ecx, [rbp - S_NBAR]
    imul    ecx, 5
    add     ecx, r13d
    movss   xmm1, [rbx + rcx*4]
    movss   xmm2, [rbp - S_GLIDE]
    movss   xmm3, [rel c_one]
    subss   xmm3, xmm2
    mulss   xmm0, xmm3
    mulss   xmm1, xmm2
    addss   xmm0, xmm1
    call    midi_hz_ss
    movss   [rbp - S_F0], xmm0

    ; vib = (v >= 2) ? 1 + 0.0022*sin(TAU*4.6*t + v*1.1) : 1
    movss   xmm0, [rel c_one]
    cmp     r13d, 2
    jl      .no_vib
    movss   xmm0, [rbp - S_T]
    mulss   xmm0, [rel c_tau]
    mulss   xmm0, [rel c_4p6]
    cvtsi2ss xmm1, r13d
    mulss   xmm1, [rel c_1p1]
    addss   xmm0, xmm1
    call    sin_ss
    mulss   xmm0, [rel c_0022]
    addss   xmm0, [rel c_one]
.no_vib:
    movss   [rbp - S_VIB], xmm0

    lea     rax, [rel c_v_gain]
    movss   xmm0, [rax + r13*4]
    movss   [rbp - S_VGAIN], xmm0

    xor     r14d, r14d              ; o = 0..2
.osc_loop:
    lea     rax, [rel c_detune]
    movss   xmm0, [rbp - S_F0]
    mulss   xmm0, [rax + r14*4]
    mulss   xmm0, [rbp - S_VIB]
    mulss   xmm0, [rel c_dt]

    mov     eax, r13d
    imul    eax, 3
    add     eax, r14d
    lea     rbx, [rbp - S_PH]
    addss   xmm0, [rbx + rax*4]
    comiss  xmm0, [rel c_one]
    jb      .ph_ok
    subss   xmm0, [rel c_one]
.ph_ok:
    movss   [rbx + rax*4], xmm0
    movaps  xmm4, xmm0              ; save ph

    ; warm_saw(ph): s = 2*ph - 1; s - 0.25*s^3
    movss   xmm5, xmm4
    addss   xmm5, xmm5
    subss   xmm5, [rel c_one]
    movaps  xmm6, xmm5
    mulss   xmm6, xmm5
    mulss   xmm6, xmm5
    mulss   xmm6, [rel c_qtr]
    subss   xmm5, xmm6              ; xmm5 = warm_saw(ph)

    cmp     r13d, 0
    jne     .osc_saw_only
    movaps  xmm0, xmm4
    mulss   xmm0, [rel c_tau]
    movss   [rbp - 304], xmm5       ; save warm_saw across sin_ss
    call    sin_ss
    mulss   xmm0, [rel c_065]
    movss   xmm5, [rbp - 304]
    mulss   xmm5, [rel c_035]
    addss   xmm5, xmm0
.osc_saw_only:
    lea     rax, [rel c_pan_o]
    movss   xmm1, [rax + r14*4]
    movss   xmm2, [rel c_085]
    cmp     r13d, 0
    jne     .pan_sc
    movss   xmm2, [rel c_015]
.pan_sc:
    mulss   xmm1, xmm2              ; p
    mulss   xmm1, [rel c_038]
    mulss   xmm5, [rbp - S_VGAIN]   ; sig * v_gain

    movss   xmm2, [rel c_half]
    subss   xmm2, xmm1
    mulss   xmm2, xmm5
    addss   xmm2, [rbp - S_STRL]
    movss   [rbp - S_STRL], xmm2

    movss   xmm3, [rel c_half]
    addss   xmm3, xmm1
    mulss   xmm3, xmm5
    addss   xmm3, [rbp - S_STRR]
    movss   [rbp - S_STRR], xmm3

    inc     r14d
    cmp     r14d, 3
    jl      .osc_loop

    inc     r13d
    cmp     r13d, 5
    jl      .voice_loop

    ; Dynamic low-pass cutoff sweep
    movss   xmm0, [rel c_4p0]
    movss   xmm1, [rel c_22p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    mulss   xmm0, [rel c_420]
    addss   xmm0, [rel c_260]
    movss   [rbp - 304], xmm0

    movss   xmm0, [rel c_20p0]
    movss   xmm1, [rel c_42p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    mulss   xmm0, [rel c_1200]
    addss   xmm0, [rbp - 304]
    movss   [rbp - 304], xmm0

    movss   xmm0, [rel c_53p0]
    movss   xmm1, [rel c_61p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    mulss   xmm0, [rel c_550]
    movss   xmm1, [rbp - 304]
    subss   xmm1, xmm0
    movss   [rbp - 304], xmm1

    movss   xmm0, [rel c_54p0]
    movss   xmm1, [rel c_59p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   [rbp - 308], xmm0
    movss   xmm0, [rel c_63p0]
    movss   xmm1, [rel c_71p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 308]
    mulss   xmm1, [rel c_680]
    addss   xmm1, [rbp - 304]       ; cutoff

    mulss   xmm1, [rel c_tau]
    mulss   xmm1, [rel c_dt]
    maxss   xmm1, [rel c_001]
    minss   xmm1, [rel c_065]       ; fc

    movss   xmm0, [rbp - S_STRL]
    subss   xmm0, [rbp - S_LP_L]
    mulss   xmm0, xmm1
    addss   xmm0, [rbp - S_LP_L]
    movss   [rbp - S_LP_L], xmm0

    movss   xmm0, [rbp - S_STRR]
    subss   xmm0, [rbp - S_LP_R]
    mulss   xmm0, xmm1
    addss   xmm0, [rbp - S_LP_R]
    movss   [rbp - S_LP_R], xmm0

    ; Sub-bass pulse
    xorps   xmm0, xmm0
    movss   [rbp - 304], xmm0
    movss   xmm2, [rbp - S_T]
    comiss  xmm2, [rel c_2p0]
    jbe     .no_pulse
    comiss  xmm2, [rel c_54p0]
    jae     .no_pulse
    movss   xmm0, [rel c_2p0]
    movss   xmm1, [rel c_16p0]
    call    smoothstep_ss
    movss   [rbp - 308], xmm0
    movss   xmm0, [rel c_49p0]
    movss   xmm1, [rel c_54p5]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 308]
    movss   [rbp - 308], xmm1       ; beat_amp

    movss   xmm0, [rbp - S_T]
    movss   xmm1, [rel c_1p5]
    call    fmod_ss
    ; A free-running oscillator needs an attack at each retrigger.
    movss   [rbp - 312], xmm0
    movaps  xmm2, xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel c_001]
    call    smoothstep_ss
    mulss   xmm0, [rbp - 308]
    movss   [rbp - 308], xmm0
    movss   xmm0, [rbp - 312]
    mulss   xmm0, [rel c_n5p2]
    call    exp_ss
    mulss   xmm0, [rbp - 308]
    mulss   xmm0, [rel c_028]
    movss   [rbp - 304], xmm0
.no_pulse:
    mov     eax, [rbp - S_BAR]
    imul    eax, 5
    lea     rbx, [rel chords]
    movss   xmm0, [rbx + rax*4]
    call    midi_hz_ss
    mulss   xmm0, [rel c_dt]
    addss   xmm0, [rbp - S_PULSE_PH]
    comiss  xmm0, [rel c_one]
    jb      .pph_ok
    subss   xmm0, [rel c_one]
.pph_ok:
    movss   [rbp - S_PULSE_PH], xmm0
    mulss   xmm0, [rel c_tau]
    call    sin_ss
    mulss   xmm0, [rbp - 304]
    movss   [rbp - S_SUBP], xmm0

    ; Act IV starlight FM chimes (54..71.5s)
    xorps   xmm0, xmm0
    movss   [rbp - 304], xmm0       ; chime_l
    movss   [rbp - 308], xmm0       ; chime_r

    movss   xmm0, [rel c_54p5]
    movss   xmm1, [rel c_58p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   [rbp - 312], xmm0
    movss   xmm0, [rel c_68p5]
    movss   xmm1, [rel c_71p5]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 312]
    movss   [rbp - S_ACT4], xmm1
    comiss  xmm1, [rel c_0001]
    jbe     .no_chimes

    xor     r13d, r13d              ; c = 0..3
.chime_loop:
    cvtsi2ss xmm1, r13d
    mulss   xmm1, [rel c_065]
    addss   xmm1, [rel c_2p25]      ; period
    movss   [rbp - 312], xmm1       ; period

    cvtsi2ss xmm0, r13d
    mulss   xmm0, [rel c_055]
    addss   xmm0, [rbp - S_T]
    call    fmod_ss
    movss   [rbp - 316], xmm0       ; ct

    movss   xmm0, [rbp - S_T]
    divss   xmm0, [rbp - 312]
    cvttss2si eax, xmm0
    lea     eax, [rax + r13*2]
    xor     edx, edx
    mov     ecx, 6
    div     ecx                     ; edx = idx % 6
    lea     rbx, [rel arp_notes]
    movss   xmm0, [rbx + rdx*4]
    call    midi_hz_ss
    movss   [rbp - 320], xmm0       ; cf

    movss   xmm0, [rbp - 316]
    mulss   xmm0, [rel c_n1p45]
    call    exp_ss
    movss   [rbp - 312], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel c_0035]
    movss   xmm2, [rbp - 316]
    call    smoothstep_ss
    mulss   xmm0, [rbp - 312]
    movss   [rbp - 312], xmm0       ; env

    movss   xmm1, [rbp - 320]
    mulss   xmm1, [rel c_dt]
    lea     rbx, [rbp - S_CH_PH]
    movss   xmm2, [rbx + r13*4]
    addss   xmm2, xmm1
    comiss  xmm2, [rel c_one]
    jb      .cph_ok
    subss   xmm2, [rel c_one]
.cph_ok:
    movss   [rbx + r13*4], xmm2

    addss   xmm1, xmm1
    lea     rbx, [rbp - S_CH_MOD]
    movss   xmm3, [rbx + r13*4]
    addss   xmm3, xmm1
    comiss  xmm3, [rel c_one]
    jb      .cmod_ok
    subss   xmm3, [rel c_one]
.cmod_ok:
    movss   [rbx + r13*4], xmm3

    movaps  xmm0, xmm3
    mulss   xmm0, [rel c_tau]
    call    sin_ss
    mulss   xmm0, [rel c_055]
    mulss   xmm0, [rbp - 312]       ; 0.55*env*sin(TAU*mod)
    lea     rbx, [rbp - S_CH_PH]
    movss   xmm1, [rbx + r13*4]
    mulss   xmm1, [rel c_tau]
    addss   xmm0, xmm1
    call    sin_ss                  ; fm
    mulss   xmm0, [rbp - 312]
    mulss   xmm0, [rbp - S_ACT4]
    mulss   xmm0, [rel c_011]
    movss   [rbp - 316], xmm0       ; fm*env*act4*0.11

    movss   xmm0, [rbp - S_T]
    mulss   xmm0, [rel c_030]
    cvtsi2ss xmm1, r13d
    addss   xmm0, xmm1
    call    sin_ss
    mulss   xmm0, [rel c_half]
    addss   xmm0, [rel c_half]
    movss   xmm1, [rel c_055]
    test    r13d, 1
    jnz     .pan_pos
    xorps   xmm1, xmm1
    subss   xmm1, [rel c_055]
.pan_pos:
    mulss   xmm0, xmm1
    mulss   xmm0, [rel c_040]       ; 0.4 * pan
    movss   xmm2, [rbp - 316]

    movss   xmm3, [rel c_half]
    subss   xmm3, xmm0
    mulss   xmm3, xmm2
    addss   xmm3, [rbp - 304]
    movss   [rbp - 304], xmm3

    movss   xmm4, [rel c_half]
    addss   xmm4, xmm0
    mulss   xmm4, xmm2
    addss   xmm4, [rbp - 308]
    movss   [rbp - 308], xmm4

    inc     r13d
    cmp     r13d, 4
    jl      .chime_loop
.no_chimes:

    ; mus_l / mus_r
    movss   xmm0, [rbp - S_LP_L]
    mulss   xmm0, [rel c_072]
    addss   xmm0, [rbp - S_SUBP]
    addss   xmm0, [rbp - 304]
    movss   [rbp - S_MUSL], xmm0

    movss   xmm0, [rbp - S_LP_R]
    mulss   xmm0, [rel c_072]
    addss   xmm0, [rbp - S_SUBP]
    addss   xmm0, [rbp - 308]
    movss   [rbp - S_MUSR], xmm0

    ; ---- Atmospheric SFX layer ----
    xorps   xmm0, xmm0
    movss   [rbp - S_SFXL], xmm0
    movss   [rbp - S_SFXR], xmm0
    cmp     dword [rbp - S_SFX], 0
    je      .no_sfx

    ; xorshift32
    mov     eax, [rbp - S_RNG]
    mov     ecx, eax
    shl     ecx, 13
    xor     eax, ecx
    mov     ecx, eax
    shr     ecx, 17
    xor     eax, ecx
    mov     ecx, eax
    shl     ecx, 5
    xor     eax, ecx
    mov     [rbp - S_RNG], eax
    cvtsi2ss xmm0, eax
    mulss   xmm0, [rel c_rand_sc]
    movss   [rbp - S_W], xmm0

    ; Paul Kellet pink noise
    movss   xmm1, [rbp - S_PINK0]
    mulss   xmm1, [rel c_pk0]
    movaps  xmm2, xmm0
    mulss   xmm2, [rel c_pk0w]
    addss   xmm1, xmm2
    movss   [rbp - S_PINK0], xmm1

    movss   xmm3, [rbp - S_PINK1]
    mulss   xmm3, [rel c_pk1]
    movaps  xmm2, xmm0
    mulss   xmm2, [rel c_pk1w]
    addss   xmm3, xmm2
    movss   [rbp - S_PINK1], xmm3

    movss   xmm4, [rbp - S_PINK2]
    mulss   xmm4, [rel c_pk2]
    movaps  xmm2, xmm0
    mulss   xmm2, [rel c_pk2w]
    addss   xmm4, xmm2
    movss   [rbp - S_PINK2], xmm4

    addss   xmm1, xmm3
    addss   xmm1, xmm4
    mulss   xmm0, [rel c_pkw]
    addss   xmm1, xmm0
    mulss   xmm1, [rel c_016]
    movss   [rbp - S_PINK], xmm1

    ; wind_f
    movss   xmm0, [rbp - S_T]
    mulss   xmm0, [rel c_045]
    call    sin_ss
    mulss   xmm0, [rel c_180]
    movss   [rbp - 304], xmm0
    movss   xmm0, [rel c_52p0]
    movss   xmm1, [rel c_60p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 304]
    addss   xmm1, [rel c_220]
    movss   [rbp - 304], xmm1

    movss   xmm0, [rel c_18p0]
    movss   xmm1, [rel c_38p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    mulss   xmm0, [rel c_420]
    movss   [rbp - 308], xmm0
    movss   xmm0, [rel c_53p0]
    movss   xmm1, [rel c_60p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 308]
    addss   xmm1, [rbp - 304]       ; wind_f
    mulss   xmm1, [rel c_tau]
    mulss   xmm1, [rel c_dt]
    maxss   xmm1, [rel c_0005]
    minss   xmm1, [rel c_045]       ; wf

    movss   xmm0, [rbp - S_PINK]
    subss   xmm0, [rbp - S_WLP1]
    mulss   xmm0, xmm1
    addss   xmm0, [rbp - S_WLP1]
    movss   [rbp - S_WLP1], xmm0

    subss   xmm0, [rbp - S_WBP1]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel c_065]
    addss   xmm0, [rbp - S_WBP1]
    movss   [rbp - S_WBP1], xmm0

    ; wind_f2
    movss   xmm0, [rel c_16p0]
    movss   xmm1, [rel c_44p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    mulss   xmm0, [rel c_280]
    movss   [rbp - 304], xmm0
    movss   xmm0, [rel c_52p0]
    movss   xmm1, [rel c_62p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 304]
    addss   xmm1, [rel c_540]
    mulss   xmm1, [rel c_tau]
    mulss   xmm1, [rel c_dt]
    maxss   xmm1, [rel c_0005]
    minss   xmm1, [rel c_045]       ; wf2

    movss   xmm0, [rbp - S_PINK]
    subss   xmm0, [rbp - S_WLP2]
    mulss   xmm0, xmm1
    addss   xmm0, [rbp - S_WLP2]
    movss   [rbp - S_WLP2], xmm0

    subss   xmm0, [rbp - S_WBP2]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel c_055]
    addss   xmm0, [rbp - S_WBP2]
    movss   [rbp - S_WBP2], xmm0

    ; ocean_surf, storm_roar, strat_air
    movss   xmm0, [rbp - S_T]
    mulss   xmm0, [rel c_085]
    call    sin_ss
    mulss   xmm0, [rel c_016]
    addss   xmm0, [rel c_028]
    movss   [rbp - 304], xmm0
    movss   xmm0, [rel c_17p0]
    movss   xmm1, [rel c_24p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 304]
    movss   [rbp - 304], xmm1       ; ocean_surf

    movss   xmm0, [rel c_16p0]
    movss   xmm1, [rel c_26p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   [rbp - 308], xmm0
    movss   xmm0, [rel c_53p0]
    movss   xmm1, [rel c_59p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 308]
    mulss   xmm1, [rel c_042]
    movss   [rbp - 308], xmm1       ; storm_roar

    movss   xmm0, [rel c_54p0]
    movss   xmm1, [rel c_60p0]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    mulss   xmm0, [rel c_010]       ; strat_air
    addss   xmm0, [rbp - 304]
    mulss   xmm0, [rbp - S_WLP1]    ; wind_lp1 * (ocean_surf + strat_air)

    movss   xmm1, [rbp - S_WBP2]
    mulss   xmm1, [rel c_060]
    addss   xmm1, [rbp - S_WBP1]
    mulss   xmm1, [rbp - 308]
    addss   xmm0, xmm1
    movss   [rbp - 304], xmm0       ; wind_sig

    movss   xmm0, [rbp - S_T]
    mulss   xmm0, [rel c_037]
    call    sin_ss
    mulss   xmm0, [rel c_qtr]
    mulss   xmm0, [rel c_030]       ; 0.3 * w_pan
    movss   xmm2, [rbp - 304]

    movss   xmm3, [rel c_055]
    subss   xmm3, xmm0
    mulss   xmm3, xmm2
    movss   [rbp - S_SFXL], xmm3

    movss   xmm4, [rel c_055]
    addss   xmm4, xmm0
    mulss   xmm4, xmm2
    movss   [rbp - S_SFXR], xmm4

    ; Continuous noise bands. Overlapping tails never advance the filters twice.
    thunder_pole S_W, S_AIR, th_air
    thunder_pole S_AIR, S_MID, c_0035
    thunder_pole S_MID, S_LOW, th_low
    thunder_pole S_LOW, S_DEEP, th_low
    thunder_pole S_DEEP, S_DC, th_dc

    xor     r13d, r13d
.th_loop:
    mov     eax, r13d
    shl     eax, 4
    lea     rbx, [rel thunders]
    movss   xmm0, [rbp - S_T]
    subss   xmm0, [rbx + rax]       ; td
    xorps   xmm1, xmm1
    comiss  xmm0, xmm1
    jb      .th_next
    comiss  xmm0, [rel c_4p5]
    jae     .th_next
    movss   [rbp - 304], xmm0       ; td

    ; Pressure front, followed by slower low-mid reflections.
    mulss   xmm0, [rel c_n22p0]
    call    exp_ss
    mov     eax, r13d
    shl     eax, 4
    lea     rbx, [rel thunders]
    mulss   xmm0, [rbx + rax + 12]
    movss   xmm1, [rbp - S_AIR]
    subss   xmm1, [rbp - S_MID]
    mulss   xmm0, xmm1
    movss   [rbp - 308], xmm0
    movss   xmm0, [rbp - 304]
    mulss   xmm0, [rel c_n2p6]
    call    exp_ss
    movss   xmm1, [rbp - S_MID]
    subss   xmm1, [rbp - S_DEEP]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel th_body]
    addss   xmm0, [rbp - 308]
    movss   [rbp - 308], xmm0

    ; Rolling bass with a different swell phase for each strike.
    movss   xmm0, [rbp - 304]
    mulss   xmm0, [rel c_nine]
    cvtsi2ss xmm1, r13d
    addss   xmm0, xmm1
    call    sin_ss
    mulss   xmm0, [rel c_035]
    addss   xmm0, [rel c_one]
    movss   [rbp - 312], xmm0
    movss   xmm0, [rbp - 304]
    mulss   xmm0, [rel c_n0p95]
    call    exp_ss
    mulss   xmm0, [rbp - 312]
    movss   xmm1, [rbp - S_DEEP]
    subss   xmm1, [rbp - S_DC]
    mulss   xmm0, xmm1
    mulss   xmm0, [rel th_roll]
    addss   xmm0, [rbp - 308]
    movss   [rbp - 308], xmm0
    xorps   xmm0, xmm0
    movss   xmm1, [rel c_0005]
    movss   xmm2, [rbp - 304]
    call    smoothstep_ss
    mulss   xmm0, [rbp - 308]
    movss   [rbp - 308], xmm0
    movss   xmm0, [rel c_4p0]
    movss   xmm1, [rel c_4p5]
    movss   xmm2, [rbp - 304]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 308]
    movaps  xmm0, xmm1

    mov     eax, r13d
    shl     eax, 4
    lea     rbx, [rel thunders]
    mulss   xmm0, [rbx + rax + 4]   ; * gain -> ts
    movss   xmm1, [rbx + rax + 8]   ; pan
    mulss   xmm1, [rel c_035]       ; 0.35 * pan

    movss   xmm2, [rel c_half]
    subss   xmm2, xmm1
    mulss   xmm2, xmm0
    addss   xmm2, [rbp - S_SFXL]
    movss   [rbp - S_SFXL], xmm2

    movss   xmm3, [rel c_half]
    addss   xmm3, xmm1
    mulss   xmm3, xmm0
    addss   xmm3, [rbp - S_SFXR]
    movss   [rbp - S_SFXR], xmm3

.th_next:
    inc     r13d
    cmp     r13d, 7
    jl      .th_loop

.no_sfx:
    ; ---- 3. Stereo Cathedral Reverb ----
    movss   xmm0, [rbp - S_MUSL]
    addss   xmm0, [rbp - S_SFXL]    ; in_l
    movss   xmm1, [rbp - S_MUSR]
    addss   xmm1, [rbp - S_SFXR]    ; in_r
    movss   [rbp - 304], xmm0
    movss   [rbp - 308], xmm1

    mulss   xmm0, [rel c_036]       ; rev_in_l
    mulss   xmm1, [rel c_036]       ; rev_in_r

    mov     eax, [rbp - S_I0]
    lea     rbx, [rel rb0]
    movss   xmm2, [rbx + rax*4]
    movss   [rbp - S_T0], xmm2
    subss   xmm2, [rbp - S_RD0]
    mulss   xmm2, [rel c_038]
    addss   xmm2, [rbp - S_RD0]
    movss   [rbp - S_RD0], xmm2

    mov     ecx, [rbp - S_I1]
    lea     rbx, [rel rb1]
    movss   xmm3, [rbx + rcx*4]
    movss   [rbp - S_T1], xmm3
    subss   xmm3, [rbp - S_RD1]
    mulss   xmm3, [rel c_038]
    addss   xmm3, [rbp - S_RD1]
    movss   [rbp - S_RD1], xmm3

    mov     edx, [rbp - S_I2]
    lea     rbx, [rel rb2]
    movss   xmm4, [rbx + rdx*4]
    movss   [rbp - S_T2], xmm4
    subss   xmm4, [rbp - S_RD2]
    mulss   xmm4, [rel c_038]
    addss   xmm4, [rbp - S_RD2]
    movss   [rbp - S_RD2], xmm4

    mov     esi, [rbp - S_I3]
    lea     rbx, [rel rb3]
    movss   xmm5, [rbx + rsi*4]
    movss   [rbp - S_T3], xmm5
    subss   xmm5, [rbp - S_RD3]
    mulss   xmm5, [rel c_038]
    addss   xmm5, [rbp - S_RD3]
    movss   [rbp - S_RD3], xmm5

    ; rb0[i0] = rev_in_l + rd2*0.48 - rd1*0.24
    movaps  xmm6, xmm4
    mulss   xmm6, [rel c_048]
    movaps  xmm7, xmm3
    mulss   xmm7, [rel c_024]
    subss   xmm6, xmm7
    addss   xmm6, xmm0
    lea     rbx, [rel rb0]
    movss   [rbx + rax*4], xmm6

    ; rb1[i1] = rev_in_r + rd3*0.48 + rd0*0.24
    movaps  xmm6, xmm5
    mulss   xmm6, [rel c_048]
    movaps  xmm7, xmm2
    mulss   xmm7, [rel c_024]
    addss   xmm6, xmm7
    addss   xmm6, xmm1
    lea     rbx, [rel rb1]
    movss   [rbx + rcx*4], xmm6

    ; rb2[i2] = rev_in_l - rd0*0.46 + rd3*0.22
    movaps  xmm6, xmm5
    mulss   xmm6, [rel c_022]
    movaps  xmm7, xmm2
    mulss   xmm7, [rel c_046]
    subss   xmm6, xmm7
    addss   xmm6, xmm0
    lea     rbx, [rel rb2]
    movss   [rbx + rdx*4], xmm6

    ; rb3[i3] = rev_in_r + rd1*0.46 - rd2*0.22
    movaps  xmm6, xmm3
    mulss   xmm6, [rel c_046]
    movaps  xmm7, xmm4
    mulss   xmm7, [rel c_022]
    subss   xmm6, xmm7
    addss   xmm6, xmm1
    lea     rbx, [rel rb3]
    movss   [rbx + rsi*4], xmm6

    inc     eax
    cmp     eax, D0
    jl      .i0_ok
    xor     eax, eax
.i0_ok:
    mov     [rbp - S_I0], eax

    inc     ecx
    cmp     ecx, D1
    jl      .i1_ok
    xor     ecx, ecx
.i1_ok:
    mov     [rbp - S_I1], ecx

    inc     edx
    cmp     edx, D2
    jl      .i2_ok
    xor     edx, edx
.i2_ok:
    mov     [rbp - S_I2], edx

    inc     esi
    cmp     esi, D3
    jl      .i3_ok
    xor     esi, esi
.i3_ok:
    mov     [rbp - S_I3], esi

    ; mix_l / mix_r
    movss   xmm0, [rbp - S_T0]
    addss   xmm0, [rbp - S_T2]
    mulss   xmm0, [rel c_032]
    movss   xmm1, [rbp - 304]
    mulss   xmm1, [rel c_078]
    addss   xmm0, xmm1
    movss   [rbp - 304], xmm0       ; mix_l

    movss   xmm0, [rbp - S_T1]
    addss   xmm0, [rbp - S_T3]
    mulss   xmm0, [rel c_032]
    movss   xmm1, [rbp - 308]
    mulss   xmm1, [rel c_078]
    addss   xmm0, xmm1
    movss   [rbp - 308], xmm0       ; mix_r

    ; ---- 4. Limiter, Master Envelope & DC Blocker ----
    xorps   xmm0, xmm0
    movss   xmm1, [rel c_qtr]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   [rbp - 312], xmm0
    movss   xmm0, [rel c_69p8]
    movss   xmm1, [rel c_71p75]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0
    mulss   xmm1, [rbp - 312]
    movss   [rbp - 312], xmm1       ; master_env

    movss   xmm0, [rbp - 304]
    mulss   xmm0, [rel c_085]
    call    tanh_ss
    mulss   xmm0, [rbp - 312]
    movss   [rbp - 304], xmm0       ; limited L

    movss   xmm0, [rbp - 308]
    mulss   xmm0, [rel c_085]
    call    tanh_ss
    mulss   xmm0, [rbp - 312]
    movss   [rbp - 308], xmm0       ; limited R

    movss   xmm0, [rel c_71p75]
    movss   xmm1, [rel c_71p92]
    movss   xmm2, [rbp - S_T]
    call    smoothstep_ss
    movss   xmm1, [rel c_one]
    subss   xmm1, xmm0              ; tail_zero

    ; DC blocker L
    movss   xmm2, [rbp - 304]
    movss   xmm3, xmm2
    subss   xmm3, [rbp - S_DCXL]
    movss   xmm4, [rbp - S_DCYL]
    mulss   xmm4, [rel c_dc_a]
    addss   xmm3, xmm4
    movss   [rbp - S_DCXL], xmm2
    movss   [rbp - S_DCYL], xmm3
    mulss   xmm3, xmm1
    minss   xmm3, [rel c_out_max]
    maxss   xmm3, [rel c_out_min]

    ; DC blocker R
    movss   xmm2, [rbp - 308]
    movss   xmm4, xmm2
    subss   xmm4, [rbp - S_DCXR]
    movss   xmm5, [rbp - S_DCYR]
    mulss   xmm5, [rel c_dc_a]
    addss   xmm4, xmm5
    movss   [rbp - S_DCXR], xmm2
    movss   [rbp - S_DCYR], xmm4
    mulss   xmm4, xmm1
    minss   xmm4, [rel c_out_max]
    maxss   xmm4, [rel c_out_min]

    mov     rax, [rbp - S_OUT]
    movss   [rax + r12*8], xmm3
    movss   [rax + r12*8 + 4], xmm4

    inc     r12
    jmp     .sample_loop

.done:
    add     rsp, 360
    pop     r15
    pop     r14
    pop     r13
    pop     r12
    pop     rbx
    pop     rbp
    ret
