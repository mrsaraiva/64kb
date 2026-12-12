; Coolant pipes, fairings and navigation lights
%assign s -1
%rep 2
%assign n 0
%rep 5
 box -238+n*7,26,s*18,2,1,5,3
 box -238+n*7,6,s*28,2,3,1,0
 box -238+n*7,6,s*29,1,1,1,6
%assign n n+1
%endrep
 box -220,-6,s*29,30,1,1,8
 box -207,-12,s*29,22,2,1,3
 box -219,22,s*29,18,2,1,0
 box -220,18,s*29,18,1,1,8
 box -210,16,s*30,1,1,1,7
 box -204,29,s*21,8,2,4,3
 box -204,31,s*21,5,1,3,8
 box -244,25,s*8,16,2,2,0
 box -243,27,s*8,11,1,1,8
 box -262,27,s*8,1,6,1,3
 box -263,22,s*21,5,4,4,0
 box -263,25,s*21,4,2,2,2
 box -258,4,s*26,10,3,3,3
 box -258,4,s*29,9,2,1,0
 box -260,4,s*30,6,1,1,10
 box -185,49,s*9,3,3,3,0
 box -182,51,s*9,2,1,1,7
 ; striping on the pressurized modules
%assign n 0
%rep 12
 box -165+n*23,8,s*24,5,1,1,3
 box -171+n*23,0,s*24,1,7,1,0
 box -161+n*23,-5,s*24,2,1,1,6
 box -166+n*23,19,s*15,8,1,1,8
%assign n n+1
%endrep
 ; Stand-off bars on the radiators
%assign n -137
%rep 2
 box n+6,0,s*101,1,1,32,1
 box n+6,3,s*105,1,1,28,8
 box n+7,0,s*71,1,1,3,10
 box n+8,0,s*135,2,3,3,0
 box n+9,0,s*139,1,2,2,6
 box n+3,0,s*179,2,2,20,3
 box n+3,0,s*201,1,1,2,7
%assign n n+163
%endrep
 ; Drive plumbing
 box 176,23,s*88,62,1,3,0
 box 176,25,s*88,38,1,1,8
 box 149,0,s*112,18,2,2,0
 box 149,2,s*112,15,1,1,8
 box 125,0,s*109,7,12,2,3
 box 125,0,s*111,6,7,1,0
 box 125,0,s*112,2,1,1,7
%assign n 0
%rep 4
 box 185+n*7,25,s*98,2,1,5,0
 box 185+n*7,10,s*113,2,3,1,3
 box 231+n*8,0,s*109,1,9,1,11
%assign n n+1
%endrep
%assign s 1
%endrep
