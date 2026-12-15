; Pure NASM x86-64 3D Voronoi ceramic shard topology, kinematics & camera choreography

%define NUM_SHARDS 28
%define MAX_SHARD_SLOTS 32
%define MAX_NBRS 12
%define NUM_FILAMENTS 24
%define KINTSUGI_FPS 60
%define KINTSUGI_FRAMES 4320

; SceneUBO std140 byte offsets (4448 bytes total)
%define UBO_TIME       0
%define UBO_CAMPOS     16
%define UBO_CAMFWD     32
%define UBO_CAMRIGHT   48
%define UBO_CAMUP      64
%define UBO_FX         80
%define UBO_SHARDPOS   96
%define UBO_SHARDQUAT  608
%define UBO_SHARDSEED  1120
%define UBO_SHARDCOM   1632
%define UBO_SHARDNBRS  2144
%define UBO_FILA       3680
%define UBO_FILB       4064
%define UBO_SIZE       4448

section .rodata
align 16
bowl_pr: dd 0.000, 0.250, 0.485, 0.695, 0.765, 0.735
bowl_py: dd 0.110, 0.120, 0.215, 0.425, 0.655, 0.845
bowl_pt: dd 0.042, 0.040, 0.036, 0.033, 0.030, 0.025

cs_0018: dd 0.018
cs_0010: dd 0.010
cs_0016: dd 0.016
cs_0008: dd 0.008
cs_06:   dd 0.6
cs_11:   dd 1.1
cs_04:   dd 0.4
cs_08:   dd 0.8
cs_045:  dd 0.45
cs_086:  dd 0.86
cs_0048: dd 0.048
cs_0020: dd 0.020
cs_0300: dd 0.300
cs_0082: dd 0.082
cs_0030: dd 0.030
cs_0028: dd 0.028
cs_0038: dd 0.038
cs_7_3:  dd 7.3
cs_6_1:  dd 6.1
cs_13_7: dd 13.7
cs_11_3: dd 11.3
cs_8_1:  dd 8.1
cs_5_7:  dd 5.7
cs_12_9: dd 12.9
cs_10_7: dd 10.7
cs_6_7:  dd 6.7
cs_7_9:  dd 7.9
cs_14_3: dd 14.3
cs_9_9:  dd 9.9

align 16
cs_seed0:   dd 0.02, 0.08, -0.01, 0.0
cs_025:     dd 0.25
cs_030:     dd 0.30
cs_050:     dd 0.50
cs_004:     dd 0.04
cs_023:     dd 0.23
cs_007:     dd 0.07
cs_055:     dd 0.55
cs_024:     dd 0.24
cs_072:     dd 0.72
cs_005:     dd 0.05
cs_049:     dd 0.49
cs_011:     dd 0.11
cs_012:     dd 0.12
cs_026:     dd 0.26
cs_074:     dd 0.74
cs_076:     dd 0.76
cs_009:     dd 0.09
cs_0024:    dd 0.024
cs_090:     dd 0.90
cs_neg085:  dd -0.85
cs_085:     dd 0.85
cs_074sq:   dd 0.74
cs_0015:    dd 0.015
cs_0025:    dd 0.025
cs_0045:    dd 0.045
cs_1e9:     dd 1.0e9
cs_012f:    dd 0.12
align 16
cs_exp_anchor: dd 0.01, 0.025, -0.01, 0.0
cs_rot_anchor: dd 0.6, 0.2, 0.8, 0.0
cs_038:     dd 0.38
cs_078:     dd 0.78
cs_056:     dd 0.56
cs_ga:      dd 2.3999632
cs_07:      dd 0.7
cs_1_3:     dd 1.3
cs_075:     dd 0.75
cs_016:     dd 0.16
cs_16_0:    dd 16.0
cs_20_5:    dd 20.5
cs_1_08:    dd 1.08
cs_052:     dd 0.52
cs_16_12:   dd 16.12
cs_55_2:    dd 55.2
cs_55_5:    dd 55.5
cs_1e_5:    dd 1.0e-5
cs_2_2:     dd 2.2
cs_002:     dd 0.02
cs_69_2:    dd 69.2
cs_71_9:    dd 71.9
cs_013:     dd 0.13
cs_003:     dd 0.03
cs_12_0:    dd 12.0
cs_37_2:    dd 37.2
cs_4_4:     dd 4.4
cs_46_8:    dd 46.8
cs_7_6:     dd 7.6
cs_014:     dd 0.14
cs_1e_4:    dd 1.0e-4
cs_35_8:    dd 35.8
cs_41_0:    dd 41.0
cs_3_0:     dd 3.0
cs_1_5:     dd 1.5
cs_065:     dd 0.65
cs_028:     dd 0.28
cs_38_5:    dd 38.5
cs_48_0:    dd 48.0
cs_062:     dd 0.62
cs_56_0:    dd 56.0
cs_1_4:     dd 1.4
cs_38_6:    dd 38.6
cs_52_5:    dd 52.5
cs_54_8:    dd 54.8
cs_0012:    dd 0.012
cs_0065:    dd 0.065
cs_008:     dd 0.08
cs_42_0:    dd 42.0
cs_52_0:    dd 52.0
cs_2_85:    dd 2.85
cs_2_22:    dd 2.22
cs_096:     dd 0.96
cs_044:     dd 0.44
cs_38_0:    dd 38.0
cs_34_0:    dd 34.0
cs_36_0:    dd 36.0
cs_18_2:    dd 18.2
cs_1_05:    dd 1.05
cs_4_25:    dd 4.25
cs_1_42:    dd 1.42
cs_24_0:    dd 24.0
cs_41_5:    dd 41.5
cs_1_85:    dd 1.85
cs_1_10:    dd 1.10
cs_2_38:    dd 2.38
cs_092:     dd 0.92
cs_036:     dd 0.36
cs_34_5:    dd 34.5
cs_72_0:    dd 72.0
cs_2_95:    dd 2.95
cs_2_16:    dd 2.16
cs_084:     dd 0.84
cs_032:     dd 0.32
cs_31_5:    dd 31.5
cs_16_65:   dd 16.65
cs_9_0:     dd 9.0
cs_78_0:    dd 78.0
cs_94_0:    dd 94.0
cs_62_0:    dd 62.0
cs_0022:    dd 0.022
cs_360:     dd 360.0
cs_16_3:    dd 16.3
cs_12_8:    dd 12.8
cs_15_95:   dd 15.95
cs_17_5:    dd 17.5
cs_56_8:    dd 56.8
cs_35_5:    dd 35.5
cs_40_0:    dd 40.0
cs_53_5:    dd 53.5
cs_58_0:    dd 58.0
cs_59_8:    dd 59.8
cs_67_2:    dd 67.2
cs_69_5:    dd 69.5
cs_60_0:    dd 60.0
cs_035:     dd 0.35
cs_2_0:     dd 2.0
cs_16_0_neg: dd -16.0
cs_neg9:    dd -9.0
cs_018:     dd 0.18
cs_03:      dd 0.3
cs_02:      dd 0.2

section .bss
alignb 16
g_seed:     resd (NUM_SHARDS * 4)
g_com:      resd (NUM_SHARDS * 4)
g_expDir:   resd (NUM_SHARDS * 4)
g_rotAxis:  resd (NUM_SHARDS * 4)
g_filPt:    resd (NUM_FILAMENTS * 4)
comSum:     resd (NUM_SHARDS * 4)
pairSum:    resd (NUM_SHARDS * NUM_SHARDS * 4)
candArr:    resb (NUM_SHARDS * NUM_SHARDS * 32)
rng_state:  resd 1
g_boundR:   resd NUM_SHARDS
g_nbrs:     resd (NUM_SHARDS * MAX_NBRS)
g_rotAng:   resd NUM_SHARDS
g_hRank:    resd NUM_SHARDS
g_filA:     resd NUM_FILAMENTS
g_filB:     resd NUM_FILAMENTS
g_numFil:   resd 1
comCnt:     resd NUM_SHARDS
pairCnt:    resd (NUM_SHARDS * NUM_SHARDS)
shardDeg:   resd NUM_SHARDS
usedArr:    resb NUM_SHARDS

section .text

; float frand01() -> xmm0 (preserves GPRs except eax, ecx, edx)
frand01:
    mov eax, [rel rng_state]
    imul eax, eax, 747796405
    add eax, 2891336453
    mov [rel rng_state], eax
    mov ecx, eax
    shr ecx, 28
    add ecx, 4
    mov edx, eax
    shr edx, cl
    xor edx, eax
    imul edx, edx, 277803737
    mov eax, edx
    shr eax, 22
    xor eax, edx
    and eax, 0x00FFFFFF
    cvtsi2ss xmm0, eax
    mov eax, __float32__(16777216.0)
    movd xmm1, eax
    divss xmm0, xmm1
    ret

