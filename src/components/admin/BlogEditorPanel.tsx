import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bold,
  Calendar,
  Check,
  Code,
  Columns2,
  Eye,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  PenLine,
  Plus,
  Quote,
  Tag,
  Underline,
  Upload,
  User,
  X
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Article, BLOG_CATEGORIES } from '../../lib/blogData';
import { SimpleArticleBody } from '../blog/SimpleArticleBody';
import { uploadImage } from '../../lib/supabase';

export interface AuthorOption {
  name: string;
  role: string;
  avatar: string;
  bio?: string;
}

interface BlogEditorPanelProps {
  initialArticle?: Article | null;
  authors: AuthorOption[];
  onSave: (article: Article) => void;
  onClose: () => void;
}

function articleToBody(item: Article): string {
  if (item.body) return item.body;
  if (item.sections && item.sections.length > 0) {
    return item.sections
      .map((sec) => {
        const parts: string[] = [];
        if (sec.heading) parts.push(`## ${sec.heading}`);
        if (sec.paragraphs?.length) parts.push(sec.paragraphs.join('\n\n'));
        if (sec.bulletPoints?.length) {
          parts.push(sec.bulletPoints.map((b) => `- ${b}`).join('\n'));
        }
        return parts.join('\n\n');
      })
      .join('\n\n');
  }
  return item.content.join('\n\n');
}

function estimateReadingTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${minutes} min read`;
}

const COVER_PRESETS = [
  { label: 'Achieve Beyond', url: '/assets/projects/achieve-beyond.jpg' },
  { label: 'Manudam Viyamana', url: '/assets/projects/manudam-viyamana.jpg' },
  { label: 'Reid Shadows', url: '/assets/events/reid-shadows-2.jpg' },
  { label: 'Prof. Development', url: '/assets/avenues/professional_development.webp' },
  { label: 'Intl. Relations', url: '/assets/avenues/international_relations.webp' }
];

export function BlogEditorPanel({
  initialArticle,
  authors,
  onSave,
  onClose
}: BlogEditorPanelProps) {
  const isEditing = Boolean(initialArticle);
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inlineImageInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<'write' | 'split' | 'preview'>('split');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInlineImage, setUploadingInlineImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [manualReadTime, setManualReadTime] = useState(Boolean(initialArticle?.readingTime));

  const defaultAuthor = authors[0] || {
    name: 'Rtr. Editorial Lead',
    role: 'Director of Public Relations',
    avatar: '/assets/leadership/exco/editor1.webp',
    bio: 'Contributing writer for the Rotaract Club of UCSC.'
  };

  const [title, setTitle] = useState(initialArticle?.title || '');
  const [subtitle, setSubtitle] = useState(initialArticle?.subtitle || '');
  const [category, setCategory] = useState(initialArticle?.category || 'Leadership');
  const [tags, setTags] = useState<string[]>(
    initialArticle?.tags?.length ? initialArticle.tags : ['Leadership', 'Fellowship']
  );
  const [readingTime, setReadingTime] = useState(initialArticle?.readingTime || '5 min read');
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt || '');
  const [date, setDate] = useState(
    initialArticle?.date ||
      new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  );
  const [year, setYear] = useState(initialArticle?.year || String(new Date().getFullYear()));
  const [image, setImage] = useState(initialArticle?.image || '/assets/projects/achieve-beyond.jpg');
  const [imageCaption] = useState(initialArticle?.imageCaption || '');
  const [visibility, setVisibility] = useState<'public' | 'private'>(
    initialArticle?.visibility || 'public'
  );
  const [body, setBody] = useState(initialArticle ? articleToBody(initialArticle) : '');

  // Author selection state
  const matchedAuthorIndex = initialArticle
    ? authors.findIndex(
        (a) =>
          a.name.toLowerCase() === initialArticle.authorDetails.name.toLowerCase() ||
          a.name.toLowerCase().includes(initialArticle.author.toLowerCase())
      )
    : 0;

  const [selectedAuthorKey, setSelectedAuthorKey] = useState<string>(
    matchedAuthorIndex >= 0 ? String(matchedAuthorIndex) : 'custom'
  );
  const [authorName, setAuthorName] = useState(
    initialArticle?.authorDetails?.name || initialArticle?.author || defaultAuthor.name
  );
  const [authorRole, setAuthorRole] = useState(
    initialArticle?.authorDetails?.role || defaultAuthor.role
  );
  const [authorAvatar, setAuthorAvatar] = useState(
    initialArticle?.authorDetails?.avatar || defaultAuthor.avatar
  );
  const [authorBio, setAuthorBio] = useState(
    initialArticle?.authorDetails?.bio || defaultAuthor.bio || ''
  );

  const wordCount = useMemo(
    () => body.trim().split(/\s+/).filter(Boolean).length,
    [body]
  );

  const charCount = body.length;
  const computedReadingTime = estimateReadingTime(body);

  const handleBodyChange = (value: string) => {
    setBody(value);
    if (!manualReadTime) {
      setReadingTime(estimateReadingTime(value));
    }
  };

  const handleInlineImageUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    setUploadError(null);
    setUploadingInlineImage(true);
    try {
      const url = await uploadImage(file, 'media');
      const caption = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Article image';
      applyBodyFormat(`\n\n![${caption}](`, `)\n\n`, url);
    } catch (err: any) {
      setUploadError(err?.message || 'Inline image upload failed.');
    } finally {
      setUploadingInlineImage(false);
      if (inlineImageInputRef.current) inlineImageInputRef.current.value = '';
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === 'b') {
      e.preventDefault();
      applyBodyFormat('**', '**', 'bold text');
    } else if (key === 'i') {
      e.preventDefault();
      applyBodyFormat('*', '*', 'italic text');
    } else if (key === 'u') {
      e.preventDefault();
      applyBodyFormat('__', '__', 'underlined text');
    } else if (key === 'k') {
      e.preventDefault();
      applyBodyFormat('[', '](https://example.com)', 'link text');
    }
  };

  const handleSelectAuthor = (key: string) => {
    setSelectedAuthorKey(key);
    if (key === 'custom') return;
    const picked = authors[Number(key)];
    if (picked) {
      setAuthorName(picked.name);
      setAuthorRole(picked.role);
      setAuthorAvatar(picked.avatar);
      setAuthorBio(picked.bio || '');
    }
  };

  const applyBodyFormat = (prefix: string, suffix: string, placeholder: string) => {
    const textarea = bodyTextareaRef.current;
    if (!textarea) {
      setBody((prev) => `${prev}${prefix}${placeholder}${suffix}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = body.slice(start, end) || placeholder;
    const updated = body.slice(0, start) + prefix + selected + suffix + body.slice(end);

    setBody(updated);
    requestAnimationFrame(() => {
      textarea.focus();
      const cursorStart = start + prefix.length;
      textarea.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  };

  const handleCoverFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    setUploadError(null);
    setUploadingCover(true);
    try {
      const url = await uploadImage(file, 'media');
      setImage(url);
    } catch (err: any) {
      setUploadError(err?.message || 'Image upload failed. Please try again.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;

    const generatedId =
      initialArticle?.id ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') ||
      `story-${Date.now()}`;

    const plainExcerpt =
      excerpt.trim() ||
      body
        .replace(/^#+\s+/gm, '')
        .replace(/[*_`]/g, '')
        .trim()
        .slice(0, 165);

    const displayAuthor = authorName.replace(/^Rtr\.\s*/i, '').trim() || authorName;

    const savedArticle: Article = {
      id: generatedId,
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      category,
      tags: tags.length > 0 ? tags : [category],
      readingTime: readingTime.trim() || estimateReadingTime(body),
      excerpt: plainExcerpt,
      author: displayAuthor,
      authorDetails: {
        name: authorName.trim() || displayAuthor,
        role: authorRole.trim() || 'Rotaract Club of UCSC',
        avatar: authorAvatar || '/Logo-White-1.png',
        bio: authorBio.trim() || undefined
      },
      date: date.trim(),
      year: year.trim() || String(new Date().getFullYear()),
      image: image.trim() || '/assets/projects/achieve-beyond.jpg',
      imageCaption: imageCaption.trim() || undefined,
      popular: initialArticle?.popular ?? 1,
      likes: initialArticle?.likes ?? 0,
      saves: initialArticle?.saves ?? 0,
      visibility,
      body,
      content: body
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    };

    onSave(savedArticle);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="fixed inset-0 z-50 flex flex-col bg-[#080506] text-white selection:bg-[#C5A047] selection:text-black"
    >
      {/* ── TOP STUDIO BAR ─────────────────────────────────────────── */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0E0A10] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white/80 transition hover:border-[#C5A047] hover:text-[#C5A047]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Stories</span>
          </button>

          <div className="hidden h-5 w-px bg-white/10 sm:block" />

          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#C5A047]" />
              <span className="font-grotesk text-[11px] font-bold uppercase tracking-[0.18em] text-[#C5A047]">
                {isEditing ? 'Editing Story' : 'New Journal Story'}
              </span>
            </div>
            <p className="text-[11px] text-white/45">
              {wordCount} words · {charCount} chars · {computedReadingTime}
            </p>
          </div>
        </div>

        {/* Center View Mode Switcher */}
        <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('write')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
              viewMode === 'write'
                ? 'bg-[#C5A047] text-black'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>Write</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`hidden items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition lg:inline-flex ${
              viewMode === 'split'
                ? 'bg-[#C5A047] text-black'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>Split</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
              viewMode === 'preview'
                ? 'bg-[#C5A047] text-black'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Preview</span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {initialArticle && (
            <Link
              to={`/blog/${initialArticle.id}`}
              target="_blank"
              className="hidden items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-white/75 transition hover:border-[#C5A047] hover:text-[#C5A047] md:inline-flex"
            >
              <Eye className="h-3.5 w-3.5" /> View Live
            </Link>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl border border-[#C5A047] bg-[#C5A047] px-5 py-2 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#E4CC7F]"
          >
            <Check className="h-4 w-4" />
            {isEditing ? 'Update Story' : 'Publish Story'}
          </button>
        </div>
      </header>

      {/* ── STUDIO WORKSPACE (EDITOR + PREVIEW + SETTINGS) ─────────── */}
      <div className="flex flex-1 min-w-0 overflow-hidden">
        {/* Left/Center: Writing & Preview Area */}
        <div className="flex flex-1 min-w-0 overflow-hidden">
          {/* WRITE PANE */}
          {(viewMode === 'write' || viewMode === 'split') && (
            <div
              className={`flex min-w-0 flex-col overflow-y-auto overflow-x-hidden px-5 py-6 sm:px-10 ${
                viewMode === 'split' ? 'w-full lg:w-1/2 lg:border-r lg:border-white/10' : 'w-full'
              }`}
            >
              <div className="mx-auto flex w-full min-w-0 max-w-3xl flex-1 flex-col">
                {/* Title */}
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter your story headline..."
                  className="w-full bg-transparent font-cormorant text-3xl font-light uppercase tracking-[0.03em] text-white placeholder-white/25 outline-none sm:text-5xl"
                />

                {/* Subtitle */}
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Add an editorial subtitle or deck (optional)..."
                  className="mt-3 w-full border-b border-white/10 bg-transparent pb-4 text-sm text-white/75 placeholder-white/30 outline-none focus:border-[#C5A047] sm:text-base"
                />

                {/* Formatting Toolbar */}
                <div className="sticky top-0 z-10 mt-5 flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-[#120E15]/95 px-3 py-2 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('\n## ', '\n', 'Topic Heading')}
                    title="Topic Heading (## )"
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Heading2 className="h-4 w-4" /> Topic
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('\n### ', '\n', 'Subtopic')}
                    title="Subtopic Heading (### )"
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Heading3 className="h-4 w-4" /> Subtopic
                  </button>
                  <div className="mx-1 h-4 w-px bg-white/10" />
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('**', '**', 'bold text')}
                    title="Bold (**text**)"
                    className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Bold className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('*', '*', 'italic text')}
                    title="Italic (*text*)"
                    className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Italic className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('__', '__', 'underlined text')}
                    title="Underline (__text__)"
                    className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Underline className="h-4 w-4" />
                  </button>
                  <div className="mx-1 h-4 w-px bg-white/10" />
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('\n- ', '', 'List item')}
                    title="Bullet List (- item)"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <List className="h-4 w-4" /> List
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('\n1. ', '', 'First item')}
                    title="Numbered List (1. item)"
                    className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <ListOrdered className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('\n> ', '\n', 'Quote text')}
                    title="Blockquote (> text)"
                    className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Quote className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('\n\n---\n\n', '', '')}
                    title="Horizontal Divider (---)"
                    className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <div className="mx-1 h-4 w-px bg-white/10" />
                  <button
                    type="button"
                    onClick={() => inlineImageInputRef.current?.click()}
                    disabled={uploadingInlineImage}
                    title="Insert Inline Image"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-[#C5A047] disabled:opacity-50"
                  >
                    {uploadingInlineImage ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#C5A047]" />
                    ) : (
                      <ImageIcon className="h-4 w-4" />
                    )}
                    <span className="hidden sm:inline">Image</span>
                  </button>
                  <input
                    ref={inlineImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleInlineImageUpload(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('[', '](https://example.com)', 'link text')}
                    title="Insert Link (Ctrl+K)"
                    className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Link2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBodyFormat('`', '`', 'code')}
                    title="Inline Code"
                    className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-[#C5A047]"
                  >
                    <Code className="h-4 w-4" />
                  </button>
                </div>

                {/* Main Body Textarea */}
                <textarea
                  ref={bodyTextareaRef}
                  required
                  value={body}
                  onChange={(e) => handleBodyChange(e.target.value)}
                  onKeyDown={handleEditorKeyDown}
                  placeholder={
                    'Start writing your story here...\n\n## A New Chapter\n\nWrite paragraphs separated by a blank line. Shortcuts: Ctrl+B bold, Ctrl+I italic, Ctrl+U underline, Ctrl+K link.'
                  }
                  className="mt-5 min-h-[420px] w-full flex-1 resize-none whitespace-pre-wrap break-words [overflow-wrap:anywhere] bg-transparent text-base leading-8 text-white/90 placeholder-white/25 outline-none"
                />
                <p className="mt-3 text-[11px] text-white/40">
                  Tip: Enter starts a new line, blank line starts a new paragraph. Shortcuts:{' '}
                  <code className="text-[#C5A047]">Ctrl+B</code> bold,{' '}
                  <code className="text-[#C5A047]">Ctrl+I</code> italic,{' '}
                  <code className="text-[#C5A047]">Ctrl+U</code> underline,{' '}
                  <code className="text-[#C5A047]">Ctrl+K</code> link.
                </p>
              </div>
            </div>
          )}

          {/* LIVE PREVIEW PANE */}
          {(viewMode === 'preview' || viewMode === 'split') && (
            <div
              className={`min-w-0 overflow-y-auto overflow-x-hidden bg-[#ECECE8] text-ink ${
                viewMode === 'split' ? 'hidden w-1/2 lg:block' : 'w-full'
              }`}
            >
              {/* Live Hero Preview */}
              <div className="relative isolate overflow-hidden px-6 py-12 text-white">
                <img
                  src={image || '/assets/projects/achieve-beyond.jpg'}
                  alt={title || 'Cover preview'}
                  className="absolute inset-0 -z-20 h-full w-full object-cover"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-ink/30" />
                <div className="mx-auto min-w-0 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-white/75">
                    <span className="rounded-full border border-[#C5A047]/40 bg-[#C5A047]/15 px-2.5 py-0.5 text-[#C5A047]">
                      {category}
                    </span>
                    <span>•</span>
                    <span>{readingTime || computedReadingTime}</span>
                    <span>•</span>
                    <span>{date}</span>
                  </div>
                  <h2 className="mt-4 break-words [overflow-wrap:anywhere] font-cormorant text-3xl font-light uppercase leading-tight tracking-[0.04em] sm:text-4xl">
                    {title || 'Your Story Headline'}
                  </h2>
                  {subtitle && (
                    <p className="mt-3 break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-white/75">
                      {subtitle}
                    </p>
                  )}
                  <div className="mt-5 flex items-center gap-3">
                    <img
                      src={authorAvatar || '/Logo-White-1.png'}
                      alt={authorName}
                      className="h-9 w-9 shrink-0 rounded-full border border-[#C5A047] object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/Logo-White-1.png';
                      }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{authorName}</p>
                      <p className="truncate text-[11px] text-white/60">{authorRole}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Body Preview */}
              <div className="mx-auto min-w-0 max-w-2xl px-6 py-10">
                {excerpt && (
                  <p className="mb-6 break-words [overflow-wrap:anywhere] text-lg font-medium leading-relaxed text-ink/90">
                    {excerpt}
                  </p>
                )}
                {body.trim() ? (
                  <SimpleArticleBody content={body} />
                ) : (
                  <p className="text-sm italic text-ink/45">
                    Your live formatted article preview will appear here as you write...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT SETTINGS SIDEBAR ───────────────────────────────── */}
        <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-white/10 bg-[#0E0A10] p-6 xl:block 2xl:w-96">
          <div className="space-y-6">
            <div>
              <p className="font-grotesk text-[11px] font-bold uppercase tracking-[0.2em] text-[#C5A047]">
                Story Settings
              </p>
              <p className="mt-1 text-xs text-white/45">
                Configure visibility, cover media, author, and metadata.
              </p>
            </div>

            {/* VISIBILITY TOGGLE (PUBLIC / PRIVATE) */}
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/85">
                  Visibility
                </p>
                <p className="text-[11px] text-white/45">
                  {visibility === 'public' ? 'Visible on public journal' : 'Hidden from public site'}
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`rounded-lg px-2.5 py-1 font-bold uppercase transition ${
                    visibility === 'public'
                      ? 'bg-emerald-500 text-black'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  Public
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`rounded-lg px-2.5 py-1 font-bold uppercase transition ${
                    visibility === 'private'
                      ? 'bg-amber-400 text-black'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  Private
                </button>
              </div>
            </div>

            {/* 1. COVER IMAGE UPLOAD */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/75">
                  <ImageIcon className="h-3.5 w-3.5 text-[#C5A047]" /> Cover Image
                </label>
                <button
                  type="button"
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  className="text-[11px] font-semibold text-[#C5A047] hover:underline"
                >
                  {showUrlInput ? 'Hide URL' : 'Use URL'}
                </button>
              </div>

              {/* Dropzone + Preview */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleCoverFile(e.dataTransfer.files?.[0]);
                }}
                className={`group relative overflow-hidden rounded-2xl border-2 border-dashed transition ${
                  isDragging
                    ? 'border-[#C5A047] bg-[#C5A047]/10'
                    : 'border-white/15 bg-white/5 hover:border-[#C5A047]/60'
                }`}
              >
                {image ? (
                  <div className="relative aspect-[16/9] w-full">
                    <img
                      src={image}
                      alt="Cover preview"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/60 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5A047] px-3 py-1.5 text-[11px] font-bold uppercase text-black"
                      >
                        <Upload className="h-3.5 w-3.5" /> Change Image
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center px-4 py-8 text-center"
                  >
                    <Upload className="h-6 w-6 text-[#C5A047]" />
                    <span className="mt-2 text-xs font-semibold text-white">
                      Click or drag cover image
                    </span>
                    <span className="mt-1 text-[11px] text-white/45">PNG, JPG, WebP</span>
                  </button>
                )}

                {uploadingCover && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/75">
                    <Loader2 className="h-6 w-6 animate-spin text-[#C5A047]" />
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleCoverFile(e.target.files?.[0])}
              />

              {uploadError && (
                <p className="text-[11px] text-red-400">{uploadError}</p>
              )}

              {showUrlInput && (
                <input
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="/assets/projects/achieve-beyond.jpg"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
                />
              )}

              {/* Quick Cover Presets */}
              <div className="flex flex-wrap gap-1.5">
                {COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setImage(preset.url)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      image === preset.url
                        ? 'bg-[#C5A047] text-black'
                        : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. SELECTABLE AUTHOR */}
            <div className="space-y-2.5 border-t border-white/10 pt-5">
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/75">
                <User className="h-3.5 w-3.5 text-[#C5A047]" /> Author
              </label>

              <select
                value={selectedAuthorKey}
                onChange={(e) => handleSelectAuthor(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#120E15] px-3 py-2.5 text-xs text-white outline-none focus:border-[#C5A047]"
              >
                {authors.map((a, idx) => (
                  <option key={`${a.name}-${idx}`} value={String(idx)}>
                    {a.name} — {a.role}
                  </option>
                ))}
                <option value="custom">+ Custom Author...</option>
              </select>

              {/* Selected Author Preview */}
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
                <img
                  src={authorAvatar || '/Logo-White-1.png'}
                  alt={authorName}
                  className="h-10 w-10 shrink-0 rounded-full border border-[#C5A047] object-cover"
                  onError={(e) => {
                    e.currentTarget.src = '/Logo-White-1.png';
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-white">{authorName}</p>
                  <p className="truncate text-[11px] text-white/50">{authorRole}</p>
                </div>
              </div>

              {selectedAuthorKey === 'custom' && (
                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Author Name (e.g. Rtr. Kasun Perera)"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
                  />
                  <input
                    type="text"
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    placeholder="Author Role / Designation"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
                  />
                </div>
              )}
            </div>

            {/* 3. CATEGORY & READING TIME */}
            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/70">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#120E15] px-2.5 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
                >
                  {BLOG_CATEGORIES.filter((c) => c !== 'All Stories').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/70">
                    Read Time
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setManualReadTime(false);
                      setReadingTime(estimateReadingTime(body));
                    }}
                    className="text-[10px] font-semibold text-[#C5A047] hover:underline"
                  >
                    Auto
                  </button>
                </div>
                <input
                  type="text"
                  value={readingTime}
                  onChange={(e) => {
                    setManualReadTime(true);
                    setReadingTime(e.target.value);
                  }}
                  placeholder="5 min read"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
                />
              </div>
            </div>

            {/* 4. DATE & YEAR */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-white/70">
                  <Calendar className="h-3 w-3 text-[#C5A047]" /> Publish Date
                </label>
                <input
                  type="text"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/70">
                  Year
                </label>
                <input
                  type="text"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
                />
              </div>
            </div>

            {/* 5. EXCERPT */}
            <div className="border-t border-white/10 pt-5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-white/75">
                Card Summary / Excerpt
              </label>
              <textarea
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Short summary displayed on the blog listing card..."
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-xs leading-relaxed text-white outline-none focus:border-[#C5A047]"
              />
            </div>

            {/* 6. TAGS */}
            <div className="border-t border-white/10 pt-5">
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/75">
                <Tag className="h-3.5 w-3.5 text-[#C5A047]" /> Tags
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-[#C5A047]/15 px-2.5 py-1 text-[11px] font-semibold text-[#C5A047]"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-white"
                      aria-label={`Remove ${tag}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="mt-2.5 flex gap-1.5">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="Add tag + Enter"
                  className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#C5A047] hover:bg-white/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* ── MOBILE / TABLET COMPACT SETTINGS BAR (for < xl screens) ── */}
      <div className="flex flex-wrap items-center gap-3 border-t border-white/10 bg-[#0E0A10] px-4 py-3 xl:hidden">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80"
        >
          <Upload className="h-3.5 w-3.5 text-[#C5A047]" /> Cover Image
        </button>

        <select
          value={selectedAuthorKey}
          onChange={(e) => handleSelectAuthor(e.target.value)}
          aria-label="Select author"
          className="rounded-xl border border-white/15 bg-[#120E15] px-3 py-1.5 text-xs text-white outline-none"
        >
          {authors.map((a, idx) => (
            <option key={`${a.name}-m-${idx}`} value={String(idx)}>
              {a.name}
            </option>
          ))}
          <option value="custom">Custom Author</option>
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Select category"
          className="rounded-xl border border-white/15 bg-[#120E15] px-3 py-1.5 text-xs text-white outline-none"
        >
          {BLOG_CATEGORIES.filter((c) => c !== 'All Stories').map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>
    </form>
  );
}
