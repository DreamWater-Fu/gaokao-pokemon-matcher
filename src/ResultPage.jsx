import { useEffect, useMemo, useState } from 'react';
import { mapScoreVectorToPokemonStats } from './calculateSimilarity';
import { ELECTIVE_ORDER } from './constants';
import { buildUserVector } from './findTopMatches';
import { DEFAULT_MAPPING_MODE, buildMappedPokemonVector, getStatOrder, statMetaByKey } from './mappingModes';
import { formatRate, formatTestCount, getPokemonStatFromSummary, isStatsUnavailable } from './statsService';

const baseStatMeta = [
  { userLabel: '语文', statLabel: 'HP', color: '#ef4444' },
  { userLabel: '数学', statLabel: 'Attack', color: '#f97316' },
  { userLabel: '英语', statLabel: 'Defence', color: '#eab308' },
  { userLabel: '选科', statLabel: 'SpeAtk', color: '#0ea5e9' },
  { userLabel: '选科', statLabel: 'SpeDef', color: '#22c55e' },
  { userLabel: '选科', statLabel: 'Speed', color: '#8b5cf6' }
];

const baseUserLabels = baseStatMeta.map((item) => item.userLabel);

const statNameMap = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defence',
  specialAttack: 'SpeAtk',
  specialDefense: 'SpeDef',
  speed: 'Speed'
};

const displayStatKeys = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'];

const formatPokedexNumber = (id) => `#${String(id).padStart(4, '0')}`;
const formatStatValue = (value) => Number(value.toFixed(2));

const statColorMap = {
  hp: { bar: '#22c55e', bg: 'bg-green-50/80', text: 'text-green-700', border: 'border-green-200' },
  attack: { bar: '#f97316', bg: 'bg-orange-50/80', text: 'text-orange-700', border: 'border-orange-200' },
  defense: { bar: '#eab308', bg: 'bg-yellow-50/80', text: 'text-yellow-700', border: 'border-yellow-200' },
  specialAttack: { bar: '#8b5cf6', bg: 'bg-violet-50/80', text: 'text-violet-700', border: 'border-violet-200' },
  specialDefense: { bar: '#06b6d4', bg: 'bg-cyan-50/80', text: 'text-cyan-700', border: 'border-cyan-200' },
  speed: { bar: '#a855f7', bg: 'bg-purple-50/80', text: 'text-purple-700', border: 'border-purple-200' }
};

const typeThemeMap = {
  一般: { tone: 'slate', gradient: 'from-slate-800 via-slate-600 to-slate-400', glow: 'bg-slate-300/30', marker: '#64748b' },
  火: { tone: 'red', gradient: 'from-red-950 via-red-600 to-orange-400', glow: 'bg-orange-300/35', marker: '#f97316' },
  水: { tone: 'sky', gradient: 'from-sky-950 via-sky-600 to-cyan-300', glow: 'bg-sky-300/35', marker: '#0ea5e9' },
  草: { tone: 'green', gradient: 'from-emerald-950 via-green-600 to-lime-300', glow: 'bg-lime-300/35', marker: '#22c55e' },
  电: { tone: 'amber', gradient: 'from-yellow-700 via-amber-400 to-yellow-200', glow: 'bg-yellow-200/40', marker: '#facc15' },
  冰: { tone: 'sky', gradient: 'from-cyan-900 via-cyan-500 to-blue-100', glow: 'bg-cyan-200/35', marker: '#67e8f9' },
  格斗: { tone: 'red', gradient: 'from-red-950 via-orange-700 to-stone-400', glow: 'bg-orange-300/30', marker: '#dc2626' },
  毒: { tone: 'violet', gradient: 'from-purple-950 via-fuchsia-700 to-purple-300', glow: 'bg-purple-300/35', marker: '#a855f7' },
  地面: { tone: 'amber', gradient: 'from-amber-950 via-yellow-700 to-stone-300', glow: 'bg-yellow-200/35', marker: '#ca8a04' },
  飞行: { tone: 'sky', gradient: 'from-indigo-900 via-sky-500 to-slate-100', glow: 'bg-sky-200/35', marker: '#38bdf8' },
  超能力: { tone: 'violet', gradient: 'from-fuchsia-950 via-pink-600 to-violet-300', glow: 'bg-pink-300/35', marker: '#ec4899' },
  虫: { tone: 'green', gradient: 'from-lime-950 via-lime-600 to-green-300', glow: 'bg-lime-300/30', marker: '#84cc16' },
  岩石: { tone: 'amber', gradient: 'from-stone-950 via-stone-600 to-amber-300', glow: 'bg-stone-300/30', marker: '#a16207' },
  幽灵: { tone: 'violet', gradient: 'from-violet-950 via-indigo-700 to-purple-300', glow: 'bg-violet-300/35', marker: '#7c3aed' },
  龙: { tone: 'violet', gradient: 'from-indigo-950 via-violet-700 to-orange-300', glow: 'bg-violet-300/35', marker: '#6366f1' },
  恶: { tone: 'slate', gradient: 'from-zinc-950 via-zinc-700 to-stone-400', glow: 'bg-zinc-300/25', marker: '#3f3f46' },
  钢: { tone: 'slate', gradient: 'from-slate-900 via-slate-500 to-slate-200', glow: 'bg-slate-200/35', marker: '#94a3b8' },
  妖精: { tone: 'pink', gradient: 'from-pink-800 via-rose-400 to-pink-100', glow: 'bg-pink-200/40', marker: '#f9a8d4' }
};

