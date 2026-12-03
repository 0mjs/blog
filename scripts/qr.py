"""Prints the QR code for an address as the Go source of views/qr.go: its size in modules and one SVG path.

    uv run --with segno scripts/qr.py https://carbonsoft.sh > views/qr.go
"""
import sys

import segno

address = sys.argv[1]
code = segno.make(address, error="m", micro=False, boost_error=False)
rows = [list(row) for row in code.matrix]
size = len(rows)

# One rectangle per run of dark modules in a row
path = []
for y, row in enumerate(rows):
    x = 0
    while x < size:
        if row[x]:
            start = x
            while x < size and row[x]:
                x += 1
            path.append(f"M{start} {y}h{x - start}v1h-{x - start}z")
        else:
            x += 1

print(f"""package views

// The QR code on the name tag: {address}, version {code.version}, error correction {code.error}.
// Written by scripts/qr.py; do not edit by hand.
const (
	tagQRAddress = "{address}"
	tagQRSize    = "{size}"
	tagQRPath    = "{''.join(path)}"
)""")
