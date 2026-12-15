import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Menu } from 'lucide-react';
import { Button } from '../ui/Button';
import { Survey } from '../../types';
import { useToast } from '../ui/useToast';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface SurveyHeaderProps {
  survey: Survey;
  isDirty?: boolean;
  saveState?: SaveState;
  savedAt?: Date | null;
  isPublishing?: boolean;
  isUnpublishing?: boolean;
  onTitleChange?: (title: string) => void;
  onSaveDraft?: () => void;
  onPublish?: () => void;
  onUnpublish?: () => void;
  onMenuOpen?: () => void;
  isMobileNavOpen?: boolean;
}

export const SurveyHeader: React.FC<SurveyHeaderProps> = ({
  survey,
  isDirty = false,
  saveState = 'idle',
  savedAt,
  isPublishing,
  isUnpublishing,
  onTitleChange,
  onSaveDraft,
  onPublish,
  onUnpublish,
  onMenuOpen,
  isMobileNavOpen = false,
}) => {
  const { addToast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(survey.title);

  useEffect(() => setTitle(survey.title), [survey.title]);

  const commitTitle = () => {
    const nextTitle = title.trim();
    if (nextTitle && nextTitle !== survey.title) onTitleChange?.(nextTitle);
    setTitle(nextTitle || survey.title);
    setIsEditing(false);
  };

  const liveUrl = survey.publicSlug ? `${window.location.origin}/s/${survey.publicSlug}` : '';
  const saveLabel = saveState === 'saving' ? 'Saving…' : 'Save draft';
  const autosaveLabel = saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Couldn’t save. Retry' : isDirty ? 'Unsaved changes' : savedAt ? 'Saved just now' : 'All changes saved';

  return (
    <header className="survey-header">
      <div className="survey-header-left">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open survey navigation"
          aria-expanded={isMobileNavOpen}
          aria-controls="survey-navigation"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e4e9f3] bg-white text-[#172342] shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4169b2] md:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="survey-header-title">
          <div className="survey-header-eyebrow">Survey workspace</div>
          {isEditing ? <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} onBlur={commitTitle} onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) commitTitle();
            if (event.key === 'Escape') { setTitle(survey.title); setIsEditing(false); }
          }} aria-label="Survey title" /> : <button type="button" onClick={() => onTitleChange && setIsEditing(true)} className="survey-header-name" title={onTitleChange ? 'Edit survey title' : survey.title}>{survey.title}</button>}
        </div>
        <span className={`survey-status-pill ${survey.status}`}><span />{survey.status === 'published' ? 'Published' : survey.status === 'closed' ? 'Closed' : 'Draft'}</span>
      </div>
      <div className="survey-header-actions">
        <div className="survey-header-meta-actions">
          <button type="button" className={`survey-autosave ${saveState === 'error' ? 'is-error' : ''}`} onClick={saveState === 'error' ? onSaveDraft : undefined}>{saveState === 'saved' || !isDirty ? <Check className="h-3.5 w-3.5" /> : null}{autosaveLabel}</button>
          {survey.status === 'published' && liveUrl && <><a className="survey-live-link" aria-label="Open live survey in a new tab" href={liveUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" /><span>Open live link</span></a><button type="button" className="survey-copy-link" aria-label="Copy live link" title="Copy live link" onClick={async () => { try { await navigator.clipboard.writeText(liveUrl); addToast('Link copied', 'success'); } catch { addToast('Unable to copy link', 'error'); } }}><Copy className="h-4 w-4" /></button></>}
        </div>
        <div className={`survey-header-primary-actions${onSaveDraft ? '' : ' is-single'}`}>
          {onSaveDraft && <Button variant="outline" disabled={!isDirty || saveState === 'saving'} onClick={onSaveDraft}>{saveLabel}</Button>}
          {survey.status === 'published' ? <Button variant="outline" onClick={onUnpublish} isLoading={isUnpublishing}>Unpublish</Button> : <Button onClick={onPublish} isLoading={isPublishing}>{isPublishing ? 'Publishing…' : 'Publish'}</Button>}
        </div>
      </div>
    </header>
  );
};