function getPrimaryTheme(pokemon) {
  const primaryType = pokemon.types?.[0];

  return typeThemeMap[primaryType] ?? typeThemeMap.一般;
}

function PokemonImage({ pokemon, className = '', loading = 'eager' }) {
  const [failed, setFailed] = useState(!pokemon.image);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-full border-2 border-slate-950 bg-white text-center text-xs font-black text-slate-500 ${className}`}
        role="img"
        aria-label={`${pokemon.name} 图片加载失败`}
      >
        <span>
          {formatPokedexNumber(pokemon.id)}
          <br />
          {pokemon.name}
        </span>
      </div>
    );
  }

  return (
    <img
      src={pokemon.image}
      alt={pokemon.name}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

const getSortedElectiveSubjects = (electives) =>
  ELECTIVE_ORDER.filter((subject) => electives.some((item) => item.subject === subject)).slice(0, 3);

const getNormalAbilities = (pokemon) => pokemon?.abilities?.normal ?? [];
const getHiddenAbilities = (pokemon) => pokemon?.abilities?.hidden ?? [];

function buildDisplayMeta(userScores, mappingMode = DEFAULT_MAPPING_MODE) {
  const sortedSubjects = getSortedElectiveSubjects(userScores.electives);
  const statOrder = getStatOrder(mappingMode);

  return statOrder.map((statKey, index) => {
    const statMeta = statMetaByKey[statKey];
    const userLabel = index < 3 ? baseUserLabels[index] : sortedSubjects[index - 3] ?? baseUserLabels[index];

    return {
      ...statMeta,
      statKey,
      userLabel
    };
  });
}

function getTopStat(pokemon) {
  return displayStatKeys
    .map((key) => ({ key, label: statNameMap[key], value: pokemon.stats[key] }))
    .sort((a, b) => b.value - a.value)[0];
}

function buildComparisonRows(userScores, pokemon, mappingMode = DEFAULT_MAPPING_MODE) {
  const userVector = buildUserVector(userScores);
  const scoreProfileVector = mapScoreVectorToPokemonStats(userVector);
  const pokemonVector = buildMappedPokemonVector(pokemon, mappingMode);
  const displayMeta = buildDisplayMeta(userScores, mappingMode);

  return displayMeta.map((meta, index) => {
    const diff = formatStatValue(Math.abs(scoreProfileVector[index] - pokemonVector[index]));
    const scoreDiff = Math.abs(pokemonVector[index] - userVector[index]);
    const closeness = Math.max(0, Math.round((1 - diff / 160) * 100));

    return {
      ...meta,
      rawScore: userVector[index],
      userValue: formatStatValue(scoreProfileVector[index]),
      pokemonValue: pokemonVector[index],
      diff,
      scoreDiff,
      closeness
    };
  });
}

function buildMatchAnalysis({ pokemon, similarity, comparisonRows }) {
  const sortedByDiff = [...comparisonRows].sort((a, b) => a.diff - b.diff);
  const sortedByScoreDiff = [...comparisonRows].sort((a, b) => a.scoreDiff - b.scoreDiff);
  const closestRows = sortedByDiff.slice(0, 2);
  const widestRow = sortedByScoreDiff[sortedByScoreDiff.length - 1];
  const averageCloseness = Math.round(
    comparisonRows.reduce((sum, row) => sum + row.closeness, 0) / comparisonRows.length
  );

  return {
    closestRows,
    widestRow,
    averageCloseness,
    summary: `整体六维结构匹配度达到 ${similarity}%。图鉴系统认为 ${pokemon.name} 的原始种族值轮廓与这组成绩向量最接近。`
  };
}

function DashboardCard({ children, className = '' }) {
  return (
    <section className={`rounded-[24px] border-2 border-white/80 bg-white/82 p-5 shadow-[0_18px_0_rgba(15,23,42,0.04),0_24px_70px_rgba(15,23,42,0.10)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-red-100 hover:bg-white/92 hover:shadow-[0_22px_0_rgba(239,68,68,0.06),0_28px_80px_rgba(15,23,42,0.14)] ${className}`}>
      {children}
    </section>
  );
}

function SectionTitle({ eyebrow, title, description }) {
  return (
    <div>
      {eyebrow ? <p className="text-xs font-black uppercase tracking-[0.18em] text-red-600">{eyebrow}</p> : null}
      <h3 className="mt-1 text-xl font-black text-slate-950">{title}</h3>
      {description ? <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p> : null}
    </div>
  );
}

function Badge({ children, tone = 'slate', markerColor }) {
  const tones = {
    red: 'border-red-200 bg-red-50/90 text-red-700 hover:border-red-400',
    sky: 'border-sky-200 bg-sky-50/90 text-sky-700 hover:border-sky-400',
    green: 'border-green-200 bg-green-50/90 text-green-700 hover:border-green-400',
    amber: 'border-amber-200 bg-amber-50/90 text-amber-700 hover:border-amber-400',
    violet: 'border-violet-200 bg-violet-50/90 text-violet-700 hover:border-violet-400',
    pink: 'border-pink-200 bg-pink-50/90 text-pink-700 hover:border-pink-400',
    slate: 'border-slate-200 bg-slate-50/90 text-slate-700 hover:border-slate-400'
  };

  return (
    <span className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 py-1 text-xs font-black transition duration-200 hover:-translate-y-0.5 hover:scale-[1.03] active:scale-[0.98] ${tones[tone]}`}>
      {markerColor ? <span className="h-2.5 w-2.5 rounded-full shadow-[0_0_0_3px_rgba(255,255,255,0.75)]" style={{ backgroundColor: markerColor }} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200/80 bg-slate-50/80 p-3">
      <div className="text-xs font-bold text-slate-500">{label}</div>
      <div className="mt-1 truncate text-sm font-black text-slate-950" title={String(value)}>{value}</div>
    </div>
  );
}

