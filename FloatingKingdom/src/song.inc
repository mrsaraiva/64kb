; Whalefall. Each row lasts one eighth of a second.
%macro hit 4
 dw row+%1
 db %2,%3,%4
%endmacro
%assign row 0
song:
 ; Bar 1
 hit 0,1,36,14
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,67,7
 hit 7,2,71,4
 hit 10,2,72,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 2
 hit 0,1,40,14
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 %assign row row+16
 ; Bar 3
 hit 0,1,41,14
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,69,7
 hit 7,2,72,4
 hit 10,2,76,4
 %assign row row+16
 ; Bar 4
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,62,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,62,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,74,7
 hit 7,2,72,4
 hit 10,2,69,4
 %assign row row+16
 ; Bar 5
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,57,6
 hit 0,2,64,7
 hit 7,2,69,4
 hit 10,2,72,4
 hit 0,3,38,6
 hit 0,8,67,8
 %assign row row+16
 ; Bar 6
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,76,7
 hit 7,2,77,4
 hit 10,2,76,4
 %assign row row+16
 ; Bar 7
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,50,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,62,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,62,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 %assign row row+16
 ; Bar 8
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,64,7
 hit 7,2,67,4
 hit 10,2,72,4
 %assign row row+16
 ; Bar 9
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,67,7
 hit 7,2,71,4
 hit 10,2,72,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 10
 hit 0,1,40,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 %assign row row+16
 ; Bar 11
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,69,7
 hit 7,2,72,4
 hit 10,2,76,4
 %assign row row+16
 ; Bar 12
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,62,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,62,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,74,7
 hit 7,2,72,4
 hit 10,2,69,4
 %assign row row+16
 ; Bar 13
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,57,6
 hit 0,2,64,7
 hit 7,2,69,4
 hit 10,2,72,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 14
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,76,7
 hit 7,2,77,4
 hit 10,2,76,4
 %assign row row+16
 ; Bar 15
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,50,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,62,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,62,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 %assign row row+16
 ; Bar 16
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,64,7
 hit 7,2,67,4
 hit 10,2,72,4
 %assign row row+16
 ; Bar 17
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,67,7
 hit 7,2,71,4
 hit 10,2,72,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 18
 hit 0,1,40,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 %assign row row+16
 ; Bar 19
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,69,7
 hit 7,2,72,4
 hit 10,2,76,4
 hit 0,8,67,8
 %assign row row+16
 ; Bar 20
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,62,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,62,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,74,7
 hit 7,2,72,4
 hit 10,2,69,4
 %assign row row+16
 ; Bar 21
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,57,6
 hit 0,2,64,7
 hit 7,2,69,4
 hit 10,2,72,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 22
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,76,7
 hit 7,2,77,4
 hit 10,2,76,4
 %assign row row+16
 ; Bar 23
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,50,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,62,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,62,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 %assign row row+16
 ; Bar 24
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,64,7
 hit 7,2,67,4
 hit 10,2,72,4
 %assign row row+16
 ; Bar 25
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,67,7
 hit 7,2,71,4
 hit 10,2,72,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 26
 hit 0,1,40,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 27
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,69,7
 hit 7,2,72,4
 hit 10,2,76,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 28
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,62,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,62,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,74,7
 hit 7,2,72,4
 hit 10,2,69,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 29
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,57,6
 hit 0,2,64,7
 hit 7,2,69,4
 hit 10,2,72,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 30
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,76,7
 hit 7,2,77,4
 hit 10,2,76,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 31
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,50,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,62,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,62,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 hit 0,3,38,6
 hit 12,3,46,4
 hit 0,8,67,8
 %assign row row+16
 ; Bar 32
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,64,7
 hit 7,2,67,4
 hit 10,2,72,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 33
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,67,7
 hit 7,2,71,4
 hit 10,2,72,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 34
 hit 0,1,40,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 35
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,69,7
 hit 7,2,72,4
 hit 10,2,76,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 36
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,62,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,62,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,74,7
 hit 7,2,72,4
 hit 10,2,69,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 37
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,57,6
 hit 0,2,64,7
 hit 7,2,69,4
 hit 10,2,72,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 38
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,76,7
 hit 7,2,77,4
 hit 10,2,76,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 39
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,50,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,62,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,62,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 40
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,64,7
 hit 7,2,67,4
 hit 10,2,72,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 41
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,67,7
 hit 7,2,71,4
 hit 10,2,72,4
 hit 0,3,38,6
 hit 12,3,46,4
 %assign row row+16
 ; Bar 42
 hit 0,1,40,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 hit 12,3,46,4
 %assign row row+16
 ; Bar 43
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,69,7
 hit 7,2,72,4
 hit 10,2,76,4
 %assign row row+16
 ; Bar 44
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,6,52,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,64,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,64,6
 hit 14,6,57,6
 hit 0,2,64,7
 hit 7,2,69,4
 hit 10,2,72,4
 %assign row row+16
 ; Bar 45
 hit 0,1,41,14
 hit 0,6,53,6
 hit 2,6,57,6
 hit 4,6,60,6
 hit 6,6,65,6
 hit 8,6,69,6
 hit 10,6,60,6
 hit 12,6,65,6
 hit 14,6,57,6
 hit 0,2,76,7
 hit 7,2,77,4
 hit 10,2,76,4
 hit 0,3,38,6
 %assign row row+16
 ; Bar 46
 hit 0,1,31,14
 hit 0,6,50,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,62,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,62,6
 hit 14,6,55,6
 hit 0,2,74,7
 hit 7,2,71,4
 hit 10,2,67,4
 %assign row row+16
 ; Bar 47
 hit 0,1,36,14
 hit 0,6,52,6
 hit 2,6,55,6
 hit 4,6,59,6
 hit 6,6,64,6
 hit 8,6,67,6
 hit 10,6,59,6
 hit 12,6,64,6
 hit 14,6,55,6
 hit 0,2,67,7
 hit 7,2,71,4
 hit 10,2,72,4
 %assign row row+16
 dw 65535
