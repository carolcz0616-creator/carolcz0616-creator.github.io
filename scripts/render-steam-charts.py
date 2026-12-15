"""Render the public charts from the extension's aggregate curves.csv. No review data needed."""
import csv
import math
import sys
from pathlib import Path

folder = Path(__file__).resolve().parents[1] / "assets" / "steam"
folder.mkdir(exist_ok=True)
with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
    rows = [{k:float(r[k]) for k in ("words", "hours", "lo", "mean", "hi")} for r in csv.DictReader(f)]

def draw(words, mini=False):
    data = [r for r in rows if r["words"] == words]
    xs = [math.log1p(r["hours"]) for r in data]
    assert len(data)==201 and xs==sorted(xs) and all(0<r["lo"]<=r["mean"]<=r["hi"]<10 for r in data)
    def x(t):
        return 32+404*(math.log1p(t)-xs[0])/(xs[-1]-xs[0])
    def y(v):
        return 224-201*v/(7 if mini else 10)
    line,band,ink,guide,point = (("#a5f1df","#5bd2bf","#e1f3f5","#93c7d0","#ffab76") if mini else
                                ("#116959","#70bfa8","#355449","#87a799","#b94214"))
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 462 272" fill="none" font-family="Arial,sans-serif" font-size="15">',
           f'<title>Expected helpful votes by hours at posting, {words} words</title>']
    for tick in ([0,2,4,6] if mini else [0,2,4,6,8,10]):
        svg.append(f'<path d="M32 {y(tick):.2f}H436" stroke="{guide}" opacity=".35"/>')
        svg.append(f'<text x="21" y="{y(tick)+5:.2f}" text-anchor="end" fill="{ink}">{tick}</text>')
    def points(column,source):
        return " ".join(f'{x(r["hours"]):.2f},{y(r[column]):.2f}' for r in source)
    svg += [f'<polygon fill="{band}" opacity=".26" points="{points("hi",data)} {points("lo",reversed(data))}"/>',
            f'<polyline stroke="{line}" stroke-width="3.4" stroke-linejoin="round" points="{points("mean",data)}"/>']
    for t,label in [(1.5,"1.5"),(5,"5"),(17.8,"17.8"),(60,"60"),(212.225,"212.2"),(661,"661")]:
        px=x(t)
        focus=t in (17.8,212.225)
        svg.append(f'<text x="{px:.2f}" y="251" text-anchor="middle" font-weight="{700 if focus else 400}" fill="{point if focus else ink}">{label}</text>')
        if focus:
            i=next(i for i,r in enumerate(data) if r["hours"]>=t)
            a,b=data[i-1],data[i]
            mu=a['mean']+(b['mean']-a['mean'])*(px-x(a['hours']))/(x(b['hours'])-x(a['hours']))
            py=y(mu)
            svg += [f'<path d="M{px:.2f} {py:.2f}V224" stroke="{point}" stroke-width="1.6" stroke-dasharray="4 4"/>',
                    f'<circle cx="{px:.2f}" cy="{py:.2f}" r="5.3" fill="{point}" stroke="{"#163a48" if mini else "#fffdf8"}" stroke-width="2"/>',
                    f'<text x="{px:.2f}" y="{py-28:.2f}" text-anchor="middle" fill="{ink}" font-size="18" font-weight="700">{mu:.2f}</text>']
    svg.append('</svg>')
    filename="preview.svg" if mini else f"votes-{words}.svg"
    (folder/filename).write_text("\n".join(svg)+"\n",encoding="utf-8")

for n in [9,29,81]:
    draw(n)
draw(29,True)