function ResultHero({ pokemon, similarity, onReset }) {
  const topStat = getTopStat(pokemon);
  const theme = getPrimaryTheme(pokemon);

  return (
    <section className={`animate-unlock-pulse relative overflow-hidden rounded-[28px] border-2 border-slate-950 bg-gradient-to-br ${theme.gradient} p-6 text-white shadow-[0_30px_90px_rgba(127,29,29,0.30)] sm:p-8`}>
      <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-white/20 blur-3xl" aria-hidden="true" />
      <div className={`pointer-events-none absolute bottom-0 left-1/2 h-28 w-64 -translate-x-1/2 rounded-full blur-3xl ${theme.glow}`} aria-hidden="true" />
      <div className="pointer-events-none absolute right-8 top-8 h-24 w-24 rounded-full border-[16px] border-white/15" aria-hidden="true" />

      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-3 rounded-full border border-white/30 bg-white/15 px-3 py-2 backdrop-blur">
            <span className="pokeball-mark h-7 w-7" aria-hidden="true" />
            <p className="text-xs font-black uppercase tracking-[0.24em] text-white/85">Pokedex Unlocked</p>
          </div>
          <h1 className="mt-3 break-words text-4xl font-black tracking-normal sm:text-5xl lg:text-6xl">
            你的高考宝可梦是 {pokemon.name}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-black text-red-700">匹配度 {similarity}%</span>
            <span className="rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur">{formatPokedexNumber(pokemon.id)}</span>
            <span className="rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur">优势属性 {topStat.label}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="min-h-11 rounded-full border border-white/40 bg-white/15 px-5 text-sm font-black text-white backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:bg-white/25 active:translate-y-0 focus:outline-none focus:ring-4 focus:ring-white/25"
        >
          重新填写
        </button>
      </div>
    </section>
  );
}

