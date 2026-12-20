# AI 강한 신호 모델 재학습 (GitHub Actions 에서 매달 실행)
#
# 1) 지금 올라가 있는 모델이 '학습 이후' 낸 강한 신호를 실제 결과로 채점해 실전 기록(signal-log.json)에 쌓는다.
# 2) 최신 데이터로 새 모델을 학습한다.
#    - 마지막 120일을 떼어 두고 설정(트리 수·크기)을 고른 뒤, 그 120일 성적을 '검증 성적'으로 남긴다.
#    - 고른 설정으로 전체 데이터를 다시 학습한다.
#    - 신호 기준 = 최근 120일 확신도 상위 1% (정답은 안 보고 확률 분포만 봄).
# 3) btc-weekday/signal-model.json 과 _src 사본을 바꾼다.
#
# 특징 계산은 _src/btc-weekday/src/signal.ts 와 똑같아야 한다.
import json, os, sys, time, urllib.request, warnings
from concurrent.futures import ThreadPoolExecutor

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss
from sklearn.preprocessing import StandardScaler

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SITE = os.path.join(ROOT, "btc-weekday")
MODEL = os.path.join(SITE, "signal-model.json")
LOG = os.path.join(SITE, "signal-log.json")
SRC_COPY = os.path.join(os.path.dirname(__file__), "signal-model.json")
START = "2020-09-01"
HOUR = 3_600_000
VALID_DAYS = 120
LOG_KEEP_DAYS = 400
warnings.filterwarnings("ignore", category=FutureWarning)
HOSTS = ["https://data-api.binance.vision", "https://api.binance.com"]


def klines(sym):
    start = int(pd.Timestamp(START, tz="UTC").timestamp() * 1000)
    end = int(time.time() * 1000)

    def one(s):
        last = None
        for i in range(6):
            for h in HOSTS:
                try:
                    u = f"{h}/api/v3/klines?symbol={sym}USDT&interval=1h&startTime={s}&limit=1000"
                    return json.load(urllib.request.urlopen(u, timeout=30))
                except Exception as e:  # noqa: BLE001
                    last = e
            time.sleep(2 + i * 2)
        raise RuntimeError(f"{sym}: {last}")

    with ThreadPoolExecutor(4) as ex:
        parts = list(ex.map(one, range(start, end, 1000 * HOUR)))
    rows = [r for p in parts for r in p]
    df = pd.DataFrame(rows, columns="t o h l c v ct qv n tb tbq x".split())[["t", "o", "h", "l", "c", "v", "tb"]].astype(float)
    df["t"] = pd.to_datetime(df.t, unit="ms", utc=True)
    return df.drop_duplicates("t").set_index("t").sort_index().iloc[:-1]  # 진행 중인 봉 제외


def feats(df, p):
    c = df.c
    lr = np.log(c).diff()
    F = pd.DataFrame(index=df.index)
    for k in [1, 2, 4, 8, 24, 72, 168]:
        F[f"{p}r{k}"] = np.log(c / c.shift(k))
    for k in [24, 168]:
        F[f"{p}vol{k}"] = lr.rolling(k).std()
    F[f"{p}z1"] = lr / F[f"{p}vol168"]
    for k in [1, 4, 24]:
        F[f"{p}tbr{k}"] = (df.tb.rolling(k).sum() / df.v.rolling(k).sum()) - 0.5
    lv = np.log(df.v + 1)
    F[f"{p}vz"] = (lv - lv.rolling(168).mean()) / lv.rolling(168).std()
    F[f"{p}hi168"] = np.log(c / c.rolling(168).max())
    F[f"{p}lo168"] = np.log(c / c.rolling(168).min())
    F[f"{p}rng"] = (df.h - df.l) / c
    return F


def build():
    bars = {s: klines(s) for s in ["BTC", "ETH", "SOL", "BNB"]}
    B = bars["BTC"]
    al = {s: d.reindex(B.index) for s, d in bars.items()}
    FB = feats(al["BTC"], "b_")
    FB["hour"] = B.index.hour
    FB["dow"] = B.index.day_of_week
    FX = pd.concat([FB] + [feats(al[s], s.lower() + "_") for s in ["ETH", "SOL", "BNB"]], axis=1)
    for s in ["eth", "sol", "bnb"]:
        for k in [1, 4, 24]:
            FX[f"{s}_rel{k}"] = FX[f"{s}_r{k}"] - FX[f"b_r{k}"]
    return B, FX


def fit(tr, va, X, leaves, n, seed=0):
    g = lgb.LGBMClassifier(n_estimators=n, num_leaves=leaves, learning_rate=0.02, min_child_samples=300, subsample=0.7,
                           subsample_freq=1, colsample_bytree=0.6, reg_lambda=5, random_state=seed, verbose=-1).fit(tr[X], tr.y)
    sc = StandardScaler().fit(tr[X])
    lg = LogisticRegression(C=0.05, max_iter=3000).fit(sc.transform(tr[X]), tr.y)
    return g, sc, lg


def proba(m, d, X):
    g, sc, lg = m
    return (g.predict_proba(d[X])[:, 1] + lg.predict_proba(sc.transform(d[X]))[:, 1]) / 2


