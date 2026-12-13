; Slot Two. Each row lasts one eighth of a second.
%macro hit 4
 dw row+%1
 db %2,%3,%4
%endmacro
%assign row 0
song:
 ; Bar 1
 hit 0,1,38,14
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,6,81,10
 hit 6,6,84,10
 hit 10,6,88,10
 %assign row row+16
 ; Bar 2
 hit 0,1,34,14
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,6,89,10
 hit 6,6,88,10
 hit 10,6,84,10
 %assign row row+16
 ; Bar 3
 hit 0,1,41,14
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,60,9
 hit 12,2,57,9
 hit 0,6,81,10
 hit 6,6,79,10
 hit 10,6,77,10
 %assign row row+16
 ; Bar 4
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,2,52,9
 hit 4,2,55,9
 hit 8,2,60,9
 hit 12,2,55,9
 hit 0,6,79,10
 hit 6,6,76,10
 hit 10,6,72,10
 %assign row row+16
 ; Bar 5
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,6,77,10
 hit 6,6,81,10
 hit 10,6,84,10
 hit 0,8,61,8
 %assign row row+16
 ; Bar 6
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,58,17
 hit 0,2,50,9
 hit 4,2,55,9
 hit 8,2,58,9
 hit 12,2,55,9
 hit 0,6,86,10
 hit 6,6,82,10
 hit 10,6,79,10
 %assign row row+16
 ; Bar 7
 hit 0,1,34,14
 hit 0,0,53,17
 hit 0,0,58,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,6,77,10
 hit 6,6,74,10
 hit 10,6,72,10
 %assign row row+16
 ; Bar 8
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,61,17
 hit 0,2,52,9
 hit 4,2,57,9
 hit 8,2,61,9
 hit 12,2,57,9
 hit 0,6,76,10
 hit 6,6,73,10
 hit 10,6,81,10
 %assign row row+16
 ; Bar 9
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,6,81,10
 hit 6,6,84,10
 hit 10,6,88,10
 %assign row row+16
 ; Bar 10
 hit 0,1,34,14
 hit 0,0,53,17
 hit 0,0,58,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,89,10
 hit 6,6,88,10
 hit 10,6,84,10
 %assign row row+16
 ; Bar 11
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,60,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,81,10
 hit 6,6,79,10
 hit 10,6,77,10
 %assign row row+16
 ; Bar 12
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,2,52,9
 hit 4,2,55,9
 hit 8,2,60,9
 hit 12,2,55,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,79,10
 hit 6,6,76,10
 hit 10,6,72,10
 %assign row row+16
 ; Bar 13
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,77,10
 hit 6,6,81,10
 hit 10,6,84,10
 %assign row row+16
 ; Bar 14
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,58,17
 hit 0,2,50,9
 hit 4,2,55,9
 hit 8,2,58,9
 hit 12,2,55,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,86,10
 hit 6,6,82,10
 hit 10,6,79,10
 %assign row row+16
 ; Bar 15
 hit 0,1,34,14
 hit 0,0,53,17
 hit 0,0,58,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,77,10
 hit 6,6,74,10
 hit 10,6,72,10
 %assign row row+16
 ; Bar 16
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,61,17
 hit 0,2,52,9
 hit 4,2,57,9
 hit 8,2,61,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,76,10
 hit 6,6,73,10
 hit 10,6,81,10
 %assign row row+16
 ; Bar 17
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,81,10
 hit 6,6,84,10
 hit 10,6,88,10
 %assign row row+16
 ; Bar 18
 hit 0,1,34,14
 hit 0,0,53,17
 hit 0,0,58,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,89,10
 hit 6,6,88,10
 hit 10,6,84,10
 %assign row row+16
 ; Bar 19
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,60,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,81,10
 hit 6,6,79,10
 hit 10,6,77,10
 hit 0,8,61,8
 %assign row row+16
 ; Bar 20
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,2,52,9
 hit 4,2,55,9
 hit 8,2,60,9
 hit 12,2,55,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,79,10
 hit 6,6,76,10
 hit 10,6,72,10
 %assign row row+16
 ; Bar 21
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,77,10
 hit 6,6,81,10
 hit 10,6,84,10
 %assign row row+16
 ; Bar 22
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,58,17
 hit 0,2,50,9
 hit 4,2,55,9
 hit 8,2,58,9
 hit 12,2,55,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,86,10
 hit 6,6,82,10
 hit 10,6,79,10
 %assign row row+16
 ; Bar 23
 hit 0,1,34,14
 hit 0,0,53,17
 hit 0,0,58,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,77,10
 hit 6,6,74,10
 hit 10,6,72,10
 %assign row row+16
 ; Bar 24
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,61,17
 hit 0,2,52,9
 hit 4,2,57,9
 hit 8,2,61,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,76,10
 hit 6,6,73,10
 hit 10,6,81,10
 %assign row row+16
 ; Bar 25
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,81,10
 hit 6,6,84,10
 hit 10,6,88,10
 %assign row row+16
 ; Bar 26
 hit 0,1,34,14
 hit 0,0,53,17
 hit 0,0,58,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,89,10
 hit 6,6,88,10
 hit 10,6,84,10
 %assign row row+16
 ; Bar 27
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,60,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,81,10
 hit 6,6,79,10
 hit 10,6,77,10
 %assign row row+16
 ; Bar 28
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,2,52,9
 hit 4,2,55,9
 hit 8,2,60,9
 hit 12,2,55,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,79,10
 hit 6,6,76,10
 hit 10,6,72,10
 %assign row row+16
 ; Bar 29
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,77,10
 hit 6,6,81,10
 hit 10,6,84,10
 %assign row row+16
 ; Bar 30
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,58,17
 hit 0,2,50,9
 hit 4,2,55,9
 hit 8,2,58,9
 hit 12,2,55,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,86,10
 hit 6,6,82,10
 hit 10,6,79,10
 %assign row row+16
 ; Bar 31
 hit 0,1,34,14
 hit 0,0,53,17
 hit 0,0,58,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,77,10
 hit 6,6,74,10
 hit 10,6,72,10
 hit 0,8,61,8
 %assign row row+16
 ; Bar 32
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,61,17
 hit 0,2,52,9
 hit 4,2,57,9
 hit 8,2,61,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,76,10
 hit 6,6,73,10
 hit 10,6,81,10
 %assign row row+16
 ; Bar 33
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,81,10
 hit 6,6,84,10
 hit 10,6,88,10
 %assign row row+16
 ; Bar 34
 hit 0,1,34,14
 hit 0,0,53,17
 hit 0,0,58,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,3,43,3
 hit 6,3,43,3
 hit 8,3,43,3
 hit 12,3,43,3
 hit 4,4,61,2
 hit 12,4,64,2
 hit 0,6,89,10
 hit 6,6,88,10
 hit 10,6,84,10
 %assign row row+16
 ; Bar 35
 hit 0,1,41,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,60,9
 hit 12,2,57,9
 hit 0,2,69,10
 hit 6,2,67,10
 hit 10,2,65,10
 %assign row row+16
 ; Bar 36
 hit 0,1,36,14
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 0,2,52,9
 hit 4,2,55,9
 hit 8,2,60,9
 hit 12,2,55,9
 hit 0,2,67,10
 hit 6,2,64,10
 hit 10,2,60,10
 %assign row row+16
 ; Bar 37
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,2,65,10
 hit 6,2,69,10
 hit 10,2,72,10
 %assign row row+16
 ; Bar 38
 hit 0,1,31,14
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,58,17
 hit 0,2,50,9
 hit 4,2,55,9
 hit 8,2,58,9
 hit 12,2,55,9
 hit 0,2,74,10
 hit 6,2,70,10
 hit 10,2,67,10
 %assign row row+16
 ; Bar 39
 hit 0,1,34,14
 hit 0,0,53,17
 hit 0,0,58,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,2,65,10
 hit 6,2,62,10
 hit 10,2,60,10
 %assign row row+16
 ; Bar 40
 hit 0,1,33,14
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,61,17
 hit 0,2,52,9
 hit 4,2,57,9
 hit 8,2,61,9
 hit 12,2,57,9
 hit 0,2,64,10
 hit 6,2,61,10
 hit 10,2,69,10
 %assign row row+16
 ; Bar 41
 hit 0,1,38,14
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,2,69,10
 hit 6,2,72,10
 hit 10,2,76,10
 %assign row row+16
 ; Bar 42
 hit 0,1,34,14
 hit 0,2,53,9
 hit 4,2,58,9
 hit 8,2,62,9
 hit 12,2,58,9
 hit 0,2,77,10
 hit 6,2,76,10
 hit 10,2,72,10
 %assign row row+16
 ; Bar 43
 hit 0,1,41,14
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,60,9
 hit 12,2,57,9
 hit 0,2,69,10
 hit 6,2,67,10
 hit 10,2,65,10
 %assign row row+16
 ; Bar 44
 hit 0,1,38,14
 hit 0,2,53,9
 hit 4,2,57,9
 hit 8,2,62,9
 hit 12,2,57,9
 hit 0,2,69,10
 hit 6,2,72,10
 hit 10,2,76,10
 %assign row row+16
 dw 65535
