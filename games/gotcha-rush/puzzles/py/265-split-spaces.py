# @title      Two spaces
# @difficulty 2
# @tags       strings
# @distractor 2 2
# @distractor 3 3
# @distractor 3 2
# @explain    split() with nothing treats a run of spaces as one gap. split(" ") cuts at every single space, so there is an empty string in the middle.
s = "a  b"
print(len(s.split()), len(s.split(" ")))
