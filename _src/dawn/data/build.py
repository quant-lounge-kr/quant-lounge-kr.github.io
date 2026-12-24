"""실제 시세 → src/prices.ts. 쓰는 법: python3 build.py <받은 자료 폴더>
국내: 네이버 금융 월봉 종가(액면분할 반영). 해외·코인: 야후 파이낸스 월봉 종가 × 그달 평균 환율(미국 연준 EXKOUS).
코스피 펀드 = 코스피 지수 × 10원. 금 = 1돈(3.75g), 2000년 8월 전은 미국 비화폐용 금 수출 물가지수로 이은 값.
비트코인 2011.1~2014.8 은 당시 거래소 월말 값으로 알려진 숫자를 손으로 넣은 근삿값."""
import csv, json, re, sys
D = sys.argv[1]; S = open(__file__.rsplit("/", 2)[0] + "/src/stocks.ts", encoding="utf8").read() if "/" in __file__ else open("../src/stocks.ts", encoding="utf8").read()
T = lambda m: (int(m[:4]) - 1998) * 12 + int(m[4:]) - 1
LAST = 347
fx = {T(r[0][:4] + r[0][5:7]): float(r[1]) for r in list(csv.reader(open(D + "/fx.csv")))[1:] if r[0] >= "1998"}
for m, v in json.load(open(D + "/us/KRW=X.json")): fx.setdefault(T(m), v)
def fill(d):
    a = min(d); o = []; v = d[a]
    for t in range(a, max(d) + 1): v = d.get(t, v); o.append(v)
    return a, o
us = lambda k: {T(m): v * fx[T(m)] for m, v in json.load(open(f"{D}/us/{k}.json")) if 0 <= T(m) <= LAST}
kr = lambda k: {T(m): v for m, v in json.load(open(f"{D}/kr/{k}.json")) if v > 0}
SANE = {"028300": T("200801"), "003620": T("201201"), "035900": T("200901")}  # 이보다 앞은 자본을 줄이고 합친 탓에 지금 기준 값이 수백만~수천만 원으로 나온다
ids = lambda n: [l.split("|")[0] for l in re.search(n + r" = `(.*?)`", S, re.S)[1].split("\n")]
out = {}
for k in ids("KR"): out[k] = {t: v for t, v in kr(k).items() if t >= SANE.get(k, 0)}
for k in ids("US"): out[k] = us(k)
for k in ids("SAFE"):
    if k == "KOSPI": out[k] = {t: v * 10 for t, v in kr(k).items()}
    elif k.isdigit(): out[k] = kr(k)
    elif k == "USD": out[k] = dict(fx)
    elif k == "GOLD":
        g = {T(m): v for m, v in json.load(open(D + "/us/GC=F.json"))}; q = {T(r[0][:4] + r[0][5:7]): float(r[1]) for r in list(csv.reader(open(D + "/IQ12260.csv")))[1:] if r[0] >= "1998" and r[1]}; a = min(g)
        for t in range(a): g[t] = q[t] / q[a] * g[a]
        out[k] = {t: v * fx[t] / 31.1035 * 3.75 for t, v in g.items()}
    else: out[k] = us(k)
BTC = ".70 .86 .78 3.5 8.7 16.1 13.4 8.2 5.1 3.3 3 4.7 5.5 4.9 4.9 5 5.2 6.7 9.4 10.2 12.4 11.2 12.6 13.5 20.4 33.4 93 139 129 97.5 106 141 142 204 1120 754 817 565 457 447 627 640 580 477".split()
for k in ids("COIN"): out[k] = us(k + "-USD")
for i, v in enumerate(BTC): out["BTC"][T("201101") + i] = float(v) * fx[T("201101") + i]
n = lambda v: str(round(v)) if v >= 1000 else f"{v:.4g}"
rows = []
for k, d in out.items():
    a, o = fill(d); assert a + len(o) - 1 == LAST or k == "117930", (k, a, len(o)); rows.append(f'"{k}":[{a},"{" ".join(map(n, o))}"]')
open(re.sub("data/?$", "", __file__.rsplit("/", 1)[0]) + "src/prices.ts", "w").write("// data/build.py 가 만든 파일. 1998년 1월을 0으로 센 달마다의 실제 종가(원)\nexport const PX: Record<string, [number, string]> = {" + ",\n".join(rows) + "};\n")
print(len(rows), "종목", sum(len(fill(d)[1]) for d in out.values()), "개월값")