function PokemonIdentityCard({ pokemon }) {
  const theme = getPrimaryTheme(pokemon);

  return (
    <DashboardCard className="animate-card-in stagger-1 border-slate-950/10">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-red-600">Pokedex Data Card</p>
          <h2 className="mt-1 truncate text-2xl font-black text-slate-950">{pokemon.name}</h2>
          <p className="mt-1 text-sm font-bold text-slate-500">{formatPokedexNumber(pokemon.id)}</p>
        </div>
        <div className="rounded-full bg-red-50 px-3 py-1 text-xs font-black text-red-700">
          {pokemon.basicInfo?.generation ?? '未知世代'}
        </div>
      </div>

      <div className={`pokedex-image-scan relative mt-5 flex justify-center overflow-hidden rounded-[24px] border-2 border-slate-950 bg-gradient-to-br ${theme.gradient} p-5`}>
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-[24px] border-white/20" aria-hidden="true" />
        <PokemonImage
          pokemon={pokemon}
          className="animate-float-pokemon h-48 w-48 object-contain drop-shadow-[0_18px_24px_rgba(15,23,42,0.28)] transition duration-300 hover:scale-105 sm:h-56 sm:w-56"
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {(pokemon.types ?? []).map((type) => (
          <Badge key={type} tone={typeThemeMap[type]?.tone ?? 'slate'} markerColor={typeThemeMap[type]?.marker}>{type}</Badge>
        ))}
      </div>
    </DashboardCard>
  );
}

function MatchSummary({ pokemon, similarity, userScores, statsSummary }) {
  const sortedSubjects = getSortedElectiveSubjects(userScores.electives);
  const normalAbilities = getNormalAbilities(pokemon);
  const hiddenAbilities = getHiddenAbilities(pokemon);
  const allAbilities = [...normalAbilities, ...hiddenAbilities];
  const matchStat = getPokemonStatFromSummary(statsSummary, pokemon);
  const totalTests = Number(statsSummary?.totalTests || 0);
  const statsUnavailable = isStatsUnavailable(statsSummary);

  return (
    <DashboardCard className="animate-card-in stagger-2">
      <SectionTitle eyebrow="Pokedex Profile" title="基础资料卡" description="官方图鉴式资料信息，帮助快速识别当前宝可梦。" />

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Metric label="图鉴编号" value={formatPokedexNumber(pokemon.id)} tone="red" />
        <Metric label="匹配度" value={`${similarity}%`} tone="sky" />
        <Metric label="选科组合" value={sortedSubjects.join(' / ')} tone="amber" />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 text-sm lg:grid-cols-3">
        <InfoItem label="分类" value={pokemon.basicInfo?.category ?? '未知分类'} />
        <InfoItem label="身高" value={pokemon.basicInfo?.height ?? '未知'} />
        <InfoItem label="体重" value={pokemon.basicInfo?.weight ?? '未知'} />
        <InfoItem label="世代" value={pokemon.basicInfo?.generation ?? '未知世代'} />
        <InfoItem label="属性" value={(pokemon.types ?? []).join(' / ') || '未知'} />
        <InfoItem label="特性数" value={`${allAbilities.length || 0} 个`} />
      </div>

      <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-sm font-bold leading-6 text-sky-800">
        <div className="text-xs font-black uppercase tracking-[0.14em] text-sky-600">
          Match Share
        </div>
        <div className="mt-1 text-base font-black text-slate-950">
          当前宝可梦被选中占比：{statsUnavailable ? '统计服务未连接' : matchStat ? formatRate(matchStat.percentage) : '统计中'}
        </div>
        <p className="mt-1 text-sm leading-6 text-sky-800">
          {statsUnavailable
            ? '全网统计服务暂未连接，当前不会使用本地浏览器次数计算全网占比。'
            : matchStat
            ? `在 ${formatTestCount(totalTests)} 次测试中，约有 ${formatRate(matchStat.percentage)} 的用户也解锁了${pokemon.name}。`
            : totalTests > 0
              ? `${pokemon.name} 的公网匹配占比正在积累中，当前总测试人次为 ${formatTestCount(totalTests)}。`
              : '全网匹配统计正在积累中，完成本次测试后会自动记录。'}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {normalAbilities.map((ability) => <Badge key={ability} tone="green">{ability}</Badge>)}
        {hiddenAbilities.map((ability) => <Badge key={ability} tone="violet">隐藏：{ability}</Badge>)}
      </div>
    </DashboardCard>
  );
}

