; Velvet Paws. Each row lasts one eighth of a second.
%macro hit 4
 dw row+%1
 db %2,%3,%4
%endmacro
%assign row 0
song:
 ; Bar 1
 hit 0,1,33,6
 hit 5,2,57,4
 hit 5,2,60,4
 hit 11,2,57,4
 hit 11,2,60,4
 hit 0,6,88,8
 hit 5,6,84,8
 hit 11,6,81,8
 %assign row row+16
 ; Bar 2
 hit 0,1,38,6
 hit 5,2,57,4
 hit 5,2,62,4
 hit 11,2,57,4
 hit 11,2,62,4
 hit 0,6,86,8
 hit 5,6,89,8
 hit 11,6,93,8
 %assign row row+16
 ; Bar 3
 hit 0,1,31,6
 hit 5,2,55,4
 hit 5,2,59,4
 hit 11,2,55,4
 hit 11,2,59,4
 hit 0,6,91,8
 hit 5,6,89,8
 hit 11,6,86,8
 %assign row row+16
 ; Bar 4
 hit 0,1,36,6
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 5,2,55,4
 hit 5,2,60,4
 hit 11,2,55,4
 hit 11,2,60,4
 hit 0,6,88,8
 hit 5,6,84,8
 hit 11,6,79,8
 %assign row row+16
 ; Bar 5
 hit 0,1,29,6
 hit 0,0,48,17
 hit 0,0,53,17
 hit 0,0,57,17
 hit 5,2,53,4
 hit 5,2,57,4
 hit 11,2,53,4
 hit 11,2,57,4
 hit 0,6,81,8
 hit 5,6,84,8
 hit 11,6,88,8
 hit 0,8,73,8
 %assign row row+16
 ; Bar 6
 hit 0,1,35,6
 hit 0,0,50,17
 hit 0,0,53,17
 hit 0,0,59,17
 hit 5,2,53,4
 hit 5,2,59,4
 hit 11,2,53,4
 hit 11,2,59,4
 hit 0,6,89,8
 hit 5,6,86,8
 hit 11,6,83,8
 %assign row row+16
 ; Bar 7
 hit 0,1,28,6
 hit 0,0,47,17
 hit 0,0,52,17
 hit 0,0,56,17
 hit 5,2,52,4
 hit 5,2,56,4
 hit 11,2,52,4
 hit 11,2,56,4
 hit 0,6,80,8
 hit 5,6,83,8
 hit 11,6,86,8
 %assign row row+16
 ; Bar 8
 hit 0,1,33,6
 hit 0,0,48,17
 hit 0,0,52,17
 hit 0,0,57,17
 hit 5,2,52,4
 hit 5,2,57,4
 hit 11,2,52,4
 hit 11,2,57,4
 hit 0,6,84,8
 hit 5,6,83,8
 hit 11,6,81,8
 %assign row row+16
 ; Bar 9
 hit 0,1,33,6
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 5,2,57,4
 hit 5,2,60,4
 hit 11,2,57,4
 hit 11,2,60,4
 hit 0,6,88,8
 hit 5,6,84,8
 hit 11,6,81,8
 %assign row row+16
 ; Bar 10
 hit 0,1,38,6
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 5,2,57,4
 hit 5,2,62,4
 hit 11,2,57,4
 hit 11,2,62,4
 hit 0,6,86,8
 hit 5,6,89,8
 hit 11,6,93,8
 %assign row row+16
 ; Bar 11
 hit 0,1,31,6
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 5,2,55,4
 hit 5,2,59,4
 hit 11,2,55,4
 hit 11,2,59,4
 hit 0,2,79,8
 hit 5,2,77,8
 hit 11,2,74,8
 %assign row row+16
 ; Bar 12
 hit 0,1,36,6
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 5,2,55,4
 hit 5,2,60,4
 hit 11,2,55,4
 hit 11,2,60,4
 hit 0,2,76,8
 hit 5,2,72,8
 hit 11,2,67,8
 %assign row row+16
 ; Bar 13
 hit 0,1,29,6
 hit 0,0,48,17
 hit 0,0,53,17
 hit 0,0,57,17
 hit 5,2,53,4
 hit 5,2,57,4
 hit 11,2,53,4
 hit 11,2,57,4
 hit 0,2,69,8
 hit 5,2,72,8
 hit 11,2,76,8
 hit 9,1,41,5
 %assign row row+16
 ; Bar 14
 hit 0,1,35,6
 hit 0,0,50,17
 hit 0,0,53,17
 hit 0,0,59,17
 hit 5,2,53,4
 hit 5,2,59,4
 hit 11,2,53,4
 hit 11,2,59,4
 hit 0,2,77,8
 hit 5,2,74,8
 hit 11,2,71,8
 hit 9,1,47,5
 %assign row row+16
 ; Bar 15
 hit 0,1,28,6
 hit 0,0,47,17
 hit 0,0,52,17
 hit 0,0,56,17
 hit 5,2,52,4
 hit 5,2,56,4
 hit 11,2,52,4
 hit 11,2,56,4
 hit 0,2,68,8
 hit 5,2,71,8
 hit 11,2,74,8
 hit 9,1,40,5
 %assign row row+16
 ; Bar 16
 hit 0,1,33,6
 hit 0,0,48,17
 hit 0,0,52,17
 hit 0,0,57,17
 hit 5,2,52,4
 hit 5,2,57,4
 hit 11,2,52,4
 hit 11,2,57,4
 hit 0,2,72,8
 hit 5,2,71,8
 hit 11,2,69,8
 hit 9,1,45,5
 %assign row row+16
 ; Bar 17
 hit 0,1,33,6
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 5,2,57,4
 hit 5,2,60,4
 hit 11,2,57,4
 hit 11,2,60,4
 hit 0,2,76,8
 hit 5,2,72,8
 hit 11,2,69,8
 hit 9,1,45,5
 %assign row row+16
 ; Bar 18
 hit 0,1,38,6
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 5,2,57,4
 hit 5,2,62,4
 hit 11,2,57,4
 hit 11,2,62,4
 hit 0,2,74,8
 hit 5,2,77,8
 hit 11,2,81,8
 hit 9,1,50,5
 %assign row row+16
 ; Bar 19
 hit 0,1,31,6
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 5,2,55,4
 hit 5,2,59,4
 hit 11,2,55,4
 hit 11,2,59,4
 hit 0,2,79,8
 hit 5,2,77,8
 hit 11,2,74,8
 hit 9,1,43,5
 hit 0,8,73,8
 %assign row row+16
 ; Bar 20
 hit 0,1,36,6
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 5,2,55,4
 hit 5,2,60,4
 hit 11,2,55,4
 hit 11,2,60,4
 hit 0,2,76,8
 hit 5,2,72,8
 hit 11,2,67,8
 hit 9,1,48,5
 %assign row row+16
 ; Bar 21
 hit 0,1,29,6
 hit 0,0,48,17
 hit 0,0,53,17
 hit 0,0,57,17
 hit 5,2,53,4
 hit 5,2,57,4
 hit 11,2,53,4
 hit 11,2,57,4
 hit 0,2,69,8
 hit 5,2,72,8
 hit 11,2,76,8
 hit 9,1,41,5
 %assign row row+16
 ; Bar 22
 hit 0,1,35,6
 hit 0,0,50,17
 hit 0,0,53,17
 hit 0,0,59,17
 hit 5,2,53,4
 hit 5,2,59,4
 hit 11,2,53,4
 hit 11,2,59,4
 hit 0,2,77,8
 hit 5,2,74,8
 hit 11,2,71,8
 hit 9,1,47,5
 %assign row row+16
 ; Bar 23
 hit 0,1,28,6
 hit 0,0,47,17
 hit 0,0,52,17
 hit 0,0,56,17
 hit 5,2,52,4
 hit 5,2,56,4
 hit 11,2,52,4
 hit 11,2,56,4
 hit 0,2,68,8
 hit 5,2,71,8
 hit 11,2,74,8
 hit 9,1,40,5
 %assign row row+16
 ; Bar 24
 hit 0,1,33,6
 hit 0,0,48,17
 hit 0,0,52,17
 hit 0,0,57,17
 hit 5,2,52,4
 hit 5,2,57,4
 hit 11,2,52,4
 hit 11,2,57,4
 hit 0,2,72,8
 hit 5,2,71,8
 hit 11,2,69,8
 hit 9,1,45,5
 %assign row row+16
 ; Bar 25
 hit 0,1,33,6
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 5,2,57,4
 hit 5,2,60,4
 hit 11,2,57,4
 hit 11,2,60,4
 hit 0,2,76,8
 hit 5,2,72,8
 hit 11,2,69,8
 hit 9,1,45,5
 %assign row row+16
 ; Bar 26
 hit 0,1,38,6
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 5,2,57,4
 hit 5,2,62,4
 hit 11,2,57,4
 hit 11,2,62,4
 hit 0,2,74,8
 hit 5,2,77,8
 hit 11,2,81,8
 hit 9,1,50,5
 %assign row row+16
 ; Bar 27
 hit 0,1,31,6
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 5,2,55,4
 hit 5,2,59,4
 hit 11,2,55,4
 hit 11,2,59,4
 hit 0,2,79,8
 hit 5,2,77,8
 hit 11,2,74,8
 hit 9,1,43,5
 %assign row row+16
 ; Bar 28
 hit 0,1,36,6
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 5,2,55,4
 hit 5,2,60,4
 hit 11,2,55,4
 hit 11,2,60,4
 hit 0,2,76,8
 hit 5,2,72,8
 hit 11,2,67,8
 hit 9,1,48,5
 %assign row row+16
 ; Bar 29
 hit 0,1,29,6
 hit 0,0,48,17
 hit 0,0,53,17
 hit 0,0,57,17
 hit 5,2,53,4
 hit 5,2,57,4
 hit 11,2,53,4
 hit 11,2,57,4
 hit 0,2,69,8
 hit 5,2,72,8
 hit 11,2,76,8
 hit 9,1,41,5
 %assign row row+16
 ; Bar 30
 hit 0,1,35,6
 hit 0,0,50,17
 hit 0,0,53,17
 hit 0,0,59,17
 hit 5,2,53,4
 hit 5,2,59,4
 hit 11,2,53,4
 hit 11,2,59,4
 hit 0,2,77,8
 hit 5,2,74,8
 hit 11,2,71,8
 hit 9,1,47,5
 %assign row row+16
 ; Bar 31
 hit 0,1,28,6
 hit 0,0,47,17
 hit 0,0,52,17
 hit 0,0,56,17
 hit 5,2,52,4
 hit 5,2,56,4
 hit 11,2,52,4
 hit 11,2,56,4
 hit 0,2,68,8
 hit 5,2,71,8
 hit 11,2,74,8
 hit 9,1,40,5
 hit 0,8,73,8
 %assign row row+16
 ; Bar 32
 hit 0,1,33,6
 hit 0,0,48,17
 hit 0,0,52,17
 hit 0,0,57,17
 hit 5,2,52,4
 hit 5,2,57,4
 hit 11,2,52,4
 hit 11,2,57,4
 hit 0,2,72,8
 hit 5,2,71,8
 hit 11,2,69,8
 hit 9,1,45,5
 %assign row row+16
 ; Bar 33
 hit 0,1,33,6
 hit 0,0,52,17
 hit 0,0,57,17
 hit 0,0,60,17
 hit 5,2,57,4
 hit 5,2,60,4
 hit 11,2,57,4
 hit 11,2,60,4
 hit 0,2,76,8
 hit 5,2,72,8
 hit 11,2,69,8
 %assign row row+16
 ; Bar 34
 hit 0,1,38,6
 hit 0,0,53,17
 hit 0,0,57,17
 hit 0,0,62,17
 hit 5,2,57,4
 hit 5,2,62,4
 hit 11,2,57,4
 hit 11,2,62,4
 hit 0,2,74,8
 hit 5,2,77,8
 hit 11,2,81,8
 %assign row row+16
 ; Bar 35
 hit 0,1,31,6
 hit 0,0,50,17
 hit 0,0,55,17
 hit 0,0,59,17
 hit 5,2,55,4
 hit 5,2,59,4
 hit 11,2,55,4
 hit 11,2,59,4
 hit 0,6,91,8
 hit 5,6,89,8
 hit 11,6,86,8
 %assign row row+16
 ; Bar 36
 hit 0,1,36,6
 hit 0,0,52,17
 hit 0,0,55,17
 hit 0,0,60,17
 hit 5,2,55,4
 hit 5,2,60,4
 hit 11,2,55,4
 hit 11,2,60,4
 hit 0,6,88,8
 hit 5,6,84,8
 hit 11,6,79,8
 %assign row row+16
 ; Bar 37
 hit 0,1,29,6
 hit 0,0,48,17
 hit 0,0,53,17
 hit 0,0,57,17
 hit 5,2,53,4
 hit 5,2,57,4
 hit 11,2,53,4
 hit 11,2,57,4
 hit 0,6,81,8
 hit 5,6,84,8
 hit 11,6,88,8
 %assign row row+16
 ; Bar 38
 hit 0,1,29,6
 hit 0,0,48,17
 hit 0,0,53,17
 hit 0,0,57,17
 hit 5,2,53,4
 hit 5,2,57,4
 hit 11,2,53,4
 hit 11,2,57,4
 hit 0,6,81,8
 hit 5,6,84,8
 hit 11,6,88,8
 %assign row row+16
 ; Bar 39
 hit 0,1,35,6
 hit 5,2,53,4
 hit 5,2,59,4
 hit 11,2,53,4
 hit 11,2,59,4
 hit 0,6,89,8
 hit 5,6,86,8
 hit 11,6,83,8
 %assign row row+16
 ; Bar 40
 hit 0,1,28,6
 hit 5,2,52,4
 hit 5,2,56,4
 hit 11,2,52,4
 hit 11,2,56,4
 hit 0,6,80,8
 hit 5,6,83,8
 hit 11,6,86,8
 %assign row row+16
 ; Bar 41
 hit 0,1,33,6
 hit 5,2,57,4
 hit 5,2,60,4
 hit 11,2,57,4
 hit 11,2,60,4
 hit 0,6,88,8
 hit 5,6,84,8
 hit 11,6,81,8
 %assign row row+16
 dw 65535
