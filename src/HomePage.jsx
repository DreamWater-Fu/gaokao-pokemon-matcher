import { useEffect, useState } from 'react';
import { ELECTIVE_ORDER } from './constants';
import { MAPPING_MODES, mappingModeOptions } from './mappingModes';
import { emptyStatsSummary, fetchStatsSummary, formatRate, formatTestCount, isStatsUnavailable } from './statsService';

const mainSubjects = [
  { key: 'chinese', label: '语文', max: 150 },
  { key: 'math', label: '数学', max: 150 },
  { key: 'english', label: '英语', max: 150 }
];

function ScoreInput({ id, label, max, value, onChange }) {
  return (
    <label htmlFor={id} className="block">
      <span className="text-sm font-semibold text-slate-800">{label}</span>
      <input
        id={id}
        type="number"
        min="0"
        max={max}
        inputMode="numeric"
        aria-describedby={`${id}-hint`}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 min-h-12 w-full rounded-md border-2 border-slate-300 bg-white px-3 text-base font-semibold text-slate-950 outline-none transition duration-200 hover:border-slate-400 focus:border-red-600 focus:ring-4 focus:ring-red-100"
      />
      <span id={`${id}-hint`} className="mt-1 block text-xs text-slate-500">
        请输入 0-{max} 分
      </span>
    </label>
  );
}