; float sd_seg_taper_2d(xmm0=px, xmm1=py, xmm2=ax, xmm3=ay, xmm4=ta, xmm5=bx, xmm6=by, xmm7=tb) -> xmm0
sd_seg_taper_2d:
    subss xmm0, xmm2         ; pax = px - ax
    subss xmm1, xmm3         ; pay = py - ay
    subss xmm5, xmm2         ; bax = bx - ax
    subss xmm6, xmm3         ; bay = by - ay
    movss xmm2, xmm5
    mulss xmm2, xmm2
    movss xmm3, xmm6
    mulss xmm3, xmm3
    addss xmm2, xmm3         ; den = bax^2 + bay^2
    maxss xmm2, [rel c_eps_den]
    movss xmm3, xmm0
    mulss xmm3, xmm5
    movss xmm8, xmm1
    mulss xmm8, xmm6
    addss xmm3, xmm8         ; dot
    divss xmm3, xmm2
    xorps xmm8, xmm8
    maxss xmm3, xmm8
    minss xmm3, [rel c_one]  ; h
    mulss xmm5, xmm3
    subss xmm0, xmm5         ; dx
    mulss xmm6, xmm3
    subss xmm1, xmm6         ; dy
    mulss xmm0, xmm0
    mulss xmm1, xmm1
    addss xmm0, xmm1
    sqrtss xmm0, xmm0
    ; lerp(ta, tb, h)
    subss xmm7, xmm4
    mulss xmm7, xmm3
    addss xmm4, xmm7
    subss xmm0, xmm4
    ret

; float sd_bowl_cpu(xmm0 = q (xyz0)) -> xmm0 (preserves GPRs rbx..r15)
sd_bowl_cpu:
    push rbx
    sub rsp, 32
    movaps [rsp], xmm0       ; qx, qy, qz

    movss xmm1, [rsp]
    mulss xmm1, xmm1
    movss xmm2, [rsp+8]
    mulss xmm2, xmm2
    addss xmm1, xmm2
    sqrtss xmm1, xmm1
    movss [rsp+16], xmm1     ; r

    movss xmm0, [rsp+8]      ; qz
    movss xmm1, [rsp]        ; qx
    call atan2f_m
    movss [rsp+20], xmm0     ; ang

    ; rWarp = 1 + 0.018*sin(2*ang + 0.6) + 0.010*cos(3*ang - 1.1)
    addss xmm0, xmm0
    addss xmm0, [rel cs_06]
    call sinf_m
    mulss xmm0, [rel cs_0018]
    addss xmm0, [rel c_one]
    movss [rsp+24], xmm0
    movss xmm0, [rsp+20]
    mulss xmm0, [rel c_three]
    subss xmm0, [rel cs_11]
    call cosf_m
    mulss xmm0, [rel cs_0010]
    addss xmm0, [rsp+24]     ; rWarp
    movss xmm1, [rsp+16]
    divss xmm1, xmm0
    movss [rsp+16], xmm1     ; rp

    ; yLip = 0.016*sin(3*ang + 0.4) + 0.008*cos(5*ang - 0.8)
    movss xmm0, [rsp+20]
    mulss xmm0, [rel c_three]
    addss xmm0, [rel cs_04]
    call sinf_m
    mulss xmm0, [rel cs_0016]
    movss [rsp+24], xmm0
    movss xmm0, [rsp+20]
    mov eax, __float32__(5.0)
    movd xmm1, eax
    mulss xmm0, xmm1
    subss xmm0, [rel cs_08]
    call cosf_m
    mulss xmm0, [rel cs_0008]
    addss xmm0, [rsp+24]
    movss [rsp+24], xmm0     ; yLip

    movss xmm0, [rel cs_045]
    movss xmm1, [rel cs_086]
    movss xmm2, [rsp+4]      ; qy
    call smoothstepf_m
    mulss xmm0, [rsp+24]
    movss xmm1, [rsp+4]
    subss xmm1, xmm0
    movss [rsp+20], xmm1     ; yp

    xor ebx, ebx
    movss xmm9, [rel cs_1e9] ; d = 1e9
.seg_loop:
    cmp ebx, 5
    jge .seg_done
    movss xmm0, [rsp+16]     ; rp
    movss xmm1, [rsp+20]     ; yp
    lea rax, [rel bowl_pr]
    movss xmm2, [rax + rbx*4]
    movss xmm5, [rax + rbx*4 + 4]
    lea rax, [rel bowl_py]
    movss xmm3, [rax + rbx*4]
    movss xmm6, [rax + rbx*4 + 4]
    lea rax, [rel bowl_pt]
    movss xmm4, [rax + rbx*4]
    movss xmm7, [rax + rbx*4 + 4]
    call sd_seg_taper_2d
    test ebx, ebx
    jnz .seg_smin
    movaps xmm9, xmm0
    jmp .seg_next
.seg_smin:
    movaps xmm1, xmm0
    movaps xmm0, xmm9
    movss xmm2, [rel cs_0048]
    call smin_m
    movaps xmm9, xmm0
.seg_next:
    inc ebx
    jmp .seg_loop
.seg_done:
    ; Carved kodai foot ring
    movss xmm0, [rsp+16]
    movss xmm1, [rsp+20]
    movss xmm2, [rel cs_0300]
    movss xmm3, [rel cs_0082]
    movss xmm4, [rel cs_0030]
    movss xmm5, [rel cs_0300]
    movss xmm6, [rel cs_0028]
    movss xmm7, [rel cs_0028]
    call sd_seg_taper_2d
    movaps xmm1, xmm0
    movaps xmm0, xmm9
    movss xmm2, [rel cs_0020]
    call smin_m
    movss xmm1, [rsp+4]      ; qy
    xorps xmm1, [rel c_sign_mask] ; -qy
    maxss xmm0, xmm1
    add rsp, 32
    pop rbx
    ret

; vec4 warp_add_cpu(xmm0 = q (xyz0)) -> xmm0 = q + warp(q) (preserves GPRs)
warp_add_cpu:
    sub rsp, 40
    movaps [rsp], xmm0       ; qx, qy, qz

    ; wx = 0.038 * (sin(qy*7.3 + qz*6.1) + 0.45*cos(qx*13.7 - qy*11.3))
    movss xmm0, [rsp+4]
    mulss xmm0, [rel cs_7_3]
    movss xmm1, [rsp+8]
    mulss xmm1, [rel cs_6_1]
    addss xmm0, xmm1
    call sinf_m
    movss [rsp+16], xmm0
    movss xmm0, [rsp]
    mulss xmm0, [rel cs_13_7]
    movss xmm1, [rsp+4]
    mulss xmm1, [rel cs_11_3]
    subss xmm0, xmm1
    call cosf_m
    mulss xmm0, [rel cs_045]
    addss xmm0, [rsp+16]
    mulss xmm0, [rel cs_0038]
    addss xmm0, [rsp]
    movss [rsp+16], xmm0     ; qwx

    ; wy = 0.038 * (sin(qz*8.1 - qx*5.7) + 0.45*cos(qy*12.9 + qz*10.7))
    movss xmm0, [rsp+8]
    mulss xmm0, [rel cs_8_1]
    movss xmm1, [rsp]
    mulss xmm1, [rel cs_5_7]
    subss xmm0, xmm1
    call sinf_m
    movss [rsp+20], xmm0
    movss xmm0, [rsp+4]
    mulss xmm0, [rel cs_12_9]
    movss xmm1, [rsp+8]
    mulss xmm1, [rel cs_10_7]
    addss xmm0, xmm1
    call cosf_m
    mulss xmm0, [rel cs_045]
    addss xmm0, [rsp+20]
    mulss xmm0, [rel cs_0038]
    addss xmm0, [rsp+4]
    movss [rsp+20], xmm0     ; qwy

    ; wz = 0.038 * (sin(qx*6.7 + qy*7.9) + 0.45*cos(qz*14.3 - qx*9.9))
    movss xmm0, [rsp]
    mulss xmm0, [rel cs_6_7]
    movss xmm1, [rsp+4]
    mulss xmm1, [rel cs_7_9]
    addss xmm0, xmm1
    call sinf_m
    movss [rsp+24], xmm0
    movss xmm0, [rsp+8]
    mulss xmm0, [rel cs_14_3]
    movss xmm1, [rsp]
    mulss xmm1, [rel cs_9_9]
    subss xmm0, xmm1
    call cosf_m
    mulss xmm0, [rel cs_045]
    addss xmm0, [rsp+24]
    mulss xmm0, [rel cs_0038]
    addss xmm0, [rsp+8]
    movss [rsp+24], xmm0     ; qwz
    mov dword [rsp+28], 0

    movaps xmm0, [rsp+16]
    add rsp, 40
    ret

; Helper to generate seed ring:
; rdi=dst, esi=count, xmm8=angStep, xmm9=angOff, xmm10=angJit, xmm11=rBase, xmm12=rJit, xmm13=yBase, xmm14=yJit
gen_seed_ring:
    push rbx
    push r12
    sub rsp, 24
    mov r12, rdi
    xor ebx, ebx
