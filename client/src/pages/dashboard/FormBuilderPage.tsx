import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  CheckSquare,
  CircleDot,
  Copy,
  GripVertical,
  ListFilter,
  MoreHorizontal,
  Plus,
  Radio,
  Star,
  Trash2,
  Type,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Spinner } from '../../components/ui/Spinner';
import { Switch } from '../../components/ui/Switch';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Dropdown, DropdownItem } from '../../components/ui/Dropdown';
import { Survey, Question, QuestionType, OptionItem } from '../../types';
import { useToast } from '../../components/ui/useToast';
import { nanoid } from 'nanoid';
import api from '../../lib/api';
import { normalizeQuestion, createDefaultQuestion } from '../../components/builder/builderUtils';
import { QuestionEditor } from '../../components/builder/QuestionEditor';
import { QuestionPreview } from '../../components/builder/QuestionPreview';

const questionTypes: { type: QuestionType; label: string; icon: React.ElementType; displayType?: string }[] = [
  { type: 'single_choice', label: 'Multiple choice', icon: CircleDot },
  { type: 'multi_choice', label: 'Checkboxes', icon: CheckSquare },
  { type: 'short_text', label: 'Short answer', icon: Type },
  { type: 'long_text', label: 'Long answer', icon: AlignLeft },
  { type: 'rating', label: 'Rating scale', icon: Star },
  { type: 'dropdown', label: 'Dropdown', icon: ListFilter },
  { type: 'single_choice', label: 'Yes/No', icon: Radio, displayType: 'yes_no' },
  { type: 'linear_scale', label: 'Net promoter score', icon: Star, displayType: 'nps' },
];

const getQuestionType = (type: QuestionType, displayType?: string) => {
  if (displayType === 'yes_no') return questionTypes.find((item) => item.displayType === 'yes_no');
  if (displayType === 'nps') return questionTypes.find((item) => item.displayType === 'nps');
  return questionTypes.find((item) => item.type === type) || questionTypes[0];
};

