import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bold,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Code,
  Columns2,
  ExternalLink,
  Eye,
  Flame,
  Globe,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  LayoutGrid,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Lock,
  Minus,
  Moon,
  PenLine,
  Plus,
  Quote,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  Underline,
  Upload,
  User,
  X
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  type Article,
  BLOG_CATEGORIES,
  sortArticlesLatest
} from '../../lib/blogData';
import { uploadImage } from '../../lib/supabase';
import { SimpleArticleBody } from '../blog/SimpleArticleBody';
import {
  formatDatelineCity,
  getPlateForCategory,
  padPage
} from '../newspaper/newspaperTheme';
import '../../styles/newspaper.css';

export interface AuthorOption {
  name: string;
  role: string;
  avatar: string;
  bio?: string;
}

interface BlogEditorPanelProps {
  initialArticle?: Article | null;
  authors: AuthorOption[];
  allArticles?: Article[];
  onSave: (article: Article) => void;
  onClose: () => void;
}

const COVER_PRESETS = [
  { label: 'Achieve Beyond', url: '/assets/projects/achieve-beyond.jpg' },
  { label: 'Manudam Viyamana', url: '/assets/projects/manudam-viyamana.jpg' },
  { label: 'Reid Shadows', url: '/assets/events/reid-shadows-2.jpg' },
  { label: 'Prof. Development', url: '/assets/gallery/1000198160.jpg.webp' },
  { label: 'Intl. Relations', url: '/assets/gallery/IMG_8232.webp' }
];

const LEADING_OPTIONS = [
  { label: 'Tight', value: 1.55 },
  { label: 'Standard', value: 1.82 },
  { label: 'Airy', value: 2.15 }
];

const GAZETTE_CATEGORIES = BLOG_CATEGORIES.filter((c) => c !== 'All Stories');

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

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}