.loop:
    cmp ebx, esi
    jge .done
    call frand01
    subss xmm0, [rel c_half]
    mulss xmm0, xmm10
    cvtsi2ss xmm1, ebx
    mulss xmm1, xmm8
    addss xmm1, xmm9
    addss xmm0, xmm1
    movss [rsp], xmm0        ; a
    call cosf_m
    movss [rsp+4], xmm0      ; cos(a)
    movss xmm0, [rsp]
    call sinf_m
    movss [rsp+8], xmm0      ; sin(a)

    call frand01
    subss xmm0, [rel c_half]
    mulss xmm0, xmm12
    addss xmm0, xmm11
    movss [rsp+12], xmm0     ; r

    call frand01
    subss xmm0, [rel c_half]
    mulss xmm0, xmm14
    addss xmm0, xmm13        ; y

    movss xmm1, [rsp+4]
    mulss xmm1, [rsp+12]     ; x = r*cos(a)
    movss xmm2, [rsp+8]
    mulss xmm2, [rsp+12]     ; z = r*sin(a)
    movss [r12], xmm1
    movss [r12+4], xmm0
    movss [r12+8], xmm2
    mov dword [r12+12], 0
    add r12, 16
    inc ebx
    jmp .loop
.done:
    add rsp, 24
    pop r12
    pop rbx
    ret

; void kintsugi_scene_init(void)
kintsugi_scene_init:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, 56

    mov dword [rel rng_state], 0x5A17C0DE

    ; Seed 0: kodai foot anchor
    movaps xmm0, [rel cs_seed0]
    movaps [rel g_seed], xmm0

    ; Ring 1: 6 shards
    lea rdi, [rel g_seed + 16]
    mov esi, 6
    movss xmm8, [rel c_two_pi]
    mov eax, 6
    cvtsi2ss xmm0, eax
    divss xmm8, xmm0
    movss xmm9, [rel cs_025]
    movss xmm10, [rel cs_030]
    movss xmm11, [rel cs_050]
    movss xmm12, [rel cs_004]
    movss xmm13, [rel cs_023]
    movss xmm14, [rel cs_007]
    call gen_seed_ring

    ; Ring 2: 10 shards
    lea rdi, [rel g_seed + 7*16]
    mov esi, 10
    movss xmm8, [rel c_two_pi]
    mov eax, 10
    cvtsi2ss xmm0, eax
    divss xmm8, xmm0
    movss xmm9, [rel cs_055]
    movss xmm10, [rel cs_024]
    movss xmm11, [rel cs_072]
    movss xmm12, [rel cs_005]
    movss xmm13, [rel cs_049]
    movss xmm14, [rel cs_011]
    call gen_seed_ring

    ; Ring 3: 11 shards
    lea rdi, [rel g_seed + 17*16]
    mov esi, 11
    movss xmm8, [rel c_two_pi]
    mov eax, 11
    cvtsi2ss xmm0, eax
    divss xmm8, xmm0
    movss xmm9, [rel cs_012]
    movss xmm10, [rel cs_026]
    movss xmm11, [rel cs_074]
    movss xmm12, [rel cs_005]
    movss xmm13, [rel cs_076]
    movss xmm14, [rel cs_009]
    call gen_seed_ring

    ; Zero comSum, comCnt, pairCnt, pairSum
    lea rdi, [rel comSum]
    mov ecx, (NUM_SHARDS * 4 + NUM_SHARDS + NUM_SHARDS*NUM_SHARDS + NUM_SHARDS*NUM_SHARDS*4)
    xor eax, eax
    rep stosd

    ; Pass 1: Grid scan step = 0.024
    mov dword [rsp], 0       ; y = 0.0
.p1_y:
    movss xmm0, [rsp]
    comiss xmm0, [rel cs_090]
    ja .p1_done
    mov eax, [rel cs_neg085]
    mov [rsp+4], eax         ; z = -0.85
.p1_z:
    movss xmm0, [rsp+4]
    comiss xmm0, [rel cs_085]
    ja .p1_next_y
    mov eax, [rel cs_neg085]
    mov [rsp+8], eax         ; x = -0.85
.p1_x:
    movss xmm0, [rsp+8]
    comiss xmm0, [rel cs_085]
    ja .p1_next_z

    ; r2 = x*x + z*z > 0.74
    mulss xmm0, xmm0
    movss xmm1, [rsp+4]
    mulss xmm1, xmm1
    addss xmm0, xmm1
    comiss xmm0, [rel cs_074sq]
    ja .p1_next_x

    ; q = (x, y, z, 0)
    movss xmm0, [rsp+8]
    movss xmm1, [rsp]
    movss xmm2, [rsp+4]
    xorps xmm3, xmm3
    unpcklps xmm0, xmm1
    unpcklps xmm2, xmm3
    movlhps xmm0, xmm2
    movaps [rsp+16], xmm0    ; q
    call sd_bowl_cpu
    comiss xmm0, [rel cs_0015]
    ja .p1_next_x

    movaps xmm0, [rsp+16]
    call warp_add_cpu        ; xmm0 = qw

    xor r12d, r12d           ; id1
    mov r13d, 1              ; id2
    movss xmm4, [rel cs_1e9] ; d1
    movss xmm5, xmm4         ; d2
    xor ebx, ebx
    lea r14, [rel g_seed]
.p1_seed:
    cmp ebx, NUM_SHARDS
    jge .p1_seed_done
    movaps xmm1, xmm0
    subps xmm1, [r14]
    mulps xmm1, xmm1
    andps xmm1, [rel c_mask_xyz]
    pshufd xmm2, xmm1, 0x55
    pshufd xmm3, xmm1, 0xAA
    addss xmm1, xmm2
    addss xmm1, xmm3         ; dist2
    comiss xmm1, xmm4
    jae .p1_chk_d2
    movss xmm5, xmm4
    mov r13d, r12d
    movss xmm4, xmm1
    mov r12d, ebx
    jmp .p1_seed_next
.p1_chk_d2:
    comiss xmm1, xmm5
    jae .p1_seed_next
    movss xmm5, xmm1
    mov r13d, ebx
.p1_seed_next:
    add r14, 16
    inc ebx
    jmp .p1_seed
.p1_seed_done:
    ; comSum[id1] += q, comCnt[id1]++
    shl r12d, 4
    lea rax, [rel comSum]
    movaps xmm0, [rax + r12]
    addps xmm0, [rsp+16]
    movaps [rax + r12], xmm0
    shr r12d, 4
    lea rax, [rel comCnt]
    inc dword [rax + r12*4]

    sqrtss xmm5, xmm5
    sqrtss xmm4, xmm4
    subss xmm5, xmm4
    comiss xmm5, [rel cs_0048]
    jae .p1_next_x
    mov eax, r12d
    mov edx, r13d
    cmp eax, edx
    jl .p1_ab_ok
    xchg eax, edx
.p1_ab_ok:
    imul eax, eax, NUM_SHARDS
    add eax, edx
    lea rcx, [rel pairCnt]
    inc dword [rcx + rax*4]
    shl eax, 4
    lea rcx, [rel pairSum]
    movaps xmm0, [rcx + rax]
    addps xmm0, [rsp+16]
    movaps [rcx + rax], xmm0

.p1_next_x:
    movss xmm0, [rsp+8]
    addss xmm0, [rel cs_0024]
    movss [rsp+8], xmm0
    jmp .p1_x
.p1_next_z:
    movss xmm0, [rsp+4]
    addss xmm0, [rel cs_0024]
    movss [rsp+4], xmm0
    jmp .p1_z
.p1_next_y:
    movss xmm0, [rsp]
    addss xmm0, [rel cs_0024]
    movss [rsp], xmm0
    jmp .p1_y
.p1_done:

    ; Compute g_com[i] & init g_boundR[i] = 0.12
    xor ebx, ebx
.com_loop:
    cmp ebx, NUM_SHARDS
    jge .p2_start
    lea rax, [rel comCnt]
    mov eax, [rax + rbx*4]
    test eax, eax
    jz .com_fallback
    cvtsi2ss xmm1, eax
    shufps xmm1, xmm1, 0
    mov ecx, ebx
    shl ecx, 4
    lea rdx, [rel comSum]
    movaps xmm0, [rdx + rcx]
    divps xmm0, xmm1
    lea rdx, [rel g_com]
    movaps [rdx + rcx], xmm0
    jmp .com_next
.com_fallback:
    mov ecx, ebx
    shl ecx, 4
    lea rdx, [rel g_seed]
    movaps xmm0, [rdx + rcx]
    lea rdx, [rel g_com]
    movaps [rdx + rcx], xmm0
.com_next:
    lea rax, [rel g_boundR]
    mov edx, [rel cs_012f]
    mov [rax + rbx*4], edx
    inc ebx
    jmp .com_loop

.p2_start:
    ; Pass 2: Tight spherical boundR around g_com (step 0.028)
    mov dword [rsp], 0
.p2_y:
    movss xmm0, [rsp]
    comiss xmm0, [rel cs_090]
    ja .p2_done
    mov eax, [rel cs_neg085]
    mov [rsp+4], eax
.p2_z:
    movss xmm0, [rsp+4]
    comiss xmm0, [rel cs_085]
    ja .p2_next_y
    mov eax, [rel cs_neg085]
    mov [rsp+8], eax
