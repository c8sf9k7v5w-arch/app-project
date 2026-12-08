"""Aggiunge transizioni e animazioni a un .pptx generato da build.js.
Uso: python animate.py deck.pptx   (legge deck.pptx.anim.json)"""
import json, re, sys, zipfile, shutil, os

src = sys.argv[1]
KEYNOTE = len(sys.argv) > 2 and sys.argv[2] == "keynote"
spec = json.load(open(src + ".anim.json"))
if KEYNOTE:  # solo effetti che Keynote importa in modo affidabile
    for sl in spec:
        if sl["transition"] in ("vortex", "ripple"):
            sl["transition"] = "fade"
        for g in sl["groups"]:
            if g["eff"] in ("float", "zoom"):
                g["eff"] = "fade"
        sl["loops"] = []

MC = 'xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"'
P14 = 'xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main"'

def p14_trans(inner, dur):
    return (f'<mc:AlternateContent {MC}><mc:Choice {P14} Requires="p14">'
            f'<p:transition spd="slow" p14:dur="{dur}">{inner}</p:transition></mc:Choice>'
            f'<mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>')

TRANS = {
    "fade": '<p:transition spd="slow"><p:fade/></p:transition>',
    "push": '<p:transition spd="med"><p:push dir="u"/></p:transition>',
    "vortex": p14_trans('<p14:vortex dir="r"/>', 2000),
    "ripple": p14_trans('<p14:ripple/>', 1400),
}
DUR = {"float": 600, "zoom": 500, "fade": 500, "wipe": 1100}


class Ids:
    n = 0
    def __call__(self):
        self.n += 1
        return self.n


def tgt(spid):
    return f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'


def prop_anim(cid, spid, dur, attr, frm, to):
    return (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="{cid()}" dur="{dur}" fill="hold"/>{tgt(spid)}'
            f'<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst>'
            f'<p:tav tm="0"><p:val><p:strVal val="{frm}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="{to}"/></p:val></p:tav>'
            f'</p:tavLst></p:anim>')


def entrance(cid, kind, spid, node):
    dur = DUR[kind]
    preset = {"fade": ("10", "0"), "float": ("42", "0"), "zoom": ("53", "16"), "wipe": ("22", "8")}[kind]
    body = (f'<p:set><p:cBhvr><p:cTn id="{cid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>{tgt(spid)}'
            f'<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>')
    if kind == "wipe":
        body += f'<p:animEffect transition="in" filter="wipe(left)"><p:cBhvr><p:cTn id="{cid()}" dur="{dur}"/>{tgt(spid)}</p:cBhvr></p:animEffect>'
    else:
        body += f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{cid()}" dur="{dur}"/>{tgt(spid)}</p:cBhvr></p:animEffect>'
    if kind == "float":
        body += prop_anim(cid, spid, dur, "ppt_x", "#ppt_x", "#ppt_x") + prop_anim(cid, spid, dur, "ppt_y", "#ppt_y+0.1", "#ppt_y")
    if kind == "zoom":
        body += prop_anim(cid, spid, dur, "ppt_w", "0", "#ppt_w") + prop_anim(cid, spid, dur, "ppt_h", "0", "#ppt_h")
    return (f'<p:par><p:cTn id="{cid()}" presetID="{preset[0]}" presetClass="entr" presetSubtype="{preset[1]}" fill="hold" grpId="0" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>')


def loop(cid, lp, spid, node):
    rep = "indefinite" if not lp.get("repeat") else str(lp["repeat"] * 1000)
    t = lp["type"]
    if t == "motion":
        return (f'<p:par><p:cTn id="{cid()}" presetID="0" presetClass="path" presetSubtype="0" accel="50000" decel="50000" autoRev="1" '
                f'repeatCount="{rep}" fill="hold" grpId="1" nodeType="{node}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                f'<p:animMotion origin="layout" path="M 0 0 L 0.065 0 E" pathEditMode="relative" ptsTypes="AA"><p:cBhvr>'
                f'<p:cTn id="{cid()}" dur="900" fill="hold"/>{tgt(spid)}<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst>'
                f'</p:cBhvr><p:rCtr x="3250" y="0"/></p:animMotion></p:childTnLst></p:cTn></p:par>')
    if t == "pulse":
        by, dur = ("118000", "118000"), 450
    else:  # vibrate
        by, dur = ("100000", "15000"), 90
    return (f'<p:par><p:cTn id="{cid()}" presetID="6" presetClass="emph" presetSubtype="0" autoRev="1" repeatCount="{rep}" fill="hold" grpId="1" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:animScale><p:cBhvr><p:cTn id="{cid()}" dur="{dur}" fill="hold"/>{tgt(spid)}</p:cBhvr>'
            f'<p:by x="{by[0]}" y="{by[1]}"/></p:animScale></p:childTnLst></p:cTn></p:par>')


