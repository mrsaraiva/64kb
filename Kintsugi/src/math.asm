; Pure x86-64 SSE2 + x87 math & vector/quaternion primitives (zero libm)

section .rodata
align 16
c_abs_mask:   dd 0x7FFFFFFF, 0x7FFFFFFF, 0x7FFFFFFF, 0x7FFFFFFF
c_sign_mask:  dd 0x80000000, 0x80000000, 0x80000000, 0x80000000
c_mask_xyz:   dd 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0x00000000
c_mask_w:     dd 0x00000000, 0x00000000, 0x00000000, 0xFFFFFFFF
c_unit_y:     dd 0.0, 1.0, 0.0, 0.0
c_zero:       dd 0.0
c_half:       dd 0.5
c_one:        dd 1.0
c_two:        dd 2.0
c_three:      dd 3.0
c_six:        dd 6.0
c_ten:        dd 10.0
c_fifteen:    dd 15.0
c_eps_norm:   dd 1.0e-7
c_eps_den:    dd 1.0e-8
c_exp_lo:     dd -88.0
c_exp_hi:     dd 88.0
c_exp_max:    dd 3.4e38
c_neg_two:    dd -2.0
c_pi:         dd 3.14159265
c_two_pi:     dd 6.28318530

section .text

; float clampf_m(xmm0=x, xmm1=a, xmm2=b) -> xmm0 (preserves xmm1..xmm15, GPRs)
clampf_m:
    maxss xmm0, xmm1
    minss xmm0, xmm2
    ret

; float lerpf_m(xmm0=a, xmm1=b, xmm2=t) -> xmm0 (preserves xmm3..xmm15, GPRs)
lerpf_m:
    subss xmm1, xmm0
    mulss xmm1, xmm2
    addss xmm0, xmm1
    ret

; float smoothstepf_m(xmm0=e0, xmm1=e1, xmm2=x) -> xmm0 (preserves GPRs)
smoothstepf_m:
    subss xmm2, xmm0
    subss xmm1, xmm0
    divss xmm2, xmm1
    xorps xmm0, xmm0
    maxss xmm2, xmm0
    minss xmm2, [rel c_one]
    movss xmm0, [rel c_three]
    movss xmm1, xmm2
    addss xmm1, xmm1
    subss xmm0, xmm1
    mulss xmm0, xmm2
    mulss xmm0, xmm2
    ret

; float smootherstepf_m(xmm0=e0, xmm1=e1, xmm2=x) -> xmm0 (preserves GPRs)
smootherstepf_m:
    subss xmm2, xmm0
    subss xmm1, xmm0
    divss xmm2, xmm1
    xorps xmm0, xmm0
    maxss xmm2, xmm0
    minss xmm2, [rel c_one]
    ; t*t*t*(t*(t*6 - 15) + 10)
    movss xmm0, xmm2
    mulss xmm0, [rel c_six]
    subss xmm0, [rel c_fifteen]
    mulss xmm0, xmm2
    addss xmm0, [rel c_ten]
    mulss xmm0, xmm2
    mulss xmm0, xmm2
    mulss xmm0, xmm2
    ret

; float smin_m(xmm0=a, xmm1=b, xmm2=k) -> xmm0 (preserves GPRs)
smin_m:
    sub rsp, 16
    movss [rsp], xmm0      ; a
    movss [rsp+4], xmm1    ; b
    movss [rsp+8], xmm2    ; k
    subss xmm1, xmm0       ; b - a
    divss xmm1, xmm2
    mulss xmm1, [rel c_half]
    addss xmm1, [rel c_half]
    xorps xmm0, xmm0
    maxss xmm1, xmm0
    minss xmm1, [rel c_one] ; h
    movss xmm2, [rsp]      ; a
    movss xmm0, [rsp+4]    ; b
    subss xmm2, xmm0
    mulss xmm2, xmm1
    addss xmm0, xmm2       ; lerp(b, a, h)
    movss xmm2, [rel c_one]
    subss xmm2, xmm1       ; 1 - h
    mulss xmm2, xmm1       ; h*(1-h)
    mulss xmm2, [rsp+8]    ; k*h*(1-h)
    subss xmm0, xmm2
    add rsp, 16
    ret

; float sinf_m(xmm0=x) -> xmm0 (preserves all GPRs & xmm1..xmm15)
sinf_m:
    sub rsp, 16
    movss [rsp], xmm0
    fld dword [rsp]
    fsin
    fstp dword [rsp]
    movss xmm0, [rsp]
    add rsp, 16
    ret

; float cosf_m(xmm0=x) -> xmm0 (preserves all GPRs & xmm1..xmm15)
cosf_m:
    sub rsp, 16
    movss [rsp], xmm0
    fld dword [rsp]
    fcos
    fstp dword [rsp]
    movss xmm0, [rsp]
    add rsp, 16
    ret

