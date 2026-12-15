import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/useToast';
import api from '../../lib/api';
import {
  getContrastRatio,
  getContrastingTextColor,
  getSelectedPaletteId,
  getSurveyFontStack,
  SURVEY_FONT_OPTIONS,
} from '../../lib/surveyTheme';
import { Survey } from '../../types';

type ThemeDraft = {
  primaryColor: string;
  backgroundColor: string;
  fontFamily: string;
  layout: 'single_page' | 'one_at_a_time';
  roundness: 'sharp' | 'rounded' | 'pill';
  descriptionAlignment?: 'left' | 'right' | 'justified';
};

const palettes = [
  { id: 'lunar-navy', name: 'Lunar Navy', description: 'Deep navy, warm cream, and a restrained gold accent.', swatches: ['#151925', '#D6BC8A', '#F5F2EB'], values: { primaryColor: '#151925', backgroundColor: '#F5F2EB' } },
  { id: 'orchid-violet', name: 'Orchid Violet', description: 'A thoughtful violet for creative teams.', swatches: ['#542B9A', '#8B5CF6', '#F7F2FF'], values: { primaryColor: '#7C3AED', backgroundColor: '#FAF5FF' } },
  { id: 'oceanic-ice', name: 'Oceanic Ice', description: 'Fresh, open, and easy to read.', swatches: ['#075985', '#0284C7', '#EFF9FF'], values: { primaryColor: '#0284C7', backgroundColor: '#F0F9FF' } },
  { id: 'emerald-mint', name: 'Emerald Mint', description: 'Warm clarity with a positive signal.', swatches: ['#116149', '#1F9D6A', '#EFFBF5'], values: { primaryColor: '#1F9D6A', backgroundColor: '#F0FDF4' } },
  { id: 'custom', name: 'Custom', description: 'Make the colors your own.', swatches: ['#FFFFFF', '#3B62C4', '#F4F6FD'], values: { primaryColor: '#3B62C4', backgroundColor: '#F4F6FD' } },
] as const;

const getQuestionPreviewOptions = (question?: Survey['questions'][number]) => {
  if (!question) return ['Very satisfied', 'Satisfied'];
  if (question.displayType === 'yes_no' || question.type === 'yes_no') {
    return [question.yesNo?.yesLabel || 'Yes', question.yesNo?.noLabel || 'No'];
  }
  const options = (question.options || [])
    .map((option) => (typeof option === 'string' ? option : option.label))
    .filter(Boolean);
  return options.length > 0 ? options.slice(0, 3) : ['Very satisfied', 'Satisfied'];
};