export const FormBuilderPage: React.FC = () => {
  const { surveyId } = useParams<{ surveyId: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [reorderAnnouncement, setReorderAnnouncement] = useState('');
  const [pendingTypeChange, setPendingTypeChange] = useState<{ id: string; newType: QuestionType } | null>(null);
  const [isUnpublishConfirmOpen, setIsUnpublishConfirmOpen] = useState(false);

  const recentlyDeletedRef = useRef<{ question: Question; index: number } | null>(null);
  const dragHandleRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const surveyRef = useRef<Survey | null>(null);
  const dirtyRevisionRef = useRef(0);
  const isDirtyRef = useRef(false);
  const isMountedRef = useRef(false);
  const saveOperationRef = useRef<Promise<boolean> | null>(null);
  const saveDraftRef = useRef<() => Promise<boolean>>(async () => false);

  useEffect(() => {
    api
      .get(`/surveys/${surveyId}`)
      .then((res) => {
        const rawSurvey = res.data.survey;
        const normalizedQuestions = (rawSurvey.questions || []).map((q: any, i: number) =>
          normalizeQuestion(q, i)
        );
        const nextSurvey = { ...rawSurvey, questions: normalizedQuestions };
        surveyRef.current = nextSurvey;
        setSurvey(nextSurvey);
      })
      .catch(() => {
        addToast('Failed to load survey', 'error');
        navigate('/dashboard');
      })
      .finally(() => setIsLoading(false));
  }, [addToast, navigate, surveyId]);

  const selectedQuestion = survey?.questions[selectedIndex];

  const markDirty = () => {
    dirtyRevisionRef.current += 1;
    isDirtyRef.current = true;
    setIsDirty(true);
    setSaveState('idle');
  };

  const updateSurveyData = (update: (current: Survey) => Survey) => {
    const current = surveyRef.current;
    if (!current) return;
    const next = update(current);
    surveyRef.current = next;
    setSurvey(next);
    markDirty();
  };

  const updateQuestion = (id: string, patch: Partial<Question>) => {
    updateSurveyData((current) => {
      const questions = current.questions.map((q) => {
        if (q.id !== id) return q;
        const updated = { ...q, ...patch };
        if (patch.placeholder !== undefined || patch.rating !== undefined || patch.nps !== undefined) {
          updated.config = {
            ...updated.config,
            placeholder: updated.placeholder ?? updated.config?.placeholder,
            min: updated.nps ? 0 : updated.rating ? 1 : updated.config?.min,
            max: updated.rating?.max ?? (updated.nps ? 10 : updated.config?.max),
            minLabel: updated.nps?.minLabel ?? updated.rating?.minLabel ?? updated.config?.minLabel,
            maxLabel: updated.nps?.maxLabel ?? updated.rating?.maxLabel ?? updated.config?.maxLabel,
          };
        }
        return updated;
      });
      return { ...current, questions };
    });
  };

  const updateSurvey = (changes: Partial<Survey>) => {
    updateSurveyData((current) => ({ ...current, ...changes }));
  };

  const addQuestion = (type: QuestionType, displayType?: string) => {
    if (!survey) return;
    const newQ = createDefaultQuestion(type, displayType, survey.questions.length);
    updateSurvey({ questions: [...survey.questions, newQ] });
    setSelectedIndex(survey.questions.length);
  };

  const removeQuestion = (index: number) => {
    if (!survey) return;
    const questionToRemove = survey.questions[index];
    recentlyDeletedRef.current = { question: questionToRemove, index };

    const questions = survey.questions.filter((_, itemIndex) => itemIndex !== index);
    updateSurvey({ questions });
    setSelectedIndex(Math.max(0, Math.min(index, questions.length - 1)));

    addToast(`Deleted "${questionToRemove.title || 'Question'}"`, 'info', {
      label: 'Undo',
      onClick: () => {
        if (recentlyDeletedRef.current) {
          const { question, index: restoreIdx } = recentlyDeletedRef.current;
          updateSurveyData((curr) => {
            const restored = [...curr.questions];
            restored.splice(restoreIdx, 0, question);
            return { ...curr, questions: restored };
          });
          setSelectedIndex(restoreIdx);
          addToast('Question restored', 'success');
        }
      },
    });
  };

  const duplicateQuestion = (index: number) => {
    if (!survey) return;
    const src = survey.questions[index];
    const newOptions: OptionItem[] = (src.options || []).map((opt) => ({
      id: nanoid(8),
      label: typeof opt === 'string' ? opt : opt.label,
    }));

    const copy: Question = {
      ...src,
      id: nanoid(8),
      title: `${src.title || 'Untitled question'} (Copy)`,
      options: newOptions,
      order: index + 1,
    };

    const questions = [...survey.questions];
    questions.splice(index + 1, 0, copy);
    updateSurvey({
      questions: questions.map((q, i) => ({ ...q, order: i })),
    });
    setSelectedIndex(index + 1);
    addToast('Question duplicated', 'success');
  };

  const moveQuestion = (from: number, to: number, focusHandle = false) => {
    if (!survey || from === to || to < 0 || to >= survey.questions.length) return;
    const questions = [...survey.questions];
    const [item] = questions.splice(from, 1);
    questions.splice(to, 0, item);
    updateSurvey({
      questions: questions.map((q, index) => ({ ...q, order: index })),
    });
    setSelectedIndex(to);
    setReorderAnnouncement(`Moved question to position ${to + 1} of ${questions.length}`);
    window.setTimeout(() => setReorderAnnouncement(''), 2000);
    if (focusHandle) {
      window.requestAnimationFrame(() => dragHandleRefs.current[to]?.focus());
    }
  };

  const applyQuestionTypeChange = (id: string, newType: QuestionType) => {
    if (!survey) return;
    const currentQ = survey.questions.find((q) => q.id === id);
    if (!currentQ) return;

    const isNewChoice = ['single_choice', 'multi_choice', 'dropdown', 'multiple_choice', 'checkboxes'].includes(newType);

    const patch: Partial<Question> = {
      type: newType,
      displayType: undefined,
    };

    if (!isNewChoice) {
      patch.options = [];
    } else if (currentQ.options.length === 0) {
      patch.options = [
        { id: nanoid(8), label: 'Option 1' },
        { id: nanoid(8), label: 'Option 2' },
      ];
    }

    if (newType === 'rating') {
      patch.rating = {
        max: 5,
        style: 'star',
        minLabel: 'Not satisfied',
        maxLabel: 'Very satisfied',
      };
    } else if (newType === 'linear_scale' || newType === 'nps') {
      patch.nps = {
        minLabel: 'Not likely',
        maxLabel: 'Extremely likely',
      };
    } else if (newType === 'short_text' || newType === 'short_answer') {
      patch.placeholder = 'Type your answer';
    } else if (newType === 'long_text' || newType === 'long_answer') {
      patch.placeholder = 'Type your answer here...';
    }

    updateQuestion(id, patch);
  };

  const changeQuestionType = (id: string, newType: QuestionType) => {
    if (!survey) return;
    const currentQ = survey.questions.find((q) => q.id === id);
    if (!currentQ) return;

    const isCurrentChoice = ['single_choice', 'multi_choice', 'dropdown', 'multiple_choice', 'checkboxes'].includes(
      currentQ.type
    );
    const isNewChoice = ['single_choice', 'multi_choice', 'dropdown', 'multiple_choice', 'checkboxes'].includes(newType);

    if (isCurrentChoice && !isNewChoice && currentQ.options && currentQ.options.length > 0) {
      setPendingTypeChange({ id, newType });
      return;
    }

    applyQuestionTypeChange(id, newType);
  };

  const saveDraft = useCallback((): Promise<boolean> => {
    if (saveOperationRef.current) return saveOperationRef.current;

    const operation = (async () => {
      while (isDirtyRef.current) {
        const snapshot = surveyRef.current;
        if (!snapshot) return false;
        const revision = dirtyRevisionRef.current;

        if (isMountedRef.current) setSaveState('saving');
        try {
          await api.put(`/surveys/${snapshot._id}`, {
            title: snapshot.title,
            description: snapshot.description,
            questions: snapshot.questions,
            logic: snapshot.logic,
            theme: snapshot.theme,
            settings: snapshot.settings,
          });
        } catch (error: any) {
          if (isMountedRef.current) {
            setSaveState('error');
            addToast(error.response?.data?.error || 'Failed to save draft', 'error');
          } else {
            console.error('Failed to save draft while leaving the builder', error);
          }
          return false;
        }

        if (revision === dirtyRevisionRef.current) {
          isDirtyRef.current = false;
          if (isMountedRef.current) {
            setIsDirty(false);
            setSaveState('saved');
            setSavedAt(new Date());
          }
        }
      }

      return true;
    })();

    saveOperationRef.current = operation;
    void operation.then(
      () => {
        if (saveOperationRef.current === operation) saveOperationRef.current = null;
      },
      (error) => {
        if (saveOperationRef.current === operation) saveOperationRef.current = null;
        console.error('Unexpected draft save failure', error);
      }
    );
    return operation;
  }, [addToast]);

  useEffect(() => {
    saveDraftRef.current = saveDraft;
  }, [saveDraft]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (isDirtyRef.current) void saveDraftRef.current();
    };
  }, []);

  useEffect(() => {
    if (!isDirty || !survey || isLoading) return;
    const timer = window.setTimeout(() => {
      void saveDraft();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isDirty, survey, isLoading, saveDraft]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void saveDraft();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  });

  const publish = async () => {
    if (!survey) return;

    const problems: { msg: string; qIndex?: number }[] = [];

    if (!survey.title.trim()) {
      problems.push({ msg: 'Survey title cannot be empty.' });
    }

    if (survey.questions.length === 0) {
      problems.push({ msg: 'Add at least one question.' });
    }

    survey.questions.forEach((q, idx) => {
      if (!q.title.trim()) {
        problems.push({ msg: `Question ${idx + 1} must have a title.`, qIndex: idx });
      }

      const isChoice = ['single_choice', 'multi_choice', 'dropdown', 'multiple_choice', 'checkboxes'].includes(q.type);
      if (isChoice && (!q.displayType || q.displayType !== 'yes_no')) {
        const opts = q.options || [];
        if (opts.length < 2) {
          problems.push({ msg: `Question ${idx + 1} must have at least 2 options.`, qIndex: idx });
        }
        const hasEmpty = opts.some((o) => (typeof o === 'string' ? o : o.label).trim() === '');
        if (hasEmpty) {
          problems.push({ msg: `Question ${idx + 1} has an empty option label.`, qIndex: idx });
        }
        const labels = opts.map((o) => (typeof o === 'string' ? o : o.label).trim().toLowerCase());
        const hasDuplicates = new Set(labels).size !== labels.length;
        if (hasDuplicates) {
          problems.push({ msg: `Question ${idx + 1} contains duplicate option labels.`, qIndex: idx });
        }
      }
    });

    if (problems.length > 0) {
      addToast(problems[0].msg, 'error');
      if (typeof problems[0].qIndex === 'number') {
        setSelectedIndex(problems[0].qIndex);
        const el = document.getElementById(`question-card-${survey.questions[problems[0].qIndex].id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setIsPublishing(true);
    try {
      if (isDirtyRef.current && !(await saveDraft())) return;
      const currentSurvey = surveyRef.current;
      if (!currentSurvey) return;
      const res = await api.post(`/surveys/${currentSurvey._id}/publish`);
      const latestSurvey = surveyRef.current || currentSurvey;
      const publishedSurvey = {
        ...latestSurvey,
        status: res.data.survey.status,
        publicSlug: res.data.survey.publicSlug,
        updatedAt: res.data.survey.updatedAt,
      };
      surveyRef.current = publishedSurvey;
      setSurvey(publishedSurvey);
      addToast('Survey published successfully!', 'success');
    } catch (error: any) {
      addToast(error.response?.data?.error || 'Failed to publish survey', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  const confirmUnpublish = async () => {
    if (!survey) return;
    setIsUnpublishing(true);
    try {
      const res = await api.post(`/surveys/${survey._id}/unpublish`);
      const latestSurvey = surveyRef.current || survey;
      const unpublishedSurvey = {
        ...latestSurvey,
        status: res.data.survey.status,
        updatedAt: res.data.survey.updatedAt,
      };
      surveyRef.current = unpublishedSurvey;
      setSurvey(unpublishedSurvey);
      addToast('Survey unpublished', 'success');
    } catch (error: any) {
      addToast(error.response?.data?.error || 'Failed to unpublish survey', 'error');
    } finally {
      setIsUnpublishing(false);
      setIsUnpublishConfirmOpen(false);
    }
  };

  if (isLoading || !survey) {
    return (
      <AppShell>
        <div className="flex h-full items-center justify-center py-20">
          <Spinner size="lg" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      survey={survey}
      onPublish={publish}
      isPublishing={isPublishing}
      onUnpublish={() => setIsUnpublishConfirmOpen(true)}
      isUnpublishing={isUnpublishing}
      isDirty={isDirty}
      saveState={saveState}
      savedAt={savedAt}
      onTitleChange={(title) => updateSurvey({ title })}
      onSaveDraft={saveDraft}
    >
      <div className="builder-page">
        <div aria-live="polite" className="sr-only">
          {reorderAnnouncement}
        </div>
        <div className="builder-columns">
          {/* Add Question Palette (Left sidebar) */}
          <aside className="builder-add-panel">
            <h2>Add question</h2>
            <p>Choose a question type to add it to your survey.</p>
            <div className="builder-type-list">
              {questionTypes.map(({ type, label, icon: Icon, displayType }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => addQuestion(type, displayType)}
                  className="transition-transform active:scale-[0.98]"
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </aside>

          {/* Canvas (Center) */}
          <section className="builder-canvas" aria-label="Survey questions">
            <div className="builder-survey-intro">
              <textarea
                aria-label="Survey description"
                value={survey.description}
                onChange={(event) => updateSurvey({ description: event.target.value })}
                placeholder="Add a short description for respondents"
              />
            </div>

            {survey.questions.map((question, index) => {
              const isSelected = index === selectedIndex;
              const isDragged = draggedIndex === index;
              const isDropBefore = draggedIndex !== null && dragOverIndex === index && draggedIndex > index;
              const isDropAfter = draggedIndex !== null && dragOverIndex === index && draggedIndex < index;
              const meta = getQuestionType(question.type, question.displayType);
              const Icon = meta?.icon || Type;

              return (
                <article
                  key={question.id}
                  id={`question-card-${question.id}`}
                  draggable
                  onDragStart={() => setDraggedIndex(index)}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (dragOverIndex !== index) setDragOverIndex(index);
                  }}
                  onDragEnd={() => {
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDrop={() => {
                    if (draggedIndex !== null) moveQuestion(draggedIndex, index);
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  onClick={() => setSelectedIndex(index)}
                  className={`builder-question-card group relative transition-all ${
                    isSelected ? 'is-selected ring-2 ring-blue-500' : ''
                  } ${isDragged ? 'opacity-50 scale-[0.99]' : ''} ${
                    isDropBefore ? 'border-t-4 border-t-[#3b62c4]' : isDropAfter ? 'border-b-4 border-b-[#3b62c4]' : ''
                  }`}
                >
                  <div className="builder-question-top">
                    <button
                      ref={(el) => {
                        dragHandleRefs.current[index] = el;
                      }}
                      type="button"
                      className="builder-drag-handle select-none touch-none rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b62c4]"
                      aria-label={`Reorder question ${index + 1}. Press Alt + Up or Down arrow to move`}
                      title="Drag or press Alt + Up/Down to reorder"
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.altKey && e.key === 'ArrowUp') {
                          e.preventDefault();
                          moveQuestion(index, index - 1, true);
                        } else if (e.altKey && e.key === 'ArrowDown') {
                          e.preventDefault();
                          moveQuestion(index, index + 1, true);
                        }
                      }}
                    >
                      <GripVertical className="h-5 w-5" />
                    </button>
                    <span className="builder-number">{index + 1}</span>

                    <div className="min-w-[100px] flex-1" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center">
                        <input
                          value={question.title}
                          onChange={(event) => updateQuestion(question.id, { title: event.target.value })}
                          placeholder="Type your question title here..."
                          aria-label={`Question ${index + 1} title`}
                          className="w-full border-0 bg-transparent text-[16px] font-extrabold text-[#14214a] outline-none placeholder:text-slate-400 focus:ring-0"
                        />
                        {question.required && (
                          <span className="ml-1 select-none text-sm font-extrabold text-red-500" title="Required question">
                            *
                          </span>
                        )}
                      </div>
                      {isSelected && (
                        <input
                          value={question.description || ''}
                          onChange={(event) => updateQuestion(question.id, { description: event.target.value })}
                          placeholder="Add a description or instructions (optional)"
                          aria-label={`Question ${index + 1} description`}
                          className="mt-1 w-full border-0 bg-transparent text-xs text-slate-500 outline-none placeholder:text-slate-400 focus:ring-0"
                        />
                      )}
                    </div>

                    <div className="builder-card-quick-actions flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => duplicateQuestion(index)}
                        aria-label={`Duplicate question ${index + 1}`}
                        title="Duplicate question"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#eef2fa] hover:text-[#3b62c4] active:scale-95"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeQuestion(index)}
                        aria-label={`Delete question ${index + 1}`}
                        title="Delete question"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 active:scale-95"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="builder-type-pill shrink-0">
                      <Icon className="h-3.5 w-3.5" />
                      {meta?.label || 'Question'}
                    </span>

                    <Dropdown
                      trigger={
                        <button
                          type="button"
                          aria-label={`Actions for question ${index + 1}`}
                          className="builder-more"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <MoreHorizontal className="h-5 w-5" />
                        </button>
                      }
                    >
                      <DropdownItem onClick={() => duplicateQuestion(index)}>
                        <Copy className="mr-2 inline h-4 w-4" />
                        Duplicate
                      </DropdownItem>
                      {index > 0 && (
                        <DropdownItem onClick={() => moveQuestion(index, index - 1)}>
                          <ArrowUp className="mr-2 inline h-4 w-4" />
                          Move up
                        </DropdownItem>
                      )}
                      {index < survey.questions.length - 1 && (
                        <DropdownItem onClick={() => moveQuestion(index, index + 1)}>
                          <ArrowDown className="mr-2 inline h-4 w-4" />
                          Move down
                        </DropdownItem>
                      )}
                      <DropdownItem destructive onClick={() => removeQuestion(index)}>
                        <Trash2 className="mr-2 inline h-4 w-4" />
                        Delete
                      </DropdownItem>
                    </Dropdown>
                  </div>

                  {isSelected ? (
                    <QuestionEditor
                      question={question}
                      onUpdate={(patch) => updateQuestion(question.id, patch)}
                    />
                  ) : (
                    <QuestionPreview question={question} />
                  )}
                </article>
              );
            })}

            <button
              type="button"
              className="builder-dropzone transition-transform active:scale-[0.99]"
              onClick={() => addQuestion('single_choice')}
            >
              <Plus className="h-5 w-5" />
              Add question
            </button>
          </section>

          {/* Settings Panel (Right sidebar) */}
          <aside className="builder-settings-panel">
            <h2>Question settings</h2>
            {selectedQuestion ? (
              <>
                <label className="builder-setting-label">
                  Question type
                  <select
                    value={selectedQuestion.displayType || selectedQuestion.type}
                    onChange={(event) => changeQuestionType(selectedQuestion.id, event.target.value as QuestionType)}
                  >
                    {questionTypes.map((item) => (
                      <option key={item.label} value={item.displayType || item.type}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>

                <Switch
                  label="Required"
                  description="Respondents must answer"
                  checked={selectedQuestion.required}
                  onCheckedChange={(required) => updateQuestion(selectedQuestion.id, { required })}
                />

                {['single_choice', 'multi_choice', 'dropdown', 'multiple_choice', 'checkboxes'].includes(
                  selectedQuestion.type
                ) &&
                  selectedQuestion.displayType !== 'yes_no' && (
                    <>
                      <Switch
                        label="Shuffle options"
                        description="Show options in a different order"
                        checked={Boolean(selectedQuestion.shuffle || selectedQuestion.config?.shuffle)}
                        onCheckedChange={(shuffle) =>
                          updateQuestion(selectedQuestion.id, {
                            shuffle,
                            config: { ...selectedQuestion.config, shuffle },
                          })
                        }
                      />
                      <Switch
                        label='Allow "Other"'
                        description="Let respondents type an unlisted answer"
                        checked={Boolean(selectedQuestion.allowOther)}
                        onCheckedChange={(allowOther) => updateQuestion(selectedQuestion.id, { allowOther })}
                      />
                    </>
                  )}

                <button
                  type="button"
                  className="builder-delete-button transition-transform active:scale-[0.98]"
                  onClick={() => removeQuestion(selectedIndex)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete question
                </button>
              </>
            ) : (
              <p className="text-sm text-[#6b7699]">Select a question to edit its settings.</p>
            )}
          </aside>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!pendingTypeChange}
        onClose={() => setPendingTypeChange(null)}
        onConfirm={() => {
          if (pendingTypeChange) applyQuestionTypeChange(pendingTypeChange.id, pendingTypeChange.newType);
          setPendingTypeChange(null);
        }}
        title="Change question type?"
        description="Switching to this question type will remove your existing answer options."
        confirmText="Switch type"
        isDestructive
      />

      <ConfirmDialog
        isOpen={isUnpublishConfirmOpen}
        onClose={() => setIsUnpublishConfirmOpen(false)}
        onConfirm={confirmUnpublish}
        title="Unpublish survey?"
        description="Respondents with the survey link will no longer be able to submit responses until you publish again."
        confirmText="Unpublish"
        isDestructive
        isLoading={isUnpublishing}
      />
    </AppShell>
  );
};
