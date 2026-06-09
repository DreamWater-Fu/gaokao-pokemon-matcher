import { useCallback, useEffect, useRef, useState } from 'react';
import HomePage from './HomePage';
import ResultPage from './ResultPage';
import { GITHUB_REPO_URL } from './config';
import { ELECTIVE_ORDER, MATCH_RESULT_LIMIT } from './constants';
import findTopMatches from './findTopMatches';
import { DEFAULT_MAPPING_MODE } from './mappingModes';
import { createResultSessionId, emptyStatsSummary, submitMatchStats } from './statsService';
import validateScores from './validateScores';

const initialScores = {
  chinese: 150,
  math: 150,
  english: 150,
  electives: ELECTIVE_ORDER.slice(0, 3).map((subject) => ({
    subject,
    score: 100
  }))
};

const scanSteps = [
  '正在分析成绩数据...',
  '正在检索全国图鉴...',
  '正在寻找最契合的宝可梦...',
  '匹配完成，正在解锁图鉴资料...'
];

function ScanPage({ stepIndex }) {
  const progress = Math.round(((stepIndex + 1) / scanSteps.length) * 100);

  return (
    <section className="animate-page-in flex min-h-[calc(100vh-64px)] items-center justify-center bg-[radial-gradient(circle_at_top,#fee2e2,transparent_28%),radial-gradient(circle_at_bottom_left,#dbeafe,transparent_30%),linear-gradient(180deg,#fff7ed_0%,#f8fafc_100%)] px-4 py-10">
      <div className="pokedex-scan w-full max-w-2xl rounded-[32px] border-2 border-slate-950 bg-red-600 p-2 shadow-[12px_12px_0_#0f172a]">
        <div className="rounded-[24px] bg-white p-6 text-center sm:p-8">
          <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-2 border-slate-950 bg-slate-50 shadow-[0_12px_0_#e2e8f0]">
            <span className="pokeball-mark h-20 w-20 animate-spin" aria-hidden="true" />
          </div>

          <p className="mt-6 text-xs font-black uppercase tracking-[0.24em] text-red-600">Pokedex Scanning</p>
          <h1 className="mt-3 text-3xl font-black text-slate-950 sm:text-4xl">正在解锁你的专属宝可梦</h1>
          <p className="mt-3 text-base font-bold text-slate-600" aria-live="polite">
            {scanSteps[stepIndex]}
          </p>

          <div className="mt-7 rounded-full border-2 border-slate-950 bg-slate-100 p-1">
            <div
              className="h-4 rounded-full bg-gradient-to-r from-red-600 via-yellow-400 to-sky-500 transition-[width] duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-3 text-sm font-black tabular-nums text-slate-500">{progress}%</div>

          <div className="mt-6 grid gap-2 text-left sm:grid-cols-2">
            {scanSteps.map((step, index) => (
              <div
                key={step}
                className={`rounded-2xl border px-3 py-2 text-xs font-black transition duration-300 ${
                  index <= stepIndex
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                {step}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function GitHubStarBanner() {
  return (
    <aside className="border-b-2 border-slate-950 bg-red-50">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 text-center sm:flex-row sm:items-center sm:justify-center sm:text-left lg:px-8">
        <div className="flex items-center justify-center gap-2 text-sm font-black text-slate-950">
          <span className="pokeball-mark h-6 w-6 shrink-0" aria-hidden="true" />
          <span>喜欢这个高考宝可梦匹配器？欢迎在 GitHub 给项目点一个 Star</span>
        </div>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center rounded-full border-2 border-slate-950 bg-slate-950 px-5 text-sm font-black text-white shadow-[4px_4px_0_#facc15] transition duration-200 hover:-translate-y-0.5 hover:bg-red-600 active:translate-y-0 active:shadow-[2px_2px_0_#ca8a04] focus:outline-none focus:ring-4 focus:ring-red-200"
        >
          Star on GitHub
        </a>
      </div>
    </aside>
  );
}

function App() {
  const [scores, setScores] = useState(initialScores);
  const [mappingMode, setMappingMode] = useState(DEFAULT_MAPPING_MODE);
  const [topResults, setTopResults] = useState([]);
  const [resultSessionId, setResultSessionId] = useState('');
  const [statsSummary, setStatsSummary] = useState(emptyStatsSummary);
  const [error, setError] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [scanStepIndex, setScanStepIndex] = useState(0);
  const [toast, setToast] = useState('');
  const calculationTimerRef = useRef(null);
  const scanIntervalRef = useRef(null);
  const toastTimerRef = useRef(null);
  const recordedResultSessionRef = useRef('');

  const showToast = useCallback((message) => {
    setToast(message);

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const updateMainScore = useCallback((field, value) => {
    setScores((current) => ({
      ...current,
      [field]: value
    }));
  }, []);

  const updateElectiveSubject = useCallback((index, subject) => {
    setScores((current) => ({
      ...current,
      electives: current.electives.map((item, itemIndex) =>
        itemIndex === index ? { ...item, subject } : item
      )
    }));
  }, []);

  const updateElectiveScore = useCallback((index, score) => {
    setScores((current) => ({
      ...current,
      electives: current.electives.map((item, itemIndex) =>
        itemIndex === index ? { ...item, score } : item
      )
    }));
  }, []);

  const submitScores = useCallback(() => {
    const validation = validateScores(scores);

    if (!validation.valid) {
      if (calculationTimerRef.current) {
        window.clearTimeout(calculationTimerRef.current);
        calculationTimerRef.current = null;
      }

      setError(validation.message);
      setHasSubmitted(false);
      setTopResults([]);
      setIsCalculating(false);
      setScanStepIndex(0);
      showToast(validation.message);
      return;
    }

    setError('');
    setIsCalculating(true);
    setScanStepIndex(0);
    setHasSubmitted(false);
    setResultSessionId(createResultSessionId());
    showToast('图鉴扫描启动');

    if (calculationTimerRef.current) {
      window.clearTimeout(calculationTimerRef.current);
    }

    if (scanIntervalRef.current) {
      window.clearInterval(scanIntervalRef.current);
    }

    scanIntervalRef.current = window.setInterval(() => {
      setScanStepIndex((current) => Math.min(current + 1, scanSteps.length - 1));
    }, 760);

    calculationTimerRef.current = window.setTimeout(async () => {
      if (scanIntervalRef.current) {
        window.clearInterval(scanIntervalRef.current);
        scanIntervalRef.current = null;
      }

      try {
        const pokemonModule = await import('./pokemon.json');
        setTopResults(findTopMatches(scores, pokemonModule.default, MATCH_RESULT_LIMIT, mappingMode));
        setHasSubmitted(true);
        setIsCalculating(false);
        setScanStepIndex(scanSteps.length - 1);
        showToast('图鉴资料已解锁');
      } catch {
        setError('图鉴数据加载失败，请稍后重试');
        setHasSubmitted(false);
        setTopResults([]);
        setIsCalculating(false);
        showToast('图鉴数据加载失败');
      } finally {
        calculationTimerRef.current = null;
      }
    }, 3040);
  }, [mappingMode, scores, showToast]);

  const resetForm = useCallback(() => {
    if (calculationTimerRef.current) {
      window.clearTimeout(calculationTimerRef.current);
      calculationTimerRef.current = null;
    }

    setIsCalculating(false);
    setHasSubmitted(false);
    setScanStepIndex(0);
    setResultSessionId('');
    recordedResultSessionRef.current = '';

    if (scanIntervalRef.current) {
      window.clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }

    showToast('已返回成绩录入');
  }, [showToast]);

  const recordResultStats = useCallback((pokemon) => {
    if (!pokemon || !resultSessionId || recordedResultSessionRef.current === resultSessionId) {
      return;
    }

    recordedResultSessionRef.current = resultSessionId;

    submitMatchStats({ sessionId: resultSessionId, pokemon })
      .then((summary) => {
        setStatsSummary(summary);
      })
      .catch(() => {
        // Stats are non-critical; failed recording must not interrupt the result page.
      });
  }, [resultSessionId]);

  useEffect(() => {
    return () => {
      if (calculationTimerRef.current) {
        window.clearTimeout(calculationTimerRef.current);
      }

      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }

      if (scanIntervalRef.current) {
        window.clearInterval(scanIntervalRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      {toast ? (
        <div className="pointer-events-none fixed left-1/2 top-4 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2">
          <div className="animate-toast-in rounded-md border-2 border-slate-950 bg-white px-4 py-3 text-sm font-black text-slate-950 shadow-[5px_5px_0_#ef4444]">
            {toast}
          </div>
        </div>
      ) : null}

      <GitHubStarBanner />

      <header className="border-b-2 border-slate-950 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          <div className="flex items-center gap-3 text-base font-black text-slate-950">
            <span className="pokeball-mark h-8 w-8" aria-hidden="true" />
            高考宝可梦图鉴
          </div>
          <div className="hidden rounded-full bg-yellow-100 px-3 py-1 text-xs font-black text-yellow-800 sm:block">
            Pokedex Scan Ready
          </div>
        </div>
      </header>

      {isCalculating ? (
        <ScanPage stepIndex={scanStepIndex} />
      ) : !hasSubmitted ? (
        <HomePage
          scores={scores}
          error={error}
          onMainScoreChange={updateMainScore}
          onElectiveSubjectChange={updateElectiveSubject}
          onElectiveScoreChange={updateElectiveScore}
          mappingMode={mappingMode}
          onMappingModeChange={setMappingMode}
          onSubmit={submitScores}
          isCalculating={isCalculating}
        />
      ) : (
        <ResultPage
          userScores={scores}
          topResults={topResults}
          mappingMode={mappingMode}
          statsSummary={statsSummary}
          onResultReady={recordResultStats}
          onReset={resetForm}
        />
      )}
    </div>
  );
}

export default App;