def export(m, X, th, data_end, valid):
    g, sc, lg = m
    dm = g.booster_.dump_model()

    def flat(node, out):
        i = len(out["f"])
        for k in "ftlr":
            out[k].append(0)
        if "leaf_value" in node:
            out["f"][i] = -1
            out["t"][i] = node["leaf_value"]
            return i
        assert node["decision_type"] == "<="
        out["f"][i] = node["split_feature"]
        out["t"][i] = node["threshold"]
        out["l"][i] = flat(node["left_child"], out)
        out["r"][i] = flat(node["right_child"], out)
        return i

    r = lambda a: [float(f"{x:.6g}") for x in a]  # noqa: E731
    trees = []
    for ti in dm["tree_info"]:
        o = {"f": [], "t": [], "l": [], "r": []}
        flat(ti["tree_structure"], o)
        o["t"] = r(o["t"])
        trees.append(o)
    return {
        "features": X, "trees": trees, "mean": r(sc.mean_), "scale": r(sc.scale_), "coef": r(lg.coef_[0]),
        "icpt": float(lg.intercept_[0]), "th": th,
        "trainEnd": pd.Timestamp(data_end, unit="ms", tz="UTC").strftime("%Y-%m-%d"),
        "dataEnd": int(data_end), "valid": valid, "trainedAt": int(time.time() * 1000),
    }


def predict_json(model, x):
    """올라가 있는 모델(JSON)로 확률 계산 — signal.ts 의 predictRow 와 같다."""
    raw = 0.0
    for tr in model["trees"]:
        i = 0
        while tr["f"][i] >= 0:
            i = tr["l"][i] if x[tr["f"][i]] <= tr["t"][i] else tr["r"][i]
        raw += tr["t"][i]
    z = model["icpt"] + sum(c * ((v - m) / s) for c, v, m, s in zip(model["coef"], x, model["mean"], model["scale"]))
    sig = lambda v: 1 / (1 + np.exp(-v))  # noqa: E731
    return float((sig(raw) + sig(z)) / 2)


def main():
    B, FX = build()
    c = B.c
    fwd = np.log(c.shift(-1) / c)
    y = (fwd > 0).astype(float)
    y[fwd == 0] = np.nan
    X = list(FX.columns)

    # 1) 실전 기록: 지금 모델이 학습 이후 낸 강한 신호를 채점
    log = json.load(open(LOG)) if os.path.exists(LOG) else []
    if os.path.exists(MODEL):
        old = json.load(open(MODEL))
        old_end = old.get("dataEnd") or int(pd.Timestamp(old["trainEnd"], tz="UTC").timestamp() * 1000)
        seen = {e["t"] for e in log}
        Fo = FX[old["features"]]
        added = 0
        for ts, row in Fo.dropna().iterrows():
            t_pred = int(ts.timestamp() * 1000) + HOUR  # 예측한 1시간 봉의 시작
            if t_pred <= old_end or t_pred in seen or not np.isfinite(fwd.get(ts, np.nan)):
                continue
            p = predict_json(old, row.tolist())
            if abs(p - 0.5) < old["th"]:
                continue
            log.append({"t": t_pred, "p": round(p, 4), "ret": round(float(np.expm1(fwd[ts]) * 100), 4), "model": old["trainEnd"]})
            added += 1
        cut = int(time.time() * 1000) - LOG_KEEP_DAYS * 24 * HOUR
        log = sorted([e for e in log if e["t"] >= cut], key=lambda e: e["t"])
        print(f"실전 기록 +{added} (총 {len(log)})")

    # 2) 새 모델
    D = FX.assign(y=y)[FX.index >= pd.Timestamp("2020-10-01", tz="UTC")].dropna()
    vstart = D.index.max() - pd.Timedelta(days=VALID_DAYS)
    tr = D[D.index < vstart - pd.Timedelta(hours=1)]
    va = D[D.index >= vstart]
    best = None
    for leaves in [8, 16, 31]:
        for n in [100, 300, 600]:
            m = fit(tr, va, X, leaves, n)
            ll = log_loss(va.y, proba(m, va, X))
            if best is None or ll < best[0]:
                best = (ll, leaves, n, m)
    ll, leaves, n, m = best
    pv = proba(m, va, X)
    cv = np.abs(pv - 0.5)
    s = cv >= np.quantile(cv, 0.99)
    hit = float(((pv > 0.5) == va.y.values)[s].mean())
    allhit = float(((pv > 0.5) == va.y.values).mean())
    valid = {"from": va.index.min().strftime("%Y-%m-%d"), "to": va.index.max().strftime("%Y-%m-%d"),
             "n": int(s.sum()), "hit": round(hit, 4), "all": round(allhit, 4), "leaves": leaves, "trees": n}
    print("검증", valid)
    if ll > log_loss(va.y, np.full(len(va), va.y.mean())) + 0.002:
        print("검증 성적이 '아무것도 모름'보다 나빠서 이번엔 바꾸지 않아요")
        json.dump(log, open(LOG, "w"), separators=(",", ":"))
        return
    final = fit(D, None, X, leaves, n)
    recent = D[D.index >= vstart]
    th = float(np.quantile(np.abs(proba(final, recent, X) - 0.5), 0.99))
    data_end = int(D.index.max().timestamp() * 1000) + HOUR  # 마지막으로 학습에 쓴 결과 봉의 시작
    out = export(final, X, th, data_end, valid)
    for path in (MODEL, SRC_COPY):
        json.dump(out, open(path, "w"), separators=(",", ":"))
    json.dump(log, open(LOG, "w"), separators=(",", ":"))
    print("새 모델", out["trainEnd"], "기준", round(th, 4), "트리", len(out["trees"]))


if __name__ == "__main__":
    sys.exit(main())
