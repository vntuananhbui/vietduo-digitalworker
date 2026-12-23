---
name: figure-kit
title: Drawing scripts for design-figure
description: The exact source of the drawing scripts that design-figure copies into figures/.kit. A long file, so never read it whole but copy it with the command in step 2 of design-figure.
triggers: figure-kit missing, install figure-kit
tags: figure, scripts
license: MIT
author: VietDuo
---

# Figure kit

The scripts behind the `design-figure` skill: 58 kinds of chart and diagram in one look, plus 12 interactive ones for web pages, with a check that refuses unreadable figures and numbers that are in no file.

## When to use
- Only as step 2 of `design-figure`: its command copies the blocks below into `figures/.kit/`.
- **Not for:** reading in full, editing, or typing out by hand. Open the `design-figure` skill (read its SKILL.md; the exact path is in your Imported skills list) to make a figure.

## Inputs
| Input | Required | Default |
|---|---|---|
| Folder for the scripts | no | `figures/.kit/` in your `workerFilesFolder` |

## Procedure
1. Copy the blocks with the command in step 2 of `design-figure`. Copying again replaces an older version.
2. Run `python3 figures/.kit/kit.py check`. *Check:* it prints `READY` or `NEEDS_INSTALL`. `install` runs only after the owner's yes and writes only inside that folder.
3. `kit.py example` lists the functions, `kit.py example <function>` prints a working call, `kit.py run <script>` runs one and stops it after 4 minutes. Run all of them in the foreground.

## Output
Four files in `figures/.kit/`: `kit.py` (runner), `figkit.py` (figures and checks), `examples.py` (one call per function, with made-up numbers), `webkit.py` (interactive charts as one offline HTML file; needs only Python).

## Quality checklist
- [ ] `kit.py check` prints `READY` before a figure is drawn.

## Guardrails
- **Never:** change the scripts to get past a check; use a number from `examples.py` as a result.
- **Ask first:** `kit.py install`, which downloads matplotlib and openpyxl from pypi.org.

## Example
**Request:** "Vẽ giúp mình biểu đồ này." → `design-figure` copies the kit, `check` prints `READY`, and the figure is drawn.

## Scripts

```python
# file: kit.py
"""Runs figure scripts with a Python that has matplotlib. Commands:
    python3 kit.py check              READY, or NEEDS_INSTALL and what an install would do
    python3 kit.py install            only after the owner said yes: matplotlib and openpyxl into this folder, nothing system-wide
    python3 kit.py run FIGURE.py      runs the script in its own folder, stops it after 4 minutes
    python3 kit.py example NAME       prints a working call of the function NAME (no name: lists all)
"""
import hashlib, os, pathlib, re, shutil, subprocess, sys, urllib.request
HERE = pathlib.Path(__file__).resolve().parent
LIB, VENV = HERE / "lib", HERE / "venv"
WANT = ["matplotlib>=3.8,<4", "openpyxl>=3.1,<4"]
TEST = "import sys, matplotlib as m; assert sys.version_info >= (3, 9); assert tuple(map(int, m.__version__.split('.')[:2])) >= (3, 8)"
PIP = ("https://files.pythonhosted.org/packages/81/58/267b69da183283de67d6f1567dca30b7725f556a5a96451a096e426097e4/pip-26.3.1-py3-none-any.whl",
       "5a08f47025d7d2502ca1434017098ba9ad26ab253cbfde8065aa4accc0d22afb")  # Python's own installer, for a computer that has none

def env():
    return {**os.environ, "PYTHONPATH": os.pathsep.join([str(HERE)] + ([str(LIB)] if LIB.exists() else [])), "MPLCONFIGDIR": str(HERE / "cache"), "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}

def pythons():
    inside = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    return [str(p) for p in [inside] if p.exists()] + [sys.executable] + [p for p in map(shutil.which, ("python3.13", "python3.12", "python3.11", "python3.10", "python3", "python")) if p]

def ready():
    for p in dict.fromkeys(pythons()):
        try:
            if subprocess.run([p, "-c", TEST], env=env(), capture_output=True, timeout=90).returncode == 0: return p
        except (OSError, subprocess.TimeoutExpired): pass

def check():
    p = ready()
    print(f"READY {p}" if p else f"NEEDS_INSTALL matplotlib is missing. An install downloads about 50 MB from pypi.org into {HERE} and changes nothing else. Ask the owner first.")
    return 0 if p else 2

def pip(*args):
    r = subprocess.run([*args, "--only-binary", ":all:", "--no-input", "--disable-pip-version-check", "-q", *WANT], capture_output=True, text=True, timeout=420)
    if r.returncode: print((r.stderr or r.stdout)[-600:])
    return r.returncode == 0

def install():
    if ready(): return check()
    if sys.version_info < (3, 9): print("INSTALL_FAILED this Python is older than 3.9"); return 1
    try:
        made = subprocess.run([sys.executable, "-m", "venv", str(VENV)], capture_output=True, timeout=120).returncode == 0
        if made and pip(pythons()[0], "-m", "pip", "install") and ready(): return check()
        shutil.rmtree(VENV, ignore_errors=True)
        wheel = HERE / PIP[0].rsplit("/", 1)[1]; data = urllib.request.urlopen(PIP[0], timeout=60).read()
        if hashlib.sha256(data).hexdigest() != PIP[1]: print("INSTALL_FAILED the installer is not the expected file"); return 1
        wheel.write_bytes(data)
        try: pip(sys.executable, str(wheel / "pip"), "install", "--target", str(LIB))
        finally: wheel.unlink()
    except (OSError, subprocess.TimeoutExpired) as e: print(f"INSTALL_FAILED {e}"); return 1
    if ready(): return check()
    print("INSTALL_FAILED matplotlib could not be loaded after the install"); return 1

def run(script):
    p = ready()
    if not p: return check()
    s = pathlib.Path(script).resolve()
    try: return subprocess.run([p, s.name], cwd=s.parent, env=env(), timeout=240).returncode
    except subprocess.TimeoutExpired: print("STOPPED after 4 minutes: use fewer points"); return 1

def example(name=""):
    text = (HERE / "examples.py").read_text(encoding="utf-8"); parts = re.split(r"(?m)^#: ", text)
    if not name: print(", ".join(p.split("\n", 1)[0] for p in parts[1:])); return 0
    hit = [p for p in parts[1:] if name in p.split("\n", 1)[0].split()]
    if not hit: print(f"no example named {name}"); return 1
    print(parts[0] + "".join("#: " + p for p in hit)); return 0

if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["check"]: sys.exit(check())
    if a[:1] == ["install"]: sys.exit(install())
    if a[:1] == ["run"] and len(a) == 2: sys.exit(run(a[1]))
    if a[:1] == ["example"]: sys.exit(example(*a[1:2]))
    print(__doc__); sys.exit(1)
```