; float tanf_m(xmm0=x) -> xmm0 (preserves all GPRs & xmm1..xmm15)
tanf_m:
    sub rsp, 16
    movss [rsp], xmm0
    fld dword [rsp]
    fptan
    fstp st0
    fstp dword [rsp]
    movss xmm0, [rsp]
    add rsp, 16
    ret

; float atan2f_m(xmm0=y, xmm1=x) -> xmm0 (preserves all GPRs & xmm2..xmm15)
atan2f_m:
    sub rsp, 16
    movss [rsp], xmm0
    movss [rsp+4], xmm1
    fld dword [rsp]
    fld dword [rsp+4]
    fpatan
    fstp dword [rsp]
    movss xmm0, [rsp]
    add rsp, 16
    ret

; Internal helper: computes 2^(st0) and pops st0 into [rsp] (assumes 16-byte stack frame)
_x87_exp2_pop:
    fld st0
    frndint
    fsub st1, st0
    fxch st1
    f2xm1
    fld1
    faddp st1, st0
    fscale
    fstp st1
    fstp dword [rsp]
    movss xmm0, [rsp]
    add rsp, 16
    ret

; float expf_m(xmm0=x) -> xmm0 (preserves all GPRs & xmm1..xmm15)
expf_m:
    comiss xmm0, [rel c_exp_lo]
    jae .not_lo
    xorps xmm0, xmm0
    ret
.not_lo:
    comiss xmm0, [rel c_exp_hi]
    jbe .in_range
    movss xmm0, [rel c_exp_max]
    ret
.in_range:
    sub rsp, 16
    movss [rsp], xmm0
    fld dword [rsp]
    fldl2e
    fmulp st1, st0
    jmp _x87_exp2_pop

; float powf_m(xmm0=base, xmm1=exp) -> xmm0 (for base >= 0; preserves GPRs)
powf_m:
    xorps xmm2, xmm2
    comiss xmm0, xmm2
    ja .pos
    xorps xmm0, xmm0
    ret
.pos:
    sub rsp, 16
    movss [rsp], xmm0
    movss [rsp+4], xmm1
    fld dword [rsp+4]
    fld dword [rsp]
    fyl2x
    jmp _x87_exp2_pop

; float tanhf_m(xmm0=x) -> xmm0 (preserves all GPRs & xmm2..xmm15)
tanhf_m:
    movss xmm1, xmm0
    andps xmm1, [rel c_sign_mask] ; sign bit
    andps xmm0, [rel c_abs_mask]  ; |x|
    comiss xmm0, [rel c_ten]
    jbe .eval
    movss xmm0, [rel c_one]
    orps xmm0, xmm1
    ret
.eval:
    sub rsp, 24
    movss [rsp], xmm1
    mulss xmm0, [rel c_neg_two]
    call expf_m                   ; e = exp(-2*|x|)
    movss xmm1, [rel c_one]
    movss xmm2, xmm1
    subss xmm1, xmm0              ; 1 - e
    addss xmm2, xmm0              ; 1 + e
    divss xmm1, xmm2
    orps xmm1, [rsp]
    movaps xmm0, xmm1
    add rsp, 24
    ret

; --- 3D Vector & Quaternion SSE2 Ops (packed xyz0 in xmm) ---

; float v3_dot(xmm0=a, xmm1=b) -> xmm0 scalar (preserves xmm1, GPRs)
v3_dot:
    mulps xmm0, xmm1
    andps xmm0, [rel c_mask_xyz]
    pshufd xmm2, xmm0, 0x55
    pshufd xmm3, xmm0, 0xAA
    addss xmm0, xmm2
    addss xmm0, xmm3
    ret

; vec4 v3_cross(xmm0=a, xmm1=b) -> xmm0 (preserves GPRs)
v3_cross:
    pshufd xmm2, xmm0, 0xC9
    pshufd xmm3, xmm1, 0xD2
    mulps xmm2, xmm3
    pshufd xmm4, xmm0, 0xD2
    pshufd xmm5, xmm1, 0xC9
    mulps xmm4, xmm5
    subps xmm2, xmm4
    andps xmm2, [rel c_mask_xyz]
    movaps xmm0, xmm2
    ret

; vec4 v3_norm(xmm0=a) -> xmm0 (preserves GPRs)
v3_norm:
    andps xmm0, [rel c_mask_xyz]
    movaps xmm4, xmm0
    movaps xmm1, xmm0
    call v3_dot
    sqrtss xmm0, xmm0
    comiss xmm0, [rel c_eps_norm]
    jbe .fallback
    shufps xmm0, xmm0, 0
    divps xmm4, xmm0
    movaps xmm0, xmm4
    ret
