import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tl = json.load(open(f"{R}/timeline.json"))
open(f"{R}/timeline.js", "w").write("const TIMELINE = " + json.dumps(tl, ensure_ascii=False) + ";\n")
clips = {d: len(os.listdir(f"{R}/clips/{d}")) for d in sorted(os.listdir(f"{R}/clips"))}
used = set()
for f in ["engine/scenes.js"]:
    src = open(f"{R}/{f}").read()
    for key, url, title, author, lic, site in json.load(open(f"{R}/media.json")):
        if f'"{key}"' in src: used.add(key)
credits = [f"{title} — {author} — {lic} ({site})" for key, url, title, author, lic, site in json.load(open(f"{R}/media.json")) if key in used]
open(f"{R}/engine/clips.js", "w").write("const CLIPS = " + json.dumps(clips) + ";\nconst CREDITS = " + json.dumps(credits, ensure_ascii=False) + ";\n")
print(len(credits), "crediti foto;", clips)
