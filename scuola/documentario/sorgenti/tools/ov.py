import sys, json, urllib.request, urllib.parse, time
UA = {"User-Agent": "EduDocumentaryBuilder/1.0"}
for q in sys.argv[1:]:
    u = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode({"q": q, "page_size": 10, "license": "by,by-sa,cc0,pdm", "mature": "false"})
    for k in range(6):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30)); break
        except Exception as e:
            time.sleep(15 * (k + 1))
    else:
        print("##", q, "FALLITO"); continue
    time.sleep(6)
    print("##", q)
    for x in r["results"]:
        print(f"  {x['source']:10} {x['license']}{x.get('license_version') or ''} {x.get('width')}x{x.get('height')} | {x['title'][:60]} | {(x.get('creator') or '')[:25]} | {x['url']}")
