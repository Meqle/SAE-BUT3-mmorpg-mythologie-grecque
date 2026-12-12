// Fenetre du temple des dieux (zone temple_dieux)
// - view = un dieu : sa colonne (portrait, affinite, niveaux, offrande, choisir ce dieu)
// - view = 'all' : l'autel d'offrande (les 6 dieux, offrir a chacun)
// Images d'interface : public/assets/mythos/temple/ui (planche P34 + medaillons P33)
import { useState, type CSSProperties, type ReactNode } from 'react';
import { GODS_LORE } from '@greek-myth/shared';
import type { GodAffinity } from '@greek-myth/shared';
import { DIVINE_SKILLS } from '../../game/data/classes';
import { GOD_SKILL_TREES } from '../../game/data/skillTrees';
import {
  affinityOf,
  ALL_GODS,
  canChooseGod,
  CHANGE_GOD_COST,
  DIVINE_LEVEL_THRESHOLDS,
  divineLevelFromAffinity,
  LEVEL_ACTIVE_1,
  LEVEL_ACTIVE_2,
  LEVEL_DIVINE_POWER,
  MAX_DIVINE_LEVEL,
  nextLevelProgress,
  OFFERING_COST,
  OFFERING_DAILY_CAP,
  OFFERING_POINTS,
  offeringPointsLeftToday,
  passiveLabel
} from '../../game/data/divinity';
import type { GameProgressState } from '../../game/state/gameState';

const UI = '/assets/mythos/temple/ui';
const INK = '#1f1a14';
const GOLD = '#f5d77a';
const PARCHMENT = '#f3ead3';
const low = (g: GodAffinity) => g.toLowerCase();

interface TempleModalProps {
  view: GodAffinity | 'all';
  state: GameProgressState;
  onOffer: (god: GodAffinity) => void;
  onChoose: (god: GodAffinity) => void;
  onSelect: (view: GodAffinity | 'all') => void;
  onClose: () => void;
}

function Btn({ children, onClick, disabled, title, width = 150 }: { children: ReactNode; onClick: () => void; disabled?: boolean; title?: string; width?: number }) {
  const [hover, setHover] = useState(false);
  const img = disabled ? 'bouton_desactive' : hover ? 'bouton_survol' : 'bouton_normal';
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width,
        height: 40,
        border: 'none',
        background: `url(${UI}/${img}.png) center / 100% 100% no-repeat`,
        color: disabled ? '#4b5563' : INK,
        fontFamily: 'Cinzel, serif',
        fontWeight: 700,
        fontSize: 12,
        cursor: disabled ? 'not-allowed' : 'pointer',
        padding: '0 14px'
      }}
    >
      {children}
    </button>
  );
}

function Gauge({ points, compact = false }: { points: number; compact?: boolean }) {
  const next = nextLevelProgress(points);
  const pct = next ? Math.min(1, (points - next.from) / (next.to - next.from)) : 1;
  const w = compact ? 150 : 260;
  return (
    <div style={{ position: 'relative', width: w, height: compact ? 16 : 26 }}>
      <img src={`${UI}/jauge_vide.png`} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <div style={{ position: 'absolute', inset: 0, width: `${pct * 100}%`, overflow: 'hidden' }}>
        <img src={`${UI}/jauge_pleine.png`} alt="" style={{ width: w, height: '100%' }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: compact ? 9 : 11, fontWeight: 700, color: INK, textShadow: '0 0 3px #fff8' }}>
        {next ? `${points} / ${next.to}` : `${points} — max`}
      </div>
    </div>
  );
}

function Pips({ level, size = 16 }: { level: number; size?: number }) {
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {Array.from({ length: MAX_DIVINE_LEVEL }, (_, i) => (
        <img key={i} src={`${UI}/pastille_${i < level ? 'pleine' : 'vide'}.png`} alt="" style={{ width: size, height: size }} />
      ))}
    </div>
  );
}

const panel: CSSProperties = {
  borderStyle: 'solid',
  borderWidth: 26,
  borderImage: `url(${UI}/cadre_fenetre.png) 28 fill stretch`,
  color: PARCHMENT,
  fontFamily: 'Outfit, sans-serif',
  position: 'relative'
};

