bits 64
default abs
%define N (48000*64)
%define FRAMES 3840
extern write,setenv,strcmp
extern SDL_Init,SDL_CreateWindow,SDL_CreateRenderer,SDL_CreateTexture,SDL_UpdateTexture,SDL_RenderCopy,SDL_RenderPresent,SDL_PollEvent,SDL_GetTicks,SDL_OpenAudio,SDL_PauseAudio,SDL_Quit,SDL_Delay
section .bss
alignb 64
frame resd 3840*2160
music resq N
event resb 128
section .data
width dd 1280
height dd 720
frameHint db "SDL_FRAMEBUFFER_ACCELERATION",0
zeroString db "0",0
name1 db "Z80  /  SEGA MASTER SYSTEM  /  64kb",0
musicOnly db 0
musicArg db "music",0
audioArg db "audio",0
videoArg db "video",0
uhdArg db "4k",0
crtArg db "crt",0
modeCRT dd 0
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
 cmp qword [rsp],1
 je live
 cmp qword [rsp],3
 ja fail
 jb .mode
 mov rdi,[rsp+24]
 mov esi,crtArg
 call strcmp
 test eax,eax
 jnz .pixel
 mov dword [modeCRT],1
 jmp .large
.pixel:
 mov rdi,[rsp+24]
 mov esi,uhdArg
 call strcmp
 test eax,eax
 jnz fail
.large:
 mov dword [width],3840
 mov dword [height],2160
.mode:
 mov rdi,[rsp+16]
 mov esi,audioArg
 call strcmp
 test eax,eax
 jz audio
 mov rdi,[rsp+16]
 mov esi,musicArg
 call strcmp
 test eax,eax
 jnz .frames
 mov byte [musicOnly],1
 jmp audio
.frames:
 xor ebp,ebp
 mov r12d,FRAMES
 mov rdi,[rsp+16]
 mov esi,videoArg
 call strcmp
 test eax,eax
 jz .render
 mov rdi,[rsp+16]
 xor eax,eax
.parse:
 movzx edx,byte [rdi]
 sub edx,'0'
 cmp edx,9
 ja fail
 imul eax,10
 add eax,edx
 cmp eax,FRAMES
 jae fail
 inc rdi
 cmp byte [rdi],0
 jne .parse
 mov ebp,eax
 lea r12d,[rax+1]
.render:
 call initGL
.loop:
 call draw
 mov esi,frame
 mov edx,[width]
 imul edx,[height]
 shl edx,2
 call dump
 inc ebp
 cmp ebp,r12d
 jl .loop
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
 ; Keep SDL from binding GLX over the offscreen EGL context.
 mov edi,frameHint
 mov esi,zeroString
 mov edx,1
 call setenv
 call synth
 mov edi,0x30
 call SDL_Init
 test eax,eax
 jnz fail
 mov edi,name1
 mov esi,0x2fff0000
 mov edx,esi
 mov ecx,1280
 mov r8d,720
 xor r9d,r9d
 call SDL_CreateWindow
 test rax,rax
 jz fail
 mov rdi,rax
 mov esi,-1
 mov edx,1
 call SDL_CreateRenderer
 test rax,rax
 jz fail
 mov r12,rax
 mov rdi,rax
 mov esi,0x16362004
 mov edx,1
 mov ecx,1280
 mov r8d,720
 call SDL_CreateTexture
 test rax,rax
 jz fail
 mov r13,rax
 call initGL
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
 jne .again
 cmp dword [event+20],99
 jne .quit
 xor dword [modeCRT],1
 jmp .again
.clock:
 call SDL_GetTicks
 sub eax,r14d
 imul eax,60
 xor edx,edx
 mov ecx,1000
 div ecx
 xor edx,edx
 mov ecx,FRAMES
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
 mov ecx,1280*4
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
%include "score.asm"
%include "gpu.asm"
