/**
 * A personal good-luck page. The friend's name travels in the link after the # and is never
 * stored anywhere: no list of names exists in this code or on any server.
 *   /luck/#Some%20Name
 */
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clover } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BASE_ODDS, HUNT_ENDS, TREASURE_HOURS, countdown } from '../lib/hunt.ts';
import { fmt } from '../lib/analysis.ts';
import { EASE } from '../components/Motion.tsx';
import sender from './sender.png';

const SENDER = 'Haider Top G';

// One of these is picked from the name, so each friend gets their own wording and it never changes on reload.
const MESSAGES: ((n: string) => string)[] = [
  n => `${n}, I know the token has not dropped for you yet. It has not dropped for most of the lobby either. This last Treasure Hour is the best shot anyone gets, so every bit of luck I have is yours.`,
  n => `No token yet, ${n}? Then this hour is yours. The odds are ten times kinder than usual, and I am sending all the luck I can carry. Go open everything.`,
  n => `${n}, we have both been cracking chests for weeks with nothing to show. One more hour, the best one of the whole hunt. I am rooting for you harder than for myself.`,
  n => `This one is for you, ${n}. The final Treasure Hour is the one that counts, and somebody in our friends list has to land it. I would love it to be you.`,
  n => `${n}, the hunt is nearly over and your token is still out there in some chest. Drop in, loot fast, and take my luck with you. You have earned a win.`,
  n => `Still hunting, ${n}? Me too. But luck is better shared, so here is mine for the final hour. If that gold compass shows up for you, I want to hear the scream.`,
  n => `${n}, last chance of the whole event and the boost has never been this big. I am not saying it will drop. I am saying if it drops for anyone, I hope it is you.`,
  n => `One hour left to matter, ${n}. Forget the weeks of empty chests. Fresh drop, fresh luck, and all of mine on top. Go get it.`,
  n => `${n}, every empty chest so far was just practice. This is the hour the hunt was saving up for. My luck is in your backpack now, so use it well.`,
  n => `I thought of you when I saw the final hour announced, ${n}. No token yet is not the same as no token ever. One good chest changes everything.`,
  n => `${n}, you have put in the matches. You have opened the chests. Now the game finally tilts the odds your way for one hour. Take my luck and make it count.`,
  n => `Final hour, ${n}, and I want a friend of mine holding that compass by the end of it. You are my pick. Loot like you mean it.`,
  n => `${n}, nobody deserves a lucky chest more than someone who kept showing up. This is me handing you whatever luck I have left for the hunt.`,
  n => `Whatever happens in this last hour, ${n}, it has been a good hunt with you in the lobby. But let us be honest: it would be a lot better with a token. Go find it.`,  n => `${n}, I am not letting the hunt end without sending this. You are one chest away from the best two weeks the Item Shop has ever given anyone. All my luck, straight to you.`,
  n => `${n}, quick one before the final hour. I have a good feeling about your chests today, and I do not say that to everyone. Take my luck, drop in, and prove me right.`,
];
const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0)!; h = Math.imul(h, 16777619); } return h >>> 0; };

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  return now;
}
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

