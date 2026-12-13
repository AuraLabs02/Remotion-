import React from 'react';
import {Img} from 'remotion';
import {CHANNEL, type Video} from '../config/channel';
import {clamp, EASE, lerp} from '../lib/motion';
import {FONT, YT} from '../theme/tokens';
import {REAL} from '../ui/assets';
import {ChannelAvatar} from '../ui/Brand';
import {Icon, type IconName} from '../ui/Icon';
import {ORANGE, ORANGE_HI} from './figma';

// Real YouTube dark-theme components used by the end screen.

export const MEMBERSHIP = {
  level: 'Member',
  price: '$0.99',
  perks: [
    {icon: 'badge' as IconName, text: 'Loyalty badges next to your name in comments and live chat'},
    {icon: 'emoji' as IconName, text: 'Custom emoji to use in comments and live chat'},
    {icon: 'video' as IconName, text: 'Members-only videos and early access'},
  ],
};

/** Orange member badge built on the real logo. */
export const BrandBadge: React.FC<{size: number}> = ({size}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.28,
      background: `linear-gradient(145deg, ${ORANGE_HI}, ${ORANGE} 55%, #c43400)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: `inset 0 1px 0 rgba(255,255,255,0.3), 0 ${size * 0.12}px ${size * 0.3}px rgba(240,67,4,0.35)`,
      flexShrink: 0,
    }}
  >
    {REAL.mark ? (
      <Img src={REAL.mark} style={{width: size * 1.05, height: size * 1.05, filter: 'brightness(0) invert(1)'}} />
    ) : (
      <Icon name="star" size={size * 0.55} color="#fff" />
    )}
  </div>
);

// ── Subscribed ▾ menu ────────────────────────────────────────────────
export const NOTIFY_MENU = {w: 236, h: 196};
const NOTIFY_ITEMS: {icon: IconName; label: string}[] = [
  {icon: 'bellRing', label: 'All'},
  {icon: 'bell', label: 'Personalized'},
  {icon: 'bellOff', label: 'None'},
  {icon: 'personRemove', label: 'Unsubscribe'},
];

export const NotifyMenu: React.FC<{open: number; hover: number; press?: number}> = ({open, hover, press = 0}) => {
  if (open <= 0) return null;
  const e = EASE.out(clamp(open));
  return (
    <div
      style={{
        width: NOTIFY_MENU.w,
        borderRadius: 12,
        background: YT.menu,
        padding: '8px 0',
        boxShadow: '0 16px 40px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.06)',
        opacity: clamp(open * 2),
        transform: `translateY(${(1 - e) * -10}px) scale(${0.94 + e * 0.06})`,
        transformOrigin: '20% 0%',
        fontFamily: FONT.ui,
      }}
    >
      {NOTIFY_ITEMS.map((it, i) => (
        <div
          key={it.label}
          style={{
            height: 44,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '0 18px',
            fontSize: 15,
            color: YT.text,
            background: i === 0 ? `rgba(255,255,255,${0.1 * hover + 0.06 * press})` : 'transparent',
          }}
        >
          <Icon name={it.icon} size={24} color={YT.text} />
          {it.label}
        </div>
      ))}
    </div>
  );
};

// ── Join dialog (single level) ───────────────────────────────────────
export const JOIN_SHEET = {w: 600, h: 590};
export const JOIN_SHEET_BTN = {x: 28, y: 478, w: 544, h: 46};

export const JoinSheet: React.FC<{
  appear: number;
  hover?: number;
  press?: number;
  ripple?: number;
  spin?: number;
  loading?: number;
  success?: number;
}> = ({appear, hover = 0, press = 0, ripple, spin = 0, loading = 0, success = 0}) => {
  const item = (k: number) => {
    const p = EASE.out(clamp(appear * 2.2 - k * 0.2));
    return {opacity: p, transform: `translateY(${(1 - p) * 14}px)`};
  };
  const s = clamp(success);
  const before = 1 - EASE.inOut(clamp(s * 2));
  const after = EASE.out(clamp(s * 2 - 0.5));
  return (
    <div
      style={{
        position: 'relative',
        width: JOIN_SHEET.w,
        height: JOIN_SHEET.h,
        borderRadius: 16,
        background: YT.raised,
        overflow: 'hidden',
        boxShadow: '0 40px 100px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.06)',
        fontFamily: FONT.ui,
        color: YT.text,
      }}
    >
      {/* banner strip from the real channel banner */}
      <div style={{position: 'absolute', left: 0, top: 0, right: 0, height: 120, overflow: 'hidden', ...item(0)}}>
        {REAL.banner ? <Img src={REAL.banner} style={{width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.4)'}} /> : null}
        <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(33,33,33,0) 20%, ${YT.raised} 100%)`}} />
      </div>
      <div
        style={{
          position: 'absolute',
          right: 16,
          top: 16,
          width: 36,
          height: 36,
          borderRadius: 18,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="close" size={20} color="#fff" />
      </div>
      <div style={{position: 'absolute', left: 28, top: 74, borderRadius: '50%', boxShadow: `0 0 0 4px ${YT.raised}`, ...item(1)}}>
        <ChannelAvatar size={76} />
      </div>
      <div style={{position: 'absolute', left: 28, top: 164, ...item(2)}}>
        <div style={{fontSize: 24, fontWeight: 700}}>Join {CHANNEL.name}</div>
        <div style={{fontSize: 15, color: YT.text2, marginTop: 4}}>Get access to membership perks</div>
      </div>

      {/* level card → success */}
      <div style={{position: 'absolute', left: 28, top: 236, width: 544, opacity: before}}>
        <div
          style={{
            borderRadius: 12,
            background: '#2a2a2a',
            boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.08)`,
            padding: '18px 20px',
            ...item(3),
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
            <BrandBadge size={44} />
            <div style={{flex: 1}}>
              <div style={{fontSize: 17, fontWeight: 500}}>{MEMBERSHIP.level}</div>
              <div style={{fontSize: 13, color: YT.text2}}>Level 1</div>
            </div>
            <div style={{textAlign: 'right'}}>
              <span style={{fontSize: 26, fontWeight: 700}}>{MEMBERSHIP.price}</span>
              <span style={{fontSize: 14, color: YT.text2}}>/month</span>
            </div>
          </div>
          <div style={{height: 1, background: YT.divider, margin: '16px 0 10px'}} />
          {MEMBERSHIP.perks.map((perk, k) => (
            <div key={perk.text} style={{display: 'flex', alignItems: 'center', gap: 12, height: 34, ...item(4 + k * 0.6)}}>
              <Icon name={perk.icon} size={20} color={ORANGE_HI} />
              <span style={{fontSize: 14, color: '#d6d6d6'}}>{perk.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* success state */}
      {s > 0 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 236, textAlign: 'center', opacity: after}}>
          <div style={{display: 'inline-block', transform: `scale(${EASE.outBack(clamp(s * 1.6 - 0.3))}) rotate(${(1 - clamp(s * 1.6)) * -30}deg)`}}>
            <BrandBadge size={104} />
          </div>
          <div style={{fontSize: 26, fontWeight: 700, marginTop: 20}}>Welcome to the membership!</div>
          <div style={{fontSize: 15, color: YT.text2, marginTop: 6}}>You're now a member of {CHANNEL.name}</div>
        </div>
      ) : null}

      {/* Join button → spinner → Got it */}
      <div
        style={{
          position: 'absolute',
          left: JOIN_SHEET_BTN.x + lerp(0, (JOIN_SHEET_BTN.w - JOIN_SHEET_BTN.h) / 2, EASE.inOut(loading) * (1 - s)),
          top: JOIN_SHEET_BTN.y,
          width: lerp(JOIN_SHEET_BTN.w, JOIN_SHEET_BTN.h, EASE.inOut(loading) * (1 - s)),
          height: JOIN_SHEET_BTN.h,
          borderRadius: JOIN_SHEET_BTN.h / 2,
          background: YT.cta,
          overflow: 'hidden',
          opacity: item(6).opacity,
          transform: `${item(6).transform} scale(${1 - press * 0.04})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 16,
          fontWeight: 500,
          color: YT.ctaText,
        }}
      >
        <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: hover * 0.15}} />
        {ripple !== undefined && ripple > 0 && ripple < 1 ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 640,
              height: 640,
              marginLeft: -320,
              marginTop: -320,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.4)',
              transform: `scale(${0.05 + ripple})`,
              opacity: 1 - ripple,
            }}
          />
        ) : null}
        {loading > 0.6 && s <= 0 ? (
          <svg viewBox="0 0 46 46" width={46} height={46} style={{position: 'absolute'}}>
            <circle cx="23" cy="23" r="12" fill="none" stroke={YT.ctaText} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${28 + Math.sin(spin * 0.15) * 14} 100`} transform={`rotate(${spin * 16} 23 23)`} />
          </svg>
        ) : (
          <span style={{position: 'relative', opacity: loading > 0.3 && s <= 0 ? 0 : 1}}>{s > 0 ? 'Got it' : 'Join'}</span>
        )}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 28,
          right: 28,
          top: 538,
          fontSize: 12,
          lineHeight: '18px',
          color: YT.text2,
          opacity: before * item(7).opacity,
          transform: item(7).transform,
        }}
      >
        Recurring payment. Cancel anytime. Creator may update perks. <span style={{color: YT.cta}}>Learn more</span>
      </div>
    </div>
  );
};

// ── video card (YouTube grid style) ──────────────────────────────────
export const YTVideoCard: React.FC<{v: Video; index: number; width: number; meta?: number}> = ({v, index, width, meta = 1}) => {
  const src = REAL.thumb(index);
  return (
    <div style={{width}}>
      <div style={{position: 'relative', width, height: width * (9 / 16), borderRadius: 14, overflow: 'hidden', background: '#1a1a1a'}}>
        {src ? <Img src={src} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : null}
        <div
          style={{
            position: 'absolute',
            right: 10,
            bottom: 10,
            background: 'rgba(0,0,0,0.8)',
            color: '#fff',
            fontFamily: FONT.ui,
            fontWeight: 500,
            fontSize: 16,
            padding: '2px 7px',
            borderRadius: 6,
            opacity: meta,
          }}
        >
          {v.duration}
        </div>
      </div>
      <div style={{display: 'flex', gap: 14, marginTop: 14, opacity: meta, transform: `translateY(${(1 - meta) * 10}px)`}}>
        <ChannelAvatar size={40} />
        <div style={{flex: 1, minWidth: 0}}>
          <div
            style={{
              fontFamily: FONT.ui,
              fontWeight: 500,
              fontSize: 21,
              lineHeight: '28px',
              color: YT.text,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {v.title}
          </div>
          <div style={{fontFamily: FONT.ui, fontSize: 17, color: YT.text2, marginTop: 2}}>
            {CHANNEL.name} • {v.views} • {v.age}
          </div>
        </div>
      </div>
    </div>
  );
};