export function TempleModal({ view, state, onOffer, onChoose, onSelect, onClose }: TempleModalProps) {
  const left = offeringPointsLeftToday(state);
  const offerBlocked = state.gold < OFFERING_COST || left <= 0;
  const offerTitle = state.gold < OFFERING_COST ? `Il faut ${OFFERING_COST} drachmes` : left <= 0 ? 'Les dieux ont assez reçu aujourd’hui' : undefined;

  const header = (title: string) => (
    <div style={{ position: 'relative', width: 340, height: 50, margin: '-6px auto 8px' }}>
      <img src={`${UI}/cartouche_titre.png`} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Cinzel, serif', fontWeight: 700, fontSize: 16, color: INK }}>
        {title}
      </div>
    </div>
  );

  const goldLine = (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, fontSize: 11, color: '#e2d6b4', marginTop: 8 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <img src={`${UI}/icone_drachme.png`} alt="" style={{ width: 16, height: 16 }} /> {state.gold} drachmes
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <img src={`${UI}/icone_flamme.png`} alt="" style={{ width: 11, height: 16 }} /> Offrandes du jour : {OFFERING_DAILY_CAP - left}/{OFFERING_DAILY_CAP}
      </span>
    </div>
  );

  let body: ReactNode;
  if (view === 'all') {
    body = (
      <>
        {header("Autel d'offrande")}
        <div style={{ fontSize: 11, textAlign: 'center', color: '#e2d6b4', marginBottom: 8 }}>
          Une offrande coûte {OFFERING_COST} drachmes et donne {OFFERING_POINTS} points d'affinité au dieu choisi.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {ALL_GODS.map((g) => {
            const pts = affinityOf(state, g);
            const lore = GODS_LORE[g];
            return (
              <div key={g} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(8,14,28,0.55)', padding: '4px 8px', borderRadius: 4, borderLeft: `3px solid ${lore.color}` }}>
                <button onClick={() => onSelect(g)} title="Voir ce dieu" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
                  <img src={`${UI}/medaillon_${low(g)}.png`} alt={lore.name} style={{ width: 34, height: 34 }} />
                </button>
                <div style={{ width: 92 }}>
                  <div style={{ fontFamily: 'Cinzel, serif', fontWeight: 700, fontSize: 12, color: lore.color }}>{lore.name}{state.god === g ? ' ★' : ''}</div>
                  <Pips level={divineLevelFromAffinity(pts)} size={11} />
                </div>
                <Gauge points={pts} compact />
                <Btn onClick={() => onOffer(g)} disabled={offerBlocked} title={offerTitle} width={96}>Offrir</Btn>
              </div>
            );
          })}
        </div>
        {goldLine}
      </>
    );
  } else {
    const g = view;
    const lore = GODS_LORE[g];
    const pts = affinityOf(state, g);
    const lvl = divineLevelFromAffinity(pts);
    const isActive = state.god === g;
    const choose = canChooseGod(state, g);
    const actives = (GOD_SKILL_TREES[g] ?? []).filter((n) => n.unlocksActive).map((n) => n.unlocksActive!.name);
    const unlocks: [number, string][] = [
      [1, `Le dieu vous accepte • ${passiveLabel(g, 1)}`],
      [2, `Passif renforcé • ${passiveLabel(g, 2)}`],
      [LEVEL_DIVINE_POWER, `Pouvoir divin : ${DIVINE_SKILLS[g].skillName}`],
      [LEVEL_ACTIVE_1, `Compétence : ${actives[0] ?? '—'}`],
      [LEVEL_ACTIVE_2, `Compétence : ${actives[1] ?? '—'} • ${passiveLabel(g, 5)}`]
    ];
    body = (
      <>
        {header(`Colonne de ${lore.name}`)}
        <div style={{ display: 'flex', gap: 14 }}>
          <div style={{ width: 112, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', background: `radial-gradient(circle at 50% 60%, ${lore.color}40, transparent 70%)` }}>
            <img src={`${UI}/portrait_${low(g)}.png`} alt={lore.name} style={{ maxWidth: 112, maxHeight: 200, filter: lvl === 0 ? 'grayscale(0.7) brightness(0.8)' : undefined }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'Cinzel, serif', fontWeight: 700, fontSize: 17, color: lore.color }}>{lore.name}</div>
            <div style={{ fontSize: 11, color: GOLD, marginBottom: 4 }}>{lore.title}{isActive ? ' — votre protecteur' : ''}</div>
            <div style={{ fontSize: 11, color: '#d6cdb5', marginBottom: 8 }}>{lore.description}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 11 }}>Niveau {lvl}</span>
              <Pips level={lvl} />
            </div>
            <Gauge points={pts} />
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 3 }}>
              {unlocks.map(([need, text]) => (
                <div key={need} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, color: lvl >= need ? '#bbf7d0' : '#a8a29e' }}>
                  {lvl >= need
                    ? <img src={`${UI}/pastille_pleine.png`} alt="" style={{ width: 12, height: 12 }} />
                    : <img src={`${UI}/icone_cadenas.png`} alt="" style={{ width: 10, height: 12 }} />}
                  <span>Niv. {need} ({DIVINE_LEVEL_THRESHOLDS[need - 1]}) — {text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 12 }}>
          <Btn onClick={() => onOffer(g)} disabled={offerBlocked} title={offerTitle}>
            Offrir ({OFFERING_COST} dr.)
          </Btn>
          <Btn onClick={() => onChoose(g)} disabled={!choose.ok} title={choose.ok ? undefined : choose.message} width={190}>
            {isActive ? 'Votre dieu' : state.god ? `Changer (${CHANGE_GOD_COST} dr.)` : 'Choisir ce dieu'}
          </Btn>
        </div>
        {!choose.ok && !isActive && <div style={{ textAlign: 'center', fontSize: 10.5, color: '#fca5a5', marginTop: 5 }}>{choose.message}</div>}
        {goldLine}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 8 }}>
          {ALL_GODS.map((o) => (
            <button key={o} onClick={() => onSelect(o)} title={GODS_LORE[o].name} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', opacity: o === g ? 1 : 0.55 }}>
              <img src={`${UI}/medaillon_${low(o)}.png`} alt={GODS_LORE[o].name} style={{ width: 26, height: 26 }} />
            </button>
          ))}
        </div>
      </>
    );
  }

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(6, 10, 22, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ ...panel, width: 'min(560px, 96vw)', maxHeight: '94dvh', overflowY: 'auto' }}>
        <button
          onClick={onClose}
          title="Fermer (Échap)"
          style={{ position: 'absolute', top: 0, right: 0, width: 24, height: 24, zIndex: 1, borderRadius: 12, border: `2px solid ${GOLD}`, background: '#1e293b', color: GOLD, cursor: 'pointer', fontWeight: 700 }}
        >
          ×
        </button>
        {body}
      </div>
    </div>
  );
}