```python
# file: figkit.py
"""figkit 1.0.0: 58 kinds of figure for papers, reports and slides in one look, with checks. Needs Python 3.9+ and matplotlib 3.8+.

    from figkit import *
    look("sans")                                  # "serif" for a Times paper; lang="vi" for a Vietnamese figure
    rows = read("results.csv")                    # every number drawn must come from a file read this way
    save(tradeoff([...], xlabel="...", ylabel="..."), "fig2")   # fig2.pdf .svg .png fig2-grey.png fig2.check.txt; stops when a check fails

Values are numbers from read(). A number you compute goes through derived(value, "how").
Ranges are the ENDS (low, high), never distances. Colours come with a marker or a hatch, so grey print still works."""
import bisect, csv, math, pathlib, random, re, statistics as st
import matplotlib as mpl
mpl.use("Agg")
import matplotlib.font_manager
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap, to_rgb
from matplotlib.path import Path
from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch, PathPatch, Polygon, Rectangle
from matplotlib.ticker import FuncFormatter

INK, SOFT, LINE, PALE = "#22262B", "#6B7280", "#B8BEC7", "#E8EAED"
# fixed order, never cycled: past five, group the rest or use small multiples
COLOR = ["#2A5C9A", "#E0663F", "#2A9D8F", "#D9A21B", "#7B5EA7"]
MARK = ["o", "s", "^", "D", "v"]
HATCH = ["", "////", "....", "xxxx", "\\\\\\\\"]
OURS, OTHER = COLOR[0], "#9AA1AB"
BLUES = LinearSegmentedColormap.from_list("kit", ["#F3F7FB", "#A9C4E0", "#2A5C9A", "#14304F"])
WIDTH = {"column": 3.5, "full": 7.16, "neurips": 5.5}
PCT = FuncFormatter(lambda v, _: _f(round(100 * v, 6), "g") + "%")  # a tick at 67.5% says so
_seen, _used, _how, _names, _shown = set(), [], [], set(), []


# the few words the kit writes itself; look(lang="vi") also writes 1.234,5 instead of 1,234.5
VI = {"median": "trung vị", "today": "hôm nay", "guessing": "đoán mò", "too careful": "quá dè dặt", "too sure": "quá tự tin", "best on top": "tốt nhất ở trên",
      "all equal": "đều nhau", "top": "đứng đầu", "clear difference": "khác biệt rõ", "Difference of medians": "Chênh lệch trung vị", "False alarms": "Báo nhầm", "Found": "Tìm ra",
      "Found (recall)": "Tìm ra (recall)", "Right when it says so (precision)": "Đúng khi báo (precision)", "Predicted": "Dự đoán", "Happened": "Thực tế", "Before": "Trước", "After": "Sau", "Change": "Thay đổi",
      "Count": "Số lượng", "Correlation": "Tương quan", "Share at or below": "Tỷ lệ từ mức này trở xuống", "Average rank (1 is best)": "Hạng trung bình (1 là tốt nhất)", "day 1": "ngày 1"}
_lang, _digits = ["en"], [0]
def _w(s): return VI.get(s, s) if _lang[0] == "vi" else s
def _s(text): return text.translate(str.maketrans(",.", ".,")) if _lang[0] == "vi" else text
def _f(v, spec): return _s(format(v, spec))


def look(font="sans", size=8, lang="en", digits=0):
    """font "serif" for a Times paper; lang="vi" for a figure in Vietnamese; digits=1 writes shares as 71.3%"""
    _lang[0], _digits[0] = lang, digits
    fam = {"sans": ["Arial", "Helvetica", "Liberation Sans", "DejaVu Sans"], "serif": ["Times New Roman", "Times", "Liberation Serif", "DejaVu Serif"]}[font]
    have = set(mpl.font_manager.get_font_names()); fam = [f for f in fam if f in have]
    mpl.rcParams.update({
        "font.family": fam, "mathtext.fontset": "stix" if font == "serif" else "dejavusans", "font.size": size,
        **{k: size for k in ("axes.labelsize", "xtick.labelsize", "ytick.labelsize", "legend.fontsize", "axes.titlesize")},
        "text.color": INK, "axes.labelcolor": INK, "axes.edgecolor": LINE, "xtick.color": LINE, "ytick.color": LINE,
        "xtick.labelcolor": INK, "ytick.labelcolor": INK, "axes.linewidth": .6, "xtick.major.width": .6, "ytick.major.width": .6,
        "xtick.major.size": 2.5, "ytick.major.size": 0, "axes.spines.top": False, "axes.spines.right": False, "axes.axisbelow": True,
        "grid.color": PALE, "grid.linewidth": .6, "lines.linewidth": 1.5, "lines.solid_capstyle": "round", "legend.frameon": False,
        "legend.handlelength": 1.3, "legend.columnspacing": 1.4, "hatch.linewidth": .6, "hatch.color": "white", "axes.titlelocation": "left",
        "axes.titleweight": "bold", "pdf.fonttype": 42, "ps.fonttype": 42, "svg.fonttype": "none", "figure.constrained_layout.use": True})


# ---------------------------------------------------------------- numbers
def num(s, comma=False):
    """a cell as a number: 0.31, 1200, 31% (becomes 0.31); with comma=True 1.234,5. Anything else stays text"""
    if isinstance(s, bool) or s is None: return s
    if isinstance(s, (int, float)): return float(s)
    t = str(s).strip(); p = t.endswith("%"); q = t[:-1].strip() if p else t
    if comma: q = q.replace(".", "").replace(",", ".")
    elif re.fullmatch(r"[-+]?\d{1,3}(,\d{3})+(\.\d+)?", q): q = q.replace(",", "")
    try: v = float(q)
    except ValueError: return s
    return s if v != v or abs(v) == math.inf else round(v / 100, 12) if p else v

def _plain(s): return " ".join(s.replace("_", " ").lower().split())

def read(path, sheet=None, comma=False, skip=0):
    """rows of a .csv, .tsv or .xlsx as dicts; remembers every number in it. comma=True when the file writes 1.234,5; skip = lines above the header"""
    if str(path).lower().endswith((".xlsx", ".xlsm")):
        import openpyxl
        book = openpyxl.load_workbook(path, data_only=True, read_only=True); T = [list(r) for r in (book[sheet] if sheet else book.worksheets[0]).iter_rows(values_only=True)]
    else:
        text = pathlib.Path(path).read_text(encoding="utf-8-sig"); head = text.splitlines()[skip]; T = list(csv.reader(text.splitlines(), delimiter=max(",;\t", key=head.count)))
    T = [r for r in T[skip:] if any(q not in (None, "") for q in r)]; H = [str(h).strip() if h is not None else f"column {i + 1}" for i, h in enumerate(T[0])]
    if len(set(H)) < len(H): raise SystemExit(f"{path}: two columns have the same name, rename one: {H}")
    rows = [{h: num(v, comma) for h, v in zip(H, r)} for r in T[1:]]
    _seen.update(v for r in rows for v in r.values() if isinstance(v, float)); _names.update(_plain(v) for r in rows for q in r.items() for v in q if isinstance(v, str))
    return rows

def derived(value, how):
    """a number computed from read() values; `how` goes into the check file"""
    vs = list(value) if hasattr(value, "__iter__") else [value]
    _seen.update(float(v) for v in vs); _how.append(how); return value

def _use(*vs):
    for v in vs:
        if v is None: continue
        _use(*v) if hasattr(v, "__iter__") else _used.append(float(v))


# ---------------------------------------------------------------- helpers
def _named(x):
    """x may be names in order (Jan, Q1, V2): then places 0, 1, 2... and the names to write under them"""
    x = list(x); return (list(range(len(x))), x) if any(isinstance(v, str) for v in x) else (x, None)
def _write_names(ax, x, names):
    if names: k = -(-len(x) // 8); ax.set_xticks(x[::k], names[::k])
def _fig(width, height, **k): return plt.subplots(figsize=(WIDTH.get(width, width), height), **k)
def _axes(ax, xlabel=None, ylabel=None, grid=None, xpct=False, ypct=False):
    if xlabel: ax.set_xlabel(xlabel)
    if ylabel: ax.set_ylabel(ylabel)
    if grid: ax.grid(True, axis=grid)
    if xpct: ax.xaxis.set_major_formatter(PCT)
    if ypct: ax.yaxis.set_major_formatter(PCT)
    if _lang[0] == "vi":
        for x in (ax.xaxis, ax.yaxis):
            if type(x.get_major_formatter()) is mpl.ticker.ScalarFormatter: x.set_major_formatter(FuncFormatter(lambda v, _: _f(v, ",g")))
def _ends(v, r):
    if r is not None and not r[0] <= v <= r[1]: raise SystemExit(f"range {tuple(r)} does not hold its value {v}: give (low, high) ends")
def _err(v, r): _ends(v, r); return None if r is None else [[v - r[0]], [r[1] - v]]
def _pct(v): return _f(100 * v, f".{_digits[0]}f") + "%"
def _on(c):
    r, g, b = (x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in to_rgb(c)); return "white" if .2126 * r + .7152 * g + .0722 * b < .36 else INK
def note(ax, x, y, text, dx=6, dy=0, ha="left", va="center", **k):
    """a name beside a mark; dx, dy in points"""
    return ax.annotate(text, (x, y), (dx, dy), textcoords="offset points", ha=ha, va=va, **k)
def _legend(fig, handles, names, n=None): fig.legend(handles, names, loc="outside upper left", ncols=n or len(names), borderaxespad=.2)
def _quiet(ax, *sides):
    for s in sides: ax.spines[s].set_visible(False)


# ---------------------------------------------------------------- 1-14
def grouped_bars(groups, series, ylabel, pct=True, width="column", height=2.3):
    """compare 2-4 series over a few groups, when zero means none. series: {name: [(value, (low, high)), ...]}"""
    fig, ax = _fig(width, height); n = len(series); w = .74 / n; H = []
    for i, (name, vals) in enumerate(series.items()):
        for g, (v, r) in enumerate(vals):
            _use(v, r); x = g + (i - (n - 1) / 2) * w
            b = ax.bar(x, v, w * .9, color=COLOR[i], hatch=HATCH[i], edgecolor="white", lw=0, zorder=2)
            ax.errorbar(x, v, yerr=_err(v, r), fmt="none", ecolor=INK, elinewidth=.8, zorder=3)
            ax.annotate(_pct(v) if pct else f"{_f(v, 'g')}", (x, r[1] if r else v), (0, 2), textcoords="offset points", ha="center", va="bottom")
        H.append(b)
    ax.set_xticks(range(len(groups)), groups); ax.tick_params(axis="x", length=0); ax.set_ylim(0); _axes(ax, None, ylabel, "y", ypct=pct); _quiet(ax, "left")
    _legend(fig, H, list(series)); return fig

def intervals(rows, xlabel, ref=None, main=0, pct=True, width="column", height=None):
    """one estimate under several checks, or several groups. rows: [(name, value, (low, high))]; ref: (value, "name")"""
    fig, ax = _fig(width, height or .5 + .27 * len(rows))
    if ref: _use(ref[0]); ax.axvline(ref[0], color=SOFT, lw=.9, ls=(0, (5, 3)), zorder=1); ax.annotate(ref[1], (ref[0], 1), (3, 1), xycoords=("data", "axes fraction"), textcoords="offset points", va="bottom", color=SOFT)
    for i, (name, v, r) in enumerate(rows):
        _ends(v, r); _use(v, r); c = OURS if i == main else OTHER
        ax.plot(r, [i, i], color=c, lw=2.2 if i == main else 1.6, zorder=2); ax.plot(v, i, "o" if i == main else "D", color=c, ms=6.5 if i == main else 4.5, mec="white", mew=.9, zorder=3)
        ax.annotate(f"{_pct(v)}  [{_pct(r[0])}, {_pct(r[1])}]" if pct else f"{_f(v, 'g')}  [{_f(r[0], 'g')}, {_f(r[1], 'g')}]", (1, i), (4, 0), xycoords=("axes fraction", "data"), textcoords="offset points", va="center", fontweight="bold" if i == main else None)
    ax.set_yticks(range(len(rows)), [r[0] for r in rows]); ax.set_ylim(len(rows) - .5, -.6); _axes(ax, xlabel, None, "x", xpct=pct); _quiet(ax, "left"); return fig

def tradeoff(points, xlabel, ylabel, good=None, diagonal=None, links=(), pct=True, width="column", height=2.7, xlim=None, ylim=None):
    """gain against cost. points: [dict(x, y, name, xr=(lo,hi), yr=(lo,hi), group=0, ours=False, at=(dx, dy, ha))]
    good=(xmin, ymax, "text") shades the wanted corner; diagonal="text" draws y = x; links: lists of point numbers to join"""
    fig, ax = _fig(width, height)
    if xlim: ax.set_xlim(xlim)
    if ylim: ax.set_ylim(ylim)
    if good: _use(good[:2]); ax.add_patch(Rectangle((good[0], 0), 9, good[1], color=COLOR[2], alpha=.13, lw=0, zorder=0)); ax.annotate(good[2], (1, 0), (-4, 4), xycoords="axes fraction", textcoords="offset points", ha="right", va="bottom", color="#17695F")
    if diagonal: ax.plot([0, 1], [0, 1], color=SOFT, lw=.9, ls=(0, (5, 3)), zorder=1, gid="reference"); m = min(ax.get_xlim()[1], ax.get_ylim()[1]); note(ax, m * .8, m * .8, diagonal, -5, 5, "right", "bottom", color=SOFT)
    for L in links: ax.plot([points[i]["x"] for i in L], [points[i]["y"] for i in L], color=COLOR[points[L[0]].get("group", 0)], lw=1, alpha=.55, zorder=2)
    for p in points:
        x, y, g = p["x"], p["y"], p.get("group", 0); c = COLOR[g] if g is not None else OTHER; _use(x, y, p.get("xr"), p.get("yr"))
        ax.errorbar(x, y, xerr=_err(x, p.get("xr")), yerr=_err(y, p.get("yr")), fmt="none", ecolor=c, elinewidth=.8, alpha=.8, zorder=2)
        ax.plot(x, y, MARK[g] if g is not None else "X", ms=8 if p.get("ours") else 5.5, color=c, mec=INK if p.get("ours") else "white", mew=1, zorder=4)
        if p.get("name"): dx, dy, ha = p.get("at", (6, 0, "left")); note(ax, x, y, p["name"], dx, dy, ha, fontweight="bold" if p.get("ours") else None)
    _axes(ax, xlabel, ylabel, "both", pct, pct); return fig

def bands(x, series, xlabel, ylabel, pct=True, ours=0, width="column", height=2.3, xticks=None, right=.24, nudge={}):
    """change along an ordered x: numbers, or names such as ["Jan", "Feb"]. series: {name: (values, lows, highs)}, the band is the range; or {name: [values]} when the data have no ranges, then short series get their values written on. At most 4 lines"""
    fig, ax = _fig(width, height); x, names = _named(x); _use(None if names else x)
    for i, (name, t) in enumerate(series.items()):
        v, lo, hi = t if isinstance(t[0], (list, tuple)) else (t, None, None); _use(v, lo, hi)
        if lo is not None: ax.fill_between(x, lo, hi, color=COLOR[i], alpha=.13, lw=0)
        elif len(v) <= 8 and len(series) == 1: [note(ax, a, b, _pct(b) if pct else _f(b, ',g'), 0, 8, "center", "bottom") for a, b in zip(x[:-1], v)]; name = f"{name}  {_pct(v[-1]) if pct else _f(v[-1], ',g')}"
        ax.plot(x, v, color=COLOR[i], marker=MARK[i], ms=5, mec="white", mew=.9, lw=2 if i == ours else 1.3, zorder=3 + (i == ours), clip_on=False)
        note(ax, x[-1], v[-1], name, 7, nudge.get(name, 0), fontweight="bold" if i == ours else None)
    ax.set_xlim(x[0] - (.08 * (x[-1] - x[0]) if ax.texts[1:] and len(series) == 1 else 0), x[-1]); ax.margins(x=0); ax.set_ylim(0); ax.set_xticks(x if names else xticks or x); _write_names(ax, x, names); _axes(ax, xlabel, ylabel, "y", ypct=pct); _quiet(ax, "left"); return fig

def shares(rows, parts, xlabel=None, colors=None, width="column", height=None):
    """how wholes split, 2-5 parts that add to 100%. rows: [(name, [share, ...])]"""
    fig, ax = _fig(width, height or .55 + .36 * len(rows)); H = []; cs = colors or range(len(parts))
    for j, c in enumerate(cs):
        left = [sum(r[1][:j]) / sum(r[1]) for r in rows]; v = [r[1][j] / sum(r[1]) for r in rows]; _use([r[1][j] for r in rows])
        H.append(ax.barh(range(len(rows)), v, .62, left=left, color=COLOR[c], hatch=HATCH[c], edgecolor="white", lw=1.2))
        for i, (a, b) in enumerate(zip(left, v)):
            if b > .085: ax.text(a + b / 2, i, _pct(b), ha="center", va="center", color=_on(COLOR[c]), fontweight="bold", bbox=dict(fc=COLOR[c], ec="none", pad=1.5) if HATCH[c] else None)
    ax.set_yticks(range(len(rows)), [r[0] for r in rows]); ax.invert_yaxis(); ax.set_xlim(0, 1); _axes(ax, xlabel, xpct=True); _quiet(ax, "left"); _legend(fig, H, parts); return fig

def heatmap(rows, cols, values, xlabel, ylabel, best=None, pct=True, width="column", height=None, bar=None):
    """one measure over two settings. best=(row, col) gets a frame"""
    fig, ax = _fig(width, height or .8 + .33 * len(rows)); _use(*values); hi = max(map(max, values))
    im = ax.imshow(values, cmap=BLUES, vmin=0, vmax=hi, aspect="auto")
    for i, r in enumerate(values):
        for j, v in enumerate(r): ax.text(j, i, _pct(v) if pct else f"{_f(v, 'g')}", ha="center", va="center", color=_on(BLUES(v / hi)), fontweight="bold" if best == (i, j) else None)
    ax.set_xticks(range(len(cols)), cols); ax.set_yticks(range(len(rows)), rows); ax.tick_params(length=0); _quiet(ax, "left", "bottom")
    ax.set_xticks([j + .5 for j in range(len(cols) - 1)], minor=True); ax.set_yticks([i + .5 for i in range(len(rows) - 1)], minor=True); ax.grid(which="minor", color="white", lw=1.6); ax.tick_params(which="minor", length=0)
    if best: ax.add_patch(Rectangle((best[1] - .47, best[0] - .46), .94, .92, fill=False, ec=COLOR[1], lw=1.8, zorder=5))
    c = fig.colorbar(im, ax=ax, fraction=.05, pad=.02, format=PCT if pct else None); c.outline.set_visible(False); c.ax.tick_params(length=0)
    if bar: c.set_label(bar)
    _axes(ax, xlabel, ylabel); return fig

def raincloud(groups, xlabel, log=False, width="column", height=None, bw=.18, unit=""):
    """how single values spread: shape, middle half with median, and the points. groups: {name: [values]}, 20+ each"""
    import random
    fig, ax = _fig(width, height or .55 + .6 * len(groups)); f = math.log10 if log else float; g = (lambda z: 10 ** z) if log else (lambda z: z); R = random.Random(1)
    allv = [f(v) for V in groups.values() for v in V]; a, b = min(allv), max(allv); X = [a + (b - a) * k / 200 for k in range(201)]
    for i, (name, V) in enumerate(groups.items()):
        _use(V); z = sorted(map(f, V)); h = bw * (b - a) / 2.2; s = z if len(z) < 1500 else R.sample(z, 1500)
        d = [sum(math.exp(-.5 * ((x - q) / h) ** 2) for q in s) for x in X]; m = max(d)
        ax.fill_between([g(x) for x in X], [i - .1] * 201, [i - .1 - .5 * q / m for q in d], color=COLOR[i], alpha=.5, lw=0); ax.plot([g(x) for x in X], [i - .1 - .5 * q / m for q in d], color=COLOR[i], lw=1)
        q = lambda p: z[min(len(z) - 1, int(p * len(z)))]; pts = s if len(s) < 260 else R.sample(s, 260)
        ax.scatter([g(p) for p in pts], [i + .22 + R.uniform(-.09, .09) for _ in pts], s=3, color=COLOR[i], alpha=.45, lw=0, rasterized=False)
        ax.plot([g(q(.25)), g(q(.75))], [i, i], color=INK, lw=2.4); ax.plot(g(q(.5)), i, "o", color="white", mec=INK, mew=1.1, ms=5, zorder=4)
        ax.annotate(f"{_w('median')} {_f(g(q(.5)), '.1f')}{unit}", (1, i), (4, 0), xycoords=("axes fraction", "data"), textcoords="offset points", va="center")
    if log: ax.set_xscale("log"); ax.set_xticks([q for q in (m * 10 ** e for e in range(-4, 8) for m in (1, 2, 5)) if 10 ** a * .98 <= q <= 10 ** b * 1.02]); ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{_f(v, 'g')}")); ax.minorticks_off()
    ax.set_yticks(range(len(groups)), [f"{k}\n(n = {_f(len(v), ',')})" for k, v in groups.items()]); ax.set_ylim(len(groups) - .55, -.72); _axes(ax, xlabel, None, "x"); _quiet(ax, "left"); return fig

def multiples(panels, xlabel, ylabel, ncols=3, pct=True, width="full", height=None, ref=None):
    """the same picture for several cases; one panel in colour each, the others behind in grey. panels: {name: (x, y)}"""
    n = len(panels); nr = -(-n // ncols); fig, A = _fig(width, height or 1.15 * nr + .4, nrows=nr, ncols=ncols, sharex=True, sharey=True, squeeze=False); L = list(panels.items())
    for k, ax in enumerate(A.flat):
        if k >= n: ax.set_visible(False); continue
        for j, (_, (x, y)) in enumerate(L):
            if j != k: ax.plot(x, y, color=LINE, lw=.7, alpha=.6)
        name, (x, y) = L[k]; _use(x, y); ax.plot(x, y, color=OURS, lw=1.8, zorder=4); ax.plot(x[-1], y[-1], "o", color=OURS, ms=5, mec="white", mew=.9, zorder=5)
        ax.set_title(name, fontweight="normal", pad=3); _axes(ax, None, None, "y", ypct=pct); _quiet(ax, "left"); ax.set_ylim(0, 1.05 if pct else None)
    fig.supxlabel(xlabel, fontsize=mpl.rcParams["axes.labelsize"]); fig.supylabel(ylabel, fontsize=mpl.rcParams["axes.labelsize"]); return fig

def timeline(rows, kinds, xlabel, width="full", height=None):
    """what happened, one row per unit. rows: [(name, [(x, kind), ...])]; kinds: {kind: (label, colour number or None)}"""
    fig, ax = _fig(width, height or .6 + .34 * len(rows)); H = {}
    for i, (name, ev) in enumerate(rows):
        for x, k in ev:
            _use(x); label, c = kinds[k]; col = COLOR[c] if c is not None else LINE
            p = ax.add_patch(Rectangle((x - .42, i - .32), .84, .64, fc=col, ec="white", lw=0, hatch=None if c is None else HATCH[c]))
            H.setdefault(label, p)
    ax.set_yticks(range(len(rows)), [r[0] for r in rows]); ax.set_ylim(len(rows) - .5, -.5); xs = [x for r in rows for x, _ in r[1]]; ax.set_xlim(min(xs) - .6, max(xs) + .6); _axes(ax, xlabel); _quiet(ax, "left"); _legend(fig, list(H.values()), list(H)); return fig

def slope(rows, left, right, ours=(), pct=True, width="column", height=2.5, nudge={}):
    """the same items in two situations. rows: [(name, a, b)]; ours: names in colour"""
    fig, ax = _fig(width, height)
    for name, a, b in rows:
        _use(a, b); o = name in ours; c = COLOR[list(ours).index(name)] if o else OTHER; m = MARK[list(ours).index(name)] if o else "D"
        ax.plot([0, 1], [a, b], color=c, marker=m, ms=6 if o else 4.5, mec="white", mew=.9, lw=2 if o else 1.2, zorder=3 if o else 2, clip_on=False); f = _pct if pct else (lambda v: _f(v, "g")); dl, dr = nudge.get(name, (0, 0)); w = "bold" if o else None
        note(ax, 0, a, f"{name}  {f(a)}", -8, dl, "right", fontweight=w); note(ax, 1, b, f(b), 8, dr, fontweight=w)
    ax.set_xlim(-.95, 1.3); ax.set_xticks([0, 1], [left, right]); ax.set_yticks([]); ax.tick_params(length=0, pad=5); _quiet(ax, "left", "bottom"); ax.vlines([0, 1], 0, 1, transform=ax.get_xaxis_transform(), color=PALE, lw=1, zorder=0); return fig

def dumbbell(rows, a_name, b_name, xlabel, pct=True, width="column", height=None):
    """distance between two measures of the same item. rows: [(name, a, b)]"""
    fig, ax = _fig(width, height or .7 + .3 * len(rows))
    for i, (name, a, b) in enumerate(rows):
        _use(a, b); ax.plot([a, b], [i, i], color=LINE, lw=2.2, zorder=1); h1, = ax.plot(a, i, "o", ms=7, color="white", mec=OURS, mew=1.6, zorder=3, ls=""); h2, = ax.plot(b, i, "o", ms=7, color=OURS, mec=OURS, mew=1.6, zorder=3, ls="")
        lo, hi = sorted((a, b)); f = _pct if pct else (lambda v: _f(v, "g")); note(ax, lo, i, f(lo), -8, 0, "right"); note(ax, hi, i, f(hi), 8, 0)
    ax.margins(x=.16); ax.set_yticks(range(len(rows)), [r[0] for r in rows]); ax.set_ylim(len(rows) - .5, -.5); _axes(ax, xlabel, None, "x", xpct=pct); _quiet(ax, "left"); _legend(fig, [h1, h2], [a_name, b_name]); return fig

def sorted_units(values, xlabel, ylabel, marks=(), width="column", height=2.2):
    """every unit, sorted: few or all? marks: [(low, high, "text", height)] shades and names the units with low <= value <= high"""
    fig, ax = _fig(width, height); V = sorted(values, reverse=True); _use(V); n = len(V)
    ax.vlines(range(1, n + 1), 0, V, color=LINE, lw=1.1); ax.scatter(range(1, n + 1), V, s=9, color=OURS, lw=0, zorder=3)
    for lo, hi, text, y in marks:
        idx = [i + 1 for i, v in enumerate(V) if lo <= v <= hi]; ax.axvspan(idx[0] - .5, idx[-1] + .5, color=COLOR[1], alpha=.1, lw=0, zorder=0); ax.annotate(text.format(n=len(idx)), ((idx[0] + idx[-1]) / 2, y), ha="center", va="center", bbox=dict(fc="white", ec="none", pad=2, alpha=.93))
    ax.set_xlim(.2, n + .8); ax.set_ylim(0, 1.04); _axes(ax, xlabel, ylabel, "y", ypct=True); _quiet(ax, "left"); return fig

def radar(axes_, series, width="column", height=2.6):
    """WARNING: area and shape depend on the order of the axes. Only for 3-7 measures that all run 0-100% with more = better, at most 3 series, and never as the main result"""
    assert 3 <= len(axes_) <= 7 and len(series) <= 3; fig = plt.figure(figsize=(WIDTH.get(width, width), height)); ax = fig.add_subplot(projection="polar"); T = [2 * math.pi * i / len(axes_) for i in range(len(axes_))]; H = []
    for i, (name, v) in enumerate(series.items()):
        _use(v); assert all(0 <= q <= 1 for q in v); h, = ax.plot(T + T[:1], list(v) + [v[0]], color=COLOR[i], marker=MARK[i], ms=4.5, mec="white", mew=.8, lw=1.6); ax.fill(T, v, color=COLOR[i], alpha=.09, lw=0); H.append(h)
    ax.set_theta_offset(math.pi / 2); ax.set_theta_direction(-1); ax.set_xticks(T, axes_); ax.tick_params(axis="x", pad=5); [l.set_ha("center" if abs(math.sin(q)) < .1 else "left" if math.sin(q) > 0 else "right") for l, q in zip(ax.get_xticklabels(), T)]; ax.set_ylim(0, 1); ax.set_yticks([.5, 1], ["50%", "100%"]); ax.set_rlabel_position(180 / len(axes_)); ax.tick_params(axis="y", labelcolor=SOFT); ax.grid(color=PALE, lw=.8); ax.spines["polar"].set_color(PALE); _legend(fig, H, list(series)); return fig

def overview(boxes, arrows, panels=(), width="full", height=1.9, size=(100, 28)):
    """how the method works. boxes: {id: dict(x, y, w, h, title, text="", key=False, colour=0, runs=None)}, x y = centre, size = canvas units
    arrows: [(from, to, "data name", dict(side="right" | "down" | "under", back=False, dx=0, dy=0, arm=4))]; panels: [(x, y, w, h, "HEADER")]; runs: list of colour numbers or None drawn as small squares"""
    fig, ax = _fig(width, height); ax.set_xlim(0, size[0]); ax.set_ylim(size[1], 0); ax.axis("off")
    for x, y, w, h, t in panels: ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=1.2", fc="#F5F7FA", ec="none", zorder=0)); ax.text(x + 1.4, y + 2.1, t, fontweight="bold", color=SOFT, va="center")
    for b in boxes.values():
        c = COLOR[b.get("colour", 0)]; k = b.get("key"); ax.add_patch(FancyBboxPatch((b["x"] - b["w"] / 2, b["y"] - b["h"] / 2), b["w"], b["h"], boxstyle="round,pad=0,rounding_size=1", fc=[.88 + .12 * q for q in to_rgb(c)] if k else "white", ec=c if k else SOFT, lw=1.4 if k else .8, zorder=2))
        r = b.get("runs"); t = b.get("text"); ax.text(b["x"], b["y"] - (b["h"] * .24 if r or t else 0), b["title"], ha="center", va="center", fontweight="bold", zorder=3)
        if t: ax.text(b["x"], b["y"] + b["h"] * .2, t, ha="center", va="center", color=INK, zorder=3, linespacing=1.15)
        if r:
            s = min(2.6, (b["w"] - 2) / len(r))
            for i, q in enumerate(r): ax.add_patch(Rectangle((b["x"] + (i - len(r) / 2) * s + .15, b["y"] + b["h"] * .06), s - .3, 2.6, fc="white" if q is None else COLOR[q], ec=SOFT if q is None else "white", lw=.8 if q is None else 0, ls=(0, (2, 1.2)) if q is None else "-", hatch=HATCH[q] if q is not None else None, zorder=3))
    for a, z, t, o in arrows:
        A, Z = boxes[a], boxes[z]; back = o.get("back"); s = o.get("side", "right"); d = {"right": ((A["x"] + A["w"] / 2, A["y"]), (Z["x"] - Z["w"] / 2, Z["y"])), "down": ((A["x"], A["y"] + A["h"] / 2), (Z["x"], Z["y"] - Z["h"] / 2)), "under": ((A["x"], A["y"] + A["h"] / 2), (Z["x"], Z["y"] + Z["h"] / 2))}[s]
        k = dict(arrowstyle="-|>,head_length=3.2,head_width=1.7", mutation_scale=1.6, color=COLOR[1] if back else INK, lw=1.1, ls=(0, (4, 2)) if back else "-", zorder=1)
        if s == "under": low = max(d[0][1], d[1][1]) + o.get("arm", 4); ax.add_patch(FancyArrowPatch(path=Path([d[0], (d[0][0], low), (d[1][0], low), d[1]]), **k))
        else: ax.add_patch(FancyArrowPatch(*d, shrinkA=1, shrinkB=1, **k))
        if t: mx, my = (d[0][0] + d[1][0]) / 2 + o.get("dx", 0), low if s == "under" else (d[0][1] + d[1][1]) / 2; ax.text(mx, my + o.get("dy", -1.6), t, ha="center", va="center")
    return fig




def _q(z, p): z = sorted(z); k = p * (len(z) - 1); i = int(k); return z[i] + (z[min(i + 1, len(z) - 1)] - z[i]) * (k - i)
def _kde(V, X, h): d = [sum(math.exp(-.5 * ((x - v) / h) ** 2) for v in V) for x in X]; m = max(d); return [q / m for q in d]
def _lin(a, b, n): return [a + (b - a) * i / (n - 1) for i in range(n)]
def _log(ax, lo, hi, axis="x"):
    t = [q for q in (m * 10 ** e for e in range(-4, 8) for m in (1, 2, 5)) if lo * .98 <= q <= hi * 1.02]; A = ax.xaxis if axis == "x" else ax.yaxis
    getattr(ax, f"set_{axis}scale")("log"); A.set_ticks(t); A.set_major_formatter(FuncFormatter(lambda v, _: f"{_f(v, 'g')}")); A.set_minor_locator(mpl.ticker.NullLocator())
def wilson(k, n, z=1.96):
    """95% range of a share k of n"""
    p = k / n; d = 1 + z * z / n; c = (p + z * z / 2 / n) / d; h = z / d * math.sqrt(p * (1 - p) / n + z * z / 4 / n / n); return max(0, min(p, c - h)), min(1, max(p, c + h))


# ---------------------------------------------------------------- compare
def lollipop(rows, xlabel, ours=(), pct=True, width="column", height=None):
    """ordered single values with a true zero. rows: [(name, value)]"""
    fig, ax = _fig(width, height or .5 + .2 * len(rows))
    for i, (n, v) in enumerate(rows): _use(v); c = OURS if not ours or n in ours else OTHER; ax.plot([0, v], [i, i], color=c, lw=1.3, alpha=.6); ax.plot(v, i, "o", color=c, ms=6, clip_on=False); note(ax, v, i, _pct(v) if pct else f"{_f(v, 'g')}", 7)
    ax.set_yticks(range(len(rows)), [r[0] for r in rows]); ax.set_ylim(len(rows) - .5, -.6); ax.set_xlim(0, max(r[1] for r in rows) * 1.13); _axes(ax, xlabel, xpct=pct); _quiet(ax, "left"); return fig

def forest(rows, total, xlabel, count="n", pct=True, width="column", height=None):
    """many studies or groups and their total. rows: [(name, value, (low, high), n)]; total: (name, value, (low, high)); count: heading of the n column"""
    fig, ax = _fig(width, height or .6 + .21 * (len(rows) + 1)); m = max(r[3] for r in rows)
    for i, (n, v, r, k) in enumerate(rows): _ends(v, r); _use(v, r, k); ax.plot(r, [i, i], color=SOFT, lw=1); ax.plot(v, i, "s", color=OURS, ms=3 + 6 * math.sqrt(k / m), mec="white", mew=.5); ax.annotate(f"{_f(k, 'g')}", (1, i), (5, 0), xycoords=("axes fraction", "data"), textcoords="offset points", va="center")
    y = len(rows) + .3; n, v, r = total; _ends(v, r); _use(v, r); ax.add_patch(Polygon([(r[0], y), (v, y - .32), (r[1], y), (v, y + .32)], color=COLOR[1], lw=0)); ax.axvline(v, color=COLOR[1], lw=.8, ls=(0, (4, 3)), zorder=0)
    ax.annotate(count, (1, 1), (5, 2), xycoords="axes fraction", textcoords="offset points", va="bottom", color=SOFT); ax.set_yticks([*range(len(rows)), y], [r[0] for r in rows] + [n]); ax.get_yticklabels()[-1].set_fontweight("bold"); ax.set_ylim(y + .7, -.7); _axes(ax, xlabel, xpct=pct); _quiet(ax, "left"); return fig

def diverging(rows, xlabel, left, right, width="column", height=None):
    """better or worse than a reference. rows: [(name, difference)]"""
    fig, ax = _fig(width, height or .75 + .22 * len(rows)); m = max(abs(r[1]) for r in rows) * 1.35
    for i, (n, v) in enumerate(rows): _use(v); ax.barh(i, v, .68, color=COLOR[0] if v > 0 else COLOR[1], hatch="" if v > 0 else HATCH[1], edgecolor="white", lw=0); note(ax, v, i, f"{_f(100 * v, '+.0f')}".replace("-", "−"), 4 if v >= 0 else -4, 0, "left" if v >= 0 else "right")
    ax.axvline(0, color=INK, lw=.8); ax.set_xlim(-m, m); ax.set_yticks(range(len(rows)), [r[0] for r in rows]); ax.set_ylim(len(rows) - .4, -.6); ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{_f(100 * v, '+.0f')}".replace("-", "−") if v else "0")); _axes(ax, xlabel); _quiet(ax, "left")
    ax.annotate("← " + left, (.49, 1), (0, 3), xycoords="axes fraction", textcoords="offset points", ha="right", color=SOFT); ax.annotate(right + " →", (.51, 1), (0, 3), xycoords="axes fraction", textcoords="offset points", color=SOFT); return fig

def bump(steps, ranks, xlabel, ours=(), width="column", height=2.4):
    """who overtakes whom. ranks: {name: [rank at each step]}"""
    fig, ax = _fig(width, height); X = range(len(steps))
    for n, r in ranks.items():
        _use(r); o = n in ours; c = COLOR[list(ours).index(n)] if o else LINE; xs, ys = [], []
        for i in range(len(r) - 1):
            for t in _lin(0, 1, 25): xs.append(i + t); ys.append(r[i] + (r[i + 1] - r[i]) * (3 * t * t - 2 * t ** 3))
        ax.plot(xs, ys, color=c, lw=2.6 if o else 1.6, zorder=3 if o else 1); ax.plot(X, r, "o", color=c, ms=11, mec="white", mew=1, zorder=4 if o else 2)
        for x, q in zip(X, r): ax.text(x, q, f"{_f(q, 'g')}", ha="center", va="center_baseline", color=_on(c), zorder=5, fontsize=7, bbox=dict(fc="none", ec="none", pad=0))
        ax.annotate(n, (len(steps) - 1, r[-1]), (10, 0), textcoords="offset points", va="center", fontweight="bold" if o else None)
    ax.set_xticks(X, steps); ax.set_yticks([]); ax.invert_yaxis(); ax.margins(y=.1, x=.05); ax.tick_params(length=0); _axes(ax, xlabel); _quiet(ax, "left", "bottom"); return fig

def critical_difference(ranks, n, xlabel=None, width="column", height=None):
    """several methods on many data sets: Friedman/Nemenyi at 5%. ranks: {name: average rank}; n: number of data sets. Methods under one bar do not differ clearly"""
    q = {2: 1.960, 3: 2.343, 4: 2.569, 5: 2.728, 6: 2.850, 7: 2.949, 8: 3.031, 9: 3.102, 10: 3.164}[len(ranks)]; k = len(ranks); cd = q * math.sqrt(k * (k + 1) / 6 / n); R = sorted(ranks.items(), key=lambda r: r[1]); _use([r[1] for r in R]); h = (k + 1) // 2; base0 = h + 1.9
    fig, ax = _fig(width, height or .95 + .2 * h); ax.set_xlim(1, k); ax.set_ylim(h + 1.6, -1.5); ax.xaxis.tick_top(); ax.xaxis.set_label_position("top"); ax.set_xticks(range(1, k + 1)); ax.set_xlabel(xlabel or _w("Average rank (1 is best)")); ax.set_yticks([]); _quiet(ax, "left", "bottom"); ax.spines["top"].set(visible=True, color=INK)
    ax.plot([k - cd, k], [base0, base0], color=COLOR[1], lw=2, clip_on=False); ax.annotate(f"{_w('clear difference')}: {_f(cd, '.2f')}", (k - cd, base0), (-5, 0), textcoords="offset points", va="center", ha="right", annotation_clip=False)
    y = .15; end = -1
    for i in range(k):
        j = max(j for j in range(k) if R[j][1] - R[i][1] <= cd)
        if j > i and j > end: ax.plot([R[i][1] - .03, R[j][1] + .03], [y - .5, y - .5], color=INK, lw=3.4, solid_capstyle="butt"); y += .38; end = j
    base = y
    for i, (nm, v) in enumerate(R):
        l = i < h; yy = base + .4 + (i if l else k - 1 - i); x = 1 if l else k; ax.plot([v, v, x], [-1.5, yy, yy], color=SOFT, lw=.8, clip_on=False); ax.annotate(f"{nm}  {_f(v, '.2f')}", (x, yy), (-4 if l else 4, 0), textcoords="offset points", ha="right" if l else "left", va="center", fontweight="bold" if not i else None, annotation_clip=False)
    ax.set_ylim(h + 2.3, -1.5); return fig

def effect(a, b, ylabel, seed=1, reps=2000, log=False, width="column", height=2.5):
    """how large is the difference of two groups: the points, then the difference of medians with its bootstrap spread. a, b: (name, [values])"""
    fig, (ax, d) = _fig(width, height, ncols=2, gridspec_kw=dict(width_ratios=[2, 1])); R = random.Random(seed)
    for i, (n, V) in enumerate((a, b)):
        _use(V); s = V if len(V) < 300 else R.sample(V, 300); ax.scatter([i + R.gauss(0, .1) for _ in s], s, s=5, color=COLOR[i], alpha=.45, lw=0, marker=MARK[i]); m = st.median(V); ax.plot([i - .3, i + .3], [m, m], color=INK, lw=2)
    if log: _log(ax, min(a[1] + b[1]), max(a[1] + b[1]), "y")
    B = sorted(st.median(R.choices(b[1], k=len(b[1]))) - st.median(R.choices(a[1], k=len(a[1]))) for _ in range(reps)); o = st.median(b[1]) - st.median(a[1]); lo, hi = _q(B, .025), _q(B, .975); derived([o, lo, hi], f"difference of medians, 95% bootstrap range, {reps} draws, seed {seed}"); _use(o, lo, hi)
    s = max((hi - lo) / 5, .08); Y = _lin(min(B[0], lo) - 3 * s, B[-1] + 3 * s, 90); d.fill_betweenx(Y, 0, _kde(B[::10], Y, s), color=SOFT, alpha=.3, lw=0); d.plot([0, 0], [lo, hi], color=INK, lw=1.6, clip_on=False); d.plot(0, o, "o", color=INK, ms=6, clip_on=False); d.axhline(0, color=COLOR[1], lw=.9, ls=(0, (4, 3)))
    d.set_xticks([]); d.set_xlim(0, 1.1); m = max(abs(Y[0]), abs(Y[-1])) * 1.1; d.set_ylim(-m, m); d.yaxis.tick_right(); d.yaxis.set_label_position("right"); d.set_ylabel(_w("Difference of medians")); _quiet(d, "bottom")
    ax.set_xticks([0, 1], [f"{n}\n(n = {_f(len(V), ',')})" for n, V in (a, b)]); ax.set_xlim(-.5, 1.5); ax.tick_params(axis="x", length=0); _axes(ax, None, ylabel, "y"); _quiet(ax, "left"); return fig

def waterfall(rows, ylabel, width="column", height=2.4):
    """from a start to an end in steps. rows: [(name, value, "total" | "step")]; steps are signed"""
    fig, ax = _fig(width, height); at = 0
    for i, (n, v, k) in enumerate(rows):
        _use(v); lo, hi = (0, v) if k == "total" else sorted((at, at + v)); c = 0 if k == "total" else 1 if v < 0 else 2; new = v if k == "total" else at + v
        ax.bar(i, hi - lo, .62, bottom=lo, color=COLOR[c], hatch=HATCH[c], edgecolor="white", lw=0); ax.annotate(f"{_f(v, ',.0f')}" if k == "total" else f"{_f(v, '+,.0f')}".replace("-", "−"), (i, hi), (0, 3), textcoords="offset points", ha="center")
        if i + 1 < len(rows): ax.plot([i + .31, i + .69], [new, new], color=SOFT, lw=.8)
        at = new
    ax.set_xticks(range(len(rows)), [r[0] for r in rows]); ax.tick_params(axis="x", length=0); ax.set_ylim(0); ax.margins(y=.1); ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{_f(v, ',.0f')}")); _axes(ax, None, ylabel, "y"); _quiet(ax, "left"); return fig


# ---------------------------------------------------------------- spread
def ridgeline(groups, xlabel, log=False, width="column", height=None, bw=.05):
    """the shape of 4-12 groups. groups: {name: [values]}, 20+ each"""
    fig, ax = _fig(width, height or .6 + .3 * len(groups)); f = math.log10 if log else float; g = (lambda z: 10 ** z) if log else float; A = [f(v) for V in groups.values() for v in V]; a, b = _q(A, .002) - .1, _q(A, .998) + .1; X = _lin(a, b, 180); n = len(groups); M = [st.median(V) for V in groups.values()]; order = sorted(M)
    for i, (nm, V) in enumerate(groups.items()):
        _use(V); D = _kde([f(v) for v in V], X, bw * (b - a)); c = BLUES(.3 + .55 * order.index(M[i]) / max(1, n - 1)); ax.fill_between([g(x) for x in X], [i] * 180, [i - 1.5 * d for d in D], color=c, alpha=.88, lw=0, zorder=i + 1); ax.plot([g(x) for x in X], [i - 1.5 * d for d in D], color="white", lw=1, zorder=i + 1.5); ax.plot([M[i]] * 2, [i, i - .28], color="white", lw=1.6, zorder=99)
    if log: _log(ax, g(a), g(b))
    ax.set_xlim(g(a), g(b)); ax.set_yticks(range(n), list(groups)); ax.set_ylim(n - .8, -1.65); _axes(ax, xlabel); _quiet(ax, "left"); return fig

def ecdf(groups, xlabel, ylabel=None, log=False, at=None, width="column", height=2.3):
    """what share lies under a value. at: draws a guide at this share"""
    fig, ax = _fig(width, height); L = []
    for i, (n, V) in enumerate(groups.items()): _use(V); z = sorted(V); L += ax.step(z, [(k + 1) / len(z) for k in range(len(z))], where="post", color=COLOR[i], lw=1.8, ls=["-", (0, (5, 1.5)), (0, (1.5, 1.2)), "-."][i])
    if at: ax.axhline(at, color=SOFT, lw=.7); note(ax, 1, at, _pct(at), -2, 6, "right"); ax.texts[-1].xycoords = ("axes fraction", "data"); ax.texts[-1].xy = (1, at); _seen.add(float(at))
    if log: v = [q for V in groups.values() for q in V]; _log(ax, min(v), max(v))
    ax.set_ylim(0, 1.01); _axes(ax, xlabel, ylabel or _w("Share at or below"), "y", ypct=True); _quiet(ax, "left"); _legend(fig, L, list(groups)); return fig

def boxes(groups, ylabel, log=False, kind="box", width="column", height=2.4):
    """middle half, median and far values of up to 12 groups; kind="violin" adds the shape"""
    fig, ax = _fig(width, height); V = list(groups.values()); [_use(v) for v in V]; P = range(len(V)); c = lambda i: COLOR[i] if len(V) <= 5 else OURS
    if kind == "violin":
        f = math.log10 if log else float; g = (lambda z: 10 ** z) if log else float
        for i, v in enumerate(V): z = [f(q) for q in v]; X = _lin(min(z), max(z), 120); D = _kde(z, X, (max(z) - min(z)) * .06); ax.fill_betweenx([g(x) for x in X], [i - .4 * d for d in D], [i + .4 * d for d in D], color=c(i), alpha=.35, lw=0)
    w = .1 if kind == "violin" else .55; ax.boxplot(V, positions=list(P), widths=w, patch_artist=True, showfliers=kind == "box", boxprops=dict(lw=1, facecolor="white", edgecolor=INK if kind == "violin" else OURS), whiskerprops=dict(lw=.9, color=SOFT), capprops=dict(lw=0), medianprops=dict(color=COLOR[1], lw=2), flierprops=dict(marker="o", ms=2, mfc=OTHER, mec="none", alpha=.6))
    if log: v = [q for r in V for q in r]; _log(ax, min(v), max(v), "y")
    ax.set_xticks(list(P), list(groups)); ax.tick_params(axis="x", length=0); _axes(ax, None, ylabel, "y"); _quiet(ax, "left"); return fig

def histogram(groups, edges, xlabel, ylabel, width="column", height=2.2):
    """counts in bins, up to 3 groups stacked. groups: {name: [values]}"""
    fig, ax = _fig(width, height); base = [0] * (len(edges) - 1); H = []; _use(derived(list(edges), "bin edges"))
    for i, (n, V) in enumerate(groups.items()):
        _use(V); C = [0] * len(base)
        for v in V: k = min(len(base) - 1, bisect.bisect_right(edges, v) - 1); C[k] += edges[0] <= v
        H.append(ax.bar(edges[:-1], C, [b - a for a, b in zip(edges, edges[1:])], bottom=base, align="edge", color=COLOR[i], hatch=HATCH[i], edgecolor="white", lw=.7)); base = [a + b for a, b in zip(base, C)]
    ax.set_xlim(edges[0], edges[-1]); _axes(ax, xlabel, ylabel, "y"); _quiet(ax, "left")
    if len(groups) > 1: _legend(fig, H, list(groups))
    return fig

def beeswarm(groups, ylabel, pct=True, width="column", height=2.5, size=4.2):
    """every single unit, no overlap, 10-150 per group. groups: {name: [values]}"""
    fig, ax = _fig(width, height); ax.set_xlim(-.55, len(groups) - .45); A = [v for V in groups.values() for v in V]; lo, hi = min(A), max(A); pad = (hi - lo) * .06; ax.set_ylim(lo - pad, hi + pad); _axes(ax, None, ylabel, "y", ypct=pct); ax.set_xticks(range(len(groups)), [f"{n}\n(n = {len(V)})" for n, V in groups.items()]); ax.tick_params(axis="x", length=0); _quiet(ax, "left"); fig.canvas.draw(); t = ax.transData; I = t.inverted(); D = size * fig.dpi / 72 * 1.08
    for i, (n, V) in enumerate(groups.items()):
        _use(V); done = []
        for v in sorted(V):
            x0, y = t.transform((i, v)); near = [p for p in done if abs(p[1] - y) < D]; c = sorted([x0] + [p[0] + s * math.sqrt(D * D - (p[1] - y) ** 2) for p in near for s in (1, -1)], key=lambda x: abs(x - x0)); done.append((next(x for x in c if all((p[0] - x) ** 2 + (p[1] - y) ** 2 >= D * D * .995 for p in near)), y))
        P = [I.transform(p) for p in done]; ax.scatter([p[0] for p in P], sorted(V), s=size ** 2, color=COLOR[i], marker=MARK[i], lw=0, alpha=.9); m = st.median(V); ax.plot([i - .42, i + .42], [m, m], color=INK, lw=1.6, zorder=4)
    return fig

def hexbin(x, y, xlabel, ylabel, count=None, logx=False, logy=False, grid=(22, 11), width="column", height=2.6):
    """where thousands of points crowd"""
    fig, ax = _fig(width, height); _use(x, y); h = ax.hexbin(x, y, gridsize=grid, cmap=BLUES, mincnt=1, bins="log", xscale="log" if logx else "linear", yscale="log" if logy else "linear", linewidths=.4, edgecolors="white")
    if logx: _log(ax, min(x), max(x))
    if logy: _log(ax, min(y), max(y), "y")
    c = fig.colorbar(h, ax=ax, fraction=.05, pad=.02, format=FuncFormatter(lambda v, _: f"{_f(v, 'g')}")); c.set_label(count or _w("Count")); c.outline.set_visible(False); c.ax.minorticks_off(); _axes(ax, xlabel, ylabel); return fig

def joint(x, y, xlabel, ylabel, logx=False, ypct=False, width="column", height=3.0):
    """a relation and both spreads at once"""
    fig, A = _fig(width, height, nrows=2, ncols=2, gridspec_kw=dict(width_ratios=[5, 1], height_ratios=[1, 5]), sharex="col", sharey="row"); (t, e), (ax, r) = A; e.set_visible(False); _use(x, y); ax.scatter(x, y, s=16, color=OURS, alpha=.65, lw=0)
    if logx: _log(ax, min(x), max(x))
    a, b = min(x), max(x); E = [a * (b / a) ** (i / 14) for i in range(15)] if logx else _lin(a, b, 15); t.hist(x, E, color=OTHER, ec="white", lw=.6); r.hist(y, _lin(min(y), max(y), 15), orientation="horizontal", color=OTHER, ec="white", lw=.6)
    for q in (t, r): q.set_axis_off()
    _axes(ax, xlabel, ylabel, "both", ypct=ypct); return fig

def survival(groups, xlabel, ylabel, width="column", height=2.4, xmax=None):
    """how long until something happens when some cases are still open (Kaplan-Meier); xmax ends the time axis on purpose, say so in the caption. groups: {name: [(time, happened 1 | 0), ...]}"""
    fig, ax = _fig(width, height); L = []
    for i, (n, V) in enumerate(groups.items()):
        _use(V); V = sorted(V); s, v, X, Y, lo, hi, C = 1, 0, [0], [1], [1], [1], []
        for t in sorted({t for t, _ in V}):
            r = sum(q >= t for q, _ in V); d = sum(q == t and e for q, e in V)
            if d: s *= 1 - d / r; v += d / (r * (r - d)) if r > d else 0
            w = 1.96 * s * math.sqrt(v); X.append(t); Y.append(s); lo.append(max(0, s - w)); hi.append(min(1, s + w))
            if any(q == t and not e for q, e in V): C.append((t, s))
        L += ax.step(X, Y, where="post", color=COLOR[i], lw=1.8, ls=["-", (0, (5, 1.5)), "-."][i]); ax.fill_between(X, lo, hi, step="post", color=COLOR[i], alpha=.13, lw=0); ax.plot([c[0] for c in C], [c[1] for c in C], "|", color=COLOR[i], ms=5, mew=1)
    ax.set_xlim(0, xmax)
    if xmax: [q.set_gid("reference") for q in ax.lines]; _how.append(f"time axis ends at {_f(xmax, 'g')} on purpose, longer cases go on")
    ax.xaxis.set_major_locator(mpl.ticker.MaxNLocator(integer=True)); ax.set_ylim(0, 1.02); _axes(ax, xlabel, ylabel, "y", ypct=True); _quiet(ax, "left"); _legend(fig, L, [f"{n} (n = {len(V)})" for n, V in groups.items()]); return fig


# ---------------------------------------------------------------- parts, flow, relation
def sankey(flows, names, heads, colors=None, width="column", height=2.5):
    """where each part goes. flows: [[amount from i to j]]; names: names of the classes, same on both sides"""
    fig, ax = _fig(width, height); n = len(names); T = sum(map(sum, flows)); _use(*flows); cs = colors or range(n); gap = .05; L = [sum(r) / T for r in flows]; R = [sum(r[j] for r in flows) / T for j in range(n)]
    def pos(S): y = 0; o = []; [(o.append(y), y := y + s + gap) for s in S]; return o
    lp, rp = pos(L), pos(R); a, b = lp[:], rp[:]
    for i in range(n):
        for j in range(n):
            h = flows[i][j] / T; y0, y1 = a[i], b[j]; a[i] += h; b[j] += h; P = Path([(.03, y0), (.5, y0), (.5, y1), (.97, y1), (.97, y1 + h), (.5, y1 + h), (.5, y0 + h), (.03, y0 + h), (.03, y0)], [1, 4, 4, 4, 2, 4, 4, 4, 79]); ax.add_patch(PathPatch(P, fc=COLOR[cs[i]], alpha=.38, lw=0))
    for x, p, S, ha, dx in ((0, lp, L, "right", -4), (.97, rp, R, "left", 4)):
        for i in range(n): ax.add_patch(Rectangle((x, p[i]), .03, S[i], color=COLOR[cs[i]], lw=0)); note(ax, x if dx < 0 else 1, p[i] + S[i] / 2, f"{names[i]}\n{_pct(S[i])}", dx, 0, ha)
    for x, t in ((0, heads[0]), (1, heads[1])): ax.annotate(t, (x, 0), (0, 5), textcoords="offset points", ha="left" if x == 0 else "right", va="bottom", fontweight="bold")
    ax.set_xlim(-.42, 1.42); ax.set_ylim(max(lp[-1] + L[-1], rp[-1] + R[-1]) + .01, -.12); ax.axis("off"); return fig

def upset(sets, ylabel=None, top=9, width="full", height=2.5):
    """which properties occur together: instead of Venn circles. sets: {name: set of ids}"""
    names = sorted(sets, key=lambda s: len(sets[s])); C = {}
    for u in set().union(*sets.values()): k = tuple(n for n in names if u in sets[n]); C[k] = C.get(k, 0) + 1
    K = sorted(C, key=lambda k: -C[k])[:top]; fig, A = _fig(width, height, nrows=2, ncols=2, sharex="col", sharey="row", gridspec_kw=dict(width_ratios=[1, 3.2], height_ratios=[1.5, 1])); (e, b), (s, m) = A; e.set_visible(False); V = [C[k] for k in K]; derived(V, "ids counted per combination"); derived([len(q) for q in sets.values()], "size of each set"); _use(V, [len(q) for q in sets.values()])
    b.bar(range(len(K)), V, .6, color=OURS); [b.annotate(f"{v}", (i, v), (0, 2), textcoords="offset points", ha="center") for i, v in enumerate(V)]; b.set_ylabel(ylabel or _w("Count")); b.tick_params(labelleft=False); _quiet(b, "left", "bottom"); b.tick_params(length=0); b.margins(y=.14)
    for i, k in enumerate(K):
        on = [names.index(n) for n in k]; m.plot([i] * len(names), range(len(names)), "o", color=PALE, ms=7, gid="reference"); m.plot([i] * len(on), on, "o-", color=INK, ms=7, lw=1.6)
    for a in range(0, len(names), 2): m.axhspan(a - .5, a + .5, color="#F5F7FA", zorder=0)
    m.tick_params(labelleft=False); m.set_xticks([]); _quiet(m, "left", "bottom"); m.tick_params(length=0); s.barh(range(len(names)), [len(sets[n]) for n in names], .5, color=OTHER); s.invert_xaxis(); s.set_yticks(range(len(names)), names); [s.annotate(f"{len(sets[n])}", (len(sets[n]), i), (-3, 0), textcoords="offset points", ha="right", va="center") for i, n in enumerate(names)]; s.yaxis.tick_right(); s.tick_params(length=0, pad=6, labelright=True); s.set_xticks([]); _quiet(s, "left", "bottom"); s.margins(x=.28); return fig

def states(names, P, colors=None, width="column", height=1.95):
    """how a process moves between 3-5 states. P: [[share from i to j]], rows add to 1; line width is the share"""
    fig, ax = _fig(width, height); n = len(names); cs = colors or range(n); _use(*P); Z = [(1.75 * math.cos(math.pi / 2 - 2 * math.pi * i / n), 1.05 * math.sin(math.pi / 2 - 2 * math.pi * i / n)) for i in range(n)]; r = .5
    for i in range(n):
        for j in range(n):
            v = P[i][j]
            if v < .005: continue
            (x0, y0), (x1, y1) = Z[i], Z[j]; c = COLOR[cs[i]]
            if i == j:
                s = 1 if x0 > .1 or abs(x0) < .1 else -1; ax.add_patch(FancyArrowPatch((x0 + s * r * .75, y0 + r * .66), (x0 + s * r * .75, y0 - r * .66), connectionstyle=f"arc3,rad={-s * 1.3}", arrowstyle="-|>,head_length=4,head_width=2.4", lw=.6 + 5 * v, color=c, alpha=.75, mutation_scale=1.3)); ax.text(x0 + s * .98, y0, _pct(v), ha="left" if s > 0 else "right", va="center"); continue
            d = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / d, (y1 - y0) / d; o = .11; a = (x0 + ux * r * 1.05 - uy * o, y0 + uy * r * 1.05 + ux * o); b = (x1 - ux * r * 1.12 - uy * o, y1 - uy * r * 1.12 + ux * o); ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>,head_length=4,head_width=2.4", lw=.6 + 5 * v, color=c, alpha=.75, shrinkA=0, shrinkB=0, mutation_scale=1.3)); ax.text((a[0] + b[0]) / 2 - uy * .2, (a[1] + b[1]) / 2 + ux * .2, _pct(v), ha="center", va="center")
    for i, (x, y) in enumerate(Z): ax.add_patch(Circle((x, y), r, fc=COLOR[cs[i]], ec="white", lw=1.5, zorder=3)); ax.text(x, y, names[i].replace(" ", "\n"), ha="center", va="center", color="white", fontweight="bold", zorder=4, fontsize=7)
    ax.set_xlim(-3.2, 3.2); ax.set_ylim(min(z[1] for z in Z) - .55, 1.6); ax.set_aspect("equal"); ax.axis("off"); return fig

def chord(M, names, width="column", height=3.0, gap=.04):
    """exchange between 3-8 parties; use `sankey` when direction matters. M: [[amount i to j]]"""
    fig, ax = _fig(width, height); n = len(names); _use(*M); S = [sum(r) for r in M]; T = sum(S); f = (1 - gap * n) / T; at, y = [], 0
    for s in S: at.append(y); y += s * f + gap
    pt = lambda t, r=1: (r * math.sin(2 * math.pi * t), r * math.cos(2 * math.pi * t)); arc = lambda a, b, r: [pt(t, r) for t in _lin(a, b, 30)]; cur = at[:]; seg = {}
    for i in range(n):
        for j in range(n): seg[i, j] = (cur[i], cur[i] + M[i][j] * f); cur[i] += M[i][j] * f
    for i in range(n):
        for j in range(i, n):
            (a, b), (c, d) = seg[i, j], seg[j, i]; A = arc(a, b, .93); k = i if M[i][j] >= M[j][i] else j
            if i == j: V = A + [(0, 0), A[0]]; K = [1] + [2] * 29 + [3, 3]
            else: B = arc(c, d, .93); V = A + [(0, 0)] + [B[0]] + B[1:] + [(0, 0), A[0]]; K = [1] + [2] * 29 + [3, 3] + [2] * 29 + [3, 3]
            ax.add_patch(PathPatch(Path(V, K), fc=COLOR[k % 5], alpha=.42, lw=.5, ec="white"))
        a, b = at[i], at[i] + S[i] * f; ax.add_patch(Polygon(arc(a, b, 1.03) + arc(b, a, .95), color=COLOR[i % 5], lw=0)); x, yy = pt((a + b) / 2, 1.1); ax.text(x, yy, f"{names[i]}\n{_f(S[i], ',.0f')}", ha="center" if abs(x) < .3 else "left" if x > 0 else "right", va="center" if abs(yy) < .8 else "bottom" if yy > 0 else "top")
    ax.set_xlim(-1.75, 1.75); ax.set_ylim(-1.32, 1.32); ax.set_aspect("equal"); ax.axis("off"); return fig

def treemap(items, width="column", height=2.4, unit="", ours=()):
    """one whole of many very unequal parts. items: [(name, amount)]"""
    fig, ax = _fig(width, height); W = (WIDTH.get(width, width)) / height; I = sorted(items, key=lambda t: -t[1]); T = sum(v for _, v in I); _use([v for _, v in I]); x = y = 0; w, h = W, 1; i = 0; m = I[0][1]
    while i < len(I):
        side = min(w, h); best = None
        for k in range(i + 1, len(I) + 1):
            s = sum(v for _, v in I[i:k]) * W / T; t = s / side; q = max(max(t / (v * W / T / t), (v * W / T / t) / t) for _, v in I[i:k])
            if best and q > best[0]: break
            best = (q, k, t)
        _, k, t = best; p = 0
        for n, v in I[i:k]:
            l = v * W / T / t; X, Y, a, b = (x, y + p, t, l) if w >= h else (x + p, y, l, t); p += l; c = BLUES(.18 + .72 * math.sqrt(v / m)); ax.add_patch(Rectangle((X, Y), a, b, fc=c, ec="white", lw=1.4))
            if a > .03 * len(str(n)) + .04 and b > .1: two = b > .24; ax.text(X + .03, Y + .035, f"{n}\n{_f(v, ',.0f')}{unit}" if two else f"{n} {_f(v, ',.0f')}" if a > .4 else n, va="top", color=_on(c), fontweight="bold" if n in ours else None)
        if w >= h: x += t; w -= t
        else: y += t; h -= t
        i = k
    ax.set_xlim(0, W); ax.set_ylim(1, 0); ax.axis("off"); return fig

def waffle(parts, width="column", height=1.3, cols=20):
    """a share as 100 things one can count. parts: [(name, amount)]; up to 5"""
    fig, ax = _fig(width, height); T = sum(v for _, v in parts); _use([v for _, v in parts]); e = [100 * v / T for _, v in parts]; c = [int(q) for q in e]
    for i in sorted(range(len(e)), key=lambda i: c[i] - e[i])[:100 - sum(c)]: c[i] += 1
    k = 0; rows = 100 // cols; H = []
    for i, q in enumerate(c):
        for _ in range(q): p = ax.add_patch(FancyBboxPatch((k // rows + .08, k % rows + .08), .84, .84, boxstyle="round,pad=0,rounding_size=.14", fc=COLOR[i], hatch=HATCH[i], ec="white", lw=0)); k += 1
        H.append(p)
    ax.set_xlim(0, cols); ax.set_ylim(rows, 0); ax.set_aspect("equal"); ax.axis("off"); _legend(fig, H, [f"{n} {q}" for (n, _), q in zip(parts, c)]); return fig

def mosaic(rows, parts, xlabel, width="full", height=2.3):
    """shares and sizes together: width = size of the group. rows: [(name, [amounts])]"""
    fig, ax = _fig(width, height); T = sum(sum(r[1]) for r in rows); x = 0; tick = []; H = []
    for n, v in rows:
        _use(v); w = sum(v) / T; y = 0
        for j, q in enumerate(v):
            h = q / sum(v); p = ax.add_patch(Rectangle((x, y), w, h, fc=COLOR[j], hatch=HATCH[j], ec="white", lw=1.2)); H.append(p) if len(H) < len(v) else 0
            if w > .06 and h > .11: ax.text(x + w / 2, y + h / 2, _pct(h), ha="center", va="center", color=_on(COLOR[j]), fontweight="bold", bbox=dict(fc=COLOR[j], ec="none", pad=1.2))
            y += h
        tick.append(x + w / 2); x += w
    ax.set_xlim(0, 1); ax.set_ylim(0, 1); ax.set_xticks(tick, [r[0] for r in rows]); ax.tick_params(axis="x", length=0); _axes(ax, xlabel, None, ypct=True); _quiet(ax, "left", "bottom"); _legend(fig, H, parts); return fig

def stream(x, series, xlabel, ylabel, centered=False, width="full", height=2.0):
    """amounts of 2-5 parts over time; centered=True gives a stream around the middle (shape only, no exact reading)"""
    fig, ax = _fig(width, height); x, names = _named(x); _use(None if names else x, *series.values()); base = [-sum(v[i] for v in series.values()) / 2 if centered else 0 for i in range(len(x))]; H = []
    for i, (n, v) in enumerate(series.items()): top = [a + b for a, b in zip(base, v)]; H.append(ax.add_patch(Polygon([*zip(x, base), *zip(x[::-1], top[::-1])], fc=COLOR[i], hatch=HATCH[i], ec="white", lw=.8))); base = top
    ax.autoscale_view(); ax.set_xlim(x[0], x[-1]); _write_names(ax, x, names); _axes(ax, xlabel, ylabel, None if centered else "y"); _quiet(ax, "left"); ax.set_yticks([]) if centered else ax.set_ylim(0); _legend(fig, H, list(series)); return fig


# ---------------------------------------------------------------- judge a predictor
def _curve(y, s):
    P = sum(y); N = len(y) - P; o = []; tp = fp = 0; Z = sorted(zip(s, y), reverse=True); i = 0
    while i < len(Z):
        t = Z[i][0]
        while i < len(Z) and Z[i][0] == t: tp += Z[i][1]; fp += 1 - Z[i][1]; i += 1
        o.append((fp / N, tp / P, tp / (tp + fp)))
    return o
def roc(models, y, width="column", height=2.6):
    """can a score tell two classes apart? models: {name: scores}; y: 0/1"""
    fig, ax = _fig(width, height); _use(y); L, N = [], []
    for i, (n, s) in enumerate(models.items()): _use(s); C = [(0, 0)] + [c[:2] for c in _curve(y, s)]; a = sum((q[0] - p[0]) * (p[1] + q[1]) / 2 for p, q in zip(C, C[1:])); L += ax.plot(*zip(*C), color=COLOR[i], lw=1.8, marker=MARK[i], ms=4, mec="white", mew=.6, markevery=max(1, len(C) // 9)); N.append(f"{n} (area {_f(a, '.2f')})")
    ax.plot([0, 1], [0, 1], color=SOFT, lw=.9, ls=(0, (4, 3))); ax.text(.62, .56, _w("guessing"), color=SOFT, va="top"); ax.set_xlim(-.01, 1); ax.set_ylim(0, 1.01); _axes(ax, _w("False alarms"), _w("Found"), "both", True, True); fig.legend(L, N, loc="outside right center", labelspacing=1); return fig
def precision_recall(models, y, width="column", height=2.6):
    """the same when one class is rare"""
    fig, ax = _fig(width, height); _use(y); L = []
    for i, (n, s) in enumerate(models.items()): _use(s); C = _curve(y, s); L += ax.step([c[1] for c in C], [c[2] for c in C], where="pre", color=COLOR[i], lw=1.8, ls=["-", (0, (5, 1.5)), "-."][i])
    b = sum(y) / len(y); ax.axhline(b, color=SOFT, lw=.9, ls=(0, (4, 3))); ax.text(.02, b - .02, f"{_w('guessing')} {_pct(b)}", color=SOFT, va="top"); ax.set_xlim(0, 1); ax.set_ylim(0, 1.01); _axes(ax, _w("Found (recall)"), _w("Right when it says so (precision)"), "both", True, True); _legend(fig, L, list(models)); return fig
def calibration(y, p, bins=8, xlabel=None, ylabel=None, width="column", height=2.7):
    """when it says 70%, is it 70%? Dot size is the number of cases, ranges are 95%"""
    fig, ax = _fig(width, height); _use(y, p); Z = sorted(zip(p, y)); ax.plot([0, 1], [0, 1], color=SOFT, lw=.9, ls=(0, (4, 3))); G = {}
    for q, v in Z: G.setdefault(min(bins - 1, int(q * bins)), []).append((q, v))
    for g in G.values(): m = st.mean(q for q, _ in g); k = sum(v for _, v in g); f = k / len(g); ax.errorbar(m, f, yerr=_err(f, wilson(k, len(g))), fmt="none", ecolor=OURS, elinewidth=1); ax.scatter(m, f, s=14 + 130 * len(g) / len(Z), color=OURS, ec="white", lw=.8, zorder=3)
    ax.text(.3, .88, _w("too careful"), color=SOFT, ha="center"); ax.text(.72, .1, _w("too sure"), color=SOFT, ha="center"); ax.set_xlim(-.03, 1.03); ax.set_ylim(-.03, 1.03); ax.set_aspect("equal"); _axes(ax, xlabel or _w("Predicted"), ylabel or _w("Happened"), "both", True, True); return fig
def confusion(M, names, xlabel=None, ylabel=None, width="column", height=2.4):
    """what is mistaken for what. M: [[count]], rows = truth; colour = share of the row"""
    fig, ax = _fig(width, height); _use(*M); P = [[v / sum(r) for v in r] for r in M]; ax.imshow(P, cmap=BLUES, vmin=0, vmax=1, aspect="auto"); [ax.text(j, i, f"{_pct(P[i][j])}\n{_f(M[i][j], ',.0f')}", ha="center", va="center", color=_on(BLUES(P[i][j])), fontweight="bold" if i == j else None) for i in range(len(M)) for j in range(len(M))]
    k = range(len(names)); ax.set_xticks(k, names); ax.set_yticks(k, names); ax.tick_params(length=0); _quiet(ax, "left", "bottom"); [ax.axhline(i + .5, color="white", lw=2) or ax.axvline(i + .5, color="white", lw=2) for i in k[:-1]]; _axes(ax, xlabel or _w("Predicted"), ylabel or _w("Happened")); return fig


# ---------------------------------------------------------------- time, many measures
def calendar(values, xlabel, ylabel, bar, width="full", height=1.7, rows=None):
    """a rhythm over weeks. values: [amount per day] from day 1; None = no data"""
    n = -(-len(values) // 7); fig, ax = _fig(width, height); V = values + [None] * (7 * n - len(values)); _use([v for v in values if v is not None]); m = max(v for v in values if v is not None)
    for i, v in enumerate(V): ax.add_patch(FancyBboxPatch((i // 7 + .06, i % 7 + .06), .88, .88, boxstyle="round,pad=0,rounding_size=.12", fc="#F5F7FA" if v is None else BLUES(v / m), lw=0))
    ax.set_xlim(0, n); ax.set_ylim(7, 0); ax.set_xticks([i + .5 for i in range(n)], range(1, n + 1)); ax.set_yticks([q + .5 for q in (0, 2, 4, 6)], rows or [_w("day 1"), "3", "5", "7"]); ax.tick_params(length=0); _quiet(ax, "left", "bottom"); c = fig.colorbar(mpl.cm.ScalarMappable(mpl.colors.Normalize(0, m), BLUES), ax=ax, fraction=.02, pad=.01); c.outline.set_visible(False); c.set_label(bar); _axes(ax, xlabel, ylabel); return fig

def gantt(rows, xlabel, kinds, width="full", height=None):
    """when each was active. rows: [(name, [(start, end, kind number), ...])]"""
    fig, ax = _fig(width, height or .7 + .19 * len(rows)); H = {}
    for i, (n, S) in enumerate(rows):
        _use([s[:2] for s in S]); ax.plot([S[0][0], S[-1][1]], [i, i], color=LINE, lw=.8, zorder=1)
        for a, b, k in S: p = ax.barh(i, b - a, .62, left=a, color=COLOR[k], hatch=HATCH[k], edgecolor="white", lw=0, zorder=2); H.setdefault(k, p)
    ax.set_yticks(range(len(rows)), [r[0] for r in rows]); ax.set_ylim(len(rows) - .4, -.6); _axes(ax, xlabel, None, "x"); _quiet(ax, "left"); _legend(fig, [H[k] for k in sorted(H)], [kinds[k] for k in sorted(H)]); return fig

def bubble(points, xlabel, ylabel, size, sizes, logx=False, ypct=True, width="column", height=2.7):
    """three measures at once; read size only roughly. points: [dict(x, y, s, name="")]; sizes: values shown in the key"""
    fig, ax = _fig(width, height); m = max(p["s"] for p in points); f = lambda s: 420 * s / m
    for p in sorted(points, key=lambda p: -p["s"]):
        _use(p["x"], p["y"], p["s"]); ax.scatter(p["x"], p["y"], s=f(p["s"]), color=OURS, alpha=.5, ec="white", lw=.8)
        if p.get("name"): note(ax, p["x"], p["y"], p["name"], *p.get("at", (0, 0, "center")))
    if logx: X = [p["x"] for p in points]; _log(ax, min(X), max(X)); ax.set_xlim(min(X) * .8, max(X) * 1.5)
    H = [ax.scatter([], [], s=f(s), color=OURS, alpha=.5, ec="white") for s in sizes]; fig.legend(H, [f"{_f(s, ',g')}" for s in sizes], title=size, loc="outside right center", labelspacing=1.1, handletextpad=1, title_fontsize=8); _axes(ax, xlabel, ylabel, "both", ypct=ypct); ax.margins(y=.12); return fig

def contour(x, y, Z, xlabel, ylabel, bar, best=None, levels=8, width="column", height=2.6):
    """a smooth landscape over two settings. Z[row y][column x]; best=(x, y, "name")"""
    fig, ax = _fig(width, height); _use(x, y, *Z); c = ax.contourf(x, y, Z, levels, cmap=BLUES); ax.contour(x, y, Z, levels, colors="white", linewidths=.6); k = fig.colorbar(c, ax=ax, fraction=.05, pad=.02); k.outline.set_visible(False); k.set_label(bar); k.ax.tick_params(length=0)
    if best: ax.plot(*best[:2], "*", color=COLOR[1], ms=13, mec="white", mew=1); ax.annotate(best[2], best[:2], (9, 0), textcoords="offset points", va="center", fontweight="bold", bbox=dict(fc="white", ec="none", pad=1.5, alpha=.85))
    _axes(ax, xlabel, ylabel); return fig

DIV = LinearSegmentedColormap.from_list("div", ["#B8482A", "#F0B8A4", "#F2F3F5", "#A9C4E0", "#1F4E87"])
def correlogram(names, R, width=4.4, height=2.6, bar=None):
    """which measures move together: circle size and colour. R: full matrix"""
    fig, ax = _fig(width, height); n = len(names); _use(*R)
    for i in range(1, n):
        for j in range(i): v = R[i][j]; ax.add_patch(Circle((j, i), .46 * math.sqrt(abs(v)), fc=DIV((v + 1) / 2), lw=0)); ax.text(j, i, f"{_f(v, '.1f')}".replace("-", "−"), ha="center", va="center", color=_on(DIV((v + 1) / 2)) if abs(v) > .3 else INK, fontsize=7)
    ax.set_xlim(-.5, n - 1.5); ax.set_ylim(n - .5, .5); ax.set_aspect("equal"); ax.set_xticks(range(n - 1), names[:-1]); ax.set_yticks(range(1, n), names[1:]); ax.tick_params(length=0); _quiet(ax, "left", "bottom"); c = fig.colorbar(mpl.cm.ScalarMappable(mpl.colors.Normalize(-1, 1), DIV), ax=ax, fraction=.05, pad=.03, ticks=[-1, 0, 1]); c.outline.set_visible(False); c.set_label(bar or _w("Correlation")); return fig

def parallel(axes_, rows, ours=(), width="full", height=2.4):
    """how options differ over 4-8 measures with their own units. axes_: [(name, format, higher is better)]; rows: {name: [values]}; the best end is always on top"""
    fig, ax = _fig(width, height); k = len(axes_); E = [(min(v[i] for v in rows.values()), max(v[i] for v in rows.values())) for i in range(k)]; y = lambda i, v: (v - E[i][0]) / (E[i][1] - E[i][0]) if axes_[i][2] else (E[i][1] - v) / (E[i][1] - E[i][0])
    for n, v in rows.items(): _use(v); o = n in ours; c = COLOR[list(ours).index(n)] if o else LINE; Y = [y(i, q) for i, q in enumerate(v)]; ax.plot(range(k), Y, color=c, lw=2.2 if o else 1, marker=MARK[list(ours).index(n)] if o else None, ms=6, mec="white", zorder=3 if o else 1, clip_on=False, alpha=1 if o else .9); o and note(ax, k - 1, Y[-1], n, 9, 0, fontweight="bold")
    for i, (n, f, up) in enumerate(axes_): ax.axvline(i, color=SOFT, lw=.8, zorder=2); [ax.annotate(_s(f.format(E[i][up == bool(t)])), (i, t), (0, 7 if t else -7), textcoords="offset points", ha="center", va="bottom" if t else "top", color=SOFT) for t in (0, 1)]
    ax.set_xticks(range(k), [a[0] for a in axes_]); ax.tick_params(length=0, pad=16); ax.set_yticks([]); ax.set_ylim(0, 1.0); ax.set_xlim(-.25, k - .3); _quiet(ax, "left", "bottom"); ax.set_title(_w("best on top"), fontweight="normal", color=SOFT, pad=17, loc="right"); return fig

def lorenz(values, xlabel, ylabel, marks=(.1,), width="column", height=2.6):
    """how much of the total comes from the largest few. values: [amount per unit]"""
    fig, ax = _fig(width, height); V = sorted(values, reverse=True); _use(V); T = sum(V); c, X, Y = 0, [0], [0]
    for i, v in enumerate(V): c += v; X.append((i + 1) / len(V)); Y.append(c / T)
    ax.fill_between(X, X, Y, color=OURS, alpha=.12, lw=0); ax.plot(X, Y, color=OURS, lw=2); ax.plot([0, 1], [0, 1], color=SOFT, lw=.9, ls=(0, (4, 3))); ax.text(.66, .6, _w("all equal"), color=SOFT, va="top")
    for m in marks: k = max(1, round(m * len(V))); ax.plot(X[k], Y[k], "o", color=COLOR[1], ms=7, mec="white"); note(ax, X[k], Y[k], f"{_w('top')} {k}: {_pct(Y[k])}", 9, -3)
    ax.set_xlim(0, 1); ax.set_ylim(0, 1.01); _axes(ax, xlabel, ylabel, "both", True, True); return fig


# ---------------------------------------------------------------- diagrams and summaries
_ARROW = dict(arrowstyle="-|>,head_length=3.2,head_width=1.7", mutation_scale=1.6, lw=1.1, shrinkA=1, shrinkB=1)
def _tint(c, k=.12): return [1 - k + k * q for q in to_rgb(c)]
def _box(ax, x, y, w, h, title, text="", key=False, colour=0, z=2):
    """x, y = centre, all in inches"""
    c = COLOR[colour]; ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h, boxstyle="round,pad=0,rounding_size=.05", fc=_tint(c) if key else "white", ec=c if key else SOFT, lw=1.4 if key else .8, zorder=z))
    ax.text(x, y - (.075 if text else 0), title, ha="center", va="center", fontweight="bold", zorder=z + 1)
    if text: ax.text(x, y + .075, text, ha="center", va="center", color=INK, zorder=z + 1)
def _inch(width, height): fig, ax = _fig(width, height); W = WIDTH.get(width, width); ax.set_xlim(0, W); ax.set_ylim(height, 0); ax.axis("off"); return fig, ax, W

def layers(sources, levels, width="column", height=None):
    """what a system is built of, from the outside in. sources: [name]; levels: [dict(name, text="", parts=[names], key=False)]"""
    H = [.62 if l.get("parts") else .42 for l in levels]; h = height or .55 + sum(H) + .2 * len(H); fig, ax, W = _inch(width, h); n = len(sources); w = (W - .1) / n; m = W / 2
    for i, s in enumerate(sources): x = .05 + w * (i + .5); _box(ax, x, .2, w - .1, .3, s); ax.plot([x, x], [.35, .42], color=SOFT, lw=.8)
    ax.plot([.05 + w / 2, W - .05 - w / 2], [.42, .42], color=SOFT, lw=.8); y = .57; ax.add_patch(FancyArrowPatch((m, .42), (m, y), color=INK, **_ARROW))
    for i, (l, q) in enumerate(zip(levels, H)):
        p = l.get("parts") or []; c = COLOR[0]; k = l.get("key"); ax.add_patch(FancyBboxPatch((.05, y), W - .1, q, boxstyle="round,pad=0,rounding_size=.05", fc=_tint(c) if k else "#F5F7FA", ec=c if k else LINE, lw=1.4 if k else .8)); t = l.get("text")
        ax.text(m, y + (.13 if p else q / 2 - (.075 if t else 0)), l["name"] + (f": {t}" if p and t else ""), ha="center", va="center", fontweight="bold"); 
        if t and not p: ax.text(m, y + q / 2 + .075, t, ha="center", va="center")
        for j, s in enumerate(p): pw = (W - .3) / len(p); _box(ax, .15 + pw * (j + .5), y + .41, pw - .08, .27, s)
        y += q
        if i + 1 < len(levels): ax.add_patch(FancyArrowPatch((m, y), (m, y + .2), color=INK, **_ARROW)); y += .2
    return fig

def relations(nodes, edges, width="column", height=2.6, size=(.92, .3)):
    """things and how they relate, 4-10 things. nodes: {id: (name, x 0-1, y 0-1 from the top, key)}; edges: [(from, to, "relation")]"""
    fig, ax, W = _inch(width, height); w, h = size; P = {k: (w / 2 + .03 + n[1] * (W - w - .06), h / 2 + .03 + n[2] * (height - h - .06)) for k, n in nodes.items()}
    for a, b, t in edges:
        (x0, y0), (x1, y1) = P[a], P[b]; dx, dy = x1 - x0, y1 - y0; s = min(w / 2 / abs(dx) if dx else 9, h / 2 / abs(dy) if dy else 9); p, q = (x0 + dx * s, y0 + dy * s), (x1 - dx * s, y1 - dy * s)
        ax.add_patch(FancyArrowPatch(p, q, color=SOFT, **_ARROW)); ax.text((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, t, ha="center", va="center", bbox=dict(fc="white", ec="none", pad=1), zorder=4)
    for k, n in nodes.items(): _box(ax, *P[k], w, h, n[0], key=len(n) > 3 and n[3])
    return fig

def loop(center, steps, width="column", height=2.7):
    """work that comes back to its start, 3-6 steps. steps: [(name, text)]"""
    fig, ax, W = _inch(width, height); n = len(steps); w, h = 1.12, .42; cx, cy, a, b = W / 2, height / 2, W / 2 - w / 2 - .05, height / 2 - h / 2 - .05; at = lambda t: (cx + a * math.sin(t), cy - b * math.cos(t)); T = [2 * math.pi * i / n for i in range(n)]
    out = lambda t, i: abs(at(t)[0] - at(T[i])[0]) > w / 2 + .05 or abs(at(t)[1] - at(T[i])[1]) > h / 2 + .05
    for i in range(n):
        j = (i + 1) % n; e = T[i] + 2 * math.pi / n; S = [t for t in (T[i] + (e - T[i]) * k / 80 for k in range(81)) if out(t, i) and out(t, j)]; Q = [at(t) for t in S]; ax.add_patch(FancyArrowPatch(path=Path(Q, [1] + [2] * (len(Q) - 1)), color=INK, **{k: v for k, v in _ARROW.items() if "shrink" not in k}))
    ax.add_patch(Circle((cx, cy), .47, fc=COLOR[0], lw=0)); ax.text(cx, cy, center, ha="center", va="center", color="white", fontweight="bold", linespacing=1.15)
    for t, s in zip(T, steps): _box(ax, *at(t), w, h, *s)
    return fig

def priority(points, xlabel, ylabel, corners, split, xpct=False, ypct=True, width="column", height=2.7):
    """what first? Two measured scores and four corners. Scores must be measured, never guessed. points: [dict(x, y, name="", at=(dx, dy, ha))]; corners: (top left, top right, bottom left, bottom right), the first is the wanted one; split: (x, y)"""
    fig, ax = _fig(width, height); derived(split, "borders of the corners, chosen by hand"); _use(split); X = [p["x"] for p in points]; m = max(X) * 1.08; ax.set_xlim(0, m); ax.set_ylim(-.14, 1.16) if ypct else None; lo, hi = ax.get_ylim(); fx = split[0] / m; fy = (split[1] - lo) / (hi - lo)
    ax.add_patch(Rectangle((0, fy), fx, 1 - fy, transform=ax.transAxes, color=COLOR[2], alpha=.12, lw=0, zorder=0)); ax.axvline(split[0], color=LINE, lw=.9); ax.axhline(split[1], color=LINE, lw=.9)
    for (x, y, va), t in zip(((.02, .975, "top"), (.98, .975, "top"), (.02, .025, "bottom"), (.98, .025, "bottom")), corners): ax.text(x, y, t, transform=ax.transAxes, ha="left" if x < .5 else "right", va=va, color="#17695F" if t is corners[0] else SOFT, fontweight="bold" if t is corners[0] else None)
    for p in points:
        _use(p["x"], p["y"]); g = p["x"] <= split[0] and p["y"] >= split[1]; ax.plot(p["x"], p["y"], "o" if g else "D", color=COLOR[2] if g else OTHER, ms=6.5 if g else 5, mec="white", mew=.8)
        if p.get("name"): d = p.get("at", (6, 0, "left")); note(ax, p["x"], p["y"], p["name"], *d)
    ypct and ax.set_yticks([0, .25, .5, .75, 1]); _axes(ax, xlabel, ylabel, None, xpct, ypct); return fig

def before_after(rows, a_name=None, b_name=None, width="column", height=None):
    """what changed, a few key measures with their own units. rows: [(name, before, after, format, better: "lower" | "higher", unit of change: "%" relative | "pp")]"""
    h = height or .28 + .44 * len(rows); fig, ax, W = _inch(width, h); C = [W * .53, W * .73, W * .97]
    for x, t, ha in ((C[0], a_name or _w("Before"), "center"), (C[1], b_name or _w("After"), "center"), (C[2], _w("Change"), "right")): ax.text(x, .12, t, ha=ha, va="center", color=SOFT)
    for i, (n, a, b, f, better, u) in enumerate(rows):
        _use(a, b); y = .47 + .44 * i; good = (b < a) == (better == "lower"); c = COLOR[2] if good else COLOR[1]; ax.add_patch(FancyBboxPatch((.03, y - .18), W - .06, .36, boxstyle="round,pad=0,rounding_size=.05", fc="#F5F7FA", lw=0)); d = 100 * (b - a) if u == "pp" else 100 * (b - a) / a
        ax.text(.1, y, n, va="center"); ax.text(C[0], y, _s(f.format(a)), ha="center", va="center", color=SOFT, fontsize=10); ax.text(C[1], y, _s(f.format(b)), ha="center", va="center", fontweight="bold", fontsize=11); ax.add_patch(FancyArrowPatch((C[0] + .24, y), (C[1] - .24, y), color=LINE, **_ARROW)); ax.plot(C[2] - .53, y, "^" if b > a else "v", color=c, ms=5); ax.text(C[2], y, f"{_f(d, '+.0f')} {u}".replace("-", "−"), ha="right", va="center")
    return fig

def plan(tasks, xlabel, now=None, width="full", height=None):
    """what is planned and how far it is. tasks: [(name, start, end, share done)]; now: position of today"""
    fig, ax = _fig(width, height or .55 + .24 * len(tasks))
    for i, (n, a, b, d) in enumerate(tasks): _use(a, b, d); ax.barh(i, b - a, .58, left=a, color=_tint(OURS, .25), lw=0); ax.barh(i, (b - a) * d, .58, left=a, color=OURS, lw=0); note(ax, b, i, _pct(d), 5, zorder=5, bbox=dict(fc="white", ec="none", pad=1))
    if now is not None: _use(now); ax.axvline(now, color=COLOR[1], lw=1.2, zorder=0); ax.annotate(_w("today"), (now, 1), (0, 2), xycoords=("data", "axes fraction"), textcoords="offset points", ha="center", va="bottom", color=SOFT)
    ax.set_yticks(range(len(tasks)), [t[0] for t in tasks]); ax.set_ylim(len(tasks) - .5, -.55); ax.set_xlim(min(t[1] for t in tasks), max(t[2] for t in tasks) * 1.06); _axes(ax, xlabel, None, "x"); _quiet(ax, "left"); return fig

def dashboard(kpis, x, y, xlabel, ylabel, pct=True, width="full", height=2.2):
    """key figures and the one trend behind them. kpis: [(label, value, format)]"""
    fig, ax = plt.subplots(figsize=(WIDTH.get(width, width), height)); fig.set_layout_engine("none"); W = WIDTH.get(width, width); ax.set_position([.42, .2, .55, .7])
    for i, (l, v, f) in enumerate(kpis):
        _use(v); h = .94 / len(kpis); y0 = .97 - h * (i + 1); fig.patches.append(FancyBboxPatch((.012, y0 + .02), .3, h - .04, boxstyle="round,pad=0,rounding_size=.012", mutation_aspect=W / height, transform=fig.transFigure, fc="#F5F7FA", ec="none")); fig.text(.03, y0 + h / 2, _s(f.format(v)), fontsize=15, fontweight="bold", va="center"); fig.text(.3, y0 + h / 2, l, va="center", ha="right", color=INK)
    _use(y); P = range(len(x)); ax.fill_between(P, 0, y, color=OURS, alpha=.1, lw=0); ax.plot(P, y, "o-", color=OURS, lw=2, ms=6, mec="white", mew=1, clip_on=False)
    for i in P: note(ax, i, y[i], _pct(y[i]) if pct else f"{_f(y[i], 'g')}", 0, 8, "center", "bottom")
    ax.set_xticks(P, x); ax.set_ylim(0, max(y) * 1.22); _axes(ax, xlabel, ylabel, "y", ypct=pct); _quiet(ax, "left"); return fig

def log(events, width="column", height=None):
    """one case told step by step, up to 9 steps. events: [(when, title, text, colour number or None)]"""
    h = .1 + .36 * len(events); fig, ax, W = _inch(width, height or h); x = W * .2; ax.plot([x, x], [.22, .22 + .36 * (len(events) - 1)], color=LINE, lw=1.6)
    for i, (w, t, s, c) in enumerate(events): y = .22 + .36 * i; ax.plot(x, y, MARK[c] if c is not None else "o", color=COLOR[c] if c is not None else "white", mec="white" if c is not None else SOFT, ms=9, mew=1.2); ax.text(x - .16, y, w, ha="right", va="center", color=SOFT); ax.text(x + .18, y - (.07 if s else 0), t, va="center", fontweight="bold"); s and ax.text(x + .18, y + .08, s, va="center")
    return fig


# ---------------------------------------------------------------- checks
def _marks(a):
    """(points in pixels, colour, drawn as marks?, artist) of what stands at data positions"""
    out = []
    for l in a.lines:
        if l.get_visible() and l.get_transform() == a.transData and l.get_gid() != "reference": out.append((l.get_transform().transform(l.get_xydata()), mpl.colors.to_hex(l.get_color()), l.get_marker() not in ("None", None, "", " ", "|", "_"), l))
    for c in a.collections:
        if not c.get_visible() or c.get_gid() == "reference": continue
        if hasattr(c, "get_segments") and c.get_transform() == a.transData:
            col = c.get_color(); out += [(a.transData.transform(g), mpl.colors.to_hex(col[i % len(col)]), False, c) for i, g in enumerate(c.get_segments()) if len(g) and len(col)]
        elif isinstance(c, mpl.collections.PathCollection) and c.get_offset_transform() == a.transData and len(c.get_offsets()):
            f = c.get_facecolor(); o = a.transData.transform(c.get_offsets()); out += [(o[i:i + 1], mpl.colors.to_hex(f[i % len(f)]) if len(f) else "", True, c) for i in range(len(o))]
    return [(g[[bool(q[0] - q[0] == 0 and q[1] - q[1] == 0) for q in g]], *k) for g, *k in out if len(g)]

def _cut(a):
    """a line, range or mark that is partly inside the axes and runs out of them: the reader would take the edge for its end"""
    b = a.bbox; bad = []
    for g, _, _, art in _marks(a):
        if not len(g) or not art.get_clip_on(): continue
        out = [q for q in g if q[0] < b.x0 - 1 or q[0] > b.x1 + 1 or q[1] < b.y0 - 1 or q[1] > b.y1 + 1]
        if out and (len(out) < len(g) or len(g) > 1 and Path(g).intersects_bbox(b, filled=False)):
            x, y = a.transData.inverted().transform(out[0]); bad.append(f"a line or range runs out of the axes and is cut, it goes to ({x:.3g}, {y:.3g}): widen the axis limits")
    return bad

def _covered(a, px):
    """how many marks lie more than half under a mark of another series"""
    M = [(q, c, l.get_markersize() * px) for g, c, m, l in _marks(a) if m and isinstance(l, mpl.lines.Line2D) for q in g]
    return 0 if len(M) > 80 else sum(any(c != k and math.dist(p, q) < max(s, z) / 2 for q, k, z in M) for p, c, s in M)

def _strays(a, r, px):
    """a name that is nearer to a mark of another colour than to its own"""
    M = [(q, c) for g, c, m, _ in _marks(a) if m for q in g]; bad = []
    for t in a.texts:
        if not isinstance(t, mpl.text.Annotation) or t.xycoords != "data" or t.arrow_patch or not t.get_text().strip(): continue
        o = a.transData.transform((a.convert_xunits(t.xy[0]), a.convert_yunits(t.xy[1]))); own = {c for q, c in M if math.dist(q, o) < px}
        b = mpl.text.Text.get_window_extent(t, r); d = lambda q: math.hypot(max(b.x0 - q[0], 0, q[0] - b.x1), max(b.y0 - q[1], 0, q[1] - b.y1))
        if own and any(d(q) < d(o) - px and c not in own for q, c in M): bad.append(f"name nearer to a mark of another colour than to its own: {t.get_text()!r}")
    return bad

def problems(fig, smallest=7):
    fig.canvas.draw(); r = fig.canvas.get_renderer(); F = fig.bbox; T = []; out = []; hidden = set()
    for a in fig.axes:
        for ax in (a.xaxis, a.yaxis):
            lo, hi = sorted(ax.get_view_interval()); e = (hi - lo) * 1e-6
            hidden |= {id(l) for k in ax.get_major_ticks() + ax.get_minor_ticks() if not lo - e <= k.get_loc() <= hi + e for l in (k.label1, k.label2)}
    for t in fig.findobj(mpl.text.Text):
        if id(t) in hidden or not t.get_visible() or not t.get_text().strip(): continue
        b = t.get_window_extent(r); a = t.axes
        if a is not None and (not a.get_visible() or b.width == 0): continue
        T.append((t.get_text().replace("\n", " "), b, t.get_fontsize()))
    for i, (s, b, z) in enumerate(T):
        if z < smallest: out.append(f"text under {smallest} pt: {s!r}")
        if b.x0 < F.x0 - 1 or b.x1 > F.x1 + 1 or b.y0 < F.y0 - 1 or b.y1 > F.y1 + 1: out.append(f"text cut at the edge: {s!r}")
        for s2, b2, _ in T[i + 1:]:
            if b.shrunk(.97, .86).overlaps(b2.shrunk(.97, .86)) : out.append(f"texts touch: {s!r} / {s2!r}")
    for a in fig.axes:
        if a.get_visible() and a.name == "rectilinear": out += _cut(a) + _strays(a, r, fig.dpi / 72)
        L = [l.get_transform().transform(l.get_xydata()) for l in a.lines if l.get_visible()]
        L += [c.get_transform().transform(g) for c in a.collections if hasattr(c, "get_segments") for g in c.get_segments()]
        for t in a.texts:
            if t.get_bbox_patch() or not t.get_text().strip(): continue
            b = mpl.text.Text.get_window_extent(t, r).shrunk(.97, .86)
            if any(Path(g).intersects_bbox(b, filled=False) if len(g) > 1 else b.contains(*g[0]) for g in L if len(g)): out.append(f"text lies on a line or mark: {t.get_text()!r}")
    _shown[:] = dict.fromkeys(s for s, _, _ in T if any(q.isalpha() for q in s))
    lost = [v for v in _used if v not in _seen]
    if lost: out.append(f"{len(lost)} numbers are in no file read(): {sorted(set(lost))[:6]}")
    return out

def save(fig, name, dpi=300, smallest=7):
    """writes the files only when every check passes; name.check.txt lists the drawn numbers and how computed ones were made"""
    global _used, _how
    bad = problems(fig, smallest)
    if bad: _used, _how = [], []; plt.close(fig); raise SystemExit(f"{name}: " + "; ".join(bad))
    k = sum(_covered(a, fig.dpi / 72) for a in fig.axes if a.get_visible() and a.name == "rectilinear"); warn = f"WARNING: {k} marks lie more than half under a mark of another series: add a zoom panel, or fewer series\n" if k else ""
    if warn: print(f"{name}: {warn}", end="")
    for e in ("pdf", "svg", "png"): fig.savefig(f"{name}.{e}", dpi=dpi)
    im = plt.imread(f"{name}.png")[..., :3] @ [.299, .587, .114]; plt.imsave(f"{name}-grey.png", im, cmap="gray", vmin=0, vmax=1)
    vals = sorted(set(_used)); pathlib.Path(f"{name}.check.txt").write_text(encoding="utf-8", data=f"{len(_used)} numbers drawn, all found in the files read or computed as written here\n" + warn + "".join(f"computed: {h}\n" for h in dict.fromkeys(_how)) + "values: " + ", ".join(f"{v:g}" for v in vals[:400]) + ("\n" if len(vals) <= 400 else f" ... {len(vals) - 400} more\n")
        + "words in the figure that are not names in the files (a renamed series must be explained in the caption): " + " | ".join(s for s in _shown if _plain(s) not in _names) + "\n")
    _used, _how = [], []; plt.close(fig)

look()
```