export const ThemePage: React.FC = () => {
  const { surveyId } = useParams<{ surveyId: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [selectedPalette, setSelectedPalette] = useState('lunar-navy');
  const [previewQuestionIdx, setPreviewQuestionIdx] = useState(0);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, string>>({ sample: 'Very satisfied' });
  const [isPreviewComplete, setIsPreviewComplete] = useState(false);
  const [theme, setTheme] = useState<ThemeDraft>({
    primaryColor: '#151925',
    backgroundColor: '#F5F2EB',
    fontFamily: 'Open Sans',
    layout: 'single_page',
    roundness: 'rounded',
    descriptionAlignment: 'left',
  });

  useEffect(() => {
    const fetchSurvey = async () => {
      try {
        const res = await api.get(`/surveys/${surveyId}`);
        const current = res.data.survey as Survey;
        setSurvey(current);
        if (current.theme) {
          setTheme((previous) => ({
            ...previous,
            primaryColor: current.theme.primaryColor || '#151925',
            backgroundColor: current.theme.backgroundColor || '#F5F2EB',
            fontFamily: current.theme.fontFamily || 'Open Sans',
            layout: current.theme.layout || 'single_page',
            roundness: current.theme.roundness || 'rounded',
            descriptionAlignment: current.theme.descriptionAlignment || 'left',
          }));
          setSelectedPalette(getSelectedPaletteId({
            primaryColor: current.theme.primaryColor || '#151925',
            backgroundColor: current.theme.backgroundColor || '#F5F2EB',
          }, palettes));
        }
      } catch {
        addToast('Failed to load theme settings', 'error');
        navigate('/dashboard');
      } finally {
        setIsLoading(false);
      }
    };
    fetchSurvey();
  }, [addToast, navigate, surveyId]);

  const contrastRatio = useMemo(() => getContrastRatio(theme.primaryColor), [theme.primaryColor]);
  const contrastWarning = contrastRatio < 4.5;

  const updateTheme = (changes: Partial<ThemeDraft>) => {
    setIsPreviewComplete(false);
    setTheme((current) => ({ ...current, ...changes }));
    if (changes.primaryColor !== undefined || changes.backgroundColor !== undefined) {
      setSelectedPalette(getSelectedPaletteId({ ...theme, ...changes }, palettes));
    }
  };

  const applyPalette = (palette: typeof palettes[number]) => {
    setSelectedPalette(palette.id);
    setIsPreviewComplete(false);
    setTheme((current) => ({ ...current, ...palette.values }));
  };

  const resetTheme = () => {
    setSelectedPalette('lunar-navy');
    setIsPreviewComplete(false);
    setTheme({
      primaryColor: '#151925',
      backgroundColor: '#F5F2EB',
      fontFamily: 'Open Sans',
      layout: 'single_page',
      roundness: 'rounded',
      descriptionAlignment: 'left',
    });
  };

  const handleSave = async () => {
    if (!survey) return;
    setIsSaving(true);
    try {
      const res = await api.put(`/surveys/${survey._id}`, {
        theme: {
          ...theme,
          lightPrimaryColor: theme.primaryColor,
          lightBackgroundColor: theme.backgroundColor,
          roundness: theme.roundness || 'rounded',
          descriptionAlignment: theme.descriptionAlignment || 'left',
        },
      });
      setSurvey(res.data.survey);
      addToast('Theme saved successfully', 'success');
    } catch {
      addToast('Failed to save theme', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const totalQuestions = Math.max(survey?.questions.length || 0, 1);
  const clampedIdx = Math.min(previewQuestionIdx, totalQuestions - 1);
  const previewQuestion = survey?.questions[clampedIdx];
  const previewOptions = useMemo(() => getQuestionPreviewOptions(previewQuestion), [previewQuestion]);

  if (isLoading || !survey) {
    return (
      <AppShell>
        <div className="flex h-full items-center justify-center py-20">
          <Spinner size="lg" />
        </div>
      </AppShell>
    );
  }

  const previewRadius = theme.roundness === 'sharp' ? '4px' : theme.roundness === 'pill' ? '28px' : '16px';
  const previewElementRadius = theme.roundness === 'sharp' ? '4px' : theme.roundness === 'pill' ? '9999px' : '12px';
  const previewAlign = theme.descriptionAlignment === 'right' ? 'right' : (theme.descriptionAlignment === 'justified' ? 'justify' : 'left');
  const previewAlignLast = previewAlign === 'right' ? 'right' : (previewAlign === 'justify' ? 'left' : 'auto');

  const previewStyle = {
    fontFamily: getSurveyFontStack(theme.fontFamily),
    backgroundColor: theme.backgroundColor,
    ['--theme-accent' as string]: theme.primaryColor,
    ['--theme-accent-foreground' as string]: getContrastingTextColor(theme.primaryColor),
    ['--theme-radius' as string]: previewElementRadius,
    ['--description-align' as string]: previewAlign,
  } as React.CSSProperties;

  const previewAnsweredCount = survey.questions.filter((question) => previewAnswers[question.id]).length;
  const previewProgressPct = theme.layout === 'single_page'
    ? Math.round((previewAnsweredCount / totalQuestions) * 100)
    : Math.round(((clampedIdx + 1) / totalQuestions) * 100);

  const displayedQuestions = theme.layout === 'single_page'
    ? (survey.questions.length > 0 ? survey.questions : [undefined])
    : [previewQuestion];

  const resetPreview = () => {
    setIsPreviewComplete(false);
    setPreviewQuestionIdx(0);
    setPreviewAnswers({});
  };
  const handlePreviewNext = () => {
    if (theme.layout === 'single_page' || clampedIdx + 1 >= totalQuestions) {
      setIsPreviewComplete(true);
      return;
    }
    setPreviewQuestionIdx((index) => Math.min(totalQuestions - 1, index + 1));
  };

  return (
    <AppShell survey={survey}>
      <div className="theme-page">
        <header className="theme-page-header">
          <div>
            <h1>Theme</h1>
            <p>Choose colors for your survey. The preview updates instantly.</p>
          </div>
          <div className="theme-header-actions">
            <Button variant="outline" onClick={resetTheme}>Reset to default</Button>
            <Button onClick={handleSave} isLoading={isSaving}>Save theme</Button>
          </div>
        </header>

        <div className="theme-workspace">
          <section className="theme-controls">
            <div className="theme-section">
              <h2>Color palette</h2>
              <div className="theme-palette-grid">
                {palettes.map((palette) => (
                  <button
                    type="button"
                    key={palette.id}
                    onClick={() => applyPalette(palette)}
                    className={`theme-palette-card ${selectedPalette === palette.id ? 'is-selected' : ''}`}
                  >
                    <span className="theme-swatch-row">
                      {palette.swatches.map((swatch) => (
                        <span key={swatch} style={{ backgroundColor: swatch }} />
                      ))}
                    </span>
                    <strong>{palette.name}</strong>
                    <small>{palette.description}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="theme-section">
              <h2>Custom colors</h2>
              <div className="theme-color-fields">
                <label>
                  Accent <input type="color" value={theme.primaryColor} onChange={(event) => updateTheme({ primaryColor: event.target.value })} />
                </label>
                <label>
                  Background <input type="color" value={theme.backgroundColor} onChange={(event) => updateTheme({ backgroundColor: event.target.value })} />
                </label>
              </div>
              {contrastWarning && (
                <p className="theme-contrast-warning" role="status">
                  This accent may not meet the 4.5:1 contrast recommendation on white. Try a darker color.
                </p>
              )}
            </div>

            <div className="theme-section">
              <h2>Font</h2>
              <div className="theme-choice-row">
                {SURVEY_FONT_OPTIONS.map((font) => (
                  <button
                    type="button"
                    key={font}
                    onClick={() => updateTheme({ fontFamily: font })}
                    className={theme.fontFamily === font ? 'is-active' : ''}
                  >
                    {font}
                  </button>
                ))}
              </div>
            </div>

            <div className="theme-section">
              <h2>Corner roundness</h2>
              <div className="theme-choice-row">
                {[['sharp', 'Sharp'], ['rounded', 'Rounded'], ['pill', 'Pill']].map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => updateTheme({ roundness: value as ThemeDraft['roundness'] })}
                    className={theme.roundness === value ? 'is-active' : ''}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="theme-section">
              <h2>Description alignment</h2>
              <div className="theme-choice-row">
                <button
                  type="button"
                  onClick={() => updateTheme({ descriptionAlignment: 'left' })}
                  className={theme.descriptionAlignment === 'left' ? 'is-active' : ''}
                >
                  Left
                </button>
                <button
                  type="button"
                  onClick={() => updateTheme({ descriptionAlignment: 'right' })}
                  className={theme.descriptionAlignment === 'right' ? 'is-active' : ''}
                >
                  Right
                </button>
                <button
                  type="button"
                  onClick={() => updateTheme({ descriptionAlignment: 'justified' })}
                  className={theme.descriptionAlignment === 'justified' ? 'is-active' : ''}
                >
                  Justified
                </button>
              </div>
            </div>

            <div className="theme-section">
              <h2>Layout</h2>
              <div className="theme-choice-row">
                {[['single_page', 'Single page'], ['one_at_a_time', 'One question at a time']].map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => updateTheme({ layout: value as ThemeDraft['layout'] })}
                    className={theme.layout === value ? 'is-active' : ''}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <aside className="theme-preview-panel">
            <div className="theme-preview-toolbar">
              <div>
                <h2>Live preview</h2>
                <p>Interactive respondent view</p>
              </div>
              <div className="theme-device-toggle">
                <button
                  type="button"
                  className={previewMode === 'desktop' ? 'is-active' : ''}
                  onClick={() => setPreviewMode('desktop')}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  className={previewMode === 'mobile' ? 'is-active' : ''}
                  onClick={() => setPreviewMode('mobile')}
                >
                  Mobile
                </button>
              </div>
            </div>
            <div className={`theme-preview-canvas ${previewMode}`} style={previewStyle}>
              <div className="theme-preview-survey transition-all duration-200" style={{ borderRadius: previewRadius }}>
                <div className="theme-preview-brand">
                  <strong>Lunar</strong>
                  <span>✓ Secure response</span>
                </div>
                <div className="theme-preview-intro mb-2">
                  <h4 className="mb-1 text-left text-xs font-bold leading-tight text-[#14214a]">
                    {survey.title || 'Survey Title'}
                  </h4>
                  <p
                    className="text-[11px] leading-relaxed text-[#5a6585]"
                    style={{
                      textAlign: previewAlign,
                      textAlignLast: previewAlignLast,
                      textJustify: 'inter-word',
                      hyphens: 'auto',
                    }}
                  >
                    {survey.description || 'Thank you for taking the time to participate in our survey. Your feedback is valuable to us.'}
                  </p>
                </div>
                {isPreviewComplete ? (
                  <div className="rounded-xl border border-slate-200 p-4 text-center">
                    <h3>Thanks for your response</h3>
                    <button type="button" className="theme-preview-next" onClick={resetPreview}>
                      Start over
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="theme-preview-progress">
                      <span
                        className="transition-all duration-300"
                        style={{ width: `${previewProgressPct}%`, backgroundColor: theme.primaryColor }}
                      />
                    </div>
                    <small style={{ color: theme.primaryColor }}>
                      {theme.layout === 'single_page'
                        ? `${previewAnsweredCount} of ${survey.questions.length || 1} answered`
                        : `Question ${clampedIdx + 1} of ${totalQuestions}`}
                    </small>
                    <div className="theme-preview-questions">
                      {displayedQuestions.map((question, index) => {
                        const questionKey = question?.id || 'sample';
                        const questionOptions = question ? getQuestionPreviewOptions(question) : previewOptions;
                        const selection = previewAnswers[questionKey] ?? questionOptions[0];
                        return (
                          <section
                            key={questionKey}
                            className={theme.layout === 'single_page' && index > 0 ? 'theme-preview-question is-separated' : 'theme-preview-question'}
                          >
                            {theme.layout === 'single_page' && survey.questions.length > 1 && (
                              <small style={{ color: theme.primaryColor }}>Question {index + 1}</small>
                            )}
                            <h3>{question?.title || 'How did you hear about us?'}</h3>
                            {question?.description && (
                              <p className="theme-preview-question-description">{question.description}</p>
                            )}
                            <div className="space-y-2">
                              {questionOptions.map((optionLabel) => {
                                const isSelected = selection === optionLabel;
                                return (
                                  <button
                                    key={optionLabel}
                                    type="button"
                                    onClick={() =>
                                      setPreviewAnswers((previous) => ({
                                        ...previous,
                                        [questionKey]: optionLabel,
                                      }))
                                    }
                                    className={`theme-preview-option w-full cursor-pointer text-left transition-all active:scale-[0.98] ${
                                      isSelected ? 'is-selected' : 'bg-white hover:border-[#b8c8ed]'
                                    }`}
                                    style={{
                                      borderRadius: previewElementRadius,
                                      ...(isSelected
                                        ? { borderColor: theme.primaryColor, backgroundColor: `${theme.primaryColor}14` }
                                        : {}),
                                    }}
                                  >
                                    <span className="truncate pr-2" style={{ color: '#14214a' }}>{optionLabel}</span>
                                    <span style={isSelected ? { backgroundColor: theme.primaryColor, color: '#ffffff' } : undefined}>
                                      {isSelected ? '✓' : '○'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-2">
                      {theme.layout === 'one_at_a_time' && clampedIdx > 0 ? (
                        <button
                          type="button"
                          onClick={() => setPreviewQuestionIdx((index) => Math.max(0, index - 1))}
                          className="rounded-full border border-[#e3e8f6] bg-white px-3.5 py-2 text-[11px] font-bold text-[#465477] transition-all hover:bg-[#f4f6fd] active:scale-95"
                          style={{ borderRadius: previewElementRadius }}
                        >
                          Back
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={handlePreviewNext}
                        className="theme-preview-next cursor-pointer transition-transform active:scale-95"
                        style={{ margin: 0, borderRadius: previewElementRadius }}
                      >
                        {theme.layout === 'single_page' || clampedIdx + 1 >= totalQuestions
                          ? 'Submit response'
                          : 'Next'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
};