.p2_x:
    movss xmm0, [rsp+8]
    comiss xmm0, [rel cs_085]
    ja .p2_next_z
    mulss xmm0, xmm0
    movss xmm1, [rsp+4]
    mulss xmm1, xmm1
    addss xmm0, xmm1
    comiss xmm0, [rel cs_074sq]
    ja .p2_next_x

    movss xmm0, [rsp+8]
    movss xmm1, [rsp]
    movss xmm2, [rsp+4]
    xorps xmm3, xmm3
    unpcklps xmm0, xmm1
    unpcklps xmm2, xmm3
    movlhps xmm0, xmm2
    movaps [rsp+16], xmm0
    call sd_bowl_cpu
    comiss xmm0, [rel cs_0025]
    ja .p2_next_x

    movaps xmm0, [rsp+16]
    call warp_add_cpu
    xor r12d, r12d
    movss xmm4, [rel cs_1e9]
    xor ebx, ebx
    lea r14, [rel g_seed]
.p2_seed:
    cmp ebx, NUM_SHARDS
    jge .p2_seed_done
    movaps xmm1, xmm0
    subps xmm1, [r14]
    mulps xmm1, xmm1
    andps xmm1, [rel c_mask_xyz]
    pshufd xmm2, xmm1, 0x55
    pshufd xmm3, xmm1, 0xAA
    addss xmm1, xmm2
    addss xmm1, xmm3
    comiss xmm1, xmm4
    jae .p2_seed_next
    movss xmm4, xmm1
    mov r12d, ebx
.p2_seed_next:
    add r14, 16
    inc ebx
    jmp .p2_seed
.p2_seed_done:
    mov eax, r12d
    shl eax, 4
    lea rcx, [rel g_com]
    movaps xmm0, [rsp+16]
    subps xmm0, [rcx + rax]
    movaps xmm1, xmm0
    call v3_dot
    sqrtss xmm0, xmm0
    lea rcx, [rel g_boundR]
    maxss xmm0, [rcx + r12*4]
    movss [rcx + r12*4], xmm0
.p2_next_x:
    movss xmm0, [rsp+8]
    addss xmm0, [rel cs_0028]
    movss [rsp+8], xmm0
    jmp .p2_x
.p2_next_z:
    movss xmm0, [rsp+4]
    addss xmm0, [rel cs_0028]
    movss [rsp+4], xmm0
    jmp .p2_z
.p2_next_y:
    movss xmm0, [rsp]
    addss xmm0, [rel cs_0028]
    movss [rsp], xmm0
    jmp .p2_y
.p2_done:

    ; Add 0.045 margin to g_boundR
    xor ebx, ebx
    lea rax, [rel g_boundR]
.margin_loop:
    cmp ebx, NUM_SHARDS
    jge .nbrs_start
    movss xmm0, [rax + rbx*4]
    addss xmm0, [rel cs_0045]
    movss [rax + rbx*4], xmm0
    inc ebx
    jmp .margin_loop

.nbrs_start:
    xor ebx, ebx             ; i = 0
.nbr_i:
    cmp ebx, NUM_SHARDS
    jge .fil_start
    lea rdi, [rel usedArr]
    mov ecx, NUM_SHARDS
    xor eax, eax
    rep stosb
    lea rdi, [rel usedArr]
    mov byte [rdi + rbx], 1
    xor r12d, r12d           ; ncnt = 0

.nbr_pass1:
    cmp r12d, MAX_NBRS
    jge .nbr_next_i
    mov r13d, -1             ; bestJ
    xor r14d, r14d           ; bestCnt
    xor ecx, ecx             ; j
.nbr_p1_j:
    cmp ecx, NUM_SHARDS
    jge .nbr_p1_end
    lea rdi, [rel usedArr]
    cmp byte [rdi + rcx], 0
    jne .nbr_p1_nextj
    mov eax, ebx
    mov edx, ecx
    cmp eax, edx
    jl .nbr_ab
    xchg eax, edx
.nbr_ab:
    imul eax, eax, NUM_SHARDS
    add eax, edx
    lea rdi, [rel pairCnt]
    mov eax, [rdi + rax*4]
    cmp eax, r14d
    jle .nbr_p1_nextj
    mov r14d, eax
    mov r13d, ecx
.nbr_p1_nextj:
    inc ecx
    jmp .nbr_p1_j
.nbr_p1_end:
    test r13d, r13d
    jl .nbr_pass2
    imul eax, ebx, MAX_NBRS
    add eax, r12d
    lea rdi, [rel g_nbrs]
    mov [rdi + rax*4], r13d
    lea rdi, [rel usedArr]
    mov byte [rdi + r13], 1
    inc r12d
    jmp .nbr_pass1

.nbr_pass2:
    cmp r12d, MAX_NBRS
    jge .nbr_next_i
    mov r13d, -1
    movss xmm4, [rel cs_1e9] ; bestD
    mov eax, ebx
    shl eax, 4
    lea rdi, [rel g_com]
    movaps xmm5, [rdi + rax] ; com[i]
    xor ecx, ecx
.nbr_p2_j:
    cmp ecx, NUM_SHARDS
    jge .nbr_p2_end
    lea rdi, [rel usedArr]
    cmp byte [rdi + rcx], 0
    jne .nbr_p2_nextj
    mov eax, ecx
    shl eax, 4
    lea rdi, [rel g_seed]
    movaps xmm0, [rdi + rax]
    subps xmm0, xmm5
    movaps xmm1, xmm0
    call v3_dot
    sqrtss xmm0, xmm0
    comiss xmm0, xmm4
    jae .nbr_p2_nextj
    movss xmm4, xmm0
    mov r13d, ecx
.nbr_p2_nextj:
    inc ecx
    jmp .nbr_p2_j
.nbr_p2_end:
    test r13d, r13d
    jl .nbr_next_i
    imul eax, ebx, MAX_NBRS
    add eax, r12d
    lea rdi, [rel g_nbrs]
    mov [rdi + rax*4], r13d
    lea rdi, [rel usedArr]
    mov byte [rdi + r13], 1
    inc r12d
    jmp .nbr_pass2

.nbr_next_i:
    inc ebx
    jmp .nbr_i

.fil_start:
    ; Gather cands (stride 32B: a@0, b@4, cnt@8, pad@12, pt@16..31)
    xor r12d, r12d           ; ncands = 0
    xor ebx, ebx             ; a
.cand_a:
    cmp ebx, NUM_SHARDS
    jge .cand_sort
    lea ecx, [ebx+1]         ; b
.cand_b:
    cmp ecx, NUM_SHARDS
    jge .cand_next_a
    imul eax, ebx, NUM_SHARDS
    add eax, ecx
    lea rdi, [rel pairCnt]
    mov edx, [rdi + rax*4]
    cmp edx, 6
    jl .cand_next_b
    mov r8d, r12d
    shl r8d, 5               ; *32
    lea rdi, [rel candArr]
    add rdi, r8
    mov [rdi], ebx
    mov [rdi+4], ecx
    mov [rdi+8], edx
    cvtsi2ss xmm1, edx
    shufps xmm1, xmm1, 0
    shl eax, 4
    lea rsi, [rel pairSum]
    movaps xmm0, [rsi + rax]
    divps xmm0, xmm1
    movaps [rdi+16], xmm0
    inc r12d
.cand_next_b:
    inc ecx
    jmp .cand_b
.cand_next_a:
    inc ebx
    jmp .cand_a

.cand_sort:
    xor ebx, ebx
.cs_i:
    lea eax, [r12d-1]
    cmp ebx, eax
    jge .fil_pick
    lea ecx, [ebx+1]
.cs_j:
    cmp ecx, r12d
    jge .cs_next_i
    mov r8d, ebx
    shl r8d, 5
    mov r9d, ecx
    shl r9d, 5
    lea rdi, [rel candArr]
    mov eax, [rdi + r9 + 8]
    cmp eax, [rdi + r8 + 8]
    jle .cs_next_j
    movups xmm0, [rdi + r8]
    movups xmm1, [rdi + r8 + 16]
    movups xmm2, [rdi + r9]
    movups xmm3, [rdi + r9 + 16]
    movups [rdi + r8], xmm2
    movups [rdi + r8 + 16], xmm3
    movups [rdi + r9], xmm0
    movups [rdi + r9 + 16], xmm1
.cs_next_j:
    inc ecx
    jmp .cs_j
.cs_next_i:
    inc ebx
    jmp .cs_i

.fil_pick:
    lea rdi, [rel shardDeg]
    mov ecx, NUM_SHARDS
    xor eax, eax
    rep stosd
    mov dword [rel g_numFil], 0

    xor ebx, ebx             ; pass = 0..1
.fp_pass:
    cmp ebx, 2
    jge .exp_init
    cmp dword [rel g_numFil], NUM_FILAMENTS
    jge .exp_init
    xor ecx, ecx             ; i = 0..ncands-1
