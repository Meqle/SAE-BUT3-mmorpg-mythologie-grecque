import { GodAffinity, GODS_LORE, MAX_NAME_LENGTH } from '@greek-myth/shared';
import { Shield, Swords } from 'lucide-react';
import { HERO_CLASS_LIST, HERO_CLASSES, HeroClassId } from '../../../game/data/classes';
import { box, Panel } from '../Panel';

interface HeroTabProps {
  heroName: string;
  onChangeHeroName: (name: string) => void;
  selectedClass: HeroClassId;
  onSelectClass: (cls: HeroClassId) => void;
}

const GOD_LIST = Object.keys(GODS_LORE) as GodAffinity[];

export function HeroTab({
  heroName,
  onChangeHeroName,
  selectedClass,
  onSelectClass
}: HeroTabProps) {
  const cls = HERO_CLASSES[selectedClass];

  return (
    <Panel>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
        <div style={{ fontSize: 13, color: '#facc15', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 'bold' }}>
          <Swords size={15} /> Création du Héros
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 10, color: '#94a3b8' }}>Nom :</span>
          <input
            type="text"
            value={heroName}
            maxLength={MAX_NAME_LENGTH}
            onChange={(e) => onChangeHeroName(e.target.value)}
            style={{
              backgroundColor: '#0c1320',
              border: '2px solid #2b3950',
              color: '#fff',
              fontFamily: 'Silkscreen, monospace',
              fontSize: 11,
              padding: '4px 8px',
              borderRadius: 4,
              outline: 'none',
              width: 145
            }}
          />
        </div>
      </div>

      {/* 4 classes de la BDD */}
      <div style={{ fontSize: 9, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 6 }}>Classe de combat</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 10 }}>
        {HERO_CLASS_LIST.map((id) => {
          const c = HERO_CLASSES[id];
          const active = id === selectedClass;
          return (
            <button
              key={id}
              onClick={() => onSelectClass(id)}
              style={{
                ...box,
                backgroundColor: active ? '#293a54' : '#0e1522',
                border: active ? `2px solid ${c.accentColor}` : box.border,
                padding: '7px 4px',
                cursor: 'pointer',
                textAlign: 'center',
                fontFamily: 'Silkscreen, monospace'
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 'bold', color: active ? c.accentColor : '#e2e8f0' }}>{c.name}</div>
              <div style={{ fontSize: 8, color: '#94a3b8', marginTop: 2 }}>PV {c.baseHp} • ATQ {c.baseAttack}</div>
            </button>
          );
        })}
      </div>

      <div style={{ ...box, backgroundColor: '#0c1320', padding: '7px 10px', marginBottom: 10, borderLeft: `3px solid ${cls.accentColor}` }}>
        <div style={{ fontSize: 10, color: cls.accentColor, fontWeight: 'bold' }}>{cls.name} — {cls.title}</div>
        <div style={{ fontSize: 9, color: '#cbd5e1', marginTop: 2 }}>{cls.description}</div>
      </div>

      {/* les dieux ne se choisissent plus ici : on gagne leur affinite au temple */}
      <div style={{ fontSize: 9, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
        <Shield size={11} color="#facc15" /> Les six dieux
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4, marginBottom: 8 }}>
        {GOD_LIST.map((id) => (
          <div key={id} style={{ textAlign: 'center' }}>
            <img src={`/assets/mythos/temple/ui/medaillon_${id.toLowerCase()}.png`} alt={GODS_LORE[id].name} style={{ width: 34, height: 34 }} />
            <div style={{ fontSize: 8, color: GODS_LORE[id].color }}>{GODS_LORE[id].name}</div>
          </div>
        ))}
      </div>
      <div style={{ ...box, backgroundColor: '#0c1320', padding: '7px 10px', borderLeft: '3px solid #facc15' }}>
        <div style={{ fontSize: 10, fontWeight: 'bold', color: '#facc15' }}>Aucun dieu au départ</div>
        <div style={{ fontSize: 9, color: '#cbd5e1', marginTop: 2 }}>
          Votre héros naît sans protecteur. Sur l'Agora, prenez le portail du Sanctuaire des Six : offrandes, affinité,
          puis choisissez votre dieu. Plus l'affinité grandit, plus ses pouvoirs se débloquent.
        </div>
      </div>
    </Panel>
  );
}
