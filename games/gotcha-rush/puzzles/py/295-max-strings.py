# @title      The biggest word
# @difficulty 3
# @tags       strings, comparison
# @distractor Banana
# @distractor cherry\nCherry
# @distractor Cherry
# @explain    Strings compare by character code, and all capitals come before the small letters. So "apple" beats both of the others.
print(max("apple", "Banana", "Cherry"))