```python
# file: examples.py
"""One working call of every function. All numbers here are MADE UP by the lines below, to show the calls; never use them as results."""
import csv, math, os, random, statistics as st, sys
from figkit import *
R = random.Random(7); ONLY = sys.argv[1:]; os.makedirs("examples", exist_ok=True); os.chdir("examples")
def made(name, head, rows):
    with open(name, "w", newline="", encoding="utf-8") as f: csv.writer(f).writerows([head, *rows])
    return read(name)
M = made("methods.csv", ["method", "gain", "gain_low", "gain_high", "cost", "cost_low", "cost_high", "minutes"], [["Ours", .42, .36, .48, .06, .03, .09, 3.1], ["Rule-based", .25, .2, .31, .04, .02, .07, 1.2], ["Large model", .47, .4, .53, .19, .14, .25, 9.4], ["Small model", .31, .26, .37, .12, .08, .17, 2.2]])
C = made("runs.csv", ["unit", "group", "day", "minutes", "ok"], [[f"Unit {i % 24 + 1}", "ABC"[i % 3], i // 12, round(math.exp(R.gauss(1.2 + .4 * (i % 3), .6)), 2), int(R.random() < .35 + .15 * (i % 3))] for i in range(720)])
G = lambda k, q: [r[k] for r in C if r["group"] == q]; by = lambda k: {u: [r[k] for r in C if r["unit"] == u] for u in dict.fromkeys(r["unit"] for r in C)}
ranges = lambda r, k: (r[k], (r[k + "_low"], r[k + "_high"]))
def made_up(v): return [made_up(q) for q in v] if isinstance(v, list) and isinstance(v[0], list) else derived(v, "made-up example")
def draw(name, make):
    if not ONLY or name in ONLY: save(make(), name); print("ok", name)

#: grouped_bars
draw("grouped_bars", lambda: grouped_bars([r["method"].replace(" ", "\n") for r in M], {"Gain": [ranges(r, "gain") for r in M], "Cost": [ranges(r, "cost") for r in M]}, "Share of cases"))
#: intervals
draw("intervals", lambda: intervals([(r["method"], *ranges(r, "gain")) for r in M], "Gain"))
#: tradeoff
draw("tradeoff", lambda: tradeoff([dict(x=r["gain"], y=r["cost"], name=r["method"], xr=ranges(r, "gain")[1], yr=ranges(r, "cost")[1], group=0 if r["method"] == "Ours" else None, ours=r["method"] == "Ours", at=(-6, 10, "right") if r["method"] == "Rule-based" else (5, 8, "left")) for r in M], "Gain", "Cost", xlim=(0, .65), ylim=(0, .3)))
#: bands
draw("bands", lambda: bands(made_up([1, 2, 4, 8]), {"Ours": made_up([[.2, .31, .38, .42], [.16, .27, .34, .37], [.24, .35, .43, .47]]), "Baseline": made_up([[.12, .17, .2, .22], [.09, .13, .16, .18], [.15, .21, .24, .26]])}, "Number of examples", "Gain"))
draw("line", lambda: bands(["Q1", "Q2", "Q3", "Q4"], {"Done in a day": made_up([.42, .47, .55, .61])}, "Quarter", "Share of requests"))
#: shares
draw("shares", lambda: shares([(f"Group {q}", [derived(sum(G("ok", q)), "ok counted"), derived(len(G("ok", q)) - sum(G("ok", q)), "not ok counted")]) for q in "ABC"], ["Worked", "Failed"], "Share of runs"))
#: heatmap
draw("heatmap", lambda: heatmap(["low", "middle", "high"], ["1", "2", "4", "8"], made_up([[.1, .2, .26, .3], [.15, .28, .42, .33], [.12, .2, .3, .25]]), "Batch size", "Learning rate", best=(1, 2), bar="Gain"))
#: raincloud
draw("raincloud", lambda: raincloud({f"Group {q}": G("minutes", q) for q in "ABC"}, "Minutes (log scale)", log=True, unit=" min"))
#: multiples
draw("multiples", lambda: multiples({u: (made_up(list(range(1, 31))), derived([sum(v[:k]) / k for k in range(1, 31)], "running share that worked")) for u, v in list(by("ok").items())[:6]}, "Runs so far", "Share that worked"))
#: timeline
draw("timeline", lambda: timeline([(u, [(made_up(i + 1), v) for i, v in enumerate(x)]) for u, x in list(by("ok").items())[:4]], {1: ("Worked", 0), 0: ("Failed", 1)}, "Run number"))
#: slope
draw("slope", lambda: slope([(r["method"], r["gain"], r["cost"]) for r in M if r["method"] != "Small model"], "Gain", "Cost", ours=("Ours",), nudge={"Ours": (-5, -3), "Large model": (5, 0), "Rule-based": (0, -7)}))
#: dumbbell
draw("dumbbell", lambda: dumbbell([(r["method"], r["cost"], r["gain"]) for r in M], "Cost", "Gain", "Share of cases"))
#: sorted_units
draw("sorted_units", lambda: sorted_units(derived([sum(v) / len(v) for v in by("ok").values()], "share that worked per unit"), "Units, sorted", "Share that worked"))
#: radar
draw("radar", lambda: radar(["Accuracy", "Speed", "Coverage", "Safety"], {"Ours": made_up([.8, .7, .75, .9]), "Baseline": made_up([.7, .9, .5, .6])}))
#: overview
draw("overview", lambda: overview({"a": dict(x=12, y=9, w=20, h=11, title="Input", text="documents"), "b": dict(x=50, y=9, w=24, h=11, title="Our step", text="choose, then check", key=True), "c": dict(x=88, y=9, w=20, h=11, title="Output", text="answer")}, [("a", "b", "text", {}), ("b", "c", "result", {}), ("c", "b", "feedback", dict(side="under", back=True, dy=2, arm=4))], height=1.6, size=(100, 22)))
#: lollipop
draw("lollipop", lambda: lollipop(sorted(((r["method"], r["gain"]) for r in M), key=lambda t: -t[1]), "Gain", ours=("Ours",)))
#: forest wilson
def forest_example():
    k = [(f"Group {q}", sum(G("ok", q)), len(G("ok", q))) for q in "ABC"]; a, n = sum(x[1] for x in k), sum(x[2] for x in k); s = lambda a, n: (derived(a / n, "share that worked"), derived(wilson(a, n), "95% Wilson range"))
    return forest([(g, *s(a, n), derived(n, "runs counted")) for g, a, n in k], ("All", *s(a, n)), "Share that worked", count="runs")
draw("forest", forest_example)
#: diverging
draw("diverging", lambda: diverging([(r["method"], derived(r["gain"] - M[0]["gain"], "gain minus gain of Ours")) for r in M[1:]], "Points against Ours", "worse", "better"))
#: bump
draw("bump", lambda: bump(["2023", "2024", "2025", "2026"], {"Ours": made_up([4, 3, 1, 1]), "Rule-based": made_up([1, 2, 3, 4]), "Large model": made_up([2, 1, 2, 2]), "Small model": made_up([3, 4, 4, 3])}, "Year", ours=("Ours",)))
#: critical_difference
draw("critical_difference", lambda: critical_difference({"Ours": made_up(1.6), "Large model": made_up(1.9), "Small model": made_up(2.9), "Rule-based": made_up(3.6)}, 20))
#: effect
draw("effect", lambda: effect(("Group A", G("minutes", "A")), ("Group C", G("minutes", "C")), "Minutes", log=True))
#: waterfall
draw("waterfall", lambda: waterfall([("All runs", derived(len(C), "rows"), "total"), ("Failed", derived(sum(r["ok"] for r in C) - len(C), "minus failed"), "step"), ("Worked", derived(sum(r["ok"] for r in C), "worked"), "total")], "Runs"))
#: ridgeline
draw("ridgeline", lambda: ridgeline(dict(sorted(((u, v) for u, v in list(by("minutes").items())[:7]), key=lambda t: st.median(t[1]))), "Minutes (log scale)", log=True))
#: ecdf
draw("ecdf", lambda: ecdf({f"Group {q}": G("minutes", q) for q in "ABC"}, "Minutes (log scale)", log=True, at=.5))
#: boxes
draw("boxes", lambda: boxes({f"Group {q}": G("minutes", q) for q in "ABC"}, "Minutes (log scale)", log=True))
#: violin
draw("violin", lambda: boxes({f"Group {q}": G("minutes", q) for q in "ABC"}, "Minutes (log scale)", log=True, kind="violin"))
#: histogram
draw("histogram", lambda: histogram({f"Group {q}": [v for v in G("minutes", q) if v <= 20] for q in "ABC"}, list(range(0, 21, 2)), "Minutes (up to 20)", "Runs"))
#: beeswarm
draw("beeswarm", lambda: beeswarm({f"Group {q}": derived([sum(v) / len(v) for u, v in by("ok").items() if (int(u[5:]) - 1) % 3 == i], "share that worked per unit") for i, q in enumerate("ABC")}, "Share that worked"))
#: hexbin
draw("hexbin", lambda: hexbin([r["day"] for r in C], [r["minutes"] for r in C], "Day", "Minutes (log scale)", count="Runs", logy=True))
#: joint
draw("joint", lambda: joint(derived([st.median(v) for v in by("minutes").values()], "median minutes per unit"), derived([sum(v) / len(v) for v in by("ok").values()], "share that worked per unit"), "Minutes (median)", "Share that worked", ypct=True))
#: survival
def survival_example():
    S = {f"Group {q}": [(round(r["minutes"]) + 1, r["ok"]) for r in C if r["group"] == q] for q in "AC"}; derived([x for v in S.values() for t in v for x in t], "minutes rounded up; 1 = done, 0 = still open"); return survival(S, "Minutes", "Still open", xmax=20)
draw("survival", survival_example)
#: sankey
draw("sankey", lambda: sankey(made_up([[60, 20, 5], [15, 50, 10], [5, 10, 25]]), ["Good", "Fair", "Poor"], ("First test", "Second test")))
#: upset
draw("upset", lambda: upset({"Worked at once": {u for u, v in by("ok").items() if v[0]}, "Worked at the end": {u for u, v in by("ok").items() if v[-1]}, "Over 5 minutes": {u for u, v in by("minutes").items() if st.median(v) > 5}, "Mostly worked": {u for u, v in by("ok").items() if sum(v) / len(v) > .5}}, "Units"))
#: states
draw("states", lambda: states(["Good", "Fair", "Poor"], made_up([[.7, .2, .1], [.2, .65, .15], [.1, .3, .6]])))
#: chord
draw("chord", lambda: chord(made_up([[60, 20, 5], [15, 50, 10], [5, 10, 25]]), ["Good", "Fair", "Poor"]))
#: treemap
draw("treemap", lambda: treemap([(n, made_up(v)) for n, v in (("Search", 420), ("Vision", 260), ("Speech", 120), ("Planning", 90), ("Robots", 60), ("Other", 40))], width="full"))
#: waffle
draw("waffle", lambda: waffle([("Worked", made_up(62)), ("Failed", made_up(30)), ("Stopped", made_up(8))]))
#: mosaic
draw("mosaic", lambda: mosaic([("Small", made_up([30, 20])), ("Middle", made_up([80, 40])), ("Large", made_up([150, 30]))], ["Worked", "Failed"], "Size of the project, width = number of runs"))
#: stream
draw("stream", lambda: stream(made_up(list(range(12))), {"Search": made_up([5, 6, 8, 9, 12, 14, 13, 12, 14, 16, 18, 19]), "Vision": made_up([3, 4, 4, 6, 7, 7, 9, 10, 9, 8, 8, 9])}, "Month", "Papers"))
#: roc precision_recall calibration
P = [min(.99, max(.01, .5 * r["ok"] + .25 + R.gauss(0, .2))) for r in C]; Q = [min(.99, max(.01, .25 * r["ok"] + .35 + R.gauss(0, .25))) for r in C]; Y = [r["ok"] for r in C]
def scores(): derived(P + Q, "made-up scores"); return {"Ours": P, "Baseline": Q}
draw("roc", lambda: roc(scores(), Y, width=4.6))
draw("precision_recall", lambda: precision_recall(scores(), Y))
draw("calibration", lambda: calibration(Y, scores()["Ours"]))
#: confusion
draw("confusion", lambda: confusion(made_up([[60, 20, 5], [15, 50, 10], [5, 10, 25]]), ["Good", "Fair", "Poor"]))
#: calendar
draw("calendar", lambda: calendar(made_up([(d * 7) % 11 + (0 if d % 7 > 4 else 6) for d in range(70)]), "Week", None, "Runs"))
#: gantt
draw("gantt", lambda: gantt([("Unit 1", [(made_up(0), made_up(6), 0), (made_up(9), made_up(14), 1)]), ("Unit 2", [(made_up(2), made_up(11), 0)]), ("Unit 3", [(made_up(5), made_up(8), 1), (made_up(10), made_up(16), 0)])], "Day", ["Mostly worked", "Mostly failed"]))
#: bubble
draw("bubble", lambda: bubble([dict(x=r["minutes"], y=r["gain"], s=derived(r["cost"] * 1000, "cost x 1000"), name=r["method"], at=(0, 14, "center")) for r in M], "Minutes", "Gain", "Cost", [50, 100, 200], width=4.4))
#: contour
draw("contour", lambda: contour(made_up(list(range(1, 9))), made_up(list(range(1, 7))), made_up([[round(9 - (x - 4) ** 2 / 3 - (y - 3) ** 2 / 2, 2) for x in range(1, 9)] for y in range(1, 7)]), "Setting A", "Setting B", "Gain", best=(4, 3, "chosen")))
#: correlogram
draw("correlogram", lambda: correlogram(["Gain", "Cost", "Time", "Size"], made_up([[1, .4, .6, .7], [.4, 1, .8, .5], [.6, .8, 1, -.3], [.7, .5, -.3, 1]])))
#: parallel
draw("parallel", lambda: parallel([("Gain", "{:.0%}", True), ("Cost", "{:.0%}", False), ("Minutes", "{:.1f}", False)], {r["method"]: [r["gain"], r["cost"], r["minutes"]] for r in M}, ours=("Ours",)))
#: lorenz
draw("lorenz", lambda: lorenz(made_up([round(1000 / (k + 1) ** 1.1) for k in range(40)]), "Projects, largest first", "Share of all runs", marks=(.05, .25)))
#: layers
draw("layers", lambda: layers(["Files", "Web", "Messages"], [dict(name="Intake", text="clean and sort"), dict(name="Core", parts=["Plan", "Act", "Check"], key=True), dict(name="Store", text="notes and results")]))
#: relations
draw("relations", lambda: relations({"o": ("Person", .5, 0, True), "a": ("Assistant", .5, .5, True), "n": ("Notes", 1, .5), "r": ("Report", .5, 1)}, [("o", "a", "asks"), ("a", "n", "writes"), ("a", "r", "makes")]))
#: loop
draw("loop", lambda: loop("Assistant", [("Look", "what is new"), ("Decide", "act or not"), ("Act", "do the work"), ("Learn", "keep notes")]))
#: priority
draw("priority", lambda: priority([dict(x=made_up(x), y=made_up(y), name=n) for n, x, y in (("Cache", 2, .8), ("Retry", 3, .3), ("New model", 9, .75), ("Rewrite", 8, .25))], "Days of work (measured)", "Runs it would fix", ("do first", "plan it", "when idle", "leave it"), (5, .5)))
#: before_after
draw("before_after", lambda: before_after([("Minutes per run", made_up(9.4), made_up(3.1), "{:.1f}", "lower", "%"), ("Runs that worked", made_up(.52), made_up(.71), "{:.0%}", "higher", "pp")]))
#: plan
draw("plan", lambda: plan([(n, made_up(a), made_up(b), made_up(d)) for n, a, b, d in (("Collect data", 0, 2, 1.), ("Pilot", 1, 4, .8), ("Main study", 3, 7, .3), ("Write paper", 6, 9, 0.))], "Week", now=made_up(4.2)))
#: dashboard
draw("dashboard", lambda: dashboard([("runs", derived(len(C), "rows"), "{:,.0f}"), ("worked", derived(sum(r["ok"] for r in C) / len(C), "share"), "{:.0%}")], ["Q1", "Q2", "Q3", "Q4"], made_up([.42, .47, .55, .61]), "Quarter", "Share that worked"))
#: log
draw("log", lambda: log([("09:00", "Started", "new request", 0), ("09:04", "Stopped", "file was missing", 1), ("09:10", "Finished", "after one repair", 0)]))
```