def timing(sl, shapes):
    cid = Ids()
    root, seq, click = cid(), cid(), cid()
    pars, t = [], 0
    bld = {}
    def sid(name):
        if name not in shapes:
            raise SystemExit(f"forma non trovata: {name}")
        return shapes[name]
    for g in sl["groups"]:
        if not g["names"]:
            continue
        inner = cid()
        effs = "".join(entrance(cid, g["eff"], sid(n)[0], "afterEffect" if i == 0 else "withEffect") for i, n in enumerate(g["names"]))
        pars.append(f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="{t}"/></p:stCondLst><p:childTnLst>{effs}</p:childTnLst></p:cTn></p:par>')
        for n in g["names"]:
            bld.setdefault(sid(n), set()).add("0")
        t += g.get("gap") or DUR[g["eff"]]
    if sl["loops"]:
        inner = cid()
        effs = ""
        first = True
        for lp in sl["loops"]:
            for n in lp["names"]:
                effs += loop(cid, lp, sid(n)[0], "afterEffect" if first else "withEffect")
                first = False
                bld.setdefault(sid(n), set()).add("1")
        pars.append(f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="{t}"/></p:stCondLst><p:childTnLst>{effs}</p:childTnLst></p:cTn></p:par>')
    if not pars:
        return ""
    bl = ""
    for (spid, kind), grps in sorted(bld.items(), key=lambda kv: int(kv[0][0])):
        for gid in sorted(grps):
            bl += (f'<p:bldGraphic spid="{spid}" grpId="{gid}"><p:bldAsOne/></p:bldGraphic>' if kind == "graphicFrame"
                   else f'<p:bldP spid="{spid}" grpId="{gid}" animBg="1"/>')
    return (f'<p:timing><p:tnLst><p:par><p:cTn id="{root}" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
            f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="{seq}" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
            f'<p:par><p:cTn id="{click}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="{seq}"/></p:cond></p:stCondLst>'
            f'<p:childTnLst>{"".join(pars)}</p:childTnLst></p:cTn></p:par>'
            f'</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
            f'<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
            f'</p:childTnLst></p:cTn></p:par></p:tnLst><p:bldLst>{bl}</p:bldLst></p:timing>')


tmp = src + ".tmp"
with zipfile.ZipFile(src) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        m = re.fullmatch(r"ppt/slides/slide(\d+)\.xml", item.filename)
        if m:
            sl = spec[int(m.group(1)) - 1]
            xml = data.decode("utf8")
            shapes = {}
            for el in re.finditer(r"<p:(sp|graphicFrame)>.*?</p:\1>", xml, re.S):
                c = re.search(r'<p:cNvPr id="(\d+)" name="([^"]*)"', el.group(0))
                if c:
                    name = c.group(2).replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&").replace("&apos;", "'").replace("&quot;", '"')
                    shapes[name] = (c.group(1), el.group(1))
            add = TRANS[sl["transition"]] + timing(sl, shapes)
            assert "<p:transition" not in xml and "<p:timing" not in xml
            xml = xml.replace("</p:sld>", add + "</p:sld>")
            data = xml.encode("utf8")
        if item.filename.startswith("ppt/") and item.filename.endswith(".xml"):
            data = data.replace(b'typeface="Calibri"', b'typeface="Arial"')
        zout.writestr(item, data)
shutil.move(tmp, src)
print("animazioni aggiunte a", len(spec), "slide")
