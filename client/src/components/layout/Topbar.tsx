import React from 'react';
import { Button } from '../ui/Button';
import { Menu, Share, ExternalLink, EyeOff, Plus } from 'lucide-react';
import { Survey } from '../../types';

interface TopbarProps {
  survey?: Survey | null;
  onPublish?: () => void;
  isPublishing?: boolean;
  onUnpublish?: () => void;
  isUnpublishing?: boolean;
  onMenuOpen?: () => void;
  isMobileNavOpen?: boolean;
  onCreateSurvey?: () => void;
  isCreatingSurvey?: boolean;
}

export const Topbar: React.FC<TopbarProps> = ({ survey, onPublish, isPublishing, onUnpublish, isUnpublishing, onMenuOpen, isMobileNavOpen = false, onCreateSurvey, isCreatingSurvey }) => {
  return (
    <header className="app-topbar relative z-10 flex h-auto min-h-20 shrink-0 items-center justify-between border-b px-4 py-3 sm:px-6 lg:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-3">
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
        {survey ? (
          <>
            <div className="flex min-w-0 flex-col items-start gap-1">
            <div className="text-xs font-semibold text-[#5d6985]">Survey workspace</div>
            <h1 className="survey-title-clamp min-w-0 truncate text-base font-extrabold leading-tight text-[#172342] sm:text-lg">{survey.title}</h1>
            </div>
            <div className="topbar-survey-meta flex min-w-0 shrink-0 items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold tracking-[0.04em] border ${
                survey.status === 'published' ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80' :
                survey.status === 'closed' ? 'bg-rose-50 text-rose-700 border-rose-200/80' :
                'bg-amber-50 text-amber-800 border-amber-200/80'
              }`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {survey.status}
              </span>
              {survey.publicSlug && (
                survey.status === 'published' ? (
                  <a 
                    href={`/s/${survey.publicSlug}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    aria-label="Open live survey in a new tab"
                    className="topbar-live-link flex items-center text-[11px] font-semibold text-[#4169b2] transition-colors hover:text-[#293b65] hover:underline"
                  >
                    <ExternalLink className="w-3 h-3 mr-1" />
                    <span className="topbar-live-link-label">View live survey</span>
                  </a>
                ) : (
                  <span
                    className="topbar-live-link flex items-center text-[11px] font-medium text-slate-400 cursor-help"
                    aria-label="Live link is available after publishing"
                    title="Publish the survey to activate this public link"
                  >
                    <ExternalLink className="w-3 h-3 mr-1 opacity-40" />
                    <span className="topbar-live-link-label">Live link (publish to activate)</span>
                  </span>
                )
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-[#14214a]">Dashboard</h1>
          </div>
        )}
      </div>

      <div className="topbar-actions ml-3 flex shrink-0 items-center gap-2 sm:gap-3">
        {!survey && onCreateSurvey && (
          <Button size="sm" aria-label="Create survey" onClick={onCreateSurvey} isLoading={isCreatingSurvey} className="topbar-create-survey">
            <Plus className="h-4 w-4" />
            <span className="topbar-create-survey-label">Create survey</span>
          </Button>
        )}
        {survey && survey.status === 'draft' && onPublish && (
          <Button size="sm" aria-label="Publish survey" title="Publish survey" onClick={onPublish} isLoading={isPublishing} className="topbar-action shadow-md shadow-[#ffb928]/20">
            <Share className="w-4 h-4 mr-2" />
            <span className="topbar-action-label">Publish</span>
          </Button>
        )}
        {survey && survey.status === 'published' && onUnpublish && (
          <Button size="sm" variant="outline" aria-label="Unpublish survey" title="Unpublish survey" onClick={onUnpublish} isLoading={isUnpublishing} className="topbar-action rounded-full">
            <EyeOff className="w-4 h-4 mr-2" />
            <span className="topbar-action-label">Unpublish</span>
          </Button>
        )}
      </div>
    </header>
  );
};
