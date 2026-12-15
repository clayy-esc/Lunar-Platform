import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useParams, useSearchParams } from 'react-router-dom';
import { Survey, LogicRule, SurveyTheme } from '../../types';
import api from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { ArrowLeft, Check, RotateCcw } from 'lucide-react';
import { evaluateBranchRule } from '../../../../shared/branchingLogic.mjs';
import {
  hasSurveyAnswerValue,
  parseSurveyDraft,
  updateOtherChoiceAnswer,
} from './surveyDraft';

const hashSeed = (input: string) => {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const deterministicShuffle = <T,>(items: T[], seedStr: string): T[] => {
  const arr = [...items];
  let seed = hashSeed(seedStr);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const hasAnswerValue = hasSurveyAnswerValue;

export const PublicSurveyPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === 'true';
  const sessionKey = `${slug ?? ''}:${isPreview ? 'preview' : 'respondent'}`;
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [settledSessionKey, setSettledSessionKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [invalidQuestionId, setInvalidQuestionId] = useState<string | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const [hoveredRating, setHoveredRating] = useState<Record<string, number | null>>({});
  const [draftRestored, setDraftRestored] = useState(false);
  const [sessionSeed] = useState(() => Math.random().toString(36).slice(2, 10));
  const questionSectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const currentStepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const completionHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const shouldFocusQuestionRef = useRef(false);
  const activeSessionKeyRef = useRef(sessionKey);
  activeSessionKeyRef.current = sessionKey;

  const draftStorageKey = slug && !isPreview ? `lunar_survey_draft_${slug}` : null;

  useEffect(() => {
    let isActive = true;

    const fetchSurvey = async () => {
      setIsLoading(true);
      setSettledSessionKey(null);
      setError(null);
      setSurvey(null);
      setSubmissionError(null);
      setAnswers({});
      setCurrentQuestionIndex(0);
      setIsSubmitting(false);
      setIsSubmitted(false);
      setValidationError(null);
      setInvalidQuestionId(null);
      setHistory([]);
      setHoveredRating({});
      setDraftRestored(false);
      shouldFocusQuestionRef.current = false;

      try {
        let endpoint = `/public/survey/${slug}`;
        if (isPreview) {
          const id = slug?.replace('preview-', '');
          endpoint = `/surveys/${id}`;
        }

        const res = await api.get(endpoint, { params: { themeVersion: Date.now() } });
        if (!isActive) return;

        const fetchedSurvey = res.data.survey;

        if (!isPreview && fetchedSurvey.status && fetchedSurvey.status !== 'published') {
          setError('This survey is currently closed.');
        } else {
          setSurvey(fetchedSurvey);
          if (draftStorageKey) {
            try {
              const raw = window.localStorage.getItem(draftStorageKey);
              if (raw) {
                const draft = parseSurveyDraft(raw, fetchedSurvey.questions || []);
                if (draft) {
                  setAnswers(draft.answers);
                  setCurrentQuestionIndex(draft.currentQuestionIndex);
                  setHistory(draft.history);
                  setDraftRestored(true);
                }
              }
            } catch {
              // Ignore malformed draft data
            }
          }
        }
      } catch (err: any) {
        if (isActive) {
          setError(err.response?.data?.error || 'Survey not found or is no longer available.');
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
          setSettledSessionKey(sessionKey);
        }
      }
    };
    void fetchSurvey();

    return () => {
      isActive = false;
    };
  }, [slug, isPreview, draftStorageKey, sessionKey]);

  // Persist non-preview progress to localStorage
  useEffect(() => {
    if (
      !draftStorageKey ||
      isLoading ||
      isSubmitted ||
      !survey ||
      settledSessionKey !== sessionKey
    ) return;
    try {
      const hasAnyAnswer = Object.values(answers).some((val) => hasAnswerValue(val));
      if (hasAnyAnswer) {
        window.localStorage.setItem(
          draftStorageKey,
          JSON.stringify({ answers, currentQuestionIndex, history, updatedAt: Date.now() })
        );
      } else {
        window.localStorage.removeItem(draftStorageKey);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [
    answers,
    currentQuestionIndex,
    draftStorageKey,
    history,
    isLoading,
    isSubmitted,
    sessionKey,
    settledSessionKey,
    survey,
  ]);

  useEffect(() => {
    if (survey?.title) {
      document.title = `${survey.title} - Lunar`;
    }
    return () => {
      document.title = 'Lunar';
    };
  }, [survey?.title]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    if (shouldFocusQuestionRef.current) {
      currentStepHeadingRef.current?.focus();
      shouldFocusQuestionRef.current = false;
    }
  }, [currentQuestionIndex]);

  useEffect(() => {
    if (isSubmitted) completionHeadingRef.current?.focus();
  }, [isSubmitted]);

  const setAnswerValue = useCallback((questionId: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setValidationError(null);
    setSubmissionError(null);
    setInvalidQuestionId((prev) => (prev === questionId ? null : prev));
  }, []);

  const clearDraft = () => {
    setAnswers({});
    setHistory([]);
    setCurrentQuestionIndex(0);
    setValidationError(null);
    setInvalidQuestionId(null);
    setSubmissionError(null);
    setDraftRestored(false);
    if (draftStorageKey) {
      try {
        window.localStorage.removeItem(draftStorageKey);
      } catch {
        // Ignore storage errors
      }
    }
  };

  const navigateWithTransition = useCallback(
    (direction: 'forward' | 'backward', updateDOM: () => void) => {
      const doc = document as Document & {
        startViewTransition?: (cb: { update: () => void; types?: string[] }) => unknown;
      };
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!doc.startViewTransition || prefersReduced) {
        updateDOM();
        return;
      }

      doc.startViewTransition({
        update: () => {
          flushSync(() => {
            updateDOM();
          });
        },
        types: [direction],
      });
    },
    []
  );

  const getVisibleQuestions = (
    questions: Survey['questions'],
    logicRules: LogicRule[],
    currentAnswers: Record<string, any>
  ): Survey['questions'] => {
    if (!questions || questions.length === 0) return [];

    const visible: Survey['questions'] = [];
    const visited = new Set<string>();
    let currentIdx = 0;

    while (currentIdx < questions.length) {
      const q = questions[currentIdx];
      if (visited.has(q.id)) break;
      visited.add(q.id);
      visible.push(q);

      const answer = currentAnswers[q.id];
      const isAnswered = hasAnswerValue(answer);

      const rules = logicRules?.filter((r) => r.sourceQuestionId === q.id) || [];
      let nextTarget: string | null = null;

      if (isAnswered) {
        for (const rule of rules) {
          if (evaluateBranchRule(rule, answer)) {
            nextTarget = rule.targetQuestionId;
            break;
          }
        }
      }

      if (nextTarget === 'end') {
        break;
      } else if (nextTarget) {
        const targetIndex = questions.findIndex((item) => item.id === nextTarget);
        if (targetIndex > currentIdx) {
          currentIdx = targetIndex;
          continue;
        }
      }

      currentIdx += 1;
    }

    return visible;
  };

  const isSinglePage = survey?.theme?.layout !== 'one_at_a_time';

  const visibleQuestions = useMemo(() => {
    if (!survey?.questions) return [];
    if (!isSinglePage) return survey.questions;
    return getVisibleQuestions(survey.questions, survey.logic || [], answers);
  }, [survey?.questions, survey?.logic, isSinglePage, answers]);

  // Pre-compute normalized/shuffled options per question so shuffling stays stable across renders
  const optionsByQuestionId = useMemo(() => {
    const map: Record<string, { id: string; label: string }[]> = {};
    if (!survey?.questions) return map;

    survey.questions.forEach((question) => {
      let rawOptions = (question.options || []).map((opt, i) =>
        typeof opt === 'string'
          ? { id: `opt_${i}`, label: opt }
          : { id: opt?.id ?? `opt_${i}`, label: opt?.label ?? '' }
      );

      if (question.type === 'yes_no' || question.displayType === 'yes_no') {
        const yesLabel = question.yesNo?.yesLabel || 'Yes';
        const noLabel = question.yesNo?.noLabel || 'No';
        rawOptions = [
          { id: 'opt_yes', label: yesLabel },
          { id: 'opt_no', label: noLabel },
        ];
        if (question.yesNo?.allowNA) {
          rawOptions.push({ id: 'opt_na', label: question.yesNo?.naLabel || 'N/A' });
        }
      } else if (question.shuffle || question.config?.shuffle) {
        rawOptions = deterministicShuffle(rawOptions, `${question.id}_${sessionSeed}`);
      }

      map[question.id] = rawOptions;
    });

    return map;
  }, [survey?.questions, sessionSeed]);

  const getNextQuestionIndex = (currentIndex: number): number | 'end' => {
    if (!survey) return 'end';

    const currentQ = survey.questions[currentIndex];
    if (!currentQ) return 'end';

    const rulesForQuestion = survey.logic?.filter((r) => r.sourceQuestionId === currentQ.id) || [];
    const answer = answers[currentQ.id];

    for (const rule of rulesForQuestion) {
      const match = evaluateBranchRule(rule, answer);
      if (match) {
        if (rule.targetQuestionId === 'end') return 'end';
        const targetIndex = survey.questions.findIndex((q) => q.id === rule.targetQuestionId);
        return targetIndex !== -1 ? targetIndex : 'end';
      }
    }

    if (currentIndex + 1 < survey.questions.length) return currentIndex + 1;
    return 'end';
  };

  const handleSubmit = async () => {
    if (activeSessionKeyRef.current !== sessionKey) return;
    if (!survey) return;
    setSubmissionError(null);
    if (isSinglePage) {
      const missingRequired = visibleQuestions.find((question) => {
        const answer = answers[question.id];
        return question.required && !hasAnswerValue(answer);
      });

      if (missingRequired) {
        setInvalidQuestionId(missingRequired.id);
        setValidationError(`Please answer required question: "${missingRequired.title}" before submitting.`);
        questionSectionRefs.current[missingRequired.id]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        return;
      }
    }

    setValidationError(null);
    setInvalidQuestionId(null);
    if (isPreview) {
      setIsSubmitted(true);
      return;
    }

    setIsSubmitting(true);
    try {
      const activeQuestionIds = new Set((isSinglePage ? visibleQuestions : survey.questions).map((q) => q.id));
      const formattedAnswers = Object.entries(answers)
        .filter(([questionId]) => activeQuestionIds.has(questionId))
        .map(([questionId, value]) => ({ questionId, value }));

      await api.post(`/public/survey/${slug}/submit`, { answers: formattedAnswers });
      if (draftStorageKey) {
        try {
          window.localStorage.removeItem(draftStorageKey);
        } catch {
          // Ignore storage errors
        }
      }
      if (activeSessionKeyRef.current === sessionKey) setIsSubmitted(true);
    } catch (err: any) {
      if (activeSessionKeyRef.current === sessionKey) {
        setSubmissionError(err.response?.data?.error || 'Failed to submit response. Please try again.');
      }
    } finally {
      if (activeSessionKeyRef.current === sessionKey) setIsSubmitting(false);
    }
  };

  const currentQ = survey?.questions[currentQuestionIndex];
  const currentAnswer = currentQ ? answers[currentQ.id] : undefined;
  const isAnswerValid = currentQ?.required ? hasAnswerValue(currentAnswer) : true;
  const hasCurrentAnswer = hasAnswerValue(currentAnswer);

  const handleNext = () => {
    if (!isAnswerValid) {
      setValidationError('Please answer this required question before continuing.');
      if (currentQ) setInvalidQuestionId(currentQ.id);
      return;
    }

    setValidationError(null);
    setInvalidQuestionId(null);
    const nextIdx = getNextQuestionIndex(currentQuestionIndex);
    if (nextIdx === 'end') {
      handleSubmit();
    } else {
      shouldFocusQuestionRef.current = true;
      navigateWithTransition('forward', () => {
        setHistory((prev) => [...prev, currentQuestionIndex]);
        setCurrentQuestionIndex(nextIdx);
      });
    }
  };

  const handlePrevious = () => {
    if (history.length > 0) {
      setValidationError(null);
      setInvalidQuestionId(null);
      shouldFocusQuestionRef.current = true;
      navigateWithTransition('backward', () => {
        const newHistory = [...history];
        const prevIdx = newHistory.pop()!;
        setHistory(newHistory);
        setCurrentQuestionIndex(prevIdx);
      });
    }
  };

  // Keyboard shortcuts for one-at-a-time mode (IME-safe Enter, letter/number option selection, Alt+Left back)
  useEffect(() => {
    if (isSinglePage || isSubmitted || !survey || !currentQ) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;

      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName || '';
      const isTextControl =
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        tagName === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (event.altKey && event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrevious();
        return;
      }

      // Allow newlines in textarea; Ctrl/Cmd+Enter still advances
      if (event.key === 'Enter') {
        if (tagName === 'TEXTAREA' && !(event.ctrlKey || event.metaKey)) return;
        if (!event.shiftKey && !isSubmitting) {
          event.preventDefault();
          handleNext();
        }
        return;
      }

      if (isTextControl || event.metaKey || event.ctrlKey || event.altKey) return;

      const isSingleChoice = ['single_choice', 'multiple_choice', 'yes_no'].includes(currentQ.type);
      const isMultiChoice = ['multi_choice', 'checkboxes'].includes(currentQ.type);
      const isLinearOrNps = ['linear_scale', 'nps'].includes(currentQ.type);
      const isRating = currentQ.type === 'rating';
      const qOptions = optionsByQuestionId[currentQ.id] || [];

      if ((isSingleChoice || isMultiChoice) && /^[a-z]$/i.test(event.key)) {
        const optionIdx = event.key.toUpperCase().charCodeAt(0) - 65;
        if (optionIdx >= 0 && optionIdx < qOptions.length) {
          event.preventDefault();
          const optLabel = qOptions[optionIdx].label;
          if (isMultiChoice) {
            const curr = Array.isArray(answers[currentQ.id]) ? answers[currentQ.id] : [];
            const next = curr.includes(optLabel)
              ? curr.filter((val: string) => val !== optLabel)
              : [...curr, optLabel];
            setAnswerValue(currentQ.id, next);
          } else {
            setAnswerValue(currentQ.id, optLabel);
          }
        }
        return;
      }

      if (/^[0-9]$/.test(event.key)) {
        const num = Number(event.key);
        if (isRating) {
          const max = currentQ.rating?.max || currentQ.config?.max || 5;
          if (num >= 1 && num <= max) {
            event.preventDefault();
            setAnswerValue(currentQ.id, num);
          }
        } else if (isLinearOrNps) {
          const isNps = currentQ.type === 'nps' || currentQ.displayType === 'nps';
          const min = isNps ? 0 : (currentQ.config?.min || 1);
          const max = isNps ? 10 : (currentQ.config?.max || 5);
          if (num >= min && num <= max) {
            event.preventDefault();
            setAnswerValue(currentQ.id, num);
          }
        } else if ((isSingleChoice || isMultiChoice) && num >= 1 && num <= qOptions.length) {
          event.preventDefault();
          const optLabel = qOptions[num - 1].label;
          if (isMultiChoice) {
            const curr = Array.isArray(answers[currentQ.id]) ? answers[currentQ.id] : [];
            const next = curr.includes(optLabel)
              ? curr.filter((val: string) => val !== optLabel)
              : [...curr, optLabel];
            setAnswerValue(currentQ.id, next);
          } else {
            setAnswerValue(currentQ.id, optLabel);
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, currentQ, currentQuestionIndex, isSinglePage, isSubmitting, isSubmitted, survey, optionsByQuestionId]);

  // Dynamically inject Google Fonts for web fonts that need loading
  useEffect(() => {
    const webFonts: Record<string, string> = {
      'Open Sans': 'Open+Sans:wght@400;600;700;800',
      'Roboto': 'Roboto:wght@400;500;700',
    };
    const fontKey = survey?.theme?.fontFamily;
    if (fontKey && webFonts[fontKey]) {
      const id = `gf-${fontKey.replace(/\s+/g, '-')}`;
      if (!document.getElementById(id)) {
        const link = document.createElement('link');
        link.id = id;
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${webFonts[fontKey]}&display=swap`;
        document.head.appendChild(link);
      }
    }
  }, [survey?.theme?.fontFamily]);

  if (isLoading || settledSessionKey !== sessionKey) {
    return (
      <div
        role="status"
        aria-label="Loading survey"
        className="public-survey-loading public-survey-shell flex min-h-screen items-center justify-center"
      >
        <div className="h-10 w-10 animate-spin rounded-full border-3 border-[#dce3f2] border-t-[#4169b2]" />
      </div>
    );
  }

  if (error || !survey) {
    return (
      <div className="public-survey-shell flex min-h-screen flex-col items-center justify-center p-4">
        <div role="alert" className="public-survey-card public-survey-state-card p-8 text-center sm:p-12">
          <h1 className="mb-2 text-2xl font-extrabold text-[#14214a]">
            {error === "This survey is currently closed." ? "This survey isn't accepting responses." : 'Survey unavailable'}
          </h1>
          <p className="text-sm leading-relaxed text-[#5d6985]">
            {error === "This survey is currently closed." ? 'The survey owner has closed this survey for now.' : error}
          </p>
        </div>
      </div>
    );
  }

  const configuredTheme: SurveyTheme = survey.theme || {
    primaryColor: '#151925',
    backgroundColor: '#f5f2eb',
    fontFamily: 'Open Sans',
    layout: 'single_page',
    customCSS: '',
  };

  const primaryColor = configuredTheme.primaryColor || configuredTheme.lightPrimaryColor || '#151925';
  const backgroundColor = configuredTheme.backgroundColor || configuredTheme.lightBackgroundColor || '#f5f2eb';
  const FONT_STACKS: Record<string, string> = {
    'Open Sans': "'Open Sans', 'Helvetica Neue', Arial, sans-serif",
    'Aptos': "'Aptos', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
    'Roboto': "'Roboto', 'Helvetica Neue', Arial, sans-serif",
    'Arial': 'Arial, Helvetica, sans-serif',
    'Calibri': "'Calibri', 'Gill Sans MT', 'Gill Sans', Optima, 'Helvetica Neue', Arial, sans-serif",
    'Verdana': 'Verdana, Geneva, Tahoma, sans-serif',
    'Georgia': 'Georgia, Cambria, serif',
    'Times New Roman': "'Times New Roman', Times, 'Georgia', serif",
    'Plus Jakarta Sans': "'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif",
    'Inter': "'Inter', 'Helvetica Neue', Arial, sans-serif",
    'system-ui': 'system-ui, sans-serif',
  };
  const savedFont = configuredTheme.fontFamily || 'Open Sans';
  const fontFamily = FONT_STACKS[savedFont] ?? `'${savedFont}', system-ui, sans-serif`;
  const isLastQuestion = getNextQuestionIndex(currentQuestionIndex) === 'end';
  const answeredCount = visibleQuestions.filter((q) => hasAnswerValue(answers[q.id])).length;
  const progress = isSinglePage
    ? (visibleQuestions.length > 0 ? (answeredCount / visibleQuestions.length) * 100 : 100)
    : ((currentQuestionIndex + 1) / survey.questions.length) * 100;
  const progressLabel = isSinglePage
    ? `${answeredCount} of ${visibleQuestions.length} answered`
    : `Question ${currentQuestionIndex + 1} of ${survey.questions.length}`;

  const roundness = configuredTheme.roundness || 'rounded';
  const radiusCard = roundness === 'sharp' ? '4px' : roundness === 'pill' ? '28px' : '16px';
  const radiusElement = roundness === 'sharp' ? '4px' : roundness === 'pill' ? '9999px' : '14px';

  const rawAlign = configuredTheme.descriptionAlignment;
  const isShortDesc = (survey.description || '').trim().length < 120;
  let descAlign: 'left' | 'right' | 'justify' = 'left';
  let descAlignLast: 'left' | 'right' | 'auto' = 'auto';

  if (rawAlign === 'right') {
    descAlign = 'right';
    descAlignLast = 'right';
  } else if (rawAlign === 'justified') {
    descAlign = 'justify';
    descAlignLast = 'left';
  } else if (rawAlign === 'left') {
    descAlign = 'left';
    descAlignLast = 'left';
  } else {
    descAlign = isShortDesc ? 'left' : 'justify';
    descAlignLast = isShortDesc ? 'left' : 'left';
  }

  const themeStyle: React.CSSProperties = {
    fontFamily,
    backgroundColor,
    ['--survey-primary' as any]: primaryColor,
    ['--survey-bg' as any]: backgroundColor,
    ['--description-align' as any]: descAlign,
    ['--description-align-last' as any]: descAlignLast,
    ['--survey-radius-card' as any]: radiusCard,
    ['--survey-radius-element' as any]: radiusElement,
    ['--survey-radius' as any]: radiusCard,
  };

  const renderQuestionInputs = (question: Survey['questions'][number]) => {
    const isSingleChoice = ['single_choice', 'multiple_choice', 'yes_no'].includes(question.type);
    const isMultiChoice = ['multi_choice', 'checkboxes'].includes(question.type);
    const isShortText = ['short_text', 'short_answer', 'number', 'date'].includes(question.type);
    const isLongText = ['long_text', 'long_answer'].includes(question.type);
    const isLinearOrNps = ['linear_scale', 'nps'].includes(question.type);
    const isDropdown = question.type === 'dropdown';
    const isRating = question.type === 'rating';

    const rawOptions = optionsByQuestionId[question.id] || [];
    const questionHeadingId = `survey-question-${question.id}`;
    const ariaDescribedBy = [
      question.description ? `survey-question-description-${question.id}` : null,
      invalidQuestionId === question.id ? `survey-validation-${question.id}` : null,
    ].filter((id): id is string => id !== null).join(' ') || undefined;
    const ariaInvalid = invalidQuestionId === question.id || undefined;
    const ariaRequired = question.required || undefined;
    const placeholderText =
      question.placeholder ||
      question.config?.placeholder ||
      (isLongText ? 'Share your detailed response...' : 'Type your response here...');

    const textValue = String(answers[question.id] || '');
    const nearMaxLength = Boolean(question.maxLength && textValue.length >= question.maxLength * 0.9);

    return (
      <div className="public-survey-answer mt-6">
        {isShortText && (
          <div>
            <input
              type={question.type === 'number' ? 'number' : question.type === 'date' ? 'date' : 'text'}
              value={answers[question.id] || ''}
              onChange={(e) => setAnswerValue(question.id, e.target.value)}
              placeholder={placeholderText}
              maxLength={question.maxLength}
              aria-labelledby={questionHeadingId}
              aria-describedby={ariaDescribedBy}
              aria-required={ariaRequired}
              aria-invalid={ariaInvalid}
              className="public-survey-input h-14 w-full px-5 text-base sm:text-lg text-slate-900 shadow-xs focus:outline-none"
              style={{ borderRadius: radiusElement }}
            />
            {question.maxLength && (
              <div className={`mt-1.5 text-right text-xs font-semibold tabular-nums ${nearMaxLength ? 'text-amber-600' : 'text-slate-400'}`}>
                {textValue.length} / {question.maxLength}
              </div>
            )}
          </div>
        )}

        {isLongText && (
          <div>
            <textarea
              value={answers[question.id] || ''}
              onChange={(e) => {
                setAnswerValue(question.id, e.target.value);
                e.currentTarget.style.height = 'auto';
                e.currentTarget.style.height = `${Math.max(144, e.currentTarget.scrollHeight)}px`;
              }}
              placeholder={placeholderText}
              maxLength={question.maxLength}
              rows={4}
              aria-labelledby={questionHeadingId}
              aria-describedby={ariaDescribedBy}
              aria-required={ariaRequired}
              aria-invalid={ariaInvalid}
              className="public-survey-input min-h-36 w-full resize-y p-5 text-base text-slate-900 shadow-xs focus:outline-none"
              style={{ borderRadius: radiusElement }}
            />
            {question.maxLength && (
              <div className={`mt-1.5 text-right text-xs font-semibold tabular-nums ${nearMaxLength ? 'text-amber-600' : 'text-slate-400'}`}>
                {textValue.length} / {question.maxLength}
              </div>
            )}
          </div>
        )}

        {(isSingleChoice || isMultiChoice) && (
          <div className="space-y-3">
            {rawOptions.map((opt, i) => {
              const optLabel = opt.label;
              const optId = opt.id;
              const isSelected = isMultiChoice
                ? (answers[question.id] || []).includes(optLabel)
                : answers[question.id] === optLabel;
              const keyHint = !isSinglePage && i < 26 ? String.fromCharCode(65 + i) : null;

              return (
                <label
                  key={optId}
                  className={`public-survey-option group flex cursor-pointer items-center justify-between p-4 sm:p-5 transition-all active:scale-[0.99] ${
                    isSelected ? 'is-selected' : 'border-slate-200/80 bg-white/70 hover:bg-white'
                  }`}
                  style={{ borderRadius: radiusElement }}
                >
                  <div className="flex min-w-0 items-center pr-4">
                    <div
                      className={`mr-4 flex h-8 w-8 shrink-0 items-center justify-center transition-all ${
                        isMultiChoice ? 'rounded-xl' : 'rounded-full'
                      } ${
                        isSelected
                          ? 'text-white shadow-xs'
                          : 'border border-slate-300 bg-white'
                      }`}
                      style={isSelected ? { backgroundColor: 'var(--survey-primary)' } : undefined}
                    >
                      {isSelected && <Check className="h-4 w-4" strokeWidth={3} />}
                    </div>
                    <span className={`min-w-0 [overflow-wrap:anywhere] text-base leading-snug ${isSelected ? 'font-bold text-slate-900' : 'font-medium text-slate-800'}`}>
                      {optLabel}
                    </span>
                  </div>
                  {keyHint && (
                    <kbd
                      aria-hidden="true"
                      className={`hidden sm:inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-bold transition-colors ${
                        isSelected
                          ? 'border-transparent text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-400 group-hover:border-slate-300 group-hover:text-slate-600'
                      }`}
                      style={isSelected ? { backgroundColor: 'var(--survey-primary)' } : undefined}
                    >
                      {keyHint}
                    </kbd>
                  )}
                  <input
                    type={isMultiChoice ? 'checkbox' : 'radio'}
                    name={question.id}
                    value={optLabel}
                    className="sr-only"
                    aria-label={`${question.title}: ${optLabel}`}
                    aria-describedby={ariaDescribedBy}
                    aria-required={ariaRequired}
                    aria-invalid={ariaInvalid}
                    checked={isSelected}
                    onChange={(e) => {
                      if (isMultiChoice) {
                        const curr = answers[question.id] || [];
                        if (e.target.checked) setAnswerValue(question.id, [...curr, optLabel]);
                        else setAnswerValue(question.id, curr.filter((val: string) => val !== optLabel));
                      } else {
                        setAnswerValue(question.id, optLabel);
                      }
                    }}
                  />
                </label>
              );
            })}

            {question.allowOther && (
              <div className="pt-1">
                <label
                  className={`public-survey-option group flex cursor-pointer flex-col gap-2 p-4 sm:p-5 transition-all ${
                    (isMultiChoice ? (answers[question.id] || []).some((v: string) => v.startsWith('Other: ')) : String(answers[question.id] || '').startsWith('Other: '))
                      ? 'is-selected'
                      : 'border-slate-200/80 bg-white/70 hover:bg-white'
                  }`}
                  style={{ borderRadius: radiusElement }}
                >
                  <div className="flex min-w-0 items-center">
                    <div
                      className={`mr-4 flex h-8 w-8 shrink-0 items-center justify-center transition-all ${
                        isMultiChoice ? 'rounded-xl' : 'rounded-full'
                      } ${
                        (isMultiChoice ? (answers[question.id] || []).some((v: string) => v.startsWith('Other: ')) : String(answers[question.id] || '').startsWith('Other: '))
                          ? 'text-white shadow-xs'
                          : 'border border-slate-300 bg-white'
                      }`}
                      style={(isMultiChoice ? (answers[question.id] || []).some((v: string) => v.startsWith('Other: ')) : String(answers[question.id] || '').startsWith('Other: ')) ? { backgroundColor: 'var(--survey-primary)' } : undefined}
                    >
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </div>
                    <span className="text-base font-semibold text-slate-800">Other</span>
                  </div>
                  <input
                    type="text"
                    placeholder="Please specify..."
                    value={
                      isMultiChoice
                        ? ((answers[question.id] || []).find((v: string) => v.startsWith('Other: ')) || '').replace('Other: ', '')
                        : (String(answers[question.id] || '').startsWith('Other: ') ? String(answers[question.id]).replace('Other: ', '') : '')
                    }
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`${question.title}: Other, please specify`}
                    aria-describedby={ariaDescribedBy}
                    aria-required={question.required || undefined}
                    aria-invalid={ariaInvalid}
                    onChange={(e) => {
                      setAnswerValue(
                        question.id,
                        updateOtherChoiceAnswer(answers[question.id], isMultiChoice, e.target.value)
                      );
                    }}
                    className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    style={{ borderRadius: radiusElement }}
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {isDropdown && (
          <select
            value={answers[question.id] || ''}
            onChange={(e) => setAnswerValue(question.id, e.target.value)}
            aria-labelledby={questionHeadingId}
            aria-describedby={ariaDescribedBy}
            aria-required={ariaRequired}
            aria-invalid={ariaInvalid}
            className="public-survey-input h-14 w-full px-5 text-base text-slate-900 shadow-xs focus:outline-none"
            style={{ borderRadius: radiusElement }}
          >
            <option value="" disabled>Select an option from list</option>
            {rawOptions.map((opt) => (
              <option key={opt.id} value={opt.label}>{opt.label}</option>
            ))}
          </select>
        )}

        {isLinearOrNps && (
          <div className="py-2">
            <div className="mb-4 flex justify-between px-2 text-[13px] font-semibold text-slate-500">
              <span>{question.nps?.minLabel || question.config?.minLabel || 'Not likely'}</span>
              <span>{question.nps?.maxLabel || question.config?.maxLabel || 'Extremely likely'}</span>
            </div>
            <div
              role="group"
              aria-label={question.required ? `${question.title} (required)` : question.title}
              aria-invalid={ariaInvalid}
              className="flex flex-wrap items-center justify-between gap-2"
            >
              {Array.from(
                { length: question.type === 'nps' || question.displayType === 'nps' ? 11 : ((question.config?.max || 5) - (question.config?.min || 1) + 1) },
                (_, i) => (question.type === 'nps' || question.displayType === 'nps' ? i : i + (question.config?.min || 1))
              ).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAnswerValue(question.id, val)}
                  aria-label={`${question.title}: ${val}`}
                  aria-pressed={answers[question.id] === val}
                  aria-describedby={ariaDescribedBy}
                  className={`public-survey-scale h-11 w-11 sm:h-12 sm:w-12 text-base sm:text-lg font-extrabold transition-all active:scale-95 ${
                    answers[question.id] === val
                      ? 'is-selected'
                      : 'text-slate-800'
                  }`}
                  style={{ borderRadius: radiusElement }}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>
        )}

        {isRating && (
          <div className="py-2">
            {(() => {
              const max = question.rating?.max || question.config?.max || 5;
              const style = question.rating?.style || 'star';
              const activeVal = hoveredRating[question.id] ?? answers[question.id] ?? 0;

              return (
                <>
                  <div
                    role="group"
                    aria-label={question.required ? `${question.title} (required)` : question.title}
                    aria-invalid={ariaInvalid}
                    className="flex flex-wrap items-center gap-3"
                    onMouseLeave={() => setHoveredRating((prev) => ({ ...prev, [question.id]: null }))}
                  >
                    {Array.from({ length: max }, (_, i) => i + 1).map((val) => {
                      const isLit = activeVal >= val;
                      const isExact = answers[question.id] === val;

                      if (style === 'number') {
                        return (
                          <button
                            key={val}
                            type="button"
                            onMouseEnter={() => setHoveredRating((prev) => ({ ...prev, [question.id]: val }))}
                            onClick={() => setAnswerValue(question.id, val)}
                            aria-label={`${question.title}: rate ${val} of ${max}`}
                            aria-pressed={isExact}
                            aria-describedby={ariaDescribedBy}
                            className={`h-12 w-12 border text-lg font-extrabold transition-all active:scale-95 ${
                              isExact
                                ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                            style={{
                              borderRadius: radiusElement,
                              ...(isExact ? { backgroundColor: 'var(--survey-primary)', borderColor: 'var(--survey-primary)' } : {}),
                            }}
                          >
                            {val}
                          </button>
                        );
                      }

                      if (style === 'emoji') {
                        const emojis = ['😠', '🙁', '😐', '😊', '😍', '🤩', '🥳', '🙌', '🔥', '💯'];
                        const emojiChar = emojis[Math.min(val - 1, emojis.length - 1)];
                        return (
                          <button
                            key={val}
                            type="button"
                            onMouseEnter={() => setHoveredRating((prev) => ({ ...prev, [question.id]: val }))}
                            onClick={() => setAnswerValue(question.id, val)}
                            aria-label={`${question.title}: rate ${val} out of ${max}`}
                            aria-pressed={isExact}
                            aria-describedby={ariaDescribedBy}
                            className={`rounded-2xl p-2 text-3xl sm:text-4xl transition-all hover:scale-125 active:scale-95 ${
                              isExact ? 'scale-125 bg-blue-50' : 'opacity-65 hover:opacity-100'
                            }`}
                          >
                            {emojiChar}
                          </button>
                        );
                      }

                      return (
                        <button
                          key={val}
                          type="button"
                          onMouseEnter={() => setHoveredRating((prev) => ({ ...prev, [question.id]: val }))}
                          onFocus={() => setHoveredRating((prev) => ({ ...prev, [question.id]: val }))}
                          onBlur={() => setHoveredRating((prev) => ({ ...prev, [question.id]: null }))}
                          onClick={() => setAnswerValue(question.id, val)}
                          className="group rounded-2xl p-2 transition-transform hover:scale-110 active:scale-95 focus:outline-none"
                          aria-label={`${question.title}: ${val} of ${max} stars`}
                          aria-pressed={isExact}
                          aria-describedby={ariaDescribedBy}
                        >
                          <svg
                            className="h-10 w-10 sm:h-12 sm:w-12 transition-colors duration-150"
                            fill={isLit ? 'var(--survey-primary)' : '#f1f5f9'}
                            stroke={isLit ? 'var(--survey-primary)' : '#cbd5e1'}
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.562.562 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.563.563 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                            />
                          </svg>
                        </button>
                      );
                    })}
                    {activeVal > 0 && (
                      <span className="ml-1 text-xs font-bold tabular-nums text-slate-500">
                        {activeVal} / {max}
                      </span>
                    )}
                  </div>
                  {(question.rating?.minLabel || question.rating?.maxLabel || question.config?.minLabel || question.config?.maxLabel) && (
                    <div className="mt-2 flex justify-between px-2 text-xs font-semibold text-slate-500">
                      <span>{question.rating?.minLabel || question.config?.minLabel || ''}</span>
                      <span>{question.rating?.maxLabel || question.config?.maxLabel || ''}</span>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}
      </div>
    );
  };

  if (isSubmitted) {
    return (
      <div className="public-survey-shell flex min-h-screen items-center justify-center p-4 sm:p-6" style={themeStyle}>
        {configuredTheme.customCSS && <style>{configuredTheme.customCSS}</style>}
        <div role="status" aria-live="polite" className="public-survey-card public-survey-state-card p-8 text-center sm:p-12">
          <div className="public-survey-badge mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold">
            <span>✓</span> Response completed
          </div>
          <h1
            ref={completionHeadingRef}
            tabIndex={-1}
            className="rounded-sm text-3xl font-extrabold tracking-tight text-[#14214a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--survey-primary)] focus-visible:ring-offset-4"
          >
            Thanks for your response
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#5d6985]">
            {survey.settings?.thankYouMessage || 'Your response has been securely saved.'}
          </p>
          {isPreview && (
            <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs font-semibold text-amber-800">
              Preview Mode: Response was simulated and not saved to database.
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="public-survey-shell flex min-h-screen flex-col overflow-y-auto" style={themeStyle}>
      {configuredTheme.customCSS && <style>{configuredTheme.customCSS}</style>}

      <div className="flex flex-1 flex-col items-center justify-start p-4 pt-10 pb-12 sm:p-6 sm:pt-12 sm:pb-16 lg:p-8 lg:pt-14 lg:pb-16">
        <div className={`w-full max-w-[620px] ${isSinglePage ? '' : 'my-auto'}`}>
          {/* Brand Row */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img className="survey-wordmark" src="/Lunar.png" alt="Lunar" />
            </div>
            <span className="public-survey-secure-badge"><span aria-hidden="true">✓</span> Secure response</span>
          </div>

          {draftRestored && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#dce3f2] bg-white/85 px-3.5 py-2 text-xs font-semibold text-[#465477] shadow-xs">
              <span>Saved progress restored</span>
              <button
                type="button"
                onClick={clearDraft}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-bold text-[#3b62c4] transition-colors hover:bg-[#eef2ff]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Clear answers
              </button>
            </div>
          )}

          {/* Title and Description Block */}
          <div className="mb-6">
            <h1 className="mb-4 text-[28px] sm:text-[32px] md:text-[40px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#14214a] [text-wrap:balance]">
              {survey.title}
            </h1>
            {survey.description && (
              <p
                lang="en"
                className="survey-description"
                style={{
                  textAlign: descAlign,
                  textAlignLast: descAlignLast,
                }}
              >
                {survey.description}
              </p>
            )}
          </div>

          {/* Progress Tracker */}
          {survey.settings?.showProgressBar !== false && (
            <div className="mb-8 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dce3f2] bg-white px-3 py-1 text-[13px] font-semibold text-[#3b62c4] shadow-xs">
                  {progressLabel}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={progressLabel}
                aria-valuetext={progressLabel}
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 w-full overflow-hidden rounded-full bg-[#e3e8f6]"
              >
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progress}%`, backgroundColor: 'var(--survey-primary, #3b62c4)' }}
                />
              </div>
            </div>
          )}

          {isSinglePage ? (
            <div className="public-survey-card overflow-hidden" style={{ borderRadius: radiusCard }}>
              <div className="space-y-12 p-6 sm:p-10 lg:p-12">
                {visibleQuestions.map((question, index) => {
                  const isMissingHighlight = invalidQuestionId === question.id;
                  return (
                    <section
                      key={question.id}
                      role="group"
                      aria-labelledby={`survey-question-${question.id}`}
                      aria-invalid={invalidQuestionId === question.id || undefined}
                      ref={(el) => {
                        questionSectionRefs.current[question.id] = el;
                      }}
                      className={`${index > 0 ? 'border-t border-slate-200/70 pt-10' : ''} ${
                        isMissingHighlight ? 'rounded-2xl bg-rose-50/40 p-4 -mx-4 ring-2 ring-rose-400/70 transition-all' : ''
                      }`}
                    >
                      <div className="mb-4">
                        <span className="mb-2 block text-[13px] font-semibold" style={{ color: 'var(--survey-primary)' }}>
                          Question {index + 1}
                        </span>
                        <h2 id={`survey-question-${question.id}`} className="text-xl font-extrabold leading-snug text-[#172342] sm:text-2xl">
                          {question.title}
                          {question.required && <span aria-hidden="true" className="ml-1" style={{ color: 'var(--survey-primary)' }}>*</span>}
                        </h2>
                        {question.description && (
                          <p id={`survey-question-description-${question.id}`} className="mt-1.5 text-xs leading-relaxed text-slate-500">{question.description}</p>
                        )}
                      </div>
                      {renderQuestionInputs(question)}
                    </section>
                  );
                })}
              </div>
              <div className="flex items-center justify-end border-t border-[#e4e9f3] bg-[#f8faff] px-6 py-5 sm:px-10">
                <div className="flex flex-wrap items-center justify-end gap-4">
                  {validationError && (
                    <p
                      id={invalidQuestionId ? `survey-validation-${invalidQuestionId}` : undefined}
                      role="alert"
                      className="text-xs font-bold text-[#d9534f]"
                    >
                      {validationError}
                    </p>
                  )}
                  {submissionError && <p role="alert" className="text-xs font-bold text-[#d9534f]">{submissionError}</p>}
                  <button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="public-survey-btn-primary px-8 py-3.5 text-sm active:scale-[0.98]"
                    style={{ borderRadius: radiusElement }}
                  >
                    Submit response
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="public-survey-card public-survey-step-card overflow-hidden" style={{ borderRadius: radiusCard }}>
              <div className="p-6 sm:p-10 lg:p-12">
                <div className="mb-4">
                  <div className="public-survey-badge mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold">
                    Step {currentQuestionIndex + 1}
                  </div>
                  <h2
                    id={currentQ ? `survey-question-${currentQ.id}` : undefined}
                    ref={currentStepHeadingRef}
                    tabIndex={-1}
                    className="rounded-sm text-2xl sm:text-3xl font-extrabold leading-snug text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--survey-primary)] focus-visible:ring-offset-4"
                  >
                    {currentQ?.title}
                    {currentQ?.required && <span aria-hidden="true" className="ml-1" style={{ color: 'var(--survey-primary)' }}>*</span>}
                  </h2>
                  {currentQ?.description && (
                    <p id={`survey-question-description-${currentQ.id}`} className="mt-2 text-sm leading-relaxed text-slate-500">{currentQ.description}</p>
                  )}
                </div>

                {currentQ && renderQuestionInputs(currentQ)}
                {validationError && (
                  <p
                    id={currentQ ? `survey-validation-${currentQ.id}` : undefined}
                    role="alert"
                    className="mt-4 text-xs font-bold text-[#d9534f]"
                  >
                    {validationError}
                  </p>
                )}
                {submissionError && (
                  <p role="alert" className="mt-4 text-xs font-bold text-[#d9534f]">
                    {submissionError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 bg-slate-50/60 px-6 py-5 sm:px-10">
                <Button
                  variant="secondary"
                  onClick={handlePrevious}
                  disabled={history.length === 0 || isSubmitting}
                  className="px-5 text-slate-700"
                  style={{ borderRadius: radiusElement }}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>

                <div className="flex items-center gap-3">
                  {hasCurrentAnswer && isAnswerValid && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                      Press <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700 shadow-2xs">Enter ↵</kbd>
                    </span>
                  )}
                  <button
                    onClick={handleNext}
                    disabled={isSubmitting}
                    className="public-survey-btn-primary px-8 py-3.5 text-sm active:scale-[0.98]"
                    style={{ borderRadius: radiusElement }}
                  >
                    {isLastQuestion ? 'Submit response' : 'Next'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