.fallback:
    movaps xmm0, [rel c_unit_y]
    ret

; vec4 quat_axis_angle(xmm0=axis, xmm1=scalar angle) -> xmm0 (preserves GPRs)
quat_axis_angle:
    sub rsp, 24
    mulss xmm1, [rel c_half]
    movss [rsp], xmm1
    call v3_norm           ; xmm0 = norm axis (xyz0)
    fld dword [rsp]
    fsincos                ; st0 = cos, st1 = sin
    fstp dword [rsp]       ; c
    fstp dword [rsp+4]     ; s
    movss xmm2, [rsp+4]
    shufps xmm2, xmm2, 0
    mulps xmm0, xmm2       ; xyz * s (w=0)
    movss xmm3, [rsp]
    pslldq xmm3, 12        ; (0, 0, 0, c)
    orps xmm0, xmm3
    add rsp, 24
    ret

; vec4 quat_mul(xmm0=a, xmm1=b) -> xmm0 (preserves GPRs)
quat_mul:
    ; Exact quaternion product:
    ; x = aw*bx + ax*bw + ay*bz - az*by
    ; y = aw*by - ax*bz + ay*bw + az*bx
    ; z = aw*bz + ax*by - ay*bx + az*bw
    ; w = aw*bw - ax*bx - ay*by - az*bz
    sub rsp, 32
    movups [rsp], xmm0
    movups [rsp+16], xmm1
    ; ax=0, ay=4, az=8, aw=12; bx=16, by=20, bz=24, bw=28
    movss xmm2, [rsp+12]
    mulss xmm2, [rsp+16]
    movss xmm3, [rsp]
    mulss xmm3, [rsp+28]
    addss xmm2, xmm3
    movss xmm3, [rsp+4]
    mulss xmm3, [rsp+24]
    addss xmm2, xmm3
    movss xmm3, [rsp+8]
    mulss xmm3, [rsp+20]
    subss xmm2, xmm3        ; rx

    movss xmm4, [rsp+12]
    mulss xmm4, [rsp+20]
    movss xmm3, [rsp]
    mulss xmm3, [rsp+24]
    subss xmm4, xmm3
    movss xmm3, [rsp+4]
    mulss xmm3, [rsp+28]
    addss xmm4, xmm3
    movss xmm3, [rsp+8]
    mulss xmm3, [rsp+16]
    addss xmm4, xmm3        ; ry

    movss xmm5, [rsp+12]
    mulss xmm5, [rsp+24]
    movss xmm3, [rsp]
    mulss xmm3, [rsp+20]
    addss xmm5, xmm3
    movss xmm3, [rsp+4]
    mulss xmm3, [rsp+16]
    subss xmm5, xmm3
    movss xmm3, [rsp+8]
    mulss xmm3, [rsp+28]
    addss xmm5, xmm3        ; rz

    movss xmm6, [rsp+12]
    mulss xmm6, [rsp+28]
    movss xmm3, [rsp]
    mulss xmm3, [rsp+16]
    subss xmm6, xmm3
    movss xmm3, [rsp+4]
    mulss xmm3, [rsp+20]
    subss xmm6, xmm3
    movss xmm3, [rsp+8]
    mulss xmm3, [rsp+24]
    subss xmm6, xmm3        ; rw

    unpcklps xmm2, xmm4     ; (rx, ry, ?, ?)
    unpcklps xmm5, xmm6     ; (rz, rw, ?, ?)
    movlhps xmm2, xmm5      ; (rx, ry, rz, rw)
    movaps xmm0, xmm2
    add rsp, 32
    ret

; vec4 quat_rot(xmm0=q, xmm1=v) -> xmm0 (preserves GPRs)
quat_rot:
    sub rsp, 40
    movups [rsp], xmm0      ; q
    andps xmm1, [rel c_mask_xyz]
    movups [rsp+16], xmm1   ; v
    andps xmm0, [rel c_mask_xyz] ; u
    call v3_cross           ; xmm0 = uv = u x v
    movaps xmm6, xmm0       ; save uv
    movups xmm1, [rsp]
    andps xmm1, [rel c_mask_xyz] ; u
    ; need u x uv: swap arg order
    movaps xmm2, xmm0       ; uv
    movaps xmm0, xmm1       ; u
    movaps xmm1, xmm2       ; uv
    call v3_cross           ; xmm0 = uuv = u x uv
    movss xmm2, [rsp+12]    ; q.w
    shufps xmm2, xmm2, 0
    mulps xmm6, xmm2        ; qw * uv
    addps xmm6, xmm0        ; qw*uv + uuv
    addps xmm6, xmm6        ; 2*(...)
    movups xmm0, [rsp+16]   ; v
    addps xmm0, xmm6
    andps xmm0, [rel c_mask_xyz]
    add rsp, 40
    ret
