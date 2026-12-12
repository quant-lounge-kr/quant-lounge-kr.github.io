// 퀵플렉스 로또추첨: 매주 토요일 추첨 뒤 lotto.json에 새 회차를 넣는다.
// 1순위 동행복권 공식 API, 막혀 있으면 smok95/lotto 공개 데이터(동행복권 결과를 옮겨 둔 것)를 쓴다.
// 두 곳이 모두 답하면 번호가 같은지 대조하고, 다르면 공식 값을 쓴다. 새 회차가 없으면 파일을 건드리지 않는다.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = process.argv[2] || 'lotto.json';
const KEEP = 120;              // 보관할 최근 회차 수
const DRAW_MIN = 20 * 60 + 45; // 토 20:45 KST 이후 결과 공개

const UA = { 'User-Agent': 'Mozilla/5.0 (quickflex lotto updater)', 'Accept': 'application/json,text/plain,*/*' };

function kstNow() { return new Date(Date.now() + 9 * 3600e3); }
function addDays(iso, n) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

function valid(r) {
  if (!r || !(r.round > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return false;
  const all = [...r.numbers, r.bonus];
  return r.numbers.length === 6 && all.every(n => Number.isInteger(n) && n >= 1 && n <= 45) && new Set(all).size === 7;
}

async function getJson(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(15000) });
      const text = await res.text();
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return JSON.parse(text);
    } catch (e) { last = e; await new Promise(r => setTimeout(r, 3000 * (i + 1))); }
  }
  throw last;
}

async function fromOfficial(no) {
  const d = await getJson(`https://www.dhlottery.co.kr/common.do?method=getLottoNumber&drwNo=${no}`);
  if (d.returnValue !== 'success' || Number(d.drwNo) !== no) return null;
  const r = { round: no, date: String(d.drwNoDate).slice(0, 10),
    numbers: [1, 2, 3, 4, 5, 6].map(i => Number(d['drwtNo' + i])).sort((a, b) => a - b), bonus: Number(d.bnusNo) };
  return valid(r) ? r : null;
}

async function fromSmok95(no) {
  const d = await getJson(`https://smok95.github.io/lotto/results/${no}.json`);
  if (Number(d.draw_no) !== no) return null;
  const r = { round: no, date: String(d.date).slice(0, 10),
    numbers: (d.numbers || []).map(Number).sort((a, b) => a - b), bonus: Number(d.bonus_no) };
  return valid(r) ? r : null;
}

async function fetchRound(no, expectDate) {
  const [a, b] = await Promise.allSettled([fromOfficial(no), fromSmok95(no)]);
  const off = a.status === 'fulfilled' ? a.value : null;
  const alt = b.status === 'fulfilled' ? b.value : null;
  console.log(`round ${no}: official=${off ? 'ok' : (a.reason?.message || 'none')} smok95=${alt ? 'ok' : (b.reason?.message || 'none')}`);
  const same = off && alt && off.numbers.join() === alt.numbers.join() && off.bonus === alt.bonus;
  if (off && alt && !same) console.log('  ! 두 출처의 번호가 달라 공식 값을 씁니다', JSON.stringify(off), JSON.stringify(alt));
  const r = off || alt;
  if (!r) return null;
  if (r.date !== expectDate) { console.log(`  ! 날짜가 예상(${expectDate})과 달라 건너뜀: ${r.date}`); return null; }
  return { ...r, src: off ? 'dhlottery' : 'smok95' };
}

const data = JSON.parse(readFileSync(FILE, 'utf8'));
const rounds = (data.rounds || []).filter(valid).sort((a, b) => b.round - a.round);
if (!rounds.length) throw new Error('lotto.json has no rounds');

const now = kstNow(), today = now.toISOString().slice(0, 10), mins = now.getUTCHours() * 60 + now.getUTCMinutes();
let added = [];
for (let i = 0; i < 8; i++) {
  const last = rounds[0], no = last.round + 1, date = addDays(last.date, 7);
  if (date > today || (date === today && mins < DRAW_MIN)) break;   // 아직 추첨 전
  const r = await fetchRound(no, date);
  if (!r) break;
  const { src, ...row } = r;
  rounds.unshift(row);
  added.push(`${no}(${src})`);
}

if (!added.length) {
  console.log('새 회차 없음 · latest', rounds[0].round);
  // 점검용: 출처들이 지금 답하는지, 가진 최신 회차와 같은지 기록만 한다 (파일은 안 바꿈)
  const k = rounds[0];
  const chk = await fetchRound(k.round, k.date).catch(e => (console.log('  probe error', e.message), null));
  if (chk) console.log('  probe', chk.src, chk.numbers.join() === k.numbers.join() && chk.bonus === k.bonus ? '일치' : '불일치!');
  process.exit(0);
}

const iso = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19) + '+09:00';
const out = { source: '동행복권 로또6/45 (dhlottery.co.kr)', updated: iso, latest: rounds[0].round, rounds: rounds.slice(0, KEEP) };
writeFileSync(FILE, JSON.stringify(out, null, 1) + '\n');
console.log('추가:', added.join(', '));
writeFileSync(process.env.GITHUB_OUTPUT || '/dev/null', `added=${added.map(s => s.split('(')[0]).join(',')}\n`, { flag: 'a' });