.fp_i:
    cmp ecx, r12d
    jge .fp_next_pass
    mov edx, [rel g_numFil]
    cmp edx, NUM_FILAMENTS
    jge .exp_init
    mov eax, ecx
    shl eax, 5
    lea rdi, [rel candArr]
    add rdi, rax
    mov r8d, [rdi]           ; a
    mov r9d, [rdi+4]         ; b
    test ebx, ebx
    jnz .fp_chk_dup
    lea rsi, [rel shardDeg]
    cmp dword [rsi + r8*4], 2
    jge .fp_next_i
    cmp dword [rsi + r9*4], 2
    jge .fp_next_i
.fp_chk_dup:
    xor r10d, r10d
.fp_dup_l:
    cmp r10d, edx
    jge .fp_add
    lea rsi, [rel g_filA]
    cmp [rsi + r10*4], r8d
    jne .fp_dup_n
    lea rsi, [rel g_filB]
    cmp [rsi + r10*4], r9d
    je .fp_next_i
.fp_dup_n:
    inc r10d
    jmp .fp_dup_l
.fp_add:
    lea rsi, [rel g_filA]
    mov [rsi + rdx*4], r8d
    lea rsi, [rel g_filB]
    mov [rsi + rdx*4], r9d
    movaps xmm0, [rdi+16]
    mov eax, edx
    shl eax, 4
    lea rsi, [rel g_filPt]
    movaps [rsi + rax], xmm0
    lea rsi, [rel shardDeg]
    inc dword [rsi + r8*4]
    inc dword [rsi + r9*4]
    inc dword [rel g_numFil]
.fp_next_i:
    inc ecx
    jmp .fp_i
.fp_next_pass:
    inc ebx
    jmp .fp_pass

.exp_init:
    xor ebx, ebx             ; i = 0..NUM_SHARDS-1
.ei_loop:
    cmp ebx, NUM_SHARDS
    jge .init_done
    mov eax, ebx
    shl eax, 4
    lea rdi, [rel g_com]
    movaps xmm0, [rdi + rax]
    movaps [rsp], xmm0       ; c

    movss xmm1, [rsp]
    mulss xmm1, xmm1
    movss xmm2, [rsp+8]
    mulss xmm2, xmm2
    addss xmm1, xmm2
    sqrtss xmm1, xmm1        ; radial
    comiss xmm1, [rel cs_005]
    jbe .ei_rad_fb
    movss xmm2, [rsp]
    divss xmm2, xmm1
    movss xmm3, [rsp+8]
    divss xmm3, xmm1
    xorps xmm4, xmm4
    unpcklps xmm2, xmm4
    unpcklps xmm3, xmm4
    movlhps xmm2, xmm3       ; (cx/rad, 0, cz/rad, 0)
    movaps [rsp+16], xmm2
    jmp .ei_hr
.ei_rad_fb:
    movaps xmm2, [rel c_unit_y]
    movaps [rsp+16], xmm2
.ei_hr:
    movss xmm0, [rsp+4]      ; c.y
    divss xmm0, [rel cs_085]
    xorps xmm1, xmm1
    movss xmm2, [rel c_one]
    call clampf_m            ; hNorm
    lea rdi, [rel g_hRank]
    movss [rdi + rbx*4], xmm0
    movss [rsp+32], xmm0     ; hNorm

    test ebx, ebx
    jnz .ei_shard
    movaps xmm0, [rel cs_exp_anchor]
    movaps [rel g_expDir], xmm0
    movaps xmm0, [rel cs_rot_anchor]
    call v3_norm
    movaps [rel g_rotAxis], xmm0
    mov eax, [rel cs_005]
    mov [rel g_rotAng], eax
    jmp .ei_next
.ei_shard:
    ; tierAmp = 0.38 + 0.78 * pow(hNorm, 0.85) + (frand01() - 0.5) * 0.18
    movss xmm0, [rsp+32]
    movss xmm1, [rel cs_085]
    call powf_m
    mulss xmm0, [rel cs_078]
    addss xmm0, [rel cs_038]
    movss [rsp+36], xmm0
    call frand01
    subss xmm0, [rel c_half]
    mulss xmm0, [rel cs_018]
    addss xmm0, [rsp+36]
    movss [rsp+36], xmm0     ; tierAmp

    ; lift = 0.12 + 0.56 * hNorm + (frand01() - 0.3) * 0.12
    call frand01
    subss xmm0, [rel ca_03]
    mulss xmm0, [rel cs_012]
    movss xmm1, [rsp+32]
    mulss xmm1, [rel cs_056]
    addss xmm1, [rel cs_012]
    addss xmm0, xmm1
    movss [rsp+40], xmm0     ; lift

    ; swirl = (frand01() - 0.5) * 0.30
    call frand01
    subss xmm0, [rel c_half]
    mulss xmm0, [rel cs_030] ; swirl

    ; expDir = radDir*tierAmp + (0, lift, 0) + (-radDir.z, 0, radDir.x)*swirl
    movss xmm1, [rsp+16]     ; rx
    movss xmm2, [rsp+24]     ; rz
    movss xmm3, xmm1
    mulss xmm3, [rsp+36]     ; rx*tierAmp
    movss xmm4, xmm2
    mulss xmm4, xmm0         ; rz*swirl
    subss xmm3, xmm4         ; ex

    mulss xmm2, [rsp+36]     ; rz*tierAmp
    mulss xmm1, xmm0         ; rx*swirl
    addss xmm2, xmm1         ; ez

    movss xmm4, [rsp+40]     ; ey = lift
    xorps xmm5, xmm5
    unpcklps xmm3, xmm4
    unpcklps xmm2, xmm5
    movlhps xmm3, xmm2
    mov eax, ebx
    shl eax, 4
    lea rdi, [rel g_expDir]
    movaps [rdi + rax], xmm3

    ; ga = i * 2.3999632
    cvtsi2ss xmm0, ebx
    mulss xmm0, [rel cs_ga]
    movss [rsp+36], xmm0     ; ga

    call frand01
    subss xmm0, [rel c_half]
    mulss xmm0, [rel cs_06]
    movss [rsp+40], xmm0     ; jitX
    movss xmm0, [rsp+36]
    call cosf_m
    mulss xmm0, [rel cs_07]
    addss xmm0, [rsp+40]
    movss [rsp+40], xmm0     ; ax

    call frand01
    subss xmm0, [rel c_half]
    mulss xmm0, [rel c_half]
    movss [rsp+44], xmm0     ; jitY
    movss xmm0, [rsp+36]
    mulss xmm0, [rel cs_1_3]
    call sinf_m
    mulss xmm0, [rel c_half]
    addss xmm0, [rsp+44]
    movss [rsp+44], xmm0     ; ay

    call frand01
    subss xmm0, [rel c_half]
    mulss xmm0, [rel cs_06]
    movss [rsp+28], xmm0     ; jitZ
    movss xmm0, [rsp+36]
    call sinf_m
    mulss xmm0, [rel cs_07]
    addss xmm0, [rsp+28]     ; az

    movss xmm1, [rsp+40]
    movss xmm2, [rsp+44]
    xorps xmm3, xmm3
    unpcklps xmm1, xmm2
    unpcklps xmm0, xmm3
    movlhps xmm1, xmm0
    movaps xmm0, xmm1
    call v3_norm
    mov eax, ebx
    shl eax, 4
    lea rdi, [rel g_rotAxis]
    movaps [rdi + rax], xmm0

    ; mag = 0.40 + (0.45 + 0.75 * frand01()) * hNorm
    call frand01
    mulss xmm0, [rel cs_075]
    addss xmm0, [rel cs_045]
    mulss xmm0, [rsp+32]
    addss xmm0, [rel cs_04]
    test ebx, 1
    jnz .ei_odd
    xorps xmm0, [rel c_sign_mask]
.ei_odd:
    lea rdi, [rel g_rotAng]
    movss [rdi + rbx*4], xmm0

.ei_next:
    inc ebx
    jmp .ei_loop

.init_done:
    add rsp, 56
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret

; void kintsugi_scene_eval(edi=frame, esi=width, edx=height, rcx=ubo*)
; Locals on stack:
%define SE_UBO      0     ; qword
%define SE_FRAME    8     ; dword
%define SE_T        12    ; float
%define SE_ASPECT   16    ; float
%define SE_FADE     20    ; float
%define SE_GEXP     24    ; float
%define SE_EXPL     28    ; float anyExploded
%define SE_QBOWL    32    ; vec4 (16B)
%define SE_POSW     48    ; vec4[28] (448B)
%define SE_QUATW    496   ; vec4[28] (448B)
%define SE_TMP1     944
%define SE_TMP2     948
%define SE_TMP3     952
%define SE_TMP4     956
%define SE_CAM_EYE  960   ; vec4
%define SE_CAM_FWD  976   ; vec4
%define SE_CAM_RGT  992   ; vec4
%define SE_CAM_UP   1008  ; vec4
%define SE_STACK    1032

