# @title      The long way up
# @difficulty 5
# @tags       classes, inheritance
# @distractor D\nB\nA\nC\nA
# @distractor D\nB\nA
# @distractor D\nB\nC\nA\nA
# @explain    super() means "next in line", not "my parent". For a D the line is D, B, C, A, so B hands over to C and A runs only once.
class A:
    def hi(self): print("A")
class B(A):
    def hi(self): print("B"); super().hi()
class C(A):
    def hi(self): print("C"); super().hi()
class D(B, C):
    def hi(self): print("D"); super().hi()

D().hi()
