# @title      Not just True or False
# @difficulty 2
# @tags       logic, truthiness
# @distractor True False 0
# @distractor a False None
# @distractor 0 1 None
# @explain    and and or return one of their two sides, not a True or False. or gives the first true one, or else the last. and gives the first false one, or else the last.
print(0 or "a", 1 and [], None or 0)