kintsugi_scene_eval:
    push rbx
    push rbp
    push r12
    push r13
    push r14
    push r15
    sub rsp, SE_STACK

    mov [rsp+SE_UBO], rcx
    mov [rsp+SE_FRAME], edi
    cvtsi2ss xmm0, esi
    cvtsi2ss xmm1, edx
    divss xmm0, xmm1
    movss [rsp+SE_ASPECT], xmm0

    ; Zero UBO
    mov r12, rdi             ; frame
    mov rdi, rcx
    xor eax, eax
    mov ecx, UBO_SIZE / 4
    rep stosd

    cvtsi2ss xmm0, r12d
    divss xmm0, [rel cs_60_0]
    movss [rsp+SE_T], xmm0

    ; masterFade
    movss xmm1, [rel c_one]
    test r12d, r12d
    jle .fade_zero
    cmp r12d, KINTSUGI_FRAMES - 1
    jl .fade_chk_in
.fade_zero:
    xorps xmm1, xmm1
    jmp .fade_done
.fade_chk_in:
    comiss xmm0, [rel cs_2_2]
    jae .fade_chk_out
    movaps xmm2, xmm0
    movss xmm0, [rel cs_002]
    movss xmm1, [rel cs_2_2]
    call smoothstepf_m
    movaps xmm1, xmm0
    jmp .fade_done
.fade_chk_out:
    comiss xmm0, [rel cs_69_2]
    jbe .fade_done
    movaps xmm2, xmm0
    movss xmm0, [rel cs_69_2]
    movss xmm1, [rel cs_71_9]
    call smoothstepf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
.fade_done:
    movss [rsp+SE_FADE], xmm1

    ; bowlYaw
    movss xmm0, [rsp+SE_T]
    comiss xmm0, [rel cs_16_0]
    jae .yaw_mid
    movaps xmm2, xmm0
    mulss xmm0, [rel cs_016]
    movss [rsp+SE_TMP1], xmm0
    movss xmm0, [rel cs_12_0]
    movss xmm1, [rel cs_16_0]
    call smoothstepf_m
    mulss xmm0, [rel cs_004]
    movss xmm1, [rsp+SE_TMP1]
    subss xmm1, xmm0
    jmp .yaw_done
.yaw_mid:
    comiss xmm0, [rel cs_55_5]
    jae .yaw_end
    movaps xmm2, xmm0
    movss xmm0, [rel cs_16_0]
    movss xmm1, [rel cs_55_5]
    call smoothstepf_m
    mulss xmm0, [rel cs_003]
    movss xmm1, [rel cs_016]
    mulss xmm1, [rel cs_16_0]
    subss xmm1, [rel cs_004]
    addss xmm1, xmm0
    jmp .yaw_done
.yaw_end:
    subss xmm0, [rel cs_55_5]
    mulss xmm0, [rel cs_013]
    movss xmm1, [rel cs_016]
    mulss xmm1, [rel cs_16_0]
    subss xmm1, [rel cs_004]
    addss xmm1, [rel cs_003]
    addss xmm1, xmm0
.yaw_done:
    movaps xmm0, [rel c_unit_y]
    call quat_axis_angle
    movaps [rsp+SE_QBOWL], xmm0

    ; globalExp
    movss xmm0, [rsp+SE_T]
    subss xmm0, [rel cs_16_0]
    divss xmm0, [rel cs_20_5]
    xorps xmm1, xmm1
    movss xmm2, [rel c_one]
    call clampf_m
    movss [rsp+SE_TMP1], xmm0 ; uExp
    xorps xmm0, xmm0
    movss [rsp+SE_GEXP], xmm0
    movss xmm2, [rsp+SE_T]
    comiss xmm2, [rel cs_16_0]
    jbe .gexp_done
    movss xmm0, [rel c_one]
    divss xmm0, [rel cs_1_08]
    movss xmm1, [rel cs_052]
    call powf_m
    movss [rsp+SE_TMP2], xmm0 ; normDen
    movss xmm0, [rsp+SE_TMP1]
    movss xmm1, xmm0
    addss xmm1, [rel cs_008]
    divss xmm0, xmm1
    movss xmm1, [rel cs_052]
    call powf_m
    divss xmm0, [rsp+SE_TMP2]
    movss [rsp+SE_TMP2], xmm0
    movss xmm0, [rel cs_16_0]
    movss xmm1, [rel cs_16_12]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    mulss xmm0, [rsp+SE_TMP2]
    movss [rsp+SE_GEXP], xmm0
.gexp_done:
    xorps xmm1, xmm1
    movss xmm0, [rsp+SE_GEXP]
    comiss xmm0, [rel cs_1e_5]
    jbe .expl_zero
    movss xmm0, [rsp+SE_T]
    comiss xmm0, [rel cs_55_2]
    jae .expl_zero
    mov eax, [rel c_one]
    mov [rsp+SE_EXPL], eax
    jmp .copy_nbrs
.expl_zero:
    mov dword [rsp+SE_EXPL], 0

.copy_nbrs:
    mov rdi, [rsp+SE_UBO]
    add rdi, UBO_SHARDNBRS
    lea rsi, [rel g_nbrs]
    mov ecx, NUM_SHARDS * MAX_NBRS
    rep movsd

    ; Per-shard loop i = 0..27
    xor ebx, ebx
.sh_loop:
    cmp ebx, NUM_SHARDS
    jge .fil_eval
    lea rdi, [rel g_hRank]
    movss xmm8, [rdi + rbx*4] ; hr

    ; tStart = 37.2 + 4.4*hr, tEnd = 46.8 + 7.6*hr
    movss xmm0, xmm8
    mulss xmm0, [rel cs_4_4]
    addss xmm0, [rel cs_37_2]
    movss [rsp+SE_TMP1], xmm0 ; tStart
    movss xmm1, xmm8
    mulss xmm1, [rel cs_7_6]
    addss xmm1, [rel cs_46_8]
    movss [rsp+SE_TMP2], xmm1 ; tEnd
    movss xmm2, [rsp+SE_T]
    call smootherstepf_m
    movss [rsp+SE_TMP3], xmm0 ; sReasm

    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    mulss xmm1, [rsp+SE_GEXP]
    movss [rsp+SE_TMP4], xmm1 ; E

    ; spiral = 0.14 * sin(pi * sReasm) * (i==0 ? 0.3 : 1.0)
    mulss xmm0, [rel c_pi]
    call sinf_m
    mulss xmm0, [rel cs_014]
    test ebx, ebx
    jnz .sh_sp_nz
    mulss xmm0, [rel cs_03]
.sh_sp_nz:
    movss xmm9, xmm0         ; spiral

    mov eax, ebx
    shl eax, 4
    lea rdi, [rel g_com]
    movaps xmm10, [rdi + rax] ; com
    ; tang = norm((-com.z, 0, com.x + 1e-4))
    movss xmm0, [rdi + rax + 8]
    xorps xmm0, [rel c_sign_mask]
    xorps xmm1, xmm1
    movss xmm2, [rdi + rax]
    addss xmm2, [rel cs_1e_4]
    xorps xmm3, xmm3
    unpcklps xmm0, xmm1
    unpcklps xmm2, xmm3
    movlhps xmm0, xmm2
    call v3_norm
    movaps xmm11, xmm0       ; tang

    ; floatBob = 0.025 * sin(t*0.45 + i*1.3) * E
    cvtsi2ss xmm0, ebx
    mulss xmm0, [rel cs_1_3]
    movss xmm1, [rsp+SE_T]
    mulss xmm1, [rel cs_045]
    addss xmm0, xmm1
    call sinf_m
    mulss xmm0, [rel cs_0025]
    mulss xmm0, [rsp+SE_TMP4] ; floatBob

    ; localOff = expDir*E + tang*spiral + (0, floatBob, 0)
    mov eax, ebx
    shl eax, 4
    lea rdi, [rel g_expDir]
    movaps xmm1, [rdi + rax]
    movss xmm2, [rsp+SE_TMP4]
    shufps xmm2, xmm2, 0
    mulps xmm1, xmm2
    shufps xmm9, xmm9, 0
    mulps xmm11, xmm9
    addps xmm1, xmm11
    pslldq xmm0, 4           ; (0, floatBob, 0, 0)
    addps xmm1, xmm0         ; localOff

    movaps xmm0, [rsp+SE_QBOWL]
    call quat_rot            ; offWorld
    movaps xmm12, xmm0
    movaps xmm0, [rsp+SE_QBOWL]
    movaps xmm1, xmm10
    call quat_rot            ; restWorld
    addps xmm0, xmm12        ; posWorld
    mov eax, ebx
    shl eax, 4
    lea rdi, [rsp+SE_POSW]
    movaps [rdi + rax], xmm0

    ; uShardPos[i] = (posWorld.xyz, g_boundR[i])
    lea rdi, [rel g_boundR]
    movss xmm1, [rdi + rbx*4]
    pslldq xmm1, 12
    andps xmm0, [rel c_mask_xyz]
    orps xmm0, xmm1
    mov rdi, [rsp+SE_UBO]
    movups [rdi + UBO_SHARDPOS + rax], xmm0

    ; qWorld = quat_mul(qBowl, quat_axis_angle(rotAxis[i], rotAng[i]*E))
    lea rdi, [rel g_rotAxis]
    movaps xmm0, [rdi + rax]
    lea rdi, [rel g_rotAng]
    movss xmm1, [rdi + rbx*4]
    mulss xmm1, [rsp+SE_TMP4]
    call quat_axis_angle
    movaps xmm1, xmm0
    movaps xmm0, [rsp+SE_QBOWL]
    call quat_mul
    mov eax, ebx
    shl eax, 4
    lea rdi, [rsp+SE_QUATW]
    movaps [rdi + rax], xmm0
    mov rdi, [rsp+SE_UBO]
    movups [rdi + UBO_SHARDQUAT + rax], xmm0

    ; veinProg = smoothstep(35.8 + (1-hr)*1.5, 41.0 + hr*3.0, t)
    movss xmm0, [rel c_one]
    subss xmm0, xmm8
    mulss xmm0, [rel cs_1_5]
    addss xmm0, [rel cs_35_8]
    movss xmm1, xmm8
    mulss xmm1, [rel cs_3_0]
    addss xmm1, [rel cs_41_0]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    pslldq xmm0, 12
    mov eax, ebx
    shl eax, 4
    lea rdi, [rel g_seed]
    movaps xmm1, [rdi + rax]
    andps xmm1, [rel c_mask_xyz]
    orps xmm1, xmm0
    mov rdi, [rsp+SE_UBO]
    movups [rdi + UBO_SHARDSEED + rax], xmm1

    ; hot glow
    xorps xmm12, xmm12       ; seatPulse = 0
    movss xmm0, [rsp+SE_T]
    comiss xmm0, [rsp+SE_TMP1]
    jb .sh_wake
    movss xmm0, [rsp+SE_TMP1]
    addss xmm0, [rel cs_1_5]
    movss xmm1, [rsp+SE_TMP2]
    subss xmm1, [rel c_half]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm12, xmm0
    movss xmm0, [rsp+SE_T]
    subss xmm0, [rsp+SE_TMP2]
    xorps xmm1, xmm1
    maxss xmm0, xmm1
    mulss xmm0, [rel cs_065]
    xorps xmm0, [rel c_sign_mask]
    call expf_m
    mulss xmm12, xmm0
