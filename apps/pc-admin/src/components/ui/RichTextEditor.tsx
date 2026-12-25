'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  Bold,
  Eraser,
  Eye,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Pencil,
  Quote,
  Underline
} from 'lucide-react';
import { Button } from './button';
import { Separator } from './separator';

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  className?: string;
}

type FormatKey =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'heading'
  | 'orderedList'
  | 'unorderedList'
  | 'blockquote'
  | 'alignLeft'
  | 'alignCenter';

export function RichTextEditor({
  value,
  onChange,
  placeholder = '请输入正文内容',
  minHeight = 220,
  className = ''
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>({});
  const [charCount, setCharCount] = useState(0);

  const syncStats = () => {
    const el = editorRef.current;
    if (!el) {
      return;
    }
    const text = (el.innerText || '').replace(/\s+/g, '');
    setCharCount(text.length);
  };

  useEffect(() => {
    const el = editorRef.current;
    if (!el) {
      return;
    }
    if (el.innerHTML !== value) {
      el.innerHTML = value;
    }
    syncStats();
  }, [value, previewMode]);

  const refreshActiveFormats = () => {
    if (typeof document === 'undefined' || previewMode) {
      return;
    }
    try {
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        orderedList: document.queryCommandState('insertOrderedList'),
        unorderedList: document.queryCommandState('insertUnorderedList'),
        alignLeft: document.queryCommandState('justifyLeft'),
        alignCenter: document.queryCommandState('justifyCenter')
      });
    } catch {
      setActiveFormats({});
    }
  };

  const applyCommand = (command: string, commandValue?: string, toggleKey?: FormatKey) => {
    if (previewMode) {
      return;
    }
    const el = editorRef.current;
    if (el) {
      el.focus();
    }
    try {
      document.execCommand(command, false, commandValue);
    } catch {
      if (toggleKey) {
        setActiveFormats((prev) => ({ ...prev, [toggleKey]: !prev[toggleKey] }));
      }
    }
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
      syncStats();
    }
    refreshActiveFormats();
  };

  const toolbarButtons: {
    key: FormatKey;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }[] = [
    {
      key: 'bold',
      label: '加粗',
      icon: <Bold className="h-3.5 w-3.5" />,
      onClick: () => applyCommand('bold', undefined, 'bold')
    },
    {
      key: 'italic',
      label: '斜体',
      icon: <Italic className="h-3.5 w-3.5" />,
      onClick: () => applyCommand('italic', undefined, 'italic')
    },
    {
      key: 'underline',
      label: '下划线',
      icon: <Underline className="h-3.5 w-3.5" />,
      onClick: () => applyCommand('underline', undefined, 'underline')
    },
    {
      key: 'heading',
      label: '小标题',
      icon: <Heading2 className="h-3.5 w-3.5" />,
      onClick: () => applyCommand('formatBlock', 'H3', 'heading')
    },
    {
      key: 'orderedList',
      label: '有序列表',
      icon: <ListOrdered className="h-3.5 w-3.5" />,
      onClick: () => applyCommand('insertOrderedList', undefined, 'orderedList')
    },
    {
      key: 'unorderedList',
      label: '无序列表',
      icon: <List className="h-3.5 w-3.5" />,
      onClick: () => applyCommand('insertUnorderedList', undefined, 'unorderedList')
    },
    {
      key: 'blockquote',
      label: '引用',
      icon: <Quote className="h-3.5 w-3.5" />,
      onClick: () => applyCommand('formatBlock', 'BLOCKQUOTE', 'blockquote')
    },
    {
      key: 'alignLeft',
      label: '左对齐',
      icon: <AlignLeft className="h-3.5 w-3.5" />,
      onClick: () => applyCommand('justifyLeft', undefined, 'alignLeft')
    },
    {
      key: 'alignCenter',
      label: '居中',
      icon: <AlignCenter className="h-3.5 w-3.5" />,
      onClick: () => applyCommand('justifyCenter', undefined, 'alignCenter')
    }
  ];

  return (
    <div
      data-richtext-editor="true"
      className={`overflow-hidden rounded-[8px] border border-[var(--border-color)] bg-[var(--surface-card)] ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-split)] bg-[var(--surface-subtle)] px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {toolbarButtons.map((btn) => {
            const isActive = Boolean(activeFormats[btn.key]);
            return (
              <div key={btn.key} className="group relative inline-flex">
                <Button
                  type="button"
                  data-richtext-toolbar-btn={btn.key}
                  variant={isActive ? 'secondary' : 'ghost'}
                  size="sm"
                  title={btn.label}
                  aria-label={btn.label}
                  disabled={previewMode}
                  onClick={btn.onClick}
                  className={
                    isActive
                      ? 'h-7 w-7 border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] p-0 text-[var(--brand-primary)]'
                      : 'h-7 w-7 p-0'
                  }
                >
                  {btn.icon}
                </Button>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-full z-20 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-[var(--text-primary)] px-2 py-0.5 text-[11px] leading-[16px] text-[var(--surface-card)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
                >
                  {btn.label}
                </span>
              </div>
            );
          })}
          <Separator orientation="vertical" className="mx-1 h-4" />
          <div className="group relative inline-flex">
            <Button
              type="button"
              data-richtext-toolbar-btn="clearFormat"
              variant="ghost"
              size="sm"
              title="清除格式"
              aria-label="清除格式"
              disabled={previewMode}
              onClick={() => applyCommand('removeFormat')}
              className="h-7 w-7 p-0"
            >
              <Eraser className="h-3.5 w-3.5" />
            </Button>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-full z-20 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-[var(--text-primary)] px-2 py-0.5 text-[11px] leading-[16px] text-[var(--surface-card)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
            >
              清除格式
            </span>
          </div>
        </div>

        <div className="group relative inline-flex">
          <Button
            type="button"
            data-richtext-toolbar-btn="preview"
            variant={previewMode ? 'secondary' : 'default'}
            size="sm"
            title={previewMode ? '返回编辑' : '预览切换'}
            aria-label={previewMode ? '返回编辑' : '预览切换'}
            onClick={() => setPreviewMode((prev) => !prev)}
            className={
              previewMode
                ? 'h-7 w-7 border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] p-0 text-[var(--brand-primary)]'
                : 'h-7 w-7 p-0'
            }
          >
            {previewMode ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </Button>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-full z-20 mt-1.5 whitespace-nowrap rounded-[4px] bg-[var(--text-primary)] px-2 py-0.5 text-[11px] leading-[16px] text-[var(--surface-card)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
          >
            {previewMode ? '返回编辑' : '预览切换'}
          </span>
        </div>
      </div>

      {previewMode ? (
        <div
          style={{ minHeight }}
          className="px-4 py-3 text-[14px] leading-[22px] text-[var(--text-primary)] [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--brand-primary)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--text-secondary)] [&_h3]:my-2 [&_h3]:text-[16px] [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
          dangerouslySetInnerHTML={{ __html: value || `<p class="text-[var(--text-secondary)]">${placeholder}</p>` }}
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          aria-label={placeholder}
          data-placeholder={placeholder}
          style={{ minHeight }}
          onInput={(e) => {
            onChange((e.currentTarget as HTMLDivElement).innerHTML);
            syncStats();
          }}
          onKeyUp={refreshActiveFormats}
          onMouseUp={refreshActiveFormats}
          className="px-4 py-3 text-[14px] leading-[22px] text-[var(--text-primary)] outline-none focus:bg-[var(--surface-subtle)]/40 [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--brand-primary)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--text-secondary)] [&_h3]:my-2 [&_h3]:text-[16px] [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
        />
      )}

      <div className="flex items-center justify-between border-t border-[var(--border-split)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[12px] text-[var(--text-secondary)]">
        <span>{previewMode ? '只读预览模式' : '富文本编辑模式'}</span>
        <span className="tabular-nums">已输入 {charCount} 字</span>
      </div>
    </div>
  );
}