/** Converts display date like "May 18, 2026" to "2026-05-18" safely (no timezone day shift). */
function toInputDateValue(displayDate: string): string {
  if (!displayDate) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(displayDate.trim())) {
    return displayDate.trim();
  }
  const parsed = new Date(`${displayDate} 12:00:00`);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(
      parsed.getDate()
    ).padStart(2, '0')}`;
  }
  const fallback = Date.parse(displayDate);
  if (!Number.isNaN(fallback)) {
    const d = new Date(fallback);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

/** Converts "2026-05-18" to "May 18, 2026" and year "2026" safely. */
function fromInputDateValue(isoDate: string): { display: string; year: string } {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    const now = new Date();
    return {
      display: now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }),
      year: String(now.getFullYear())
    };
  }
  const [y, m, d] = parts;
  const localNoon = new Date(y, m - 1, d, 12, 0, 0);
  return {
    display: localNoon.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }),
    year: String(y)
  };
}

function extractFirstExcerpt(markdown: string): string {
  const lines = markdown
    .split('\n')
    .map((l) => l.trim())
    .filter(
      (l) =>
        l &&
        !l.startsWith('#') &&
        !l.startsWith('![') &&
        !l.startsWith('>') &&
        !l.startsWith('---') &&
        !l.startsWith('- ') &&
        !l.startsWith('* ')
    );
  const raw = (lines[0] || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim();
  if (raw.length <= 190) return raw;
  return `${raw.slice(0, 187).replace(/\s+\S*$/, '')}…`;
}

export function BlogEditorPanel({
  initialArticle,
  authors,
  allArticles = [],
  onSave,
  onClose
}: BlogEditorPanelProps) {
  const isEditing = Boolean(initialArticle);
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const inlineImageInputRef = useRef<HTMLInputElement>(null);
  const authorAvatarInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<'write' | 'split' | 'preview'>('split');
  const [settingsOpen, setSettingsOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [previewTarget, setPreviewTarget] = useState<'article' | 'card'>('article');
  const [previewEdition, setPreviewEdition] = useState<'night' | 'day'>('night');
  const [previewPlateMode, setPreviewPlateMode] = useState<'halftone' | 'color'>('halftone');
  const [previewLeading, setPreviewLeading] = useState<number>(1.82);

  // Upload & UI state
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInlineImage, setUploadingInlineImage] = useState(false);
  const [uploadingAuthorAvatar, setUploadingAuthorAvatar] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [showCoverUrlInput, setShowCoverUrlInput] = useState(false);
  const [manualReadTime, setManualReadTime] = useState(Boolean(initialArticle?.readingTime));
  const [slugTouched, setSlugTouched] = useState(isEditing);

  // Inline toolbar popovers (replaces window.prompt)
  const [activePopover, setActivePopover] = useState<'link' | 'image' | null>(null);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('https://');
  const [imgUrl, setImgUrl] = useState('');
  const [imgCaption, setImgCaption] = useState('');

  const defaultAuthor: AuthorOption = authors[0] || {
    name: 'Rtr. Editorial Lead',
    role: 'Director of Public Relations · Rotaract Club of UCSC',
    avatar: '/assets/leadership/exco/editor1.webp',
    bio: 'Contributing writer for the Rotaract Club of UCSC.'
  };

  // Core Gazette fields
  const [title, setTitle] = useState(initialArticle?.title || '');
  const [subtitle, setSubtitle] = useState(initialArticle?.subtitle || '');
  const [slug, setSlug] = useState(initialArticle?.id || '');
  const [category, setCategory] = useState(initialArticle?.category || 'Leadership');
  const [tags, setTags] = useState<string[]>(
    initialArticle?.tags?.length ? initialArticle.tags : ['Leadership', 'Fellowship']
  );
  const [readingTime, setReadingTime] = useState(initialArticle?.readingTime || '5 min read');
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt || '');

  const initialIsoDate = toInputDateValue(initialArticle?.date || '');
  const initialFormatted = fromInputDateValue(initialIsoDate);
  const [isoDate, setIsoDate] = useState(initialIsoDate);
  const [date, setDate] = useState(initialArticle?.date || initialFormatted.display);
  const [year, setYear] = useState(initialArticle?.year || initialFormatted.year);

  const [image, setImage] = useState(
    initialArticle?.image || '/assets/projects/achieve-beyond.jpg'
  );
  const [imageCaption, setImageCaption] = useState(initialArticle?.imageCaption || '');
  const [visibility, setVisibility] = useState<'public' | 'private'>(
    initialArticle?.visibility || 'public'
  );
  const [popular, setPopular] = useState<number>(initialArticle?.popular || 0);
  const [body, setBody] = useState(initialArticle ? articleToBody(initialArticle) : '');

  // Author selection
  const matchedAuthorIndex = initialArticle
    ? authors.findIndex(
        (a) =>
          a.name.toLowerCase() === initialArticle.authorDetails.name.toLowerCase() ||
          (initialArticle.author &&
            a.name.toLowerCase().includes(initialArticle.author.toLowerCase()))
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

  const plate = useMemo(() => getPlateForCategory(category), [category]);
  const datelinePreview = useMemo(() => formatDatelineCity(date), [date]);

  const wordCount = useMemo(
    () => body.trim().split(/\s+/).filter(Boolean).length,
    [body]
  );
  const computedReadingTime = useMemo(() => estimateReadingTime(body), [body]);
  const displayReadingTime = manualReadTime ? readingTime : computedReadingTime;

  // Live Edition Page number & Front-Page Top 3 ranking context
  const editionStats = useMemo(() => {
    const draftId = isEditing && initialArticle ? initialArticle.id : slug || '__draft__';
    const simulated: Article = {
      id: draftId,
      title: title || 'Untitled Dispatch',
      subtitle,
      category,
      tags,
      readingTime: displayReadingTime,
      excerpt,
      author: authorName,
      authorDetails: { name: authorName, role: authorRole, avatar: authorAvatar, bio: authorBio },
      date,
      year,
      image,
      imageCaption,
      popular,
      likes: initialArticle?.likes || 0,
      saves: initialArticle?.saves || 0,
      visibility,
      body,
      content: []
    };
    const pool = [...allArticles.filter((a) => a.id !== draftId), simulated];
    const ordered = sortArticlesLatest(pool);
    const pageIdx = ordered.findIndex((a) => a.id === draftId);
    const publicByPopular = pool
      .filter((a) => a.visibility !== 'private')
      .sort((a, b) => (b.popular || 0) - (a.popular || 0));
    const frontRank = publicByPopular.findIndex((a) => a.id === draftId);
    const maxOtherPopular = Math.max(
      0,
      ...allArticles.filter((a) => a.id !== draftId).map((a) => a.popular || 0)
    );
    const top3Threshold =
      publicByPopular.length >= 3 ? publicByPopular[2].popular || 0 : 0;

    return {
      pageNumber: pageIdx >= 0 ? pageIdx + 1 : 1,
      totalPages: ordered.length,
      frontRank: frontRank >= 0 ? frontRank + 1 : null,
      inTop3: visibility !== 'private' && frontRank >= 0 && frontRank < 3,
      maxOtherPopular,
      top3Threshold
    };
  }, [
    allArticles,
    authorAvatar,
    authorBio,
    authorName,
    authorRole,
    body,
    category,
    date,
    displayReadingTime,
    excerpt,
    image,
    imageCaption,
    initialArticle,
    isEditing,
    popular,
    slug,
    subtitle,
    tags,
    title,
    visibility,
    year
  ]);

  const existingTagSuggestions = useMemo(() => {
    const counts = new Map<string, number>();
    allArticles.forEach((a) =>
      (a.tags || []).forEach((t) => {
        const clean = t.trim();
        if (clean) counts.set(clean, (counts.get(clean) || 0) + 1);
      })
    );
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([t]) => t)
      .filter((t) => !tags.some((existing) => existing.toLowerCase() === t.toLowerCase()))
      .slice(0, 10);
  }, [allArticles, tags]);

  const effectiveSlug = useMemo(() => {
    if (isEditing && initialArticle) return initialArticle.id;
    const base = slugify(slug || title);
    return base || 'untitled-story';
  }, [isEditing, initialArticle, slug, title]);

  const slugConflict = useMemo(() => {
    if (isEditing) return false;
    return allArticles.some((a) => a.id === effectiveSlug);
  }, [allArticles, effectiveSlug, isEditing]);

  // Pre-publish readiness checklist
  const checklist = useMemo(
    () => [
      { label: 'Headline', ok: title.trim().length >= 4 },
      { label: 'Deck / Subtitle', ok: subtitle.trim().length >= 10 },
      { label: 'Cover + Caption', ok: Boolean(image.trim()) && imageCaption.trim().length >= 6 },
      { label: 'Summary Lead', ok: excerpt.trim().length >= 40 },
      { label: 'Body (40+ words)', ok: wordCount >= 40 },
      { label: 'Tags', ok: tags.length >= 1 }
    ],
    [excerpt, image, imageCaption, subtitle, tags.length, title, wordCount]
  );
  const readyCount = checklist.filter((c) => c.ok).length;

  // Auto-sync slug for new articles until user edits slug directly
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing && !slugTouched) {
      setSlug(slugify(val));
    }
  };

  const handleDateChange = (newIso: string) => {
    setIsoDate(newIso);
    const { display, year: y } = fromInputDateValue(newIso);
    setDate(display);
    setYear(y);
  };

  const handleAuthorSelect = (val: string) => {
    setSelectedAuthorKey(val);
    if (val === 'custom') return;
    const idx = Number(val);
    const chosen = authors[idx];
    if (chosen) {
      setAuthorName(chosen.name);
      setAuthorRole(chosen.role);
      setAuthorAvatar(chosen.avatar);
      setAuthorBio(chosen.bio || '');
    }
  };

  const handleCoverUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadError(null);
    setUploadingCover(true);
    try {
      const url = await uploadImage(file, 'media');
      setImage(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not upload cover image.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleAuthorAvatarUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadError(null);
    setUploadingAuthorAvatar(true);
    try {
      const url = await uploadImage(file, 'media');
      setAuthorAvatar(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not upload author portrait.');
    } finally {
      setUploadingAuthorAvatar(false);
    }
  };

  const insertAtCursor = useCallback(
    (snippet: string, selectOffset?: { start: number; end: number }) => {
      const textarea = bodyTextareaRef.current;
      if (!textarea) {
        setBody((prev) => (prev ? `${prev}\n\n${snippet}` : snippet));
        return;
      }
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const next = body.slice(0, start) + snippet + body.slice(end);
      setBody(next);
      requestAnimationFrame(() => {
        textarea.focus();
        const cursorStart = selectOffset ? start + selectOffset.start : start + snippet.length;
        const cursorEnd = selectOffset ? start + selectOffset.end : cursorStart;
        textarea.setSelectionRange(cursorStart, cursorEnd);
      });
    },
    [body]
  );

  const wrapSelection = useCallback(
    (prefix: string, suffix: string, placeholder: string) => {
      const textarea = bodyTextareaRef.current;
      if (!textarea) {
        setBody((prev) => `${prev}${prefix}${placeholder}${suffix}`);
        return;
      }
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selected = body.slice(start, end) || placeholder;
      const next = body.slice(0, start) + prefix + selected + suffix + body.slice(end);
      setBody(next);
      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
      });
    },
    [body]
  );

  const prefixSelectedLines = (prefixBuilder: (idx: number) => string, fallback: string) => {
    const textarea = bodyTextareaRef.current;
    if (!textarea) {
      setBody((prev) => `${prev}\n${prefixBuilder(0)}${fallback}`);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const lineStart = body.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const rawLineEnd = body.indexOf('\n', end);
    const lineEnd = rawLineEnd === -1 ? body.length : rawLineEnd;
    const segment = body.slice(lineStart, lineEnd);
    const lines = segment.length ? segment.split('\n') : [fallback];
    const replaced = lines.map((line, i) => `${prefixBuilder(i)}${line}`).join('\n');
    const next = body.slice(0, lineStart) + replaced + body.slice(lineEnd);
    setBody(next);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(lineStart, lineStart + replaced.length);
    });
  };

  const handleInlineImageUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadError(null);
    setUploadingInlineImage(true);
    try {
      const url = await uploadImage(file, 'media');
      const cleanAlt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      insertAtCursor(`\n\n![${cleanAlt}](${url})\n\n`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not upload inline photo.');
    } finally {
      setUploadingInlineImage(false);
    }
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    const url = linkUrl.trim();
    if (!url || !/^https?:\/\//i.test(url)) return;
    const label = linkLabel.trim() || url;
    insertAtCursor(`[${label}](${url})`);
    setLinkLabel('');
    setLinkUrl('https://');
    setActivePopover(null);
  };

  const handleInsertImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = imgUrl.trim();
    if (!url) return;
    const caption = imgCaption.trim() || 'Editorial photograph';
    insertAtCursor(`\n\n![${caption}](${url})\n\n`);
    setImgUrl('');
    setImgCaption('');
    setActivePopover(null);
  };

  const handleAddTag = (raw?: string) => {
    const clean = (raw ?? tagInput).trim().replace(/^#/, '');
    if (!clean) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    if (raw === undefined) setTagInput('');
  };

  const handleRemoveTag = (target: string) => {
    setTags((prev) => prev.filter((t) => t !== target));
  };

  const handleBoostToFrontPage = () => {
    setVisibility('public');
    setPopular(Math.max(popular, editionStats.maxOtherPopular + 25));
  };

  const handleSubmit = useCallback(() => {
    if (!title.trim()) {
      setUploadError('Please enter a headline before publishing.');
      return;
    }
    if (!body.trim()) {
      setUploadError('Please write the story body before publishing.');
      return;
    }
    if (slugConflict) {
      setUploadError(`URL slug "/blog/${effectiveSlug}" is already taken. Choose a unique slug.`);
      setSettingsOpen(true);
      return;
    }

    const paragraphs = body
      .split(/\n\s*\n/)
      .map((p) => p.replace(/^#+\s*/, '').trim())
      .filter(Boolean);

    const saved: Article = {
      id: effectiveSlug,
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      category: category.trim() || 'Leadership',
      tags: tags.length > 0 ? tags : [category.trim() || 'General'],
      readingTime: displayReadingTime.trim() || computedReadingTime,
      excerpt: excerpt.trim() || extractFirstExcerpt(body),
      author: authorName.replace(/^Rtr\.\s*/i, '').trim() || authorName.trim(),
      authorDetails: {
        name: authorName.trim() || defaultAuthor.name,
        role: authorRole.trim() || defaultAuthor.role,
        avatar: authorAvatar.trim() || '/Logo-White-1.png',
        bio: authorBio.trim() || undefined,
        socials: initialArticle?.authorDetails?.socials
      },
      date: date.trim() || initialFormatted.display,
      year: year.trim() || initialFormatted.year,
      image: image.trim() || '/assets/projects/achieve-beyond.jpg',
      imageCaption: imageCaption.trim() || undefined,
      popular: Math.max(0, Number(popular) || 0),
      likes: initialArticle?.likes || 0,
      saves: initialArticle?.saves || 0,
      visibility,
      body: body.trim(),
      sections: [],
      content: paragraphs.length ? paragraphs : [excerpt.trim() || title.trim()]
    };

    onSave(saved);
  }, [
    authorAvatar,
    authorBio,
    authorName,
    authorRole,
    body,
    category,
    computedReadingTime,
    date,
    defaultAuthor.name,
    defaultAuthor.role,
    displayReadingTime,
    effectiveSlug,
    excerpt,
    image,
    imageCaption,
    initialArticle,
    initialFormatted.display,
    initialFormatted.year,
    onSave,
    popular,
    slugConflict,
    subtitle,
    tags,
    title,
    visibility,
    year
  ]);

  // Ctrl/Cmd + S global shortcut to save story
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSubmit]);

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.metaKey || e.ctrlKey) {
      const k = e.key.toLowerCase();
      if (k === 'b') {
        e.preventDefault();
        wrapSelection('**', '**', 'bold text');
      } else if (k === 'i') {
        e.preventDefault();
        wrapSelection('*', '*', 'italic text');
      } else if (k === 'u') {
        e.preventDefault();
        wrapSelection('__', '__', 'underlined text');
      } else if (k === 'k') {
        e.preventDefault();
        setActivePopover('link');
      }
    }
  };

  /* ── Shared Settings Drawer Content ─────────────────────────────────── */
  const settingsContent = (
    <div className="space-y-6 p-5 pb-12">
      {/* Readiness Meter */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E4CC7F]">
            Press Readiness
          </span>
          <span className="font-mono text-[10px] text-white/60">
            {readyCount}/{checklist.length} ready
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${(readyCount / checklist.length) * 100}%`,
              backgroundColor: readyCount === checklist.length ? '#34d399' : '#C5A047'
            }}
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {checklist.map((item) => (
            <div
              key={item.label}
              className={`flex items-center gap-1.5 text-[11px] ${
                item.ok ? 'text-emerald-300/90' : 'text-white/40'
              }`}
            >
              {item.ok ? (
                <CheckCircle2 className="h-3 w-3 shrink-0" />
              ) : (
                <AlertCircle className="h-3 w-3 shrink-0 opacity-60" />
              )}
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* URL Slug */}
      <section className="space-y-2">
        <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
          URL Slug
        </label>
        <div
          className={`flex items-center rounded-xl border px-3 py-2 text-xs ${
            slugConflict
              ? 'border-red-500/60 bg-red-500/10'
              : 'border-white/10 bg-white/[0.04]'
          }`}
        >
          <span className="shrink-0 font-mono text-[10px] text-white/40">/blog/</span>
          <input
            type="text"
            value={isEditing ? effectiveSlug : slug}
            disabled={isEditing}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value));
            }}
            placeholder={slugify(title) || 'my-story-slug'}
            className="w-full min-w-0 bg-transparent font-mono text-[11px] text-white outline-none disabled:text-white/50"
          />
        </div>
        {slugConflict ? (
          <p className="text-[11px] text-red-400">
            This slug already exists. Pick a different slug before saving.
          </p>
        ) : (
          <p className="text-[10px] text-white/40">
            {isEditing
              ? 'Locked for published stories so shared links never break.'
              : 'Auto-generated from headline. Customize before first publish.'}
          </p>
        )}
      </section>

      {/* Category / Edition Plate Color */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
            Category &amp; Ink Plate
          </label>
          <span
            className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#18191B]"
            style={{ backgroundColor: plate.color }}
          >
            {plate.shortLabel}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {GAZETTE_CATEGORIES.map((cat) => {
            const p = getPlateForCategory(cat);
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] transition ${
                  active
                    ? 'border-white/50 bg-white/[0.1] font-semibold text-white'
                    : 'border-white/10 bg-white/[0.02] text-white/65 hover:border-white/25 hover:text-white'
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-sm border border-black/25"
                  style={{ backgroundColor: p.color }}
                />
                <span className="truncate">{cat}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Cover Photo & Caption */}
      <section className="space-y-3 border-t border-white/10 pt-5">
        <div className="flex items-center justify-between">
          <label className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
            Cover Plate &amp; Caption
          </label>
          <button
            type="button"
            onClick={() => setShowCoverUrlInput((v) => !v)}
            className="font-mono text-[10px] uppercase tracking-wider text-[#E4CC7F] hover:underline"
          >
            {showCoverUrlInput ? 'Hide URL' : 'Paste URL'}
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingCover(true);
          }}
          onDragLeave={() => setIsDraggingCover(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingCover(false);
            void handleCoverUpload(e.dataTransfer.files?.[0]);
          }}
          className={`relative overflow-hidden rounded-2xl border transition ${
            isDraggingCover
              ? 'border-[#C5A047] bg-[#C5A047]/15'
              : 'border-white/15 bg-black/40'
          }`}
        >
          <div className="aspect-[16/10] w-full overflow-hidden">
            <img
              src={image}
              alt="Cover preview"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.src = '/assets/projects/achieve-beyond.jpg';
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#120E15] px-3 py-2">
            <span className="truncate font-mono text-[9px] uppercase tracking-wider text-white/50">
              Drag &amp; drop or upload
            </span>
            <button
              type="button"
              disabled={uploadingCover}
              onClick={() => coverInputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#C5A047]/50 bg-[#C5A047]/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E4CC7F] transition hover:bg-[#C5A047] hover:text-black disabled:opacity-50"
            >
              {uploadingCover ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Upload className="h-3 w-3" />
              )}
              {uploadingCover ? 'Uploading...' : 'Upload'}
            </button>
          </div>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handleCoverUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>

        {showCoverUrlInput && (
          <input
            type="text"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="https://... or /assets/..."
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-[11px] text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
          />
        )}

        <div>
          <label className="mb-1 flex items-center justify-between text-[11px] text-white/65">
            <span>Photo Caption (printed below halftone plate)</span>
            <span className="font-mono text-[9px] text-white/40">{imageCaption.length}/160</span>
          </label>
          <textarea
            rows={2}
            maxLength={160}
            value={imageCaption}
            onChange={(e) => setImageCaption(e.target.value)}
            placeholder="e.g. Volunteers distributing care packs during Manudam Viyamana."
            className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs leading-relaxed text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {COVER_PRESETS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() => setImage(preset.url)}
              className={`rounded-lg border px-2 py-1 text-[10px] transition ${
                image === preset.url
                  ? 'border-[#C5A047] bg-[#C5A047]/15 text-[#E4CC7F]'
                  : 'border-white/10 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>

      {/* Summary Lead / Excerpt */}
      <section className="space-y-2 border-t border-white/10 pt-5">
        <div className="flex items-center justify-between">
          <label className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
            Summary Lead (Card &amp; Slab)
          </label>
          <button
            type="button"
            onClick={() => setExcerpt(extractFirstExcerpt(body))}
            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#E4CC7F] hover:underline"
          >
            <Sparkles className="h-3 w-3" /> Auto-fill
          </button>
        </div>
        <textarea
          rows={3}
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Concise 1–2 sentence hook shown on Front-Page cards and the Article Summary Lead slab."
          className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs leading-relaxed text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
        />
        <p
          className={`font-mono text-[9px] ${
            excerpt.length >= 110 && excerpt.length <= 210
              ? 'text-emerald-300/80'
              : 'text-white/40'
          }`}
        >
          {excerpt.length} chars · Ideal for broadsheet cards: 110–210 chars
        </p>
      </section>

      {/* Publish Date & Reading Time */}
      <section className="space-y-3 border-t border-white/10 pt-5">
        <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
          Dateline &amp; Reading Time
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <span className="mb-1 flex items-center gap-1 text-[10px] text-white/55">
              <Calendar className="h-3 w-3 text-[#C5A047]" /> Publish Date
            </span>
            <input
              type="date"
              value={isoDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#18131E] px-2.5 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
            />
          </div>
          <div>
            <span className="mb-1 flex items-center justify-between text-[10px] text-white/55">
              <span>Read Time</span>
              {manualReadTime && (
                <button
                  type="button"
                  onClick={() => {
                    setManualReadTime(false);
                    setReadingTime(computedReadingTime);
                  }}
                  className="inline-flex items-center gap-0.5 text-[#E4CC7F] hover:underline"
                >
                  <RotateCcw className="h-2.5 w-2.5" /> Auto
                </button>
              )}
            </span>
            <input
              type="text"
              value={displayReadingTime}
              onChange={(e) => {
                setManualReadTime(true);
                setReadingTime(e.target.value);
              }}
              placeholder="5 min read"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
            />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2 font-mono text-[10px] text-white/60">
          <span>Printed Dateline:</span>
          <span className="text-[#E4CC7F]">{datelinePreview}</span>
        </div>
      </section>

      {/* Byline & Desk (Author) */}
      <section className="space-y-3 border-t border-white/10 pt-5">
        <label className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
          <User className="h-3 w-3 text-[#C5A047]" /> Byline &amp; Desk
        </label>
        <select
          value={selectedAuthorKey}
          onChange={(e) => handleAuthorSelect(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#18131E] px-3 py-2 text-xs text-white outline-none focus:border-[#C5A047]"
        >
          {authors.map((a, idx) => (
            <option key={`${a.name}-${idx}`} value={String(idx)}>
              {a.name} — {a.role}
            </option>
          ))}
          <option value="custom">Custom / Guest Author...</option>
        </select>

        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <img
            src={authorAvatar || '/Logo-White-1.png'}
            alt={authorName}
            className="h-12 w-12 shrink-0 rounded-xl border border-white/15 object-cover"
            onError={(e) => {
              e.currentTarget.src = '/Logo-White-1.png';
            }}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{authorName}</p>
            <p className="truncate text-[10px] text-white/50">{authorRole}</p>
          </div>
          {selectedAuthorKey === 'custom' && (
            <button
              type="button"
              disabled={uploadingAuthorAvatar}
              onClick={() => authorAvatarInputRef.current?.click()}
              className="shrink-0 rounded-lg border border-white/15 bg-white/[0.05] px-2 py-1 text-[10px] text-[#E4CC7F] hover:border-[#C5A047]/60"
            >
              {uploadingAuthorAvatar ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                'Avatar'
              )}
            </button>
          )}
          <input
            ref={authorAvatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handleAuthorAvatarUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>

        {selectedAuthorKey === 'custom' && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Author Name (e.g. Rtr. Jane Doe)"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
            />
            <input
              type="text"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              placeholder="Role / Desk (e.g. Editor · Rotaract Club of UCSC)"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
            />
            <input
              type="text"
              value={authorAvatar}
              onChange={(e) => setAuthorAvatar(e.target.value)}
              placeholder="Portrait URL (/assets/... or https://...)"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-[11px] text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
            />
            <textarea
              rows={2}
              value={authorBio}
              onChange={(e) => setAuthorBio(e.target.value)}
              placeholder="Short author bio (optional)"
              className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
            />
          </div>
        )}
      </section>

      {/* Tags */}
      <section className="space-y-2.5 border-t border-white/10 pt-5">
        <label className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
          <Tag className="h-3 w-3 text-[#C5A047]" /> Topic Tags
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            placeholder="Add tag & press Enter"
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
          />
          <button
            type="button"
            onClick={() => handleAddTag()}
            className="rounded-xl border border-[#C5A047]/40 bg-[#C5A047]/15 px-3 text-[#E4CC7F] transition hover:bg-[#C5A047] hover:text-black"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1 rounded-full border border-[#C5A047]/35 bg-[#C5A047]/12 px-2.5 py-0.5 font-mono text-[10px] text-[#E4CC7F]"
            >
              #{t}
              <button
                type="button"
                onClick={() => handleRemoveTag(t)}
                className="text-[#E4CC7F]/70 hover:text-white"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
        </div>

        {existingTagSuggestions.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <p className="font-mono text-[9px] uppercase tracking-wider text-white/35">
              Quick-add existing tags
            </p>
            <div className="flex flex-wrap gap-1">
              {existingTagSuggestions.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleAddTag(t)}
                  className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] text-white/55 transition hover:border-[#C5A047]/50 hover:text-[#E4CC7F]"
                >
                  + {t}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Front-Page Placement & Visibility */}
      <section className="space-y-3 border-t border-white/10 pt-5">
        <label className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
          <Flame className="h-3 w-3 text-[#C5A047]" /> Front-Page Placement
        </label>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-white/55">
              Edition Slot
            </span>
            <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] text-white">
              Page {padPage(editionStats.pageNumber)} of {editionStats.totalPages}
            </span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-white/55">
            The UCSC Blog features the <strong className="text-white/85">Top 3 most-read</strong>{' '}
            public stories Above the Fold.
            {editionStats.inTop3 && editionStats.frontRank ? (
              <span className="mt-1 block font-semibold text-[#E4CC7F]">
                Currently Front-Page Headline #{editionStats.frontRank}.
              </span>
            ) : (
              <span className="mt-1 block text-white/45">
                Current Top 3 cutoff: {editionStats.top3Threshold.toLocaleString()} reads.
              </span>
            )}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1">
              <span className="mb-1 block font-mono text-[9px] uppercase tracking-wider text-white/40">
                Reads / Priority Score
              </span>
              <input
                type="number"
                min={0}
                value={popular}
                onChange={(e) => setPopular(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-[#C5A047]"
              />
            </div>
            <button
              type="button"
              onClick={handleBoostToFrontPage}
              className="mt-4 inline-flex items-center gap-1 rounded-lg border border-[#C5A047]/60 bg-[#C5A047]/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#E4CC7F] transition hover:bg-[#C5A047] hover:text-black"
            >
              <Flame className="h-3 w-3" /> Boost #1
            </button>
          </div>

          {isEditing && initialArticle && (
            <div className="mt-3 flex items-center gap-4 border-t border-white/10 pt-2.5 font-mono text-[10px] text-white/45">
              <span>Likes: {initialArticle.likes || 0}</span>
              <span>Saves: {initialArticle.saves || 0}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setVisibility('public')}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-semibold transition ${
              visibility === 'public'
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-white/[0.02] text-white/55 hover:border-white/25'
            }`}
          >
            <Globe className="h-3.5 w-3.5" /> Public
          </button>
          <button
            type="button"
            onClick={() => setVisibility('private')}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-semibold transition ${
              visibility === 'private'
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-white/10 bg-white/[0.02] text-white/55 hover:border-white/25'
            }`}
          >
            <Lock className="h-3.5 w-3.5" /> Draft / Private
          </button>
        </div>
      </section>
    </div>
  );

  /* ── Authentic Live Broadsheet Newspaper Preview ────────────────────── */
  const previewPane = (
    <div
      data-edition={previewEdition}
      className="np-root flex h-full flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--np-desk)',
        color: 'var(--np-ink)'
      }}
    >
      {/* Preview Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
        style={{
          borderColor: 'var(--np-rule)',
          backgroundColor: 'var(--np-paper-deep)'
        }}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPreviewTarget('article')}
            className="inline-flex items-center gap-1 border px-2.5 py-1 font-np-mono text-[10px] uppercase tracking-[0.12em] transition"
            style={{
              borderColor: previewTarget === 'article' ? plate.color : 'var(--np-rule)',
              backgroundColor: previewTarget === 'article' ? plate.color : 'transparent',
              color: previewTarget === 'article' ? '#18191B' : 'var(--np-ink-muted)',
              fontWeight: previewTarget === 'article' ? 600 : 400
            }}
          >
            <BookOpen className="h-3 w-3" /> Article Page
          </button>
          <button
            type="button"
            onClick={() => setPreviewTarget('card')}
            className="inline-flex items-center gap-1 border px-2.5 py-1 font-np-mono text-[10px] uppercase tracking-[0.12em] transition"
            style={{
              borderColor: previewTarget === 'card' ? plate.color : 'var(--np-rule)',
              backgroundColor: previewTarget === 'card' ? plate.color : 'transparent',
              color: previewTarget === 'card' ? '#18191B' : 'var(--np-ink-muted)',
              fontWeight: previewTarget === 'card' ? 600 : 400
            }}
          >
            <LayoutGrid className="h-3 w-3" /> Front-Page Card
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {previewTarget === 'article' && (
            <div className="hidden items-center gap-0.5 sm:flex">
              {LEADING_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setPreviewLeading(opt.value)}
                  className="border px-2 py-0.5 font-np-mono text-[9px] uppercase tracking-[0.1em] transition"
                  style={{
                    borderColor:
                      previewLeading === opt.value ? 'var(--np-rule-strong)' : 'var(--np-rule)',
                    backgroundColor:
                      previewLeading === opt.value ? 'var(--np-slab-bg)' : 'transparent',
                    color:
                      previewLeading === opt.value ? 'var(--np-slab-ink)' : 'var(--np-ink-faint)'
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setPreviewPlateMode((m) => (m === 'halftone' ? 'color' : 'halftone'))}
            className="border px-2 py-1 font-np-mono text-[9px] uppercase tracking-[0.12em] transition"
            style={{
              borderColor: 'var(--np-rule)',
              color: 'var(--np-ink-muted)'
            }}
          >
            {previewPlateMode === 'halftone' ? 'Halftone' : 'Full Color'}
          </button>

          <button
            type="button"
            onClick={() => setPreviewEdition((e) => (e === 'night' ? 'day' : 'night'))}
            className="inline-flex items-center gap-1 border px-2 py-1 font-np-mono text-[9px] uppercase tracking-[0.12em] transition"
            style={{
              borderColor: 'var(--np-rule)',
              color: 'var(--np-ink)'
            }}
            title="Switch Night / Day broadsheet edition"
          >
            {previewEdition === 'night' ? (
              <>
                <Sun className="h-3 w-3 text-[#EAE06A]" /> Day Paper
              </>
            ) : (
              <>
                <Moon className="h-3 w-3" /> Night Paper
              </>
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Newspaper Sheet */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {previewTarget === 'article' ? (
          <div className="np-paper-grain mx-auto max-w-[820px] p-5 sm:p-8">
            {/* Colored Plate Top Ribbon */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#18191B]"
              style={{ backgroundColor: plate.color }}
            >
              <span>
                Page {padPage(editionStats.pageNumber)} · RACUCSC Edition · {category}
              </span>
              <span>{displayReadingTime}</span>
            </div>

            {/* Monumental Headline */}
            <div className="mt-6">
              <h1
                className="break-words [overflow-wrap:anywhere] font-np-display leading-[0.98]"
                style={{ fontSize: 'clamp(2rem, 4.4vw, 3.6rem)' }}
              >
                {title.trim() || 'Untitled Gazette Dispatch'}
              </h1>

              {/* Deck / Subtitle between colored plate bars */}
              {subtitle.trim() && (
                <div className="mt-5">
                  <div className="h-2 w-full" style={{ backgroundColor: plate.color }} />
                  <p
                    className="py-3 font-np-display leading-[1.1]"
                    style={{ fontSize: 'clamp(1.2rem, 2.2vw, 1.8rem)' }}
                  >
                    {subtitle}
                  </p>
                  <div className="h-2 w-full" style={{ backgroundColor: plate.color }} />
                </div>
              )}
            </div>

            {/* Cover Halftone Plate + Byline / Summary Slab */}
            <div className="mt-6 grid gap-4 md:grid-cols-12">
              <div className="md:col-span-7">
                <div
                  className="mb-1.5 flex items-center justify-between font-np-mono text-[9px] uppercase tracking-[0.14em]"
                  style={{ color: 'var(--np-ink-faint)' }}
                >
                  <span>{datelinePreview}</span>
                  <span>{previewPlateMode === 'halftone' ? 'Halftone Plate' : 'Full Color'}</span>
                </div>
                <div
                  className="np-halftone-screen relative aspect-[16/10] overflow-hidden border"
                  style={{ borderColor: 'var(--np-rule)' }}
                >
                  <img
                    src={image}
                    alt={title || 'Cover preview'}
                    className={`h-full w-full object-cover transition duration-300 ${
                      previewPlateMode === 'color'
                        ? 'grayscale-0 contrast-[1.03]'
                        : 'np-halftone-photo'
                    }`}
                    onError={(e) => {
                      e.currentTarget.src = '/assets/projects/achieve-beyond.jpg';
                    }}
                  />
                  {previewPlateMode === 'halftone' && (
                    <div
                      aria-hidden="true"
                      className="np-halftone-dots-overlay pointer-events-none absolute inset-0"
                    />
                  )}
                </div>
                <p
                  className="mt-1.5 font-np-mono text-[9px] leading-snug"
                  style={{ color: 'var(--np-ink-faint)' }}
                >
                  {imageCaption.trim() || title.trim() || 'Add a cover photo caption in Settings.'}
                </p>
              </div>

              <div className="flex flex-col gap-3 md:col-span-5">
                <div className="border p-3.5" style={{ borderColor: 'var(--np-rule)' }}>
                  <p
                    className="font-np-mono text-[9px] font-semibold uppercase tracking-[0.16em]"
                    style={{ color: 'var(--np-ink-faint)' }}
                  >
                    Byline &amp; Desk
                  </p>
                  <div className="mt-2.5 flex items-center gap-2.5">
                    <img
                      src={authorAvatar || '/Logo-White-1.png'}
                      alt={authorName}
                      className="h-10 w-10 shrink-0 border object-cover"
                      style={{ borderColor: 'var(--np-rule-strong)' }}
                      onError={(e) => {
                        e.currentTarget.src = '/Logo-White-1.png';
                      }}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-np-serif text-sm font-semibold">{authorName}</p>
                      <p
                        className="truncate font-np-mono text-[9px] uppercase tracking-[0.06em]"
                        style={{ color: 'var(--np-ink-muted)' }}
                      >
                        {authorRole}
                      </p>
                    </div>
                  </div>
                  <p
                    className="mt-2.5 border-t pt-2 font-np-mono text-[9px] uppercase tracking-[0.1em]"
                    style={{ borderColor: 'var(--np-rule)', color: 'var(--np-ink-faint)' }}
                  >
                    {date} · {displayReadingTime}
                  </p>
                </div>

                <div
                  className="flex-1 p-3.5"
                  style={{ backgroundColor: 'var(--np-slab-bg)', color: 'var(--np-slab-ink)' }}
                >
                  <p className="font-np-mono text-[9px] font-semibold uppercase tracking-[0.16em] opacity-70">
                    Summary Lead
                  </p>
                  <p className="mt-1.5 font-np-serif text-[13px] leading-relaxed">
                    {excerpt.trim() ||
                      'Write a summary lead in Settings to preview the inverted broadsheet summary slab.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Newspaper Reading Column */}
            <div
              className="mt-8 border-t pt-6"
              style={{ borderColor: 'var(--np-rule-strong)' }}
            >
              <div className="mx-auto max-w-[640px]">
                {body.trim() ? (
                  <SimpleArticleBody
                    content={body}
                    variant="newspaper"
                    lineHeight={previewLeading}
                  />
                ) : (
                  <p
                    className="font-np-serif text-sm italic"
                    style={{ color: 'var(--np-ink-faint)' }}
                  >
                    Start typing in the story canvas to preview your drop-cap broadsheet column...
                  </p>
                )}

                <div
                  className="mt-8 flex items-center gap-3 font-np-mono text-[9px] uppercase tracking-[0.2em]"
                  style={{ color: 'var(--np-ink-faint)' }}
                >
                  <span className="h-px flex-1" style={{ backgroundColor: 'var(--np-rule)' }} />
                  <span>■ End of Dispatch · RACUCSC</span>
                  <span className="h-px flex-1" style={{ backgroundColor: 'var(--np-rule)' }} />
                </div>

                {tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="border px-2 py-0.5 font-np-mono text-[9px] uppercase tracking-[0.12em]"
                        style={{ borderColor: 'var(--np-rule)', color: 'var(--np-ink-muted)' }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Front-Page Broadsheet Card Preview */
          <div className="mx-auto max-w-[440px] py-4">
            <p
              className="mb-3 text-center font-np-mono text-[10px] uppercase tracking-[0.18em]"
              style={{ color: 'var(--np-ink-faint)' }}
            >
              How this story appears on /blog
            </p>
            <article
              className="np-paper-grain border p-5"
              style={{ borderColor: 'var(--np-rule)' }}
            >
              <div className="flex items-center justify-between gap-2 pb-3">
                <span
                  className="px-2 py-0.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#18191B]"
                  style={{ backgroundColor: plate.color }}
                >
                  {category}
                </span>
                <span
                  className="font-np-mono text-[10px] uppercase tracking-[0.12em]"
                  style={{ color: 'var(--np-ink-faint)' }}
                >
                  Page {padPage(editionStats.pageNumber)}
                  {editionStats.inTop3 && editionStats.frontRank
                    ? ` · ★ #${editionStats.frontRank}`
                    : ''}
                </span>
              </div>

              <div
                className="np-halftone-screen relative aspect-[16/10] overflow-hidden border"
                style={{ borderColor: 'var(--np-rule)' }}
              >
                <img
                  src={image}
                  alt={title || 'Card preview'}
                  className={`h-full w-full object-cover ${
                    previewPlateMode === 'color'
                      ? 'grayscale-0 contrast-[1.03]'
                      : 'np-halftone-photo'
                  }`}
                  onError={(e) => {
                    e.currentTarget.src = '/assets/projects/achieve-beyond.jpg';
                  }}
                />
                {previewPlateMode === 'halftone' && (
                  <div
                    aria-hidden="true"
                    className="np-halftone-dots-overlay pointer-events-none absolute inset-0"
                  />
                )}
              </div>
              <p
                className="mt-1.5 font-np-mono text-[9px] uppercase tracking-[0.1em]"
                style={{ color: 'var(--np-ink-faint)' }}
              >
                {imageCaption.trim() || category}
              </p>

              <h3 className="mt-3 break-words [overflow-wrap:anywhere] font-np-display text-3xl leading-[1.04]">
                {title.trim() || 'Untitled Gazette Dispatch'}
              </h3>

              <p
                className="mt-2.5 font-np-serif text-sm leading-relaxed"
                style={{ color: 'var(--np-ink-muted)' }}
              >
                <strong className="mr-1.5 font-np-mono text-[10px] font-semibold uppercase tracking-[0.1em]">
                  {datelinePreview}.
                </strong>
                {excerpt.trim() || extractFirstExcerpt(body) || 'Story summary lead goes here.'}
              </p>

              <div
                className="mt-4 flex items-center justify-between border-t pt-3 font-np-mono text-[10px]"
                style={{ borderColor: 'var(--np-rule)', color: 'var(--np-ink-faint)' }}
              >
                <span>
                  {authorName.replace(/^Rtr\.\s*/i, '')} · {displayReadingTime}
                </span>
                <span
                  className="inline-flex items-center gap-1 font-np-serif text-xs italic underline underline-offset-4"
                  style={{ color: '#66C3E5' }}
                >
                  Page {editionStats.pageNumber} <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </article>
          </div>
        )}
      </div>
    </div>
  );

  /* ── Render Full-Screen Gazette Editorial Studio ────────────────────── */
  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#080506] text-white">
      {/* Top Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0E0A12] px-3 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white/75 transition hover:border-[#C5A047]/50 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: plate.color }}
              />
              <span className="truncate font-cormorant text-lg font-light uppercase tracking-wider text-white sm:text-xl">
                {isEditing ? 'Gazette Studio' : 'New Gazette Story'}
              </span>
              <span className="hidden rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white/55 md:inline">
                Page {padPage(editionStats.pageNumber)}
                {editionStats.inTop3 && editionStats.frontRank
                  ? ` · ★ #${editionStats.frontRank}`
                  : ''}
              </span>
            </div>
            <p className="hidden font-mono text-[10px] text-white/40 sm:block">
              {wordCount} words · {displayReadingTime} · Ctrl+S to save
            </p>
          </div>
        </div>

        {/* Center Mode Switcher */}
        <div className="flex items-center rounded-xl border border-white/10 bg-black/40 p-0.5">
          {(
            [
              { id: 'write', label: 'Write', icon: PenLine },
              { id: 'split', label: 'Split', icon: Columns2 },
              { id: 'preview', label: 'Preview', icon: Eye }
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition ${
                viewMode === id
                  ? 'bg-[#C5A047] text-black'
                  : 'text-white/55 hover:text-white'
              } ${id === 'split' ? 'hidden lg:inline-flex' : ''}`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
              settingsOpen
                ? 'border-[#C5A047]/60 bg-[#C5A047]/15 text-[#E4CC7F]'
                : 'border-white/10 bg-white/[0.04] text-white/75 hover:border-white/25'
            }`}
            title="Toggle Gazette Settings & Metadata"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Settings</span>
          </button>

          {isEditing && initialArticle && (
            <Link
              to={`/blog/${initialArticle.id}`}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white/70 transition hover:border-[#C5A047]/50 hover:text-[#E4CC7F] sm:inline-flex"
              title="Open live story"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setVisibility((v) => (v === 'public' ? 'private' : 'public'))}
            className={`hidden items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition sm:inline-flex ${
              visibility === 'private'
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {visibility === 'private' ? (
              <Lock className="h-3 w-3" />
            ) : (
              <Globe className="h-3 w-3" />
            )}
            {visibility === 'private' ? 'Draft' : 'Public'}
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#C5A047] bg-[#C5A047] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-black transition hover:bg-[#E4CC7F]"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{isEditing ? 'Save Changes' : 'Publish'}</span>
          </button>
        </div>
      </header>

      {/* Error Banner */}
      {uploadError && (
        <div className="flex items-center justify-between gap-3 border-b border-red-500/30 bg-red-500/15 px-5 py-2 text-xs text-red-200">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" /> {uploadError}
          </span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-red-200/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Studio Body */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Writing Canvas */}
        {viewMode !== 'preview' && (
          <div
            className={`flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#0C090F] ${
              viewMode === 'split' ? 'lg:border-r lg:border-white/10' : ''
            }`}
          >
            <div className="mx-auto flex w-full max-w-[780px] flex-1 flex-col px-4 py-6 sm:px-8">
              {/* Plate badge + Title + Subtitle */}
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className="rounded px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#18191B]"
                  style={{ backgroundColor: plate.color }}
                >
                  {category}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-white/40">
                  {datelinePreview} · Page {padPage(editionStats.pageNumber)}
                </span>
                {!imageCaption.trim() && (
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="ml-auto font-mono text-[9px] uppercase tracking-wider text-amber-300/85 hover:underline"
                  >
                    + Add cover caption
                  </button>
                )}
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Write a compelling broadsheet headline..."
                className="w-full bg-transparent font-cormorant text-3xl font-light leading-tight text-white placeholder-white/25 outline-none sm:text-5xl"
              />

              <textarea
                rows={2}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Add the deck / subtitle printed between the two colored plate bars..."
                className="mt-3 w-full resize-none border-b border-white/10 bg-transparent pb-4 text-sm leading-relaxed text-white/70 placeholder-white/25 outline-none focus:border-[#C5A047]/60 sm:text-base"
              />

              {/* Markdown Toolbar */}
              <div className="sticky top-0 z-10 -mx-2 my-4 rounded-2xl border border-white/10 bg-[#141019]/95 p-1.5 backdrop-blur-md">
                <div className="flex flex-wrap items-center gap-1">
                  {[
                    {
                      icon: Heading2,
                      title: 'Section Topic (##)',
                      action: () => prefixSelectedLines(() => '## ', 'Section Topic')
                    },
                    {
                      icon: Heading3,
                      title: 'Subtopic (###)',
                      action: () => prefixSelectedLines(() => '### ', 'Subtopic Heading')
                    },
                    {
                      icon: Bold,
                      title: 'Bold (Ctrl+B)',
                      action: () => wrapSelection('**', '**', 'bold text')
                    },
                    {
                      icon: Italic,
                      title: 'Italic (Ctrl+I)',
                      action: () => wrapSelection('*', '*', 'italic text')
                    },
                    {
                      icon: Underline,
                      title: 'Underline (Ctrl+U)',
                      action: () => wrapSelection('__', '__', 'underlined text')
                    },
                    {
                      icon: List,
                      title: 'Bullet list',
                      action: () => prefixSelectedLines(() => '- ', 'List item')
                    },
                    {
                      icon: ListOrdered,
                      title: 'Numbered list',
                      action: () => prefixSelectedLines((i) => `${i + 1}. `, 'List item')
                    },
                    {
                      icon: Quote,
                      title: 'Pull Quote (>)',
                      action: () => prefixSelectedLines(() => '> ', 'Quoted line')
                    },
                    {
                      icon: Code,
                      title: 'Inline Code',
                      action: () => wrapSelection('`', '`', 'code')
                    },
                    {
                      icon: Minus,
                      title: 'Divider (---)',
                      action: () => insertAtCursor('\n\n---\n\n')
                    }
                  ].map(({ icon: Icon, title: tip, action }) => (
                    <button
                      key={tip}
                      type="button"
                      title={tip}
                      onClick={action}
                      className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-[#E4CC7F]"
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}

                  <span className="mx-1 h-4 w-px bg-white/15" />

                  <button
                    type="button"
                    title="Insert Link (Ctrl+K)"
                    onClick={() => setActivePopover((p) => (p === 'link' ? null : 'link'))}
                    className={`rounded-lg p-1.5 transition ${
                      activePopover === 'link'
                        ? 'bg-[#C5A047]/25 text-[#E4CC7F]'
                        : 'text-white/70 hover:bg-white/10 hover:text-[#E4CC7F]'
                    }`}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    title="Insert Image by URL with caption"
                    onClick={() => setActivePopover((p) => (p === 'image' ? null : 'image'))}
                    className={`rounded-lg p-1.5 transition ${
                      activePopover === 'image'
                        ? 'bg-[#C5A047]/25 text-[#E4CC7F]'
                        : 'text-white/70 hover:bg-white/10 hover:text-[#E4CC7F]'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={uploadingInlineImage}
                    title="Upload inline photo"
                    onClick={() => inlineImageInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C5A047]/35 bg-[#C5A047]/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E4CC7F] transition hover:bg-[#C5A047] hover:text-black disabled:opacity-50"
                  >
                    {uploadingInlineImage ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    Photo
                  </button>

                  <input
                    ref={inlineImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleInlineImageUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>

                {/* Inline Link Popover */}
                {activePopover === 'link' && (
                  <form
                    onSubmit={handleInsertLink}
                    className="mt-2 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2"
                  >
                    <input
                      type="text"
                      value={linkLabel}
                      onChange={(e) => setLinkLabel(e.target.value)}
                      placeholder="Link text"
                      className="min-w-[140px] flex-1 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
                    />
                    <input
                      type="url"
                      required
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://example.com"
                      className="min-w-[180px] flex-[1.5] rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 font-mono text-[11px] text-white outline-none focus:border-[#C5A047]"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#C5A047] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-black"
                    >
                      Insert
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePopover(null)}
                      className="p-1 text-white/50 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </form>
                )}

                {/* Inline Image URL + Caption Popover */}
                {activePopover === 'image' && (
                  <form
                    onSubmit={handleInsertImageUrl}
                    className="mt-2 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2"
                  >
                    <input
                      type="text"
                      required
                      value={imgUrl}
                      onChange={(e) => setImgUrl(e.target.value)}
                      placeholder="Image URL (/assets/... or https://...)"
                      className="min-w-[180px] flex-[1.4] rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 font-mono text-[11px] text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
                    />
                    <input
                      type="text"
                      value={imgCaption}
                      onChange={(e) => setImgCaption(e.target.value)}
                      placeholder="Photo caption (printed under figure)"
                      className="min-w-[160px] flex-1 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-white placeholder-white/30 outline-none focus:border-[#C5A047]"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#C5A047] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-black"
                    >
                      Insert
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePopover(null)}
                      className="p-1 text-white/50 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </form>
                )}
              </div>

              {/* Body Markdown Textarea */}
              <textarea
                ref={bodyTextareaRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={handleTextareaKeyDown}
                placeholder={`## Opening Dispatch\n\nStart writing your story here. Use **bold**, *italic*, __underline__, > pull quotes, bullet lists, and ![caption](url) figures.\n\nThe first paragraph automatically renders with a classic newspaper drop cap in the live broadsheet preview.`}
                className="min-h-[420px] w-full flex-1 resize-none bg-transparent font-mono text-[13px] leading-7 text-white/90 placeholder-white/25 outline-none"
              />
            </div>
          </div>
        )}

        {/* Live Broadsheet Preview Pane */}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <div
            className={`min-h-0 flex-1 overflow-hidden ${
              viewMode === 'split' ? 'hidden lg:flex lg:flex-col' : 'flex flex-col'
            }`}
          >
            {previewPane}
          </div>
        )}

        {/* Desktop Docked Settings Sidebar (xl+) */}
        {settingsOpen && (
          <aside className="hidden h-full w-[360px] shrink-0 overflow-y-auto border-l border-white/10 bg-[#0F0B14] xl:block">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0F0B14]/95 px-5 py-3 backdrop-blur-md">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E4CC7F]">
                Gazette Settings
              </span>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-1 text-white/45 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {settingsContent}
          </aside>
        )}

        {/* Mobile / Tablet / Laptop (< xl) Slide-Over Settings Drawer */}
        {settingsOpen && (
          <div className="fixed inset-0 z-[120] flex justify-end bg-black/70 backdrop-blur-sm xl:hidden">
            <div
              className="flex-1"
              onClick={() => setSettingsOpen(false)}
              aria-hidden="true"
            />
            <aside className="flex h-full w-full max-w-[380px] flex-col border-l border-white/10 bg-[#0F0B14] shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E4CC7F]">
                  Gazette Settings
                </span>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="rounded-lg border border-white/10 p-1.5 text-white/70 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{settingsContent}</div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