.sh_wake:
    movss xmm0, [rsp+SE_T]
    movaps xmm2, xmm0
    movss xmm0, [rel cs_35_8]
    movss xmm1, [rel cs_38_5]
    call smoothstepf_m
    movss xmm13, xmm0
    movss xmm0, [rel cs_48_0]
    movss xmm1, [rel cs_55_5]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    mulss xmm13, xmm1
    mulss xmm13, [rel cs_028] ; wakeGlow

    mulss xmm12, [rel cs_062]
    addss xmm12, xmm13
    xorps xmm1, xmm1
    movss xmm2, [rel cs_085]
    movaps xmm0, xmm12
    call clampf_m
    movss xmm1, [rsp+SE_T]
    comiss xmm1, [rel cs_56_0]
    jb .sh_store_com
    movss xmm12, xmm0
    subss xmm1, [rel cs_56_0]
    mulss xmm1, [rel cs_1_4]
    xorps xmm1, [rel c_sign_mask]
    movaps xmm0, xmm1
    call expf_m
    mulss xmm0, xmm12
.sh_store_com:
    pslldq xmm0, 12
    andps xmm10, [rel c_mask_xyz]
    orps xmm10, xmm0
    mov eax, ebx
    shl eax, 4
    mov rdi, [rsp+SE_UBO]
    movups [rdi + UBO_SHARDCOM + rax], xmm10

    inc ebx
    jmp .sh_loop

.fil_eval:
    xor ebx, ebx
.fil_loop:
    cmp ebx, [rel g_numFil]
    jge .cam_eval
    lea rdi, [rel g_filA]
    mov r12d, [rdi + rbx*4]  ; a
    lea rdi, [rel g_filB]
    mov r13d, [rdi + rbx*4]  ; b
    mov eax, ebx
    shl eax, 4
    lea rdi, [rel g_filPt]
    movaps xmm8, [rdi + rax] ; filPt

    mov eax, r12d
    shl eax, 4
    lea rdi, [rel g_com]
    movaps xmm1, xmm8
    subps xmm1, [rdi + rax]
    lea rdi, [rsp+SE_QUATW]
    movaps xmm0, [rdi + rax]
    call quat_rot
    lea rdi, [rsp+SE_POSW]
    mov eax, r12d
    shl eax, 4
    addps xmm0, [rdi + rax]
    movaps xmm9, xmm0        ; pA

    mov eax, r13d
    shl eax, 4
    lea rdi, [rel g_com]
    movaps xmm1, xmm8
    subps xmm1, [rdi + rax]
    lea rdi, [rsp+SE_QUATW]
    movaps xmm0, [rdi + rax]
    call quat_rot
    lea rdi, [rsp+SE_POSW]
    mov eax, r13d
    shl eax, 4
    addps xmm0, [rdi + rax]
    movaps xmm10, xmm0       ; pB

    subps xmm0, xmm9
    movaps xmm1, xmm0
    call v3_dot
    sqrtss xmm0, xmm0
    movss xmm11, xmm0        ; gap

    movss xmm0, [rel cs_35_8]
    movss xmm1, [rel cs_38_6]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm12, xmm0
    movss xmm0, [rel cs_52_5]
    movss xmm1, [rel cs_54_8]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    mulss xmm12, xmm1        ; timeAlpha

    movss xmm0, [rel cs_0012]
    movss xmm1, [rel cs_0065]
    movss xmm2, xmm11
    call smoothstepf_m
    mulss xmm0, xmm12        ; alpha

    pslldq xmm0, 12
    andps xmm9, [rel c_mask_xyz]
    orps xmm9, xmm0
    mov eax, ebx
    shl eax, 4
    mov rdi, [rsp+SE_UBO]
    movups [rdi + UBO_FILA + rax], xmm9

    ; sag = 0.08 * min(gap, 1) * (1 - 0.5*smoothstep(42, 52, t))
    movss xmm0, [rel cs_42_0]
    movss xmm1, [rel cs_52_0]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    mulss xmm0, [rel c_half]
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    movss xmm0, xmm11
    minss xmm0, [rel c_one]
    mulss xmm0, [rel cs_008]
    mulss xmm0, xmm1
    pslldq xmm0, 12
    andps xmm10, [rel c_mask_xyz]
    orps xmm10, xmm0
    mov eax, ebx
    shl eax, 4
    mov rdi, [rsp+SE_UBO]
    movups [rdi + UBO_FILB + rax], xmm10

    inc ebx
    jmp .fil_loop

.cam_eval:
    movss xmm0, [rsp+SE_T]
    comiss xmm0, [rel cs_16_0]
    jae .cam_act2
    ; Act I
    movaps xmm2, xmm0
    xorps xmm0, xmm0
    movss xmm1, [rel cs_16_0]
    call smootherstepf_m
    movss xmm8, xmm0         ; u
    mulss xmm0, [rel cs_035]
    addss xmm0, [rel cs_045]
    movss xmm9, xmm0         ; camAngle
    movss xmm0, [rel cs_2_85]
    movss xmm1, [rel cs_2_22]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm10, xmm0        ; camDist
    movss xmm0, [rel cs_076]
    movss xmm1, [rel cs_096]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm11, xmm0        ; camY
    movss xmm0, [rel cs_038]
    movss xmm1, [rel cs_044]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm12, xmm0        ; targetY
    movss xmm0, [rel cs_38_0]
    movss xmm1, [rel cs_34_0]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm13, xmm0        ; fovDeg
    jmp .cam_shake

.cam_act2:
    comiss xmm0, [rel cs_36_0]
    jae .cam_act3
    movaps xmm2, xmm0
    movss xmm0, [rel cs_16_0]
    movss xmm1, [rel cs_36_0]
    call smootherstepf_m
    movss xmm8, xmm0         ; u
    movss xmm0, [rel cs_16_0]
    movss xmm1, [rel cs_18_2]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm14, xmm0        ; burstZoom

    movss xmm9, xmm8
    mulss xmm9, [rel cs_1_05]
    addss xmm9, [rel cs_08]  ; camAngle

    movss xmm0, xmm8
    mulss xmm0, [rel c_pi]
    call sinf_m
    mulss xmm0, [rel cs_02]
    movss xmm10, xmm0
    movss xmm0, [rel cs_2_22]
    movss xmm1, [rel cs_4_25]
    movaps xmm2, xmm14
    call lerpf_m
    addss xmm10, xmm0        ; camDist

    movss xmm0, [rel cs_096]
    movss xmm1, [rel cs_1_42]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm11, xmm0        ; camY

    movss xmm0, [rel cs_16_0]
    movss xmm1, [rel cs_24_0]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movaps xmm2, xmm0
    movss xmm0, [rel cs_044]
    movss xmm1, [rel cs_062]
    call lerpf_m
    movss xmm12, xmm0        ; targetY

    movss xmm0, [rel cs_34_0]
    movss xmm1, [rel cs_41_5]
    movaps xmm2, xmm14
    call lerpf_m
    movss xmm13, xmm0        ; fovDeg
    jmp .cam_shake

