"""Recompute the selected rows independently from the reference lists in PERSONA_AUDIT_2026-12-13.md."""
from pathlib import Path
from math import comb
import json

root = Path(__file__).parent
for name, coverage in [('dimir',10),('rakdos',9),('burn',10)]:
    document = json.loads((root / (name+'.json')).read_text())
    assert document['coverage'] == coverage
    row, = [r for r in document['rows'] if r['name']==document['selected']]
    for j,key in enumerate('AB'):
        if name=='dimir':
            # 9/10 Island + 4 Verge + 3 Reef, 8 Swamp. Need >=2 U and >=4 lands.
            n = 16+j
            q = sum(comb(n,u)*comb(8,b)*comb(36-j,10-b-u)
                    for u in range(2,11) for b in range(max(0,4-u),11-u))/comb(60,10)
        elif name=='rakdos':
            # All four dual sets, plus five/four Swamps. Ignore timing.
            q = 1-comb(60-21+j,7)/comb(60,7)
        else:
            q = 1-(comb(40+j,8)+(20-j)*comb(40+j,7))/comb(60,8)
        error = abs(row[key]['percentage'] - 100*q)
        print(name,key,100*q,error)
        assert error < 1e-10
    assert row['delta']==row['B']['percentage']-row['A']['percentage']
    assert all(('delta' in r)==('percentage' in r['A'] and 'percentage' in r['B']) for r in document['rows'])
board = json.loads((root/'burn-postboard.json').read_text())
assert board['scope']=='postboard' and board['librarySize']==60
assert board['swaps']==[dict(cardIn='Roiling Vortex',cardOut='Searing Blaze',quantity=2)]
assert sum(c['quantity'] for c in board['effectiveCards'] if c['name']=='Roiling Vortex')==2
