import React from 'react';
import {Img, staticFile} from 'remotion';
import live from '../../config/live.json';
import popular from '../../config/popular.json';
import {CommunityPill} from './Buttons';
import {Icon, type IconName} from './Icon';
import {POPULAR, WORDMARK} from './paths';
import {T, textWidth, wrapText} from './T';
import {G, PAGE, YT} from './tokens';

export const YouTubeLogo: React.FC<{h?: number}> = ({h = 20}) => (
  <svg viewBox="0 0 512 116" height={h} width={(h * 512) / 116} style={{display: 'block'}}>
    <path d={WORDMARK.tile} fill="#ff0033" />
    <path d={WORDMARK.play} fill="#fff" />
    <path d={WORDMARK.text} fill="#fff" />
  </svg>
);

export const Masthead: React.FC = () => (
  <div style={{position: 'absolute', left: 0, top: 0, width: PAGE.w, height: G.masthead}}>
    <Icon name="menu" style={{position: 'absolute', left: 24, top: 16}} />
    <div style={{position: 'absolute', left: 72, top: 18}}>
      <YouTubeLogo />
    </div>
    <div style={{position: 'absolute', left: 402, top: 8, width: 600, height: 40, borderRadius: 20, border: `1px solid ${YT.searchLine}`, background: YT.searchBg, boxSizing: 'border-box', overflow: 'hidden'}}>
      <div style={{position: 'absolute', right: 0, top: 0, width: 63, height: 38, background: YT.searchBtn, borderLeft: `1px solid ${YT.searchLine}`}} />
      <Icon name="search" color="#fff" style={{position: 'absolute', left: 555, top: 7}} />
      <T x={16} y={24} size={16} color="#888">
        Search
      </T>
    </div>
    <div style={{position: 'absolute', left: 1018, top: 8, width: 40, height: 40, borderRadius: 20, background: '#272727'}}>
      <Icon name="mic" style={{position: 'absolute', left: 8, top: 8}} />
    </div>
    <div style={{position: 'absolute', left: 1216, top: 10, width: 100, height: 36, borderRadius: 18, background: YT.tonal}}>
      <Icon name="plus" style={{position: 'absolute', left: 9, top: 6}} />
      <T x={39} y={23} weight={500}>
        Create
      </T>
    </div>
    <Icon name="bell" style={{position: 'absolute', left: 1336, top: 16}} />
    <div style={{position: 'absolute', left: 1388, top: 12, width: 32, height: 32, borderRadius: 16, background: '#5a5a60', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 10.5, top: 7, width: 11, height: 11, borderRadius: 6, background: '#d6d6da'}} />
      <div style={{position: 'absolute', left: 5, top: 20.5, width: 22, height: 18, borderRadius: 11, background: '#d6d6da'}} />
    </div>
  </div>
);

export const Guide: React.FC = () => (
  <div style={{position: 'absolute', left: 0, top: 0, width: G.guide, height: PAGE.h}}>
    {(
      [
        ['home', 'Home'],
        ['shorts', 'Shorts'],
        ['subscriptions', 'Subscriptions'],
        ['account', 'You'],
      ] as [IconName, string][]
    ).map(([icon, name], i) => (
      <React.Fragment key={name}>
        <Icon name={icon} style={{position: 'absolute', left: 24, top: 76 + i * 42}} />
        <T x={72} y={93 + i * 42}>{name}</T>
      </React.Fragment>
    ))}
  </div>
);

const TABS = [
  {name: 'Home', x: 307.6},
  {name: 'Videos', x: 377},
  {name: 'Shorts', x: 450.6},
  {name: 'Playlists', x: 522.3},
  {name: 'Posts', x: 610.4},
];

const subs = live.channel.subscribers.split(' ')[0];
const count = live.channel.videoCount.split(' ')[0];

const fade = 'linear-gradient(90deg, #000 88%, transparent 99%)';
// the stats row flows, so other numbers keep YouTube's spacing
const peopleX = 481 + textWidth(live.channel.handle, 14, 500) + 8;
const videosX = peopleX + 16 + textWidth(subs, 14) + 8;

type HeaderProps = {
  /** Width left for the description before “...more” (YouTube shortens it on narrow windows). */
  descWidth?: number;
  descOpacity?: number;
  /** Link row and counters. They step back when the camera is close: numbers date quickly, and this film runs for months. */
  linkOpacity?: number;
};

