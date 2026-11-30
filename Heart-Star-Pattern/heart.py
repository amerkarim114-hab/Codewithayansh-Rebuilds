# Heart star pattern: a 6 x 7 grid, nested loops, and a few conditions that mark the heart's outline.
symbol = "*"          # change this to any symbol you like

for row in range(6):
    for col in range(7):
        if ((row == 0 and col % 3 != 0) or
            (row == 1 and col % 3 == 0) or
            (row - col == 2) or
            (row + col == 8)):
            print(symbol, end=" ")
        else:
            print(" ", end=" ")
    print()
