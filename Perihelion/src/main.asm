default abs
bits 64
%ifdef UHD
 %define SCALE 3
 %define HALF_W 1920.0
 %define HALF_H 1080.0
 %define INV_H 0.000925925926
 %define JITTER 0.00023148148
%else
 %define SCALE 1
 %define HALF_W 640.0
 %define HALF_H 360.0
 %define INV_H 0.00277777778
 %define JITTER 0.000694444
%endif
%define W (1280*SCALE)
%define H (720*SCALE)
%define N 1536000
extern GOMP_parallel, atoi, write
extern SDL_Init,SDL_CreateWindow,SDL_CreateRenderer,SDL_CreateTexture,SDL_UpdateTexture,SDL_RenderCopy,SDL_RenderPresent,SDL_PollEvent,SDL_GetTicks,SDL_OpenAudio,SDL_PauseAudio,SDL_Quit,SDL_Delay
section .bss
alignb 64
frame resd W*H
depth resd W*H
noise resd 513*513
music resq N
event resb 128
row resd 1
ticks resd 1
section .data
name1 db "PERIHELION  /  64K",0
align 8
spec dd 48000
 dw 0x8120
 db 2,0
 dw 1024,0
 dd 0
 dq play,0
cursor dq music
section .text
global _start
_start:
 cld
 call normalizeBelt
 mov ecx,513*513
 mov edi,noise
 mov eax,937
.random:
 imul eax,eax,1664525
 add eax,1013904223
 mov edx,eax
 shr edx,9
 or edx,0x3f800000
 mov [rdi],edx
 add edi,4
 loop .random
 mov edi,noise
 mov ecx,512
.wrap:
 mov eax,[rdi]
 mov [rdi+2048],eax
 add rdi,2052
 loop .wrap
 mov esi,noise
 mov ecx,513
 rep movsd
 cmp qword [rsp],1
 je live
 mov rdi,[rsp+16]
 cmp byte [rdi],'a'
 je audio
 xor ebp,ebp
 mov r12d,1920
 cmp byte [rdi],'v'
 je .render
 call atoi
 cmp eax,1920
 jae fail
 mov ebp,eax
 lea r12d,[rax+1]
.render:
 call draw
 mov esi,frame
 mov edx,W*H*4
 call dump
 inc ebp
 cmp ebp,r12d
 jl .render
 jmp done
audio:
 call synth
 mov esi,music
 mov edx,N*8
 call dump
done:
 xor edi,edi
 mov eax,231
 syscall
dump:
 push rbx
 push r12
 push r13
 mov rbx,rsi
 mov r12,rdx
.next:
 mov edi,1
 mov rsi,rbx
 mov rdx,r12
 call write
 test rax,rax
 jle fail
 add rbx,rax
 sub r12,rax
 jnz .next
 pop r13
 pop r12
 pop rbx
 ret
fail:
 mov edi,1
 mov eax,231
 syscall
play:
 mov rdi,rsi
 mov rsi,[cursor]
 mov ecx,edx
 shr ecx,3
.next:
 cmp rsi,music+N*8
 jb .ok
 mov esi,music
.ok:
 movsq
 loop .next
 mov [cursor],rsi
 ret
live:
 call synth
 mov edi,0x30
 call SDL_Init
 test eax,eax
 jnz fail
 mov edi,name1
 mov esi,0x2fff0000
 mov edx,esi
 mov ecx,W
 mov r8d,H
 xor r9d,r9d
 call SDL_CreateWindow
 test rax,rax
 jz fail
 mov rdi,rax
 mov esi,-1
 xor edx,edx
 call SDL_CreateRenderer
 mov r12,rax
 mov rdi,rax
 mov esi,0x16362004
 mov edx,1
 mov ecx,W
 mov r8d,H
 call SDL_CreateTexture
 test rax,rax
 jz fail
 mov r13,rax
 mov edi,spec
 xor esi,esi
 call SDL_OpenAudio
 test eax,eax
 jnz fail
 xor edi,edi
 call SDL_PauseAudio
 call SDL_GetTicks
 mov r14d,eax
 mov ebp,-1
.again:
 mov edi,event
 call SDL_PollEvent
 test eax,eax
 jz .clock
 cmp dword [event],0x100
 je .quit
 cmp dword [event],0x300
 je .quit
 jmp .again
.clock:
 call SDL_GetTicks
 sub eax,r14d
 imul eax,60
 xor edx,edx
 mov ecx,1000
 div ecx
 xor edx,edx
 mov ecx,1920
 div ecx
 cmp ebp,edx
 jne .new
 mov edi,1
 call SDL_Delay
 jmp .again
.new:
 mov ebp,edx
 call draw
 mov rdi,r13
 xor esi,esi
 mov edx,frame
 mov ecx,W*4
 call SDL_UpdateTexture
 mov rdi,r12
 mov rsi,r13
 xor edx,edx
 xor ecx,ecx
 call SDL_RenderCopy
 mov rdi,r12
 call SDL_RenderPresent
 jmp .again
.quit:
 call SDL_Quit
 jmp done
draw:
 mov [ticks],ebp
 mov dword [row],0
 mov edi,worker
 xor esi,esi
 mov edx,16
 xor ecx,ecx
 sub rsp,8
 call GOMP_parallel
 cmp ebp,240
 jb .noShip
 cmp ebp,480
 jae .noShip
 call vessel
.noShip:
 cmp ebp,240
 jae .noBelt
 call debris
.noBelt:
 call optics
 add rsp,8
 cmp ebp,720
 jb .exit
 cmp ebp,1200
 jb sparks
.exit:
 ret
%include "visual.asm"
%include "score.asm"
%include "sparks.asm"
%include "optics.asm"
%include "vessel.asm"
%include "debris.asm"
%include "shafts.asm"