```python
# file: webkit.py
"""Interactive charts for a web page or HTML report: one offline .html file. Python's standard library only.
    python3 webkit.py example [KIND]        prints a working page.json (made-up numbers; no KIND: lists the 12 kinds)
    python3 webkit.py build PAGE.json       writes PAGE.html next to it, or REFUSED and why
page.json: {"title", "lang": "en" or "vi", "sources": ["data.csv"], "derived": {"19": "61 - 42"}, "charts": [{"kind", "title", "note", "data"}]}
Every number drawn must be in a source file (csv, tsv, txt, md, json, xlsx; 0.42 also counts as 42) or in derived.
"""
import csv, html, io, json, pathlib, re, shutil, subprocess, sys, zipfile

RENDER = r"""const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const N=(v,min=-1e9,max=1e9)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Invalid number: expected '+min+'–'+max);return v};
const A=(v,min=1,max=12)=>{if(!Array.isArray(v)||v.length<min||v.length>max)throw Error('Expected array with '+min+'–'+max+' entries');return v};
const S=v=>{if(typeof v!=='string'||v.length>140)throw Error('Expected text, max 140 characters');return v};
function render(id,d,opt={}){
 const L=opt.words||(x=>x),F=v=>typeof v==='number'?(opt.comma?String(v).replace('.',','):String(v)):v;
 const dark=!!opt.dark,accent=opt.accent||'#e46722',bg=dark?'#161c23':'#ffffff',ink=dark?'#e9edf2':'#202a35',muted=dark?'#aab6c5':'#657381',line=dark?'#354252':'#dce3ea',soft=dark?'#232d38':'#f5f7fa',blue='#4285bd',green='#269473',bad='#d05d58',palette=[accent,blue,green,'#9273c2','#8898a8'];
 let w=900,h=500,b='',i=0;
 const t=(x,y,s,size=15,fill=ink,anchor='start',weight=500)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'" font-weight="'+weight+'">'+E(s)+'</text>';
 const tx=(x,y,s,max=28,size=15,fill=ink,anchor='middle',weight=600)=>{
  S(s);let words=s.split(/\s+/),rows=[''];for(let word of words){if((rows.at(-1)+' '+word).trim().length>max&&rows.at(-1))rows.push(word);else rows[rows.length-1]=(rows.at(-1)+' '+word).trim()}
  if(rows.length>3)rows=rows.slice(0,2).concat(rows.slice(2).join(' ').slice(0,max-1)+'…');
  return rows.map((r,j)=>t(x,y+(j-(rows.length-1)/2)*(size+3),r.length>max+5?r.slice(0,max+4)+'…':r,size,fill,anchor,weight)).join('');
 };
 const rect=(x,y,W,H,fill=soft,stroke=line,r=10,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+W+'" height="'+H+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
 const path=(d,stroke=line,sw=1.5,extra='')=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+sw+'" '+extra+'/>';
 const cir=(x,y,r,fill,stroke='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
 const arrow=(d,c=accent)=>path(d,c,2,'marker-end="url(#arrow'+(opt.uid||'')+')"');
 const hotspot=(s,tip)=>'<g tabindex="0" role="button" data-tip="'+E(tip)+'" style="cursor:pointer"><title>'+E(tip)+'</title>'+s+'</g>';
 const node=(x,y,W,H,label,detail='',active=false)=>hotspot(rect(x,y,W,H,active?accent:soft,active?accent:line)+tx(x+W/2,y+H/2+(detail?-8:5),label,Math.floor(W/8),15,active?'#fff':ink)+ (detail?tx(x+W/2,y+H/2+16,detail,Math.floor(W/7),12,active?'#fff':muted,'middle',400):''),label+(detail?' — '+detail:''));
 switch(id){
 case 'workflow':{
  const steps=A(d.steps,3,8).map(S),last=steps.length-1;h=steps.length*92+96;
  b+=t(450,30,S(d.subtitle),13,muted,'middle');steps.forEach((s,j)=>{let y=52+j*92;if(j<last)b+=arrow('M450 '+(y+62)+' V'+(y+90));b+=node(280,y,340,62,s,(d.notes||[])[j]||'',opt.step===j);});
  let y=52+(last-1)*92;b+=arrow('M620 '+(y+31)+' H790 V'+(y-61)+' H622');b+=tx(800,y-15,S(d.retry),12,13,muted,'start');break}
 case 'architecture':{
  const sources=A(d.sources,1,6),layers=A(d.layers,1,6);let y=110;b+=sources.map((s,j)=>node(28+j*(844/sources.length),20,844/sources.length-12,58,S(s))).join('');
  sources.forEach((s,j)=>b+=path('M'+(28+j*(844/sources.length)+(844/sources.length-12)/2)+' 78 V92 H450',line,1.8));b+=arrow('M450 92 V108');
  layers.forEach((l,j)=>{let children=l.children?A(l.children,1,4):[],H=children.length?134:72;b+=node(100,y,700,H,S(l.name),S(l.detail),false);if(children.length){b+=rect(101,y+1,698,H-2,soft,line);b+=tx(450,y+27,l.name,60,17);b+=tx(450,y+49,l.detail,85,12,muted);children.forEach((c,k)=>b+=node(118+k*(664/children.length),y+68,664/children.length-12,49,S(c)));}y+=H;if(j<layers.length-1){b+=arrow('M450 '+y+' V'+(y+28));y+=30}});h=y+24;break}
 case 'dashboard':{
  const ks=A(d.kpis,1,5),labels=A(d.labels,2,12),series=A(d.series,1,5),s=series[clamp(opt.series||0,0,series.length-1)],max=N(s.max,.001),vals=A(s.values,labels.length,labels.length).map(v=>N(v,0,max));h=470;
  ks.forEach((k,j)=>{let x=25+j*850/ks.length,W=850/ks.length-10;b+=rect(x,22,W,94,soft,line)+tx(x+15,45,S(k.label),Math.floor(W/7),13,muted,'start')+t(x+15,93,S(k.value),31,ink,'start',750)});
  b+=t(50,153,S(s.name),17,ink,'start',700);let X=80,Y=400,W=770,H=210;
  for(let j=0;j<=4;j++){let y=Y-j*H/4;b+=path('M'+X+' '+y+' H'+(X+W))+t(X-12,y+4,F(+(max*j/4).toFixed(2))+S(s.unit),12,muted,'end')}
  let pts=vals.map((v,j)=>[X+j*W/(vals.length-1),Y-v/max*H]);b+='<polygon points="'+X+','+Y+' '+pts.map(p=>p.join(',')).join(' ')+' '+(X+W)+','+Y+'" fill="'+accent+'" fill-opacity=".09"/><polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" stroke="'+accent+'" stroke-width="3" fill="none" stroke-linejoin="round"/>';
  pts.forEach(([x,y],j)=>b+=hotspot(cir(x,y,5,accent)+t(x,y-13,F(vals[j])+s.unit,13,ink,'middle')+t(x,427,S(labels[j]),12,muted,'middle'),labels[j]+': '+F(vals[j])+s.unit));break}
 case 'graph':{
  const ns=A(d.nodes,2,20),es=A(d.edges,1,35),map=new Map();ns.forEach(n=>{S(n.id);S(n.label);N(n.x,80,820);N(n.y,30,465);if(map.has(n.id))throw Error('Duplicate node id');map.set(n.id,n)});
  es.forEach(e=>{A(e,3,3);let a=map.get(e[0]),c=map.get(e[1]);if(!a||!c||a===c)throw Error('Edge needs two existing distinct nodes');let dx=c.x-a.x,dy=c.y-a.y,L=Math.hypot(dx,dy);if(L<1)throw Error('Nodes overlap');let k=Math.min(38/L,.35);b+=arrow('M'+(a.x+dx*k)+' '+(a.y+dy*k)+' L'+(c.x-dx*k)+' '+(c.y-dy*k));b+=rect((a.x+c.x)/2-44,(a.y+c.y)/2-12,88,24,bg,'none',4)+tx((a.x+c.x)/2,(a.y+c.y)/2+4,S(e[2]),16,11,muted)});
  ns.forEach((n,j)=>b+=hotspot(rect(n.x-76,n.y-27,152,54,j===0?accent:soft,j===0?accent:line)+tx(n.x,n.y+4,n.label,19,14,j===0?'#fff':ink),n.id+': '+n.label));h=503;break}
 case 'radar':{
  const axes=A(d.axes,3,10),series=A(d.series,1,5),cx=450,cy=242,r=165,pt=(j,v)=>[cx+r*v*Math.sin(j*Math.PI*2/axes.length),cy-r*v*Math.cos(j*Math.PI*2/axes.length)];h=510;
  for(let k=1;k<=5;k++)b+='<polygon points="'+axes.map((_,j)=>pt(j,k/5).join(',')).join(' ')+'" fill="none" stroke="'+line+'"/>';
  axes.forEach((a,j)=>{let [x,y]=pt(j,1),[xx,yy]=pt(j,1.26);b+=path('M'+cx+' '+cy+' L'+x+' '+y)+tx(xx,yy+4,S(a),20,14,muted)});
  series.forEach((s,j)=>{let v=A(s.values,axes.length,axes.length).map(n=>N(n,0,100)),p=v.map((n,k)=>pt(k,n/100)),c=palette[j];b+='<polygon points="'+p.map(a=>a.join(',')).join(' ')+'" fill="'+c+'" fill-opacity=".13" stroke="'+c+'" stroke-width="2.5"/>';p.forEach(([x,y],k)=>b+=hotspot(cir(x,y,5,c),S(s.name)+' · '+axes[k]+': '+F(v[k])));let lx=25+j*850/series.length;b+=cir(lx+8,477,5,c)+tx(lx+20,481,s.name,25,13,ink,'start')});break}
 case 'heatmap':{
  const cols=A(d.columns,1,10),rows=A(d.rows,1,12);h=115+rows.length*60;let W=640/cols.length;
  cols.forEach((c,j)=>b+=tx(230+j*W+W/2,42,S(c),20,14,muted));
  rows.forEach((row,i)=>{let y=65+i*60;b+=tx(210,y+27,S(row.label),24,15,ink,'end');A(row.values,cols.length,cols.length).forEach((v,j)=>{N(v,0,100);let x=230+j*W;b+=hotspot(rect(x+3,y,W-6,49,accent,'none',7,'fill-opacity="'+(.12+.88*v/100)+'"')+t(x+W/2,y+31,F(v),17,v>=65?'#fff':ink,'middle',700),row.label+' · '+cols[j]+': '+F(v))})});
  b+=t(230,h-15,'0 · '+L('low'),12,muted);for(let j=0;j<5;j++)b+=rect(295+j*31,h-29,27,16,accent,'none',3,'fill-opacity="'+(.12+j*.22)+'"');b+=t(460,h-15,'100 · '+L('high'),12,muted);break}
 case 'gantt':{
  let days=N(d.days,1,31);if(!Number.isInteger(days))throw Error('Days must be integer');let tasks=A(d.tasks,1,16),W=605/days;h=95+tasks.length*65;
  for(let j=0;j<days;j++){let x=260+j*W;b+=path('M'+x+' 48 V'+(h-24))+t(x+W/2,34,L('D')+(j+1),days>15?9:13,muted,'middle')}
  tasks.forEach((a,j)=>{let s=N(a.start,1,days),dur=N(a.duration,1,days),p=N(a.progress,0,100);if(s+dur-1>days)throw Error('Task exceeds roadmap');let y=57+j*65,x=260+(s-1)*W;b+=tx(242,y+20,S(a.name),28,14,ink,'end')+hotspot(rect(x+2,y,dur*W-4,35,accent,'none',6,'fill-opacity=".2"')+(p>0?rect(x+2,y,(dur*W-4)*p/100,35,accent,'none',6):'')+t(x+dur*W/2,y+23,p+'%',Math.min(12,W/2+4),p>55?'#fff':ink,'middle',700),a.name+' · '+p+'% · '+L('day')+' '+s+'–'+(s+dur-1))});break}
 case 'timeline':{
  let events=A(d.events,1,12);h=72+events.length*78;let active=opt.step??events.length-1;
  b+=path('M186 43 V'+(43+(events.length-1)*78),line,3);
  events.forEach((e,j)=>{let y=43+j*78,done=j<=active;b+=hotspot(t(148,y+5,S(e.time),13,muted,'end')+cir(186,y,11,done?accent:soft,done?accent:line)+ (done?t(186,y+4,'✓',12,'#fff','middle'):'' ) +tx(216,y-1,S(e.title),56,17,done?ink:muted,'start',700)+tx(216,y+23,S(e.detail),82,13,muted,'start',400),e.time+' · '+e.title+' — '+e.detail)});break}
 case 'matrix':{
  let items=A(d.items,1,10),weight=N(opt.weight??d.weight??50,0,100),X=78,Y=405,W=560,H=345;h=490;
  [[X,Y-H,green],[X+W/2,Y-H,accent],[X,Y-H/2,blue],[X+W/2,Y-H/2,bad]].forEach(([x,y,c])=>b+=rect(x,y,W/2,H/2,c,'none',0,'fill-opacity=".055"'));
  b+=path('M'+X+' '+(Y-H)+' V'+Y+' H'+(X+W),line,2)+path('M'+(X+W/2)+' '+(Y-H)+' V'+Y+' M'+X+' '+(Y-H/2)+' H'+(X+W),line,1,'stroke-dasharray="4 5"');
  b+=t(90,80,L('Quick wins'),12,green)+t(370,80,L('Worth it, costly'),12,muted)+t(90,392,L('If time allows'),12,muted)+t(370,392,L('Later'),12,muted)+t(355,450,L('Effort')+' →',13,muted,'middle')+'<text x="25" y="240" transform="rotate(-90 25 240)" font-size="13" fill="'+muted+'" text-anchor="middle">'+L('Value')+' →</text>';
  let ranked=items.map((a,j)=>({name:S(a.name),j,score:N(a.value,0,100)*weight/100+(100-N(a.effort,0,100))*(100-weight)/100})).sort((a,c)=>c.score-a.score);
  items.forEach((a,j)=>{let x=X+W*a.effort/100,y=Y-H*a.value/100;b+=hotspot(cir(x,y,12,accent)+t(x,y+4,j+1,12,'#fff','middle',700),a.name+' · '+L('Value')+' '+F(a.value)+' · '+L('Effort')+' '+F(a.effort))});
  b+=t(665,54,L('Ranking, weight of value')+' '+weight+'%',13,muted);
  ranked.forEach((a,j)=>{let y=90+j*35;b+=t(665,y,a.j+1+'.',13,accent)+tx(685,y,a.name,22,12,ink,'start')+t(880,y,F(+a.score.toFixed(1)),13,ink,'end',700)});h=Math.max(h,110+ranked.length*35);break}
 case 'impact':{
  let metrics=A(d.metrics,1,9);h=70+metrics.length*122;
  b+=t(365,30,S(d.before||L('BEFORE')),12,muted,'middle',700)+t(625,30,S(d.after||L('AFTER')),12,muted,'middle',700)+t(858,30,L('CHANGE'),12,muted,'end',700);
  metrics.forEach((m,j)=>{let y=57+j*122,a=N(m.before),c=N(m.after),unit=S(m.unit),lower=m.better==='lower';if(!['lower','higher'].includes(m.better))throw Error('better must be lower or higher');let improved=lower?c<a:c>a,col=a===c?muted:improved?green:bad;let gain=unit==='%'?(c-a).toFixed(1)+' '+L('pts'):a===0?'n/a':((c-a)/Math.abs(a)*100).toFixed(1)+'%';if(!gain.startsWith('-')&&gain!=='n/a')gain='+'+gain;if(opt.comma)gain=gain.replace('.',',');b+=rect(24,y,852,104,soft,line,12)+tx(44,y+52,S(m.label),26,16,ink,'start')+t(365,y+60,F(a)+unit,26,muted,'middle',700)+t(495,y+60,'→',23,muted,'middle')+t(625,y+60,F(c)+unit,26,ink,'middle',750)+t(858,y+60,gain,16,col,'end',700)});break}
 case 'sankey':{
  let src=A(d.sources,1,8),targets=A(d.targets,1,5);let vals=src.map(s=>A(s.values,targets.length,targets.length).map(v=>N(v,0,1e6))),total=vals.flat().reduce((a,c)=>a+c,0);if(!total)throw Error('Total flow must be positive');let k=310/total,sy=65,ty=65,sp=[],tp=[],sumT=targets.map((_,j)=>vals.reduce((a,r)=>a+r[j],0));h=520;
  src.forEach((s,j)=>{let v=vals[j].reduce((a,c)=>a+c,0),H=v*k;sp.push(sy);sy+=H+15;b+=rect(185,sp[j],16,H,palette[j%palette.length],'none',2)+tx(170,sp[j]+H/2+4,S(s.name)+' · '+F(v),23,13,ink,'end')});
  targets.forEach((s,j)=>{let H=sumT[j]*k;tp.push(ty);ty+=H+25;b+=rect(690,tp[j],16,H,palette[j%palette.length],'none',2)+tx(720,tp[j]+H/2+4,S(s)+' · '+F(+sumT[j].toFixed(6)),21,13,ink,'start')});
  let links='';vals.forEach((r,i)=>r.forEach((v,j)=>{if(!v)return;let W=v*k,y1=sp[i]+W/2,y2=tp[j]+W/2;links+=hotspot(path('M201 '+y1+' C370 '+y1+' 520 '+y2+' 690 '+y2,palette[i%palette.length],W,'stroke-opacity=".35"'),src[i].name+' → '+targets[j]+': '+F(v)+' '+S(d.unit));sp[i]+=W;tp[j]+=W}));b=links+b;b+=t(450,485,F(+total.toFixed(6))+' '+d.unit,13,muted,'middle');break}
 case 'loop':{
  let steps=A(d.steps,4,4),pos=[[450,75],[700,250],[450,425],[200,250]];h=510;
  ['M560 75 C650 75 700 125 700 209','M700 291 C700 375 650 425 562 425','M340 425 C250 425 200 375 200 291','M200 209 C200 125 250 75 338 75'].forEach(p=>b+=arrow(p));
  b+=cir(450,250,77,accent)+tx(450,255,S(d.center),16,19,'#fff');steps.forEach((s,j)=>{let [x,y]=pos[j];b+=node(x-110,y-39,220,78,S(s.title),S(s.detail),opt.step===j)});break}
 default:throw Error('Unknown component')
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" font-family="system-ui, sans-serif" role="img" aria-label="'+E(id)+'"><defs><marker id="arrow'+(opt.uid||'')+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill="'+accent+'"/></marker></defs><rect width="'+w+'" height="'+h+'" rx="12" fill="'+bg+'"/>'+b+'</svg>';
}"""

VI = {"low": "thấp", "high": "cao", "Quick wins": "Dễ và đáng làm", "Worth it, costly": "Đáng làm, tốn công", "If time allows": "Làm khi rảnh", "Later": "Để sau", "Effort": "Công sức", "Value": "Giá trị",
      "Ranking, weight of value": "Xếp hạng, trọng số giá trị", "BEFORE": "TRƯỚC", "AFTER": "SAU", "CHANGE": "THAY ĐỔI", "pts": "điểm", "day": "ngày", "D": "N", "Show as a table": "Xem dạng bảng",
      "Next step": "Bước tiếp", "Weight of value": "Trọng số giá trị", "Series": "Dãy số", "Item": "Mục", "Before": "Trước", "After": "Sau", "Start": "Bắt đầu", "Days": "Số ngày", "Done": "Đã xong",
      "From": "Từ", "To": "Đến", "Relation": "Quan hệ", "Step": "Bước", "Detail": "Chi tiết", "Time": "Thời điểm", "Part": "Phần", "Point at or tap a part to read it.": "Rê chuột hoặc chạm vào một phần để đọc."}

EXAMPLES = {
    "workflow": {"steps": ["Receive request", "Draft answer", "Check by a person", "Send"], "notes": ["", "", "Must pass", ""], "retry": "Write again", "subtitle": "How a request is answered"},
    "architecture": {"sources": ["Files", "Chat", "Web"], "layers": [{"name": "Intake", "detail": "Reads and cleans"}, {"name": "Core", "detail": "Plans and acts", "children": ["Planner", "Checker"]}, {"name": "Memory", "detail": "Keeps what was learned"}]},
    "dashboard": {"kpis": [{"label": "Tasks done", "value": "120"}, {"label": "Accepted", "value": "91%"}], "labels": ["Q1", "Q2", "Q3", "Q4"], "series": [{"name": "Accepted", "values": [72, 77, 84, 91], "max": 100, "unit": "%"}, {"name": "Errors", "values": [12.5, 9, 6, 4.2], "max": 16, "unit": ""}]},
    "graph": {"nodes": [{"id": "a", "label": "Course", "x": 450, "y": 70}, {"id": "b", "label": "Lesson", "x": 200, "y": 260}, {"id": "c", "label": "Quiz", "x": 700, "y": 260}], "edges": [["a", "b", "contains"], ["c", "a", "assesses"]]},
    "radar": {"axes": ["Speed", "Accuracy", "Cost", "Recall"], "series": [{"name": "Ours", "values": [80, 88, 70, 85]}, {"name": "Baseline", "values": [60, 80, 75, 55]}]},
    "heatmap": {"columns": ["V1", "V2", "V3"], "rows": [{"label": "Reading", "values": [30, 50, 75]}, {"label": "Writing", "values": [45, 60, 85]}]},
    "gantt": {"days": 7, "tasks": [{"name": "Collect data", "start": 1, "duration": 3, "progress": 100}, {"name": "Train", "start": 3, "duration": 3, "progress": 40}, {"name": "Write", "start": 6, "duration": 2, "progress": 0}]},
    "timeline": {"events": [{"time": "08:00", "title": "Run started", "detail": "Three files waiting"}, {"time": "08:04", "title": "File read", "detail": "120 rows"}, {"time": "08:09", "title": "Report sent", "detail": "One figure"}]},
    "matrix": {"items": [{"name": "Search", "value": 90, "effort": 45}, {"name": "Export", "value": 60, "effort": 20}, {"name": "Mobile", "value": 75, "effort": 85}], "weight": 60},
    "impact": {"metrics": [{"label": "Minutes per report", "before": 45, "after": 8, "unit": " min", "better": "lower"}, {"label": "Accepted", "before": 72, "after": 94, "unit": "%", "better": "higher"}]},
    "sankey": {"sources": [{"name": "PDF", "values": [28, 12]}, {"name": "Slides", "values": [14, 11]}], "targets": ["Used", "Skipped"], "unit": "files"},
    "loop": {"center": "Team", "steps": [{"title": "Plan", "detail": "Pick one goal"}, {"title": "Do", "detail": "Try it"}, {"title": "Check", "detail": "Measure"}, {"title": "Improve", "detail": "Keep what works"}]},
}
DIAGRAM = {"workflow", "architecture", "graph", "loop"}
PLACE = {"x", "y", "days", "max", "weight", "id", "unit", "better"}   # layout and wording, not results
NAMES = {"label", "labels", "name", "axes", "columns", "targets"}      # names may hold digits (Q1, V2)
NUM = r"\d+(?:[.,]\d+)*"

def values(text):
    """Every reading of a number written in a text: 1,234.5 and 1.234,5 and 0.42 (also as 42%)."""
    out = set()
    for m in re.findall(NUM, text):
        for x in {m.replace(",", ""), m.replace(".", "").replace(",", ".")}:
            try: out.add(round(float(x), 6))
            except ValueError: pass
    return out

def leaves(x):
    if isinstance(x, (dict, list)): return [t for k in (x.items() if isinstance(x, dict) else x) for t in leaves(list(k) if isinstance(k, tuple) else k)]
    return [str(x)]

def source(path):
    kind = path.suffix.lower()
    if kind != ".xlsx":
        text = path.read_text(encoding="utf-8-sig")
        if kind == ".json": return " | ".join(leaves(json.loads(text)))
        if kind in (".csv", ".tsv"):   # cell by cell, so that Q1,0.42 is not read as 1,0.42
            first = text.split("\n", 1)[0]; sep = max("\t;,", key=first.count)
            return " | ".join(c for row in csv.reader(io.StringIO(text), delimiter=sep) for c in row)
        return text
    with zipfile.ZipFile(path) as z:   # numbers as stored in the cells, and the texts
        cells = [m[1] for n in z.namelist() if n.startswith("xl/worksheets/sheet") for a, m in ((c[1], re.search(r"<v>([^<]*)</v>", c[2])) for c in re.finditer(r"<c\b([^>]*)>(.*?)</c>", z.read(n).decode("utf-8"), re.S)) if m and 't="s"' not in a]
        cells = [repr(round(float(c), 9)) if re.fullmatch(r"-?[\d.]+(?:[eE][-+]?\d+)?", c) else c for c in cells]
        return " | ".join(cells) + " | " + (re.sub(r"<[^>]+>", " ", z.read("xl/sharedStrings.xml").decode("utf-8")) if "xl/sharedStrings.xml" in z.namelist() else "")

def drawn(x, key=""):
    """(where, number as written) for each number a reader will take as a result."""
    if isinstance(x, dict):
        for k, v in x.items(): yield from drawn(v, k)
    elif isinstance(x, list):
        for v in x: yield from drawn(v, key)
    elif isinstance(x, (int, float)) and not isinstance(x, bool):
        if key not in PLACE: yield key, repr(x)
    elif isinstance(x, str) and key not in PLACE | NAMES:
        for m in re.findall(NUM, x): yield key, m

def table(kind, d, w):
    if kind == "workflow": return [w("Step"), w("Detail")], [[s, (d.get("notes") or [])[i] if i < len(d.get("notes") or []) else ""] for i, s in enumerate(d["steps"])]
    if kind == "loop": return [w("Step"), w("Detail")], [[s["title"], s["detail"]] for s in d["steps"]]
    if kind == "architecture": return [w("Part"), w("Detail")], [[", ".join(d["sources"]), ""]] + [[l["name"], ", ".join([l["detail"], *l.get("children", [])])] for l in d["layers"]]
    if kind == "graph": n = {x["id"]: x["label"] for x in d["nodes"]}; return [w("From"), w("Relation"), w("To")], [[n.get(a, a), r, n.get(b, b)] for a, b, r in d["edges"]]
    if kind == "dashboard": return [w("Item"), *d["labels"]], [[s["name"], *[f"{v}{s['unit']}" for v in s["values"]]] for s in d["series"]] + [[k["label"], k["value"]] + [""] * (len(d["labels"]) - 1) for k in d["kpis"]]
    if kind == "radar": return [w("Item"), *d["axes"]], [[s["name"], *s["values"]] for s in d["series"]]
    if kind == "heatmap": return [w("Item"), *d["columns"]], [[r["label"], *r["values"]] for r in d["rows"]]
    if kind == "gantt": return [w("Item"), w("Start"), w("Days"), w("Done")], [[t["name"], t["start"], t["duration"], f"{t['progress']}%"] for t in d["tasks"]]
    if kind == "timeline": return [w("Time"), w("Step"), w("Detail")], [[e["time"], e["title"], e["detail"]] for e in d["events"]]
    if kind == "matrix": return [w("Item"), w("Value"), w("Effort")], [[i["name"], i["value"], i["effort"]] for i in d["items"]]
    if kind == "impact": return [w("Item"), w("Before"), w("After")], [[m["label"], f"{m['before']}{m['unit']}", f"{m['after']}{m['unit']}"] for m in d["metrics"]]
    return [w("From"), *d["targets"]], [[s["name"], *s["values"]] for s in d["sources"]]

CSS = """*{box-sizing:border-box}:root{color-scheme:light dark;--bg:#fff;--ink:#202a35;--soft:#5b6876;--line:#dce3ea;--key:#a8440a}@media(prefers-color-scheme:dark){:root{--bg:#161c23;--ink:#e9edf2;--soft:#aab6c5;--line:#354252;--key:#f59a63}}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:980px;margin:auto;padding:32px 16px 56px}h1{font-size:clamp(26px,4vw,36px);line-height:1.2;margin:0 0 24px}h2{font-size:20px;line-height:1.35;margin:0 0 12px}
figure{margin:0 0 44px}.pic,.scroll{overflow-x:auto}.pic{border:1px solid var(--line);border-radius:12px}.pic svg{display:block;width:100%;height:auto;min-width:620px}.tip{min-height:1.6em;margin:10px 0;color:var(--soft)}.ctl{display:flex;gap:12px;align-items:center;margin:10px 0}.ctl:empty{display:none}
button,select{font:inherit;color:var(--key);background:none;border:1px solid var(--key);border-radius:6px;min-height:44px;padding:0 16px}input{accent-color:var(--key)}summary{cursor:pointer;color:var(--key);min-height:32px}table{border-collapse:collapse;font-size:15px}th,td{text-align:left;padding:8px 18px 8px 0;border-bottom:1px solid var(--line)}p{margin:8px 0;color:var(--soft)}
:focus-visible{outline:2px solid var(--key);outline-offset:2px}@media print{.ctl,.tip{display:none}.pic svg{min-width:0}figure{break-inside:avoid}}"""
APP = """const mq=matchMedia('(prefers-color-scheme: dark)'),st={},W=x=>WORDS[x]||x;
const o=(c,i,dark)=>({dark,accent:dark?'#e46722':'#c9540f',uid:'c'+i,words:W,comma:COMMA,step:c.kind==='timeline'?99:-1,...st[i]});
const draw=(dark=mq.matches)=>CH.forEach((c,i)=>{document.getElementById('v'+i).innerHTML=render(c.kind,c.data,o(c,i,dark))});
CH.forEach((c,i)=>{const box=document.getElementById('k'+i),set=v=>{st[i]=v;draw()};
 if(/workflow|timeline|loop/.test(c.kind)){const n=(c.data.steps||c.data.events).length;let k=-1;const b=document.createElement('button');b.textContent=W('Next step');b.onclick=()=>set({step:k=(k+1)%n});box.append(b)}
 if(c.kind==='dashboard'&&c.data.series.length>1){const s=document.createElement('select');s.setAttribute('aria-label',W('Series'));c.data.series.forEach((a,j)=>s.append(new Option(a.name,j)));s.onchange=()=>set({series:+s.value});box.append(s)}
 if(c.kind==='matrix'){const l=document.createElement('label'),r=document.createElement('input'),v=document.createElement('span');r.type='range';r.min=0;r.max=100;r.value=c.data.weight??50;v.textContent=' '+r.value+'%';r.oninput=()=>{v.textContent=' '+r.value+'%';set({weight:+r.value})};l.append(W('Weight of value')+' ',r,v);box.append(l)}
 document.getElementById('t'+i).textContent=W('Point at or tap a part to read it.')});
for(const e of ['click','pointerover','focusin'])addEventListener(e,v=>{const h=v.target.closest?.('[data-tip]');if(h)document.getElementById('t'+h.closest('.pic').id.slice(1)).textContent=h.dataset.tip});
mq.addEventListener('change',()=>draw());addEventListener('beforeprint',()=>draw(false));addEventListener('afterprint',()=>draw());draw();"""

def build(path):
    path = pathlib.Path(path); out = path.with_suffix(".html"); out.unlink(missing_ok=True)   # no old page after a refusal
    page = json.loads(path.read_text(encoding="utf-8")); charts = page["charts"]; vi = page.get("lang") == "vi"; w = lambda x: VI.get(x, x) if vi else x
    errs, have, given = [], set(), page.get("derived", {})
    for name in page.get("sources", []):
        f = path.parent / name
        if f.is_file() and f.resolve() != path.resolve(): v = values(source(f)); have |= v | {round(x * 100, 6) for x in v if x <= 1}
        else: errs.append(f"source {name} is not a file of the owner's numbers")
    have |= set().union(*[values(k) for k in given]) if given else set()
    for i, c in enumerate(charts, 1):
        if c.get("kind") not in EXAMPLES: errs.append(f"chart {i}: kind must be one of {', '.join(EXAMPLES)}"); continue
        if not c.get("title"): errs.append(f"chart {i}: no title")
        text = {"title": c.get("title", ""), "note": c.get("note", "")}
        bad = [f"{k} {n}" for k, n in [*([] if c["kind"] in DIAGRAM else drawn(c["data"])), *drawn(text)] if not values(n) & have]
        if bad: errs.append(f"chart {i} ({c['kind']}): in no source and not in derived: " + ", ".join(dict.fromkeys(bad)))
    if errs: sys.exit("REFUSED\n- " + "\n- ".join(errs))
    js = lambda x: json.dumps(x, ensure_ascii=False).replace("</", "<\\/").replace("<!--", "<\\!--")
    setup = f"const WORDS={js(VI if vi else {})},COMMA={js(vi)},CH={js(charts)};\n"; svgs, warn = [""] * len(charts), []
    node = shutil.which("node")   # draws each chart once here, so it also shows where scripts do not run, and finds bad data
    if node:
        r = subprocess.run([node, "-"], input=RENDER + "\n" + setup + "process.stdout.write(JSON.stringify(CH.map((c,i)=>{try{return render(c.kind,c.data,{accent:'#c9540f',uid:'c'+i,words:x=>WORDS[x]||x,comma:COMMA,step:c.kind==='timeline'?99:-1})}catch(e){return {error:e.message}}})))", capture_output=True, text=True, encoding="utf-8", timeout=60)
        if r.returncode: sys.exit("REFUSED\n- " + r.stderr[-600:])
        svgs = json.loads(r.stdout)
        errs = [f"chart {i} ({c['kind']}): {s['error']}" for i, (c, s) in enumerate(zip(charts, svgs), 1) if isinstance(s, dict)]
        if errs: sys.exit("REFUSED\n- " + "\n- ".join(errs))
        warn = [f"chart {i}: a text is too long and was cut, shorten it" for i, (c, s) in enumerate(zip(charts, svgs), 1) if "…</text>" in s]
    else: warn = ["no node here: the page draws its charts when opened in a browser, but nothing was drawn or checked yet; a preview without scripts shows only the tables"]
    e, body = html.escape, []
    show = lambda x: str(x).replace(".", ",") if vi and isinstance(x, float) else re.sub(r"^(-?\d+)\.(\d+)", r"\1,\2", x) if vi and isinstance(x, str) else str(x)
    for i, (c, s) in enumerate(zip(charts, svgs)):
        head, rows = table(c["kind"], c["data"], w)
        body.append(f'<figure><h2>{e(c["title"])}</h2><div class="pic" id="v{i}">{s}</div><div class="ctl" id="k{i}"></div><div class="tip" id="t{i}" aria-live="polite"></div>' + (f'<p>{e(c["note"])}</p>' if c.get("note") else "")
                    + f'<details{"" if s else " open"}><summary>{w("Show as a table")}</summary><div class="scroll"><table><tr>' + "".join(f"<th>{e(str(h))}</th>" for h in head) + "</tr>" + "".join("<tr>" + "".join(f"<td>{e(show(x))}</td>" for x in r) + "</tr>" for r in rows) + "</table></div></details></figure>")
    out.write_text(f'<!doctype html><html lang="{"vi" if vi else "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(page["title"])}</title><style>{CSS}</style></head><body><main><h1>{e(page["title"])}</h1>{"".join(body)}</main><script>{RENDER}\n{setup}{APP}</script></body></html>', encoding="utf-8")
    print(f"ok {out} ({len(charts)} charts, {out.stat().st_size // 1024} KB)"); [print("WARNING", x) for x in warn]

if __name__ == "__main__":
    cmd = sys.argv[1:] or ["help"]
    if cmd[0] == "example" and cmd[1:] and cmd[1] in EXAMPLES: print(json.dumps({"title": "Page title", "lang": "en", "sources": [] if cmd[1] in DIAGRAM else ["data.csv"], "derived": {}, "charts": [{"kind": cmd[1], "title": "The message in one sentence", "note": "", "data": EXAMPLES[cmd[1]]}]}, ensure_ascii=False, indent=1))
    elif cmd[0] == "example": print("\n".join(EXAMPLES))
    elif cmd[0] == "build" and cmd[1:]: build(cmd[1])
    else: print(__doc__)
```

## Sources
The code is VietDuo's own and uses only matplotlib. Rules on choosing and checking a figure come partly from Orchestra-Research/AI-Research-SKILLs (Copyright (c) 2025 Claude AI Research Skills Contributors), WonJeong0913/paper-figure (Copyright (c) 2026 Won Jeong) and garrettj403/SciencePlots, all under the MIT License.
