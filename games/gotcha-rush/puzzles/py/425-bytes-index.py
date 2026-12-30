# @title      One byte
# @difficulty 4
# @tags       bytes
# @distractor b'a' b'a'
# @distractor a a
# @distractor 97 97
# @explain    Taking one item from bytes gives a number, the code of the letter a. Taking a slice gives bytes again.
b = b"abc"
print(b[0], b[:1])