/** Handle, stats, description and link. Logo, title and buttons travel through the film, so they live in Film.tsx. */
export const HeaderText: React.FC<HeaderProps> = ({descWidth = 555.8, descOpacity = 1, linkOpacity = 1}) => (
  <>
    <T x={481} y={310.5} weight={500}>
      {live.channel.handle}
    </T>
    <div style={{position: 'absolute', left: 0, top: 0, opacity: linkOpacity}}>
      <Icon name="people" size={12} x={peopleX} y={300.47} />
      <T x={peopleX + 16.2} y={310.5}>
        {subs}
      </T>
      <Icon name="videoCount" size={12} x={videosX} y={300.8} />
      <T x={videosX + 16.2} y={310.5}>
        {count}
      </T>
    </div>
    <div style={{position: 'absolute', left: 0, top: 0, opacity: descOpacity}}>
      <div style={{position: 'absolute', left: 481, top: 327, width: descWidth, height: 22, overflow: 'hidden', WebkitMaskImage: fade, maskImage: fade}}>
        <T y={15.5} color={YT.text2}>
          {live.channel.description.split('🚀')[0].slice(0, 96)}
        </T>
      </div>
      <T x={481 + descWidth + 0.06} y={342.5} weight={500}>
        ...more
      </T>
    </div>
    {linkOpacity > 0 ? (
      <div style={{position: 'absolute', left: 0, top: 0, opacity: linkOpacity}}>
        <Icon name="link" size={14} color={YT.link} x={481} y={363.8} />
        <T x={498.4} y={374.5} color={YT.link}>
          X
        </T>
        <T x={511.25} y={374.5} weight={500}>
          and 1 more link
        </T>
      </div>
    ) : null}
  </>
);

export const Community: React.FC = () => (
  <div style={{position: 'absolute', left: G.community.x, top: G.community.y}}>
    <CommunityPill />
  </div>
);

export const Tabs: React.FC = () => (
  <>
    {TABS.map((t, i) => (
      <T key={t.name} x={t.x} y={472.5} size={16} weight={500} color={i === 0 ? YT.text : YT.text2}>
        {t.name}
      </T>
    ))}
    <Icon name="search" color={YT.text2} x={690.9} y={456.47} />
    <div style={{position: 'absolute', left: 305, top: 489.4, width: 48, height: 2, borderRadius: 1, background: YT.text}} />
    <div style={{position: 'absolute', left: G.guide, top: 491.4, width: PAGE.w - G.guide, height: 1, background: YT.line}} />
  </>
);

/**
 * A hair of cropping makes the browser always scale a picture from its full size. Uncropped, it may reuse a
 * smaller copy from an earlier frame, and parallel render processes would then draw slightly different pictures.
 */
export const STEADY = {objectViewBox: 'inset(0.4%)'} as React.CSSProperties;

/** “Popular videos” shelf with the channel's real best performers. */
export const PopularShelf: React.FC<{top?: number; count?: number}> = ({top = 520, count = 6}) => (
  <>
    <svg viewBox={`0 0 ${POPULAR.w} ${POPULAR.h}`} width={POPULAR.w} height={POPULAR.h} style={{position: 'absolute', left: 295, top, overflow: 'visible'}}>
      <path d={POPULAR.d} fill={YT.text} fillRule="evenodd" />
    </svg>
    {popular.slice(0, count).map((v, i) => (
      <div key={v.id} style={{position: 'absolute', left: 295 + i * 218, top: top + 47, width: 210}}>
        <div style={{position: 'relative', width: 210, height: 118.1, borderRadius: 8, overflow: 'hidden', background: '#1c1c1c'}}>
          <Img src={staticFile(`brand/popular/${i + 1}.jpg`)} style={{width: '100%', height: '100%', display: 'block', ...STEADY}} />
          <div style={{position: 'absolute', right: 8, bottom: 8, width: textWidth(v.duration, 12, 500) + 8, height: 18, borderRadius: 4, background: 'rgba(0,0,0,0.6)'}}>
            <T x={4} y={13} size={12} weight={500} color="#fff">
              {v.duration}
            </T>
          </div>
        </div>
        {wrapText(v.title, 14, 500, 186, 2).map((line, j, all) => (
          <React.Fragment key={line}>
            <T y={141 + j * 20} weight={500}>
              {line}
            </T>
            {j === all.length - 1 ? (
              <>
                <Icon name="views" size={12} color={YT.text2} style={{position: 'absolute', left: 0, top: 149 + j * 20}} />
                <T x={16} y={159.5 + j * 20} size={12} color={YT.text2}>
                  {v.views}
                </T>
                <T x={16 + textWidth(v.views, 12) + 8} y={159.5 + j * 20} size={12} color={YT.text2}>
                  {v.age}
                </T>
              </>
            ) : null}
          </React.Fragment>
        ))}
      </div>
    ))}
  </>
);

export const Banner: React.FC = () => (
  <Img
    src={staticFile('brand/banner.jpg')}
    style={{position: 'absolute', left: G.banner.x, top: G.banner.y, width: G.banner.w, height: G.banner.h, borderRadius: G.banner.r, objectFit: 'cover'}}
  />
);