.cam_act3:
    comiss xmm0, [rel cs_56_0]
    jae .cam_act4
    movaps xmm2, xmm0
    movss xmm0, [rel cs_36_0]
    movss xmm1, [rel cs_56_0]
    call smootherstepf_m
    movss xmm8, xmm0         ; u
    movss xmm0, [rel cs_38_5]
    movss xmm1, [rel cs_56_0]
    movss xmm2, [rsp+SE_T]
    call smootherstepf_m
    movss xmm14, xmm0        ; zoomU

    movss xmm9, xmm8
    mulss xmm9, [rel cs_1_10]
    addss xmm9, [rel cs_1_85]

    movss xmm0, [rel cs_4_25]
    movss xmm1, [rel cs_2_38]
    movaps xmm2, xmm14
    call lerpf_m
    movss xmm10, xmm0

    movss xmm0, [rel cs_1_42]
    movss xmm1, [rel cs_092]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm11, xmm0

    movss xmm0, [rel cs_062]
    movss xmm1, [rel cs_036]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm12, xmm0

    movss xmm0, [rel cs_41_5]
    movss xmm1, [rel cs_34_5]
    movaps xmm2, xmm14
    call lerpf_m
    movss xmm13, xmm0
    jmp .cam_shake

.cam_act4:
    movaps xmm2, xmm0
    movss xmm0, [rel cs_56_0]
    movss xmm1, [rel cs_72_0]
    call smootherstepf_m
    movss xmm8, xmm0

    movss xmm9, xmm8
    mulss xmm9, [rel cs_085]
    addss xmm9, [rel cs_2_95]

    movss xmm0, [rel cs_2_38]
    movss xmm1, [rel cs_2_16]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm10, xmm0

    movss xmm0, [rel cs_092]
    movss xmm1, [rel cs_084]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm11, xmm0

    movss xmm0, [rel cs_036]
    movss xmm1, [rel cs_032]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm12, xmm0

    movss xmm0, [rel cs_34_5]
    movss xmm1, [rel cs_31_5]
    movaps xmm2, xmm8
    call lerpf_m
    movss xmm13, xmm0

.cam_shake:
    ; shakeEnv
    xorps xmm14, xmm14
    movss xmm0, [rsp+SE_T]
    comiss xmm0, [rel cs_16_0]
    jb .no_shake
    comiss xmm0, [rel cs_16_65]
    jae .no_shake
    subss xmm0, [rel cs_16_0]
    mulss xmm0, [rel cs_neg9]
    call expf_m
    movss xmm14, xmm0
.no_shake:
    ; eye = (camDist*cos(camAngle) + sx, camY + sy, camDist*sin(camAngle) + sz)
    movaps xmm0, xmm9
    call cosf_m
    mulss xmm0, xmm10
    movss [rsp+SE_TMP1], xmm0
    movaps xmm0, xmm9
    call sinf_m
    mulss xmm0, xmm10
    movss [rsp+SE_TMP2], xmm0

    movss xmm0, [rsp+SE_T]
    mulss xmm0, [rel cs_78_0]
    call sinf_m
    mulss xmm0, xmm14
    mulss xmm0, [rel cs_0018]
    addss xmm0, [rsp+SE_TMP1]
    movss [rsp+SE_CAM_EYE], xmm0

    movss xmm0, [rsp+SE_T]
    mulss xmm0, [rel cs_94_0]
    call cosf_m
    mulss xmm0, xmm14
    mulss xmm0, [rel cs_0022]
    addss xmm0, xmm11
    movss [rsp+SE_CAM_EYE+4], xmm0

    movss xmm0, [rsp+SE_T]
    mulss xmm0, [rel cs_62_0]
    call sinf_m
    mulss xmm0, xmm14
    mulss xmm0, [rel cs_0012]
    addss xmm0, [rsp+SE_TMP2]
    movss [rsp+SE_CAM_EYE+8], xmm0
    mov dword [rsp+SE_CAM_EYE+12], 0

    ; target = (0, targetY, 0, 0), fwd = norm(target - eye)
    xorps xmm0, xmm0
    movss xmm1, xmm12
    subss xmm1, [rsp+SE_CAM_EYE+4]
    subss xmm0, [rsp+SE_CAM_EYE]
    xorps xmm2, xmm2
    subss xmm2, [rsp+SE_CAM_EYE+8]
    xorps xmm3, xmm3
    unpcklps xmm0, xmm1
    unpcklps xmm2, xmm3
    movlhps xmm0, xmm2
    call v3_norm
    movaps [rsp+SE_CAM_FWD], xmm0

    ; right = norm(cross(fwd, unit_y))
    movaps xmm1, [rel c_unit_y]
    call v3_cross
    call v3_norm
    movaps [rsp+SE_CAM_RGT], xmm0

    ; up = cross(right, fwd)
    movaps xmm1, [rsp+SE_CAM_FWD]
    call v3_cross
    movaps [rsp+SE_CAM_UP], xmm0

    ; tanHalfFov = tan(fovDeg * pi / 360)
    movss xmm0, xmm13
    mulss xmm0, [rel c_pi]
    divss xmm0, [rel cs_360]
    call tanf_m
    movss xmm8, xmm0         ; tanHalfFov

    ; FX channels
    xorps xmm9, xmm9         ; impactFlash
    movss xmm0, [rsp+SE_T]
    comiss xmm0, [rel cs_16_0]
    jb .fx_hair
    comiss xmm0, [rel cs_16_3]
    jae .fx_hair
    subss xmm0, [rel cs_16_0]
    mulss xmm0, [rel cs_16_0_neg]
    call expf_m
    movss xmm9, xmm0
.fx_hair:
    movss xmm0, [rel cs_12_8]
    movss xmm1, [rel cs_15_95]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm10, xmm0
    movss xmm0, [rel cs_16_0]
    movss xmm1, [rel cs_16_3]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    mulss xmm10, xmm1        ; hairline

    movss xmm0, [rel cs_16_0]
    movss xmm1, [rel cs_17_5]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm11, xmm0
    movss xmm0, [rel cs_52_0]
    movss xmm1, [rel cs_56_8]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    mulss xmm11, xmm1        ; dustAmt

    movss xmm0, [rel cs_35_5]
    movss xmm1, [rel cs_40_0]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm12, xmm0
    movss xmm0, [rel cs_53_5]
    movss xmm1, [rel cs_58_0]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    mulss xmm12, xmm1        ; goldMelt

    movss xmm0, [rel cs_59_8]
    movss xmm1, [rel cs_62_0]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm13, xmm0
    movss xmm0, [rel cs_67_2]
    movss xmm1, [rel cs_69_5]
    movss xmm2, [rsp+SE_T]
    call smoothstepf_m
    movss xmm1, [rel c_one]
    subss xmm1, xmm0
    mulss xmm13, xmm1        ; titleAlpha

    ; Pack UBO header fields (uTime, uCamPos, uCamFwd, uCamRight, uCamUp, uFX)
    mov rdi, [rsp+SE_UBO]

    ; uTime: (t, frame_f, globalExp, goldMelt)
    movss xmm0, [rsp+SE_T]
    cvtsi2ss xmm1, dword [rsp+SE_FRAME]
    unpcklps xmm0, xmm1
    movss xmm2, [rsp+SE_GEXP]
    unpcklps xmm2, xmm12
    movlhps xmm0, xmm2
    movups [rdi + UBO_TIME], xmm0

    ; uCamPos: (eye.xyz, tanHalfFov)
    movaps xmm0, [rsp+SE_CAM_EYE]
    pslldq xmm8, 12
    orps xmm0, xmm8
    movups [rdi + UBO_CAMPOS], xmm0

    ; uCamFwd: (fwd.xyz, aspect)
    movaps xmm0, [rsp+SE_CAM_FWD]
    movss xmm1, [rsp+SE_ASPECT]
    pslldq xmm1, 12
    orps xmm0, xmm1
    movups [rdi + UBO_CAMFWD], xmm0

    ; uCamRight: (right.xyz, masterFade)
    movaps xmm0, [rsp+SE_CAM_RGT]
    movss xmm1, [rsp+SE_FADE]
    pslldq xmm1, 12
    orps xmm0, xmm1
    movups [rdi + UBO_CAMRIGHT], xmm0

    ; uCamUp: (up.xyz, titleAlpha)
    movaps xmm0, [rsp+SE_CAM_UP]
    pslldq xmm13, 12
    orps xmm0, xmm13
    movups [rdi + UBO_CAMUP], xmm0

    ; uFX: (impactFlash, hairline, dustAmt, anyExploded)
    unpcklps xmm9, xmm10
    movss xmm2, [rsp+SE_EXPL]
    unpcklps xmm11, xmm2
    movlhps xmm9, xmm11
    movups [rdi + UBO_FX], xmm9

    add rsp, SE_STACK
    pop r15
    pop r14
    pop r13
    pop r12
    pop rbp
    pop rbx
    ret
