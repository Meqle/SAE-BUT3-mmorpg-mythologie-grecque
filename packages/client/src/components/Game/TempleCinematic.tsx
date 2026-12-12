// Cinematique de la premiere arrivee au temple des dieux (vue isometrique, ~7 s) :
// la camera descend vers la porte du temple, titre « Sanctuaire des Six », fondu blanc -> salle des dieux.
// Images : public/assets/mythos/temple/cinematique (montage P30 : fond, ile du temple detouree, nuages).
// Clic, Entree ou Echap : passer.
import { useEffect, useRef } from 'react';

const DIR = '/assets/mythos/temple/cinematique';
const DUREE = 7000;

const CSS = `
@keyframes tc-camera { 0% { transform: scale(1) translateY(-2%); } 15% { transform: scale(1) translateY(-2%); } 100% { transform: scale(1.9) translateY(0); } }
@keyframes tc-nuages { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@keyframes tc-noir { 0% { opacity: 1; } 12% { opacity: 0; } 100% { opacity: 0; } }
@keyframes tc-titre { 0%, 22% { opacity: 0; transform: translateY(8px); } 34%, 76% { opacity: 1; transform: translateY(0); } 88%, 100% { opacity: 0; } }
@keyframes tc-blanc { 0%, 80% { opacity: 0; } 100% { opacity: 1; } }
@keyframes tc-rayons { 0%, 100% { opacity: 0.35; } 50% { opacity: 0.6; } }
`;

export function TempleCinematic({ onEnd }: { onEnd: () => void }) {
  // le parent se redessine souvent (HUD) : on garde le dernier onEnd sans relancer le minuteur
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  useEffect(() => {
    const end = () => endRef.current();
    const t = window.setTimeout(end, DUREE);
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') end();
    };
    window.addEventListener('keydown', key);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', key);
    };
  }, []);

  const pixel = { imageRendering: 'pixelated' as const, position: 'absolute' as const };
  return (
    <div onClick={onEnd} style={{ position: 'fixed', inset: 0, zIndex: 90, background: '#000', overflow: 'hidden', cursor: 'pointer' }}>
      <style>{CSS}</style>
      {/* scene 16:9 qui couvre l'ecran ; la camera zoome vers la porte du temple */}
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: 'max(100vw, 177.78dvh)', height: 'max(56.25vw, 100dvh)', transform: 'translate(-50%, -50%)' }}>
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '58.5% 66%', animation: `tc-camera ${DUREE}ms ease-in-out forwards` }}>
          <img src={`${DIR}/fond.png`} alt="" style={{ ...pixel, inset: 0, width: '100%', height: '100%' }} />
          <div style={{ position: 'absolute', left: 0, top: '4%', width: '200%', height: '17%', display: 'flex', animation: 'tc-nuages 40s linear infinite', opacity: 0.9 }}>
            <img src={`${DIR}/nuages.png`} alt="" style={{ width: '50%', height: '100%', imageRendering: 'pixelated' }} />
            <img src={`${DIR}/nuages.png`} alt="" style={{ width: '50%', height: '100%', imageRendering: 'pixelated' }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(125deg, rgba(255,236,170,0.55) 0%, rgba(255,236,170,0) 38%)', mixBlendMode: 'screen', animation: 'tc-rayons 3s ease-in-out infinite' }} />
          <img src={`${DIR}/ile.png`} alt="" style={{ ...pixel, left: '16.5%', top: '29.2%', width: '82.8%' }} />
        </div>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, top: '16%', display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div style={{ position: 'relative', width: 'min(520px, 86vw)', aspectRatio: '409 / 59', animation: `tc-titre ${DUREE}ms ease-out forwards` }}>
        <img src="/assets/mythos/temple/ui/cartouche_titre.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Cinzel, serif', fontWeight: 700, fontSize: 'min(26px, 5.5vw)', color: '#1f1a14', letterSpacing: 1 }}>
          Sanctuaire des Six
        </div>
      </div>
      </div>

      <div style={{ position: 'absolute', inset: 0, background: '#000', pointerEvents: 'none', animation: `tc-noir ${DUREE}ms linear forwards` }} />
      <div style={{ position: 'absolute', inset: 0, background: '#fffdf4', pointerEvents: 'none', animation: `tc-blanc ${DUREE}ms ease-in forwards` }} />
      <div style={{ position: 'absolute', right: 16, bottom: 14, fontFamily: 'Cinzel, serif', fontSize: 12, color: '#f5e6b8', textShadow: '0 1px 2px #000' }}>
        Cliquer pour passer
      </div>
    </div>
  );
}
