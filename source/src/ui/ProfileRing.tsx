// Your initial in a circle, with a gold ring around it that fills as your profile does.
// Every field is optional: the ring invites, it never nags (no badge, no reminder, no count of days).
import { useStore } from '../core/state';
import { DEFAULT_PROFILE, profileDone, profileSteps } from '../core/remote';
import { fa } from '../core/dates';

export function ProfileRing({ size = 40, onClick, title }: { size?: number; onClick?: () => void; title?: string }) {
  const saved = useStore((s) => s.settings.profile);
  const p = { ...DEFAULT_PROFILE, ...saved };
  const done = profileDone(p);
  const steps = profileSteps(p);
  const left = steps.filter((s) => !s.done).length;
  const r = size / 2 - 2.5, c = 2 * Math.PI * r;
  const initial = p.name.trim().charAt(0);
  const label = title ?? (left ? `پروفایل من: ${fa(steps.length - left)} از ${fa(steps.length)} کامل` : 'پروفایل من (کامل)');
  const body = (
    <span className={`p-ring${done >= 1 ? ' full' : ''}`} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line-2)" strokeWidth="2.5" />
        <circle className="p-ring-fill" cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round"
          strokeDasharray={`${c * done} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="p-ring-face" style={{ fontSize: size * 0.4 }}>{initial || (
        <svg viewBox="0 0 24 24" width={size * 0.46} height={size * 0.46} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="3.6" /><path d="M5 20c1.2-3.6 4-5.4 7-5.4s5.8 1.8 7 5.4" /></svg>
      )}</span>
    </span>
  );
  return onClick ? <button className="p-ring-btn" aria-label={label} title={label} onClick={onClick}>{body}</button> : body;
}

export const openProfile = () => dispatchEvent(new CustomEvent('ora:settings', { detail: { section: 'پروفایل من' } }));
