import sys, json, urllib.request, urllib.parse, re
UA = {"User-Agent": "school-project-media-search/1.0"}
def api(params):
    params.update(format="json")
    u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30))
def search(q, n=12, video=False):
    p = dict(action="query", generator="search", gsrnamespace=6, gsrsearch=q + (" filetype:video" if video else " filetype:bitmap"), gsrlimit=n,
             prop="imageinfo", iiprop="url|size|mime|extmetadata|duration")
    r = api(p)
    out = []
    for pg in (r.get("query", {}).get("pages", {}) or {}).values():
        ii = pg["imageinfo"][0]; md = ii.get("extmetadata", {})
        lic = md.get("LicenseShortName", {}).get("value", "?")
        art = re.sub("<[^>]+>", "", md.get("Artist", {}).get("value", "?")).strip()[:40]
        out.append((pg["title"], ii.get("width"), ii.get("height"), round(ii.get("duration", 0) or 0), lic, art))
    return out
if __name__ == "__main__":
    video = sys.argv[1] == "-v"
    for q in sys.argv[2 if video else 1:]:
        print("##", q)
        for t in search(q, video=video): print("  ", t)