function HomeMatchStats() {
  const [summary, setSummary] = useState(emptyStatsSummary);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetchStatsSummary()
      .then((nextSummary) => {
        if (active) {
          setSummary(nextSummary);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const hasStats = summary.totalTests > 0;
  const statsUnavailable = isStatsUnavailable(summary);

  return (
    <div className="mt-8 max-w-xl overflow-hidden rounded-2xl border-2 border-slate-950 bg-white shadow-[7px_7px_0_#0ea5e9]">
      <div className="border-b-2 border-slate-950 bg-slate-950 px-5 py-3 text-white">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-sky-200">Live Pokedex Stats</p>
      </div>

      <div className="p-5">
        <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-sky-50 to-white p-4">
          <p className="text-xs font-black text-slate-500">总测试人次</p>
          <p className="mt-1 text-3xl font-black tabular-nums text-slate-950" aria-live="polite">
            {loading ? '读取中' : statsUnavailable ? '未连接' : formatTestCount(summary.totalTests)}
          </p>
        </div>

        {!loading && statsUnavailable ? (
          <p className="mt-3 rounded-xl bg-yellow-50 px-3 py-2 text-sm font-bold text-yellow-800">
            全网统计服务暂未连接，当前不会使用本地浏览器次数作为全网数据。
          </p>
        ) : null}

        {!loading && !statsUnavailable && !hasStats ? (
          <p className="mt-3 rounded-xl bg-yellow-50 px-3 py-2 text-sm font-bold text-yellow-800">
            全网统计正在积累中，完成一次测试后会自动记录。
          </p>
        ) : null}

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <p className="text-sm font-black text-slate-700">当前最常被匹配到的宝可梦</p>
          {summary.topPokemon.length > 0 ? (
            <ol className="mt-3 grid gap-2">
              {summary.topPokemon.map((item, index) => (
                <li
                  key={item.pokemonId}
                  className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-950 shadow-sm"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950 text-xs text-white">
                    #{index + 1}
                  </span>
                  <span className="truncate">{item.pokemonName}</span>
                  <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs text-yellow-800">
                    {formatRate(item.percentage)}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 rounded-xl bg-white px-3 py-3 text-sm font-bold leading-6 text-slate-500">
              {statsUnavailable
                ? '统计服务连接后，这里会显示全网最常被解锁的宝可梦。'
                : '完成一次匹配后，这里会开始显示最常被解锁的宝可梦。'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function HomePage({
  scores,
  error,
  onMainScoreChange,
  onElectiveSubjectChange,
  onElectiveScoreChange,
  mappingMode,
  onMappingModeChange,
  onSubmit,
  isCalculating = false
}) {
  const selectedSubjects = scores.electives.map((item) => item.subject);
  const isSpecialMode = mappingMode === MAPPING_MODES.special;
  const modeHint = isSpecialMode
    ? '特攻型：主科 -> SpeAtk / SpeDef / Speed'
    : '物攻型：主科 -> HP / Attack / Defence';

  const mainScoreSection = (
    <div
      key={`main-${mappingMode}`}
      className={`score-group-swap ${isSpecialMode ? 'score-group-shift-down' : 'score-group-shift-up'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black text-slate-950">主科成绩</h3>
        <span className="rounded-full bg-red-50 px-3 py-1 text-[11px] font-black text-red-700">
          {isSpecialMode ? '主科 -> 后三项' : '主科 -> 前三项'}
        </span>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {mainSubjects.map((subject) => (
          <ScoreInput
            key={subject.key}
            id={subject.key}
            label={`${subject.label} / ${subject.max}`}
            max={subject.max}
            value={scores[subject.key]}
            onChange={(value) => onMainScoreChange(subject.key, value)}
          />
        ))}
      </div>
    </div>
  );

  const electiveScoreSection = (
    <div
      key={`elective-${mappingMode}`}
      className={`score-group-swap ${isSpecialMode ? 'score-group-shift-up' : 'score-group-shift-down'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black text-slate-950">选科成绩</h3>
        <span className="rounded-full bg-sky-50 px-3 py-1 text-[11px] font-black text-sky-700">
          {isSpecialMode ? '小科 -> 前三项' : '小科 -> 后三项'}
        </span>
      </div>
      <div className="mt-4 space-y-3">
        {scores.electives.map((elective, index) => (
          <div
            key={index}
            className="grid gap-3 rounded-md border-2 border-slate-200 bg-slate-50 p-4 transition duration-200 hover:border-slate-300 sm:grid-cols-[1fr_150px]"
          >
            <label htmlFor={`elective-subject-${index}`} className="block">
              <span className="text-sm font-semibold text-slate-800">
                科目 {index + 1}
              </span>
              <select
                id={`elective-subject-${index}`}
                value={elective.subject}
                onChange={(event) => onElectiveSubjectChange(index, event.target.value)}
                className="mt-2 min-h-12 w-full rounded-md border-2 border-slate-300 bg-white px-3 text-base font-semibold text-slate-950 outline-none transition duration-200 hover:border-slate-400 focus:border-red-600 focus:ring-4 focus:ring-red-100"
              >
                {ELECTIVE_ORDER.map((subject) => (
                  <option
                    key={subject}
                    value={subject}
                    disabled={selectedSubjects.includes(subject) && subject !== elective.subject}
                  >
                    {subject}
                  </option>
                ))}
              </select>
            </label>

            <ScoreInput
              id={`elective-score-${index}`}
              label="成绩 / 100"
              max={100}
              value={elective.score}
              onChange={(value) => onElectiveScoreChange(index, value)}
            />
          </div>
        ))}
      </div>
    </div>
  );

  const scoreSections = isSpecialMode
    ? [electiveScoreSection, mainScoreSection]
    : [mainScoreSection, electiveScoreSection];

  return (
    <section className="animate-page-in bg-[radial-gradient(circle_at_top_left,#fee2e2,transparent_30%),radial-gradient(circle_at_80%_18%,#dbeafe,transparent_24%),linear-gradient(180deg,#fff7ed_0%,#f8fafc_48%,#e0f2fe_100%)]">
      <div className="mx-auto grid min-h-[calc(100vh-64px)] max-w-7xl gap-8 px-4 py-8 sm:py-10 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
        <div className="animate-card-in flex flex-col justify-center">
          <div className="inline-flex w-fit items-center gap-3 rounded-full border-2 border-slate-950 bg-white px-4 py-2 shadow-[5px_5px_0_#0f172a]">
            <span className="pokeball-mark h-7 w-7" aria-hidden="true" />
            <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-950">
              Pokedex Matcher
            </p>
          </div>
          <h1 className="mt-5 max-w-2xl text-4xl font-black tracking-normal text-slate-950 sm:text-5xl lg:text-6xl">
            解锁你的高考宝可梦
          </h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-slate-600">
            输入三门主科和三门选科成绩，图鉴系统会生成六维能力向量，并从本地 1025 只宝可梦中解锁与你最接近的伙伴。
          </p>

          <div className="mt-8 grid max-w-xl gap-3 text-center sm:grid-cols-3">
            <div className="animate-pop-in rounded-2xl border-2 border-slate-950 bg-white p-4 shadow-[5px_5px_0_#ef4444] transition duration-200 hover:-translate-y-1">
              <div className="text-2xl font-black text-slate-950">6</div>
              <div className="mt-1 text-xs font-semibold text-slate-500">固定维度</div>
            </div>
            <div className="animate-pop-in stagger-1 rounded-2xl border-2 border-slate-950 bg-white p-4 shadow-[5px_5px_0_#0ea5e9] transition duration-200 hover:-translate-y-1">
              <div className="text-2xl font-black text-slate-950">1025</div>
              <div className="mt-1 text-xs font-semibold text-slate-500">图鉴数据</div>
            </div>
            <div className="animate-pop-in stagger-2 rounded-2xl border-2 border-slate-950 bg-white p-4 shadow-[5px_5px_0_#facc15] transition duration-200 hover:-translate-y-1">
              <div className="text-2xl font-black text-slate-950">Top3</div>
              <div className="mt-1 text-xs font-semibold text-slate-500">候选伙伴</div>
            </div>
          </div>

          <HomeMatchStats />
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
          aria-busy={isCalculating}
          className="pokedex-scan animate-card-in stagger-1 self-center rounded-3xl border-2 border-slate-950 bg-red-600 p-2 shadow-[10px_10px_0_#0f172a]"
        >
          <div className="rounded-2xl bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-4 border-b-2 border-slate-950 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-black text-slate-950">图鉴扫描参数</h2>
                <p className="mt-1 text-sm text-slate-500">填写分值后，启动图鉴匹配扫描。</p>
              </div>
              <button
                type="submit"
                disabled={isCalculating}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-slate-950 px-6 text-sm font-black text-white shadow-[0_4px_0_#facc15] transition duration-200 hover:-translate-y-0.5 hover:bg-red-600 active:translate-y-0 active:shadow-[0_2px_0_#ca8a04] disabled:translate-y-0 disabled:cursor-wait disabled:bg-slate-500 disabled:shadow-none focus:outline-none focus:ring-4 focus:ring-red-200"
              >
                {isCalculating ? (
                  <span className="pokeball-mark h-5 w-5 animate-spin" aria-hidden="true" />
                ) : null}
                {isCalculating ? '扫描中' : '启动图鉴匹配'}
              </button>
            </div>

            <fieldset className="mt-5 rounded-2xl border-2 border-slate-200 bg-slate-50 p-3">
              <legend className="px-1 text-sm font-black text-slate-950">匹配模式</legend>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-full bg-white p-1">
                {mappingModeOptions.map((option) => {
                  const selected = mappingMode === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onMappingModeChange(option.value)}
                      className={`min-h-11 rounded-full px-4 text-sm font-black transition duration-200 focus:outline-none focus:ring-4 focus:ring-red-100 ${
                        selected
                          ? 'bg-slate-950 text-white shadow-[0_4px_0_#facc15]'
                          : 'bg-transparent text-slate-500 hover:bg-red-50 hover:text-red-700'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p key={mappingMode} className="score-mode-hint mt-3 text-xs font-bold text-slate-500">
                {modeHint}
              </p>
            </fieldset>

            <div className="mt-6 grid gap-8">
              {scoreSections}
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-5 rounded-md border-2 border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
              >
                {error}
              </div>
            ) : null}

            {isCalculating ? (
              <div className="mt-5 rounded-md border-2 border-slate-200 bg-slate-50 p-4" aria-live="polite">
                <div className="shimmer h-3 w-32 rounded-full bg-slate-200" />
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <div className="shimmer h-10 rounded-md bg-slate-200" />
                  <div className="shimmer h-10 rounded-md bg-slate-200" />
                  <div className="shimmer h-10 rounded-md bg-slate-200" />
                </div>
              </div>
            ) : null}
          </div>
        </form>
      </div>
    </section>
  );
}

export default HomePage;