function BaseStatsSection({ pokemon }) {
  const total = displayStatKeys.reduce((sum, key) => sum + pokemon.stats[key], 0);

  return (
    <DashboardCard className="animate-page-turn">
      <SectionTitle eyebrow="Base Stats" title="种族值信息" description="当前宝可梦的六项基础能力，按照官方常见图鉴维度展示。" />

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {displayStatKeys.map((key) => {
          const value = pokemon.stats[key];
          const percent = Math.min(100, Math.round((value / 255) * 100));
          const color = statColorMap[key];

          return (
            <div key={key} className={`rounded-2xl border p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-white ${color.bg} ${color.border}`}>
              <div className="flex items-center justify-between gap-3">
                <span className={`text-sm font-black ${color.text}`}>{statNameMap[key]}</span>
                <span className="font-mono text-lg font-black text-slate-950">{value}</span>
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${percent}%`, backgroundColor: color.bar }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 rounded-2xl border border-red-200 bg-red-50/80 p-4">
        <div className="text-xs font-black uppercase tracking-[0.16em] text-red-600">Total</div>
        <div className="mt-1 text-3xl font-black text-slate-950">{total}</div>
      </div>
    </DashboardCard>
  );
}

function Metric({ label, value, tone }) {
  const toneClasses = {
    red: 'from-red-50 to-white text-red-700',
    sky: 'from-sky-50 to-white text-sky-700',
    amber: 'from-amber-50 to-white text-amber-700'
  };

  return (
    <div className={`min-w-0 rounded-2xl border border-slate-200 bg-gradient-to-br p-4 ${toneClasses[tone]}`}>
      <div className="text-xs font-black text-slate-500">{label}</div>
      <div className="mt-2 truncate text-lg font-black text-slate-950" title={value}>{value}</div>
    </div>
  );
}

function RadarChart({ userVector, pokemonVector, displayMeta, comparisonRows }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const center = 112;
  const radius = 82;
  const axisPoints = displayMeta.map((_, index) => {
    const angle = (Math.PI * 2 * index) / displayMeta.length - Math.PI / 2;

    return {
      x: center + Math.cos(angle) * radius,
      y: center + Math.sin(angle) * radius,
      angle
    };
  });

  const buildPolygon = (values) =>
    values
      .map((value, index) => {
        const ratio = Math.max(0, Math.min(1, value / 255));
        const pointRadius = radius * ratio;

        return [
          center + Math.cos(axisPoints[index].angle) * pointRadius,
          center + Math.sin(axisPoints[index].angle) * pointRadius
        ].join(',');
      })
      .join(' ');

  const userPolygon = buildPolygon(userVector);
  const pokemonPolygon = buildPolygon(pokemonVector);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
      <div className="relative mx-auto aspect-square w-full max-w-[320px]">
        <svg
          viewBox="0 0 224 224"
          role="img"
          aria-label="六维成绩和宝可梦种族值雷达图"
          className="h-full w-full overflow-visible"
        >
          {[0.25, 0.5, 0.75, 1].map((scale) => (
            <polygon
              key={scale}
              points={axisPoints
                .map((point) => `${center + (point.x - center) * scale},${center + (point.y - center) * scale}`)
                .join(' ')}
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="1"
            />
          ))}

          {axisPoints.map((point, index) => (
            <g key={displayMeta[index].statLabel}>
              <line x1={center} y1={center} x2={point.x} y2={point.y} stroke="#cbd5e1" strokeWidth="1" />
              <circle
                cx={point.x}
                cy={point.y}
                r={activeIndex === index ? 5 : 3}
                fill={displayMeta[index].color}
                className="transition-all duration-200"
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
              >
                <title>
                  {displayMeta[index].userLabel} / {displayMeta[index].statLabel}: 高考成绩 {comparisonRows[index]?.rawScore} / 宝可梦种族值 {pokemonVector[index]} / 差值 {comparisonRows[index]?.scoreDiff}
                </title>
              </circle>
            </g>
          ))}

          <polygon points={pokemonPolygon} fill="rgba(14,165,233,0.16)" stroke="#0ea5e9" strokeWidth="3" strokeLinejoin="round" className="radar-line" />
          <polygon points={userPolygon} fill="rgba(239,68,68,0.18)" stroke="#ef4444" strokeWidth="3" strokeLinejoin="round" className="radar-line" />
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-bold text-slate-600 sm:grid-cols-3">
        {displayMeta.map((item, index) => (
          <div
            key={item.statLabel}
            className="flex min-w-0 items-center gap-2 rounded-full bg-white px-3 py-2 transition duration-200 hover:bg-slate-100"
            onMouseEnter={() => setActiveIndex(index)}
            onMouseLeave={() => setActiveIndex(null)}
          >
            <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ backgroundColor: item.color }} />
            <span className="truncate">{item.userLabel}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AbilityPortrait({ userScores, bestMatch, mappingMode }) {
  const userVector = useMemo(
    () => mapScoreVectorToPokemonStats(buildUserVector(userScores)),
    [userScores]
  );
  const pokemonVector = useMemo(
    () => (bestMatch ? buildMappedPokemonVector(bestMatch.pokemon, mappingMode) : [0, 0, 0, 0, 0, 0]),
    [bestMatch, mappingMode]
  );
  const displayMeta = useMemo(() => buildDisplayMeta(userScores, mappingMode), [mappingMode, userScores]);
  const comparisonRows = useMemo(
    () => (bestMatch ? buildComparisonRows(userScores, bestMatch.pokemon, mappingMode) : []),
    [bestMatch, mappingMode, userScores]
  );

  return (
    <DashboardCard className="animate-page-turn">
      <SectionTitle
        eyebrow="Battle Profile"
        title="高考成绩 VS 宝可梦种族值"
        description="红色代表你的成绩侧特征，蓝色代表宝可梦种族值；用于观察六个维度的接近程度。"
      />

      <div className="mt-5 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
        <RadarChart
          userVector={userVector}
          pokemonVector={pokemonVector}
          displayMeta={displayMeta}
          comparisonRows={comparisonRows}
        />

        <div className="grid gap-3">
          {comparisonRows.map((row, index) => {
            const userPercent = Math.min(100, Math.round((row.userValue / 255) * 100));
            const pokemonPercent = Math.min(100, Math.round((row.pokemonValue / 255) * 100));

            return (
              <div key={row.statLabel} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 transition duration-200 hover:bg-white">
                <div className="mb-3 grid gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-black text-slate-800">
                      {row.userLabel} ↔ {row.statLabel}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">差值 {row.scoreDiff} · 接近度 {row.closeness}%</div>
                  </div>
                  <div className="flex flex-wrap gap-1 text-xs font-black sm:justify-end">
                    <span className="rounded-full bg-red-100 px-2 py-1 text-red-700">{row.userLabel}: {row.rawScore}</span>
                    <span className="rounded-full bg-sky-100 px-2 py-1 text-sky-700">{row.statLabel}: {row.pokemonValue}</span>
                  </div>
                </div>
                <div className="grid gap-2">
                  <ProgressRow label="高考成绩" percent={userPercent} color={row.color} />
                  <ProgressRow label="宝可梦种族值" percent={pokemonPercent} color="#0ea5e9" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardCard>
  );
}

function ProgressRow({ label, percent, color }) {
  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
        <span>{label}</span>
        <span>{percent}%</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-white">
        <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${percent}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function MatchAnalysis({ pokemon, userScores, similarity, mappingMode }) {
  const comparisonRows = useMemo(
    () => buildComparisonRows(userScores, pokemon, mappingMode),
    [mappingMode, pokemon, userScores]
  );
  const analysis = useMemo(
    () => buildMatchAnalysis({ pokemon, similarity, comparisonRows }),
    [comparisonRows, pokemon, similarity]
  );

  return (
    <DashboardCard className="animate-page-turn stagger-1">
      <SectionTitle
        eyebrow="Trainer Notes"
        title="匹配原因分析"
        description="基于六维真实数值自动生成，解释为什么图鉴锁定了这只宝可梦。"
      />

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <div className="text-xs font-black uppercase tracking-[0.16em] text-red-600">Pokedex Analysis</div>
          <div className="mt-3 space-y-3 text-sm leading-7 text-slate-700">
            {analysis.closestRows.map((row) => (
              <p key={row.statLabel}>
                你的 <strong>{row.userLabel}</strong> 与 {pokemon.name} 的 <strong>{row.statLabel}</strong> 维度高度接近，
                种族值与高考成绩差值为 <strong>{row.scoreDiff}</strong>，接近度为 <strong>{row.closeness}%</strong>。
              </p>
            ))}
            <p>
              差异最明显的是 <strong>{analysis.widestRow.userLabel}</strong> 与 <strong>{analysis.widestRow.statLabel}</strong>，
              种族值与高考成绩差值为 <strong>{analysis.widestRow.scoreDiff}</strong>，接近度为 <strong>{analysis.widestRow.closeness}%</strong>。
            </p>
            <p>{analysis.summary}</p>
          </div>
        </div>

        <div className="grid gap-3">
          <Insight title="最接近维度" value={`${analysis.closestRows[0].userLabel} ↔ ${analysis.closestRows[0].statLabel}`} description={`高考分数 ${analysis.closestRows[0].rawScore}，宝可梦种族值 ${analysis.closestRows[0].pokemonValue}。`} />
          <Insight title="差异最大维度" value={`${analysis.widestRow.userLabel} ↔ ${analysis.widestRow.statLabel}`} description={`种族值与高考成绩差值 ${analysis.widestRow.scoreDiff}，当前接近度 ${analysis.widestRow.closeness}%。`} />
          <Insight title="平均接近度" value={`${analysis.averageCloseness}%`} description="由六个维度的整体接近情况计算得出。" />
        </div>
      </div>
    </DashboardCard>
  );
}

function Insight({ title, value, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-white">
      <div className="text-xs font-black text-slate-500">{title}</div>
      <div className="mt-2 break-words text-lg font-black text-slate-950">{value}</div>
      <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
    </div>
  );
}

function EncyclopediaSection({ pokemon }) {
  const [expanded, setExpanded] = useState(false);
  const normalAbilities = getNormalAbilities(pokemon);
  const hiddenAbilities = getHiddenAbilities(pokemon);
  const allAbilities = [...normalAbilities, ...hiddenAbilities];
  const description = pokemon.description || `${pokemon.name} 是全国图鉴编号为 ${pokemon.id} 的宝可梦。它的基础资料、属性和种族值可用于图鉴展示、战斗分析和当前成绩匹配结果解读。`;
  const shouldClamp = description.length > 130;
  const visibleDescription = !expanded && shouldClamp ? `${description.slice(0, 128)}...` : description;
  const evolutionNodes = [
    pokemon.evolution?.previous,
    pokemon.name,
    ...(pokemon.evolution?.next ?? [])
  ].filter(Boolean);

  return (
    <DashboardCard className="animate-page-turn stagger-2">
      <SectionTitle
        eyebrow="Pokedex Entry"
        title="宝可梦图鉴资料"
        description="百科、基础资料、属性、特性与进化链组成完整图鉴条目。"
      />

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="text-sm leading-7 text-slate-600">{visibleDescription}</p>
          {shouldClamp ? (
            <button
              type="button"
              onClick={() => setExpanded((current) => !current)}
              className="mt-3 min-h-9 rounded-full border border-slate-300 bg-white px-4 text-xs font-black text-slate-950 transition duration-200 hover:-translate-y-0.5 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-red-100"
            >
              {expanded ? '收起简介' : '展开简介'}
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <InfoItem label="编号" value={formatPokedexNumber(pokemon.id)} />
          <InfoItem label="分类" value={pokemon.basicInfo?.category ?? '未知分类'} />
          <InfoItem label="身高" value={pokemon.basicInfo?.height ?? '未知'} />
          <InfoItem label="体重" value={pokemon.basicInfo?.weight ?? '未知'} />
          <InfoItem label="世代" value={pokemon.basicInfo?.generation ?? '未知世代'} />
          <InfoItem label="特性数" value={`${allAbilities.length || 0} 个`} />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-xs font-black text-slate-500">属性与特性</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(pokemon.types ?? []).map((type) => (
              <Badge key={type} tone={typeThemeMap[type]?.tone ?? 'slate'} markerColor={typeThemeMap[type]?.marker}>{type}</Badge>
            ))}
            {normalAbilities.map((ability) => (
              <Badge key={ability} tone="green">{ability}</Badge>
            ))}
            {hiddenAbilities.map((ability) => (
              <Badge key={ability} tone="violet">隐藏：{ability}</Badge>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-xs font-black text-slate-500">进化链</div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {evolutionNodes.length > 0 ? (
              evolutionNodes.map((node, index) => (
                <div key={`${node}-${index}`} className="flex items-center gap-2">
                  <span className={`animate-pop-in rounded-full border px-3 py-2 text-sm font-black transition duration-200 hover:-translate-y-0.5 ${node === pokemon.name ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-700'}`}>
                    {node}
                  </span>
                  {index < evolutionNodes.length - 1 ? <span className="hidden text-lg font-black text-slate-400 sm:inline">→</span> : null}
                  {index < evolutionNodes.length - 1 ? <span className="text-center text-lg font-black text-slate-400 sm:hidden">↓</span> : null}
                </div>
              ))
            ) : (
              <span className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700">
                暂无进化资料
              </span>
            )}
          </div>
        </div>
      </div>
    </DashboardCard>
  );
}

function ResultPage({
  userScores,
  topResults,
  mappingMode = DEFAULT_MAPPING_MODE,
  statsSummary,
  onReset,
  onResultReady
}) {
  const bestMatch = topResults[0];

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [bestMatch?.pokemon.id]);

  useEffect(() => {
    if (bestMatch?.pokemon) {
      onResultReady?.(bestMatch.pokemon);
    }
  }, [bestMatch?.pokemon, onResultReady]);

  if (!bestMatch) {
    return (
      <section className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-slate-100 px-4 py-10">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-2xl font-black text-slate-950">暂无匹配结果</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            当前没有可展示的宝可梦匹配数据，请返回重新填写成绩或检查本地图鉴数据。
          </p>
          <button
            type="button"
            onClick={onReset}
            className="mt-5 min-h-11 rounded-full bg-slate-950 px-5 text-sm font-black text-white transition hover:bg-red-600 focus:outline-none focus:ring-4 focus:ring-red-100"
          >
            返回填写
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="animate-page-in min-h-[calc(100vh-64px)] bg-[radial-gradient(circle_at_top_right,#fecaca,transparent_30%),radial-gradient(circle_at_12%_18%,#dbeafe,transparent_28%),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)]">
      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        <ResultHero pokemon={bestMatch.pokemon} similarity={bestMatch.similarity} onReset={onReset} />

        <div className="mt-6 grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          <PokemonIdentityCard pokemon={bestMatch.pokemon} />
          <MatchSummary
            pokemon={bestMatch.pokemon}
            similarity={bestMatch.similarity}
            userScores={userScores}
            statsSummary={statsSummary}
          />
        </div>

        <div className="mt-6">
          <BaseStatsSection pokemon={bestMatch.pokemon} />
        </div>

        <div className="mt-6">
          <AbilityPortrait userScores={userScores} bestMatch={bestMatch} mappingMode={mappingMode} />
        </div>

        <div className="mt-6">
          <MatchAnalysis
            pokemon={bestMatch.pokemon}
            userScores={userScores}
            similarity={bestMatch.similarity}
            mappingMode={mappingMode}
          />
        </div>

        <div className="mt-6">
          <EncyclopediaSection pokemon={bestMatch.pokemon} />
        </div>

        <div className="mt-6">
          <TopMatchesSection topResults={topResults} />
        </div>
      </div>
    </section>
  );
}

function TopMatchesSection({ topResults }) {
  return (
    <DashboardCard className="animate-page-turn stagger-3">
      <SectionTitle
        eyebrow="Top 3"
        title="候选匹配排行"
        description="按相似度从高到低展示本次计算得到的前三名宝可梦。"
      />

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {topResults.map((result, index) => (
          <article
            key={result.pokemon.id}
            className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-white"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-slate-950 text-sm font-black text-white">
                {index + 1}
              </div>
              <PokemonImage
                pokemon={result.pokemon}
                loading="lazy"
                className="h-16 w-16 flex-none object-contain"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-black text-slate-950">{result.pokemon.name}</div>
                <div className="mt-1 text-xs font-bold text-slate-500">{formatPokedexNumber(result.pokemon.id)}</div>
              </div>
              <div className="rounded-full bg-red-50 px-3 py-1 text-xs font-black text-red-700">
                {result.similarity}%
              </div>
            </div>
          </article>
        ))}
      </div>
    </DashboardCard>
  );
}

export default ResultPage;