export function LuckPage() {
  const reduce = useReducedMotion();
  const now = useNow();
  // Link shape: #Name or #Name~7, where the number picks the message so no two friends share one.
  const [name, pick] = useMemo(() => {
    try {
      const raw = decodeURIComponent(location.hash.slice(1)), m = raw.match(/^(.*)~(\d{1,2})$/);
      return [(m ? m[1] : raw).trim().slice(0, 40) || 'friend', m ? Number(m[2]) : null] as const;
    } catch { return ['friend', null] as const; }
  }, []);
  const seed = useMemo(() => hash(name), [name]);
  const message = MESSAGES[(pick ?? seed) % MESSAGES.length](name);
  const key = `luck-claimed:${name}`;
  const [claimed, setClaimed] = useState(() => { try { return localStorage.getItem(key) === '1'; } catch { return false; } });
  const [burst, setBurst] = useState(0);
  const [chests, setChests] = useState(40);
  useEffect(() => { document.title = `${name}, luck from ${SENDER}`; }, [name]);

  // The hour that matters: the one still to come or running now; after that, the last one.
  const hour = TREASURE_HOURS.find(h => h.end > now) ?? TREASURE_HOURS[TREASURE_HOURS.length - 1];
  const live = hour.start <= now && hour.end > now, over = now >= hour.end || now >= Math.max(HUNT_ENDS, hour.end);
  const boosted = BASE_ODDS / hour.multiplier;
  const chance = 1 - Math.pow(1 - 1 / boosted, chests);
  const luckyChest = 3 + (seed % 9);

  function claim() {
    setClaimed(true); setBurst(b => b + 1);
    try { localStorage.setItem(key, '1'); } catch { /* private window: the claim still shows for this visit */ }
  }
  const coins = useMemo(() => Array.from({ length: 30 }, (_, k) => {
    const a = (k / 30) * Math.PI * 2 + ((seed >> (k % 13)) % 10) / 10, r = 140 + ((seed >> (k % 7)) % 160);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r - 60, s: 8 + (k % 4) * 4, d: (k % 6) * 0.02 };
  }), [seed]);
  const rise = (delay: number) => ({ initial: reduce ? false : { opacity: 0, y: 26 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay, ease: EASE } }) as const;

  return (
    <main className="luck wrap">
      <header className="luck-top"><a className="brand" href="../">Plunder <span>Planner</span></a></header>

      <section className="luck-hero">
        <div className="luck-copy">
          <motion.p className="cap luck-from" {...rise(0)}>A message from {SENDER}</motion.p>
          <motion.h1 {...rise(0.08)}>{name}, <em>this luck is yours.</em></motion.h1>
          <motion.p className="luck-message" {...rise(0.2)}>{message}</motion.p>

          <motion.div className="luck-claim" {...rise(0.32)}>
            <div className="claim-wrap">
              <motion.button type="button" className="btn primary claim" onClick={claim} whileTap={{ scale: 0.94 }} whileHover={{ scale: 1.03 }} aria-pressed={claimed}>
                <Clover weight="fill" aria-hidden="true" />{claimed ? 'Luck claimed. Tap for more' : `Claim ${SENDER.split(' ')[0]}'s luck`}
              </motion.button>
              <AnimatePresence>
                {burst > 0 && !reduce && coins.map((c, k) => (
                  <motion.span key={`${burst}-${k}`} className="coin-bit" style={{ width: c.s, height: c.s }}
                    initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }} animate={{ x: c.x, y: [0, c.y - 40, c.y + 120], opacity: [1, 1, 0], scale: 1, rotate: 360 }}
                    transition={{ duration: 1.3, delay: c.d, ease: 'easeOut' }} />
                ))}
              </AnimatePresence>
            </div>
            <AnimatePresence>
              {claimed && (
                <motion.p className="luck-claimed" role="status" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  It is yours now. For fun, keep an eye on chest number <b>{luckyChest}</b> of your first match.
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        <motion.figure className="luck-figure" initial={reduce ? false : { opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.15, ease: EASE }}>
          <div className="luck-glow" aria-hidden="true" />
          <motion.img key={burst} src={sender} alt={`${SENDER}'s outfit, pointing at you`} animate={burst && !reduce ? { y: [0, -26, 0], rotate: [0, -3, 0] } : undefined} transition={{ duration: 0.6, ease: 'easeOut' }} />
          <figcaption>{SENDER} is sending you luck</figcaption>
        </motion.figure>
      </section>

      <motion.section className="luck-grid" {...rise(0.45)}>
        <div className="card luck-timer">
          <span className="badge gold">{over ? 'The hunt is over' : live ? 'Final Treasure Hour is live' : 'Final Treasure Hour'}</span>
          {over ? (
            <p className="luck-over">The last Treasure Hour has finished. I hope that compass dropped for you. If it did, plan where to spend it.</p>
          ) : (
            <>
              <p className="cap">{live ? 'Ends in' : 'Starts in'}</p>
              <p className="clock" role="timer">{countdown((live ? hour.end : hour.start) - now)}</p>
              <p className="muted">{dayFmt.format(hour.start)} to {timeFmt.format(hour.end)}, your time</p>
              <p className="luck-tip">{live ? 'It is on. Drop in and open every chest you can reach.' : 'Be in a normal match when it starts. Land somewhere with a lot of chests.'}</p>
            </>
          )}
        </div>

        <div className="card luck-odds">
          <header className="card-head"><h2>Your odds this hour</h2><p>Pirate Shop Access, per chest opened in a normal match</p></header>
          <dl className="odds-pair">
            <div><dt>Any other time</dt><dd>1 in {fmt(BASE_ODDS)}</dd></div>
            <div className="hot"><dt>During this hour, {hour.multiplier}x</dt><dd>1 in {fmt(boosted)}</dd></div>
          </dl>
          <div className="slider">
            <label htmlFor="chests"><span>Chests you open in the hour</span><b>{chests}</b></label>
            <input id="chests" type="range" min={5} max={150} step={5} value={chests} onChange={e => setChests(Number(e.target.value))} />
          </div>
          <p className="luck-chance">Your chance: <b>{(chance * 100).toFixed(chance >= 0.01 ? 1 : 2)}%</b>, about 1 in {fmt(1 / chance)}.</p>
          <p className="footnote">Still a long shot, and that is the honest number. But it is {hour.multiplier} times better than any normal hour, so it is the one worth playing.</p>
        </div>
      </motion.section>

      <motion.section className="luck-next" {...rise(0.55)}>
        <h2>If it drops, do not waste it.</h2>
        <p>The token makes the whole Item Shop free for 14 days. Which 14 days you pick changes what you get.</p>
        <a className="btn ghost" href="../">Find your best 14 days<ArrowRight weight="bold" aria-hidden="true" /></a>
      </motion.section>

      <footer className="footer"><p>Sent with Plunder Planner. Odds and times from fortnite.bot, quoting Epic. Not affiliated with or endorsed by Epic Games.</p></footer>
    </main>
  );
}
