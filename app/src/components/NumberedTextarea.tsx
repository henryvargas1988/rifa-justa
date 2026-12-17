import { useEffect, useRef } from 'react';

interface NumberedTextareaProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onPaste?: React.ClipboardEventHandler<HTMLTextAreaElement>;
  placeholder?: string;
  ariaLabel: string;
  rows?: number;
}

export function NumberedTextarea({
  id,
  value,
  onChange,
  onPaste,
  placeholder,
  ariaLabel,
  rows = 5,
}: NumberedTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const lines = value.split('\n');
  const lineCount = Math.max(1, lines.length);
  const nonEmptyCount = lines.filter((line) => line.trim().length > 0).length;

  const syncScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  useEffect(() => {
    syncScroll();
  }, [value]);

  return (
    <div className="numbered-textarea-block">
      <div className="numbered-textarea-wrap">
        <div
          ref={gutterRef}
          className="numbered-textarea-gutter"
          aria-hidden="true"
        >
          {Array.from({ length: lineCount }, (_, index) => (
            <div key={index} className="numbered-textarea-line-num">
              {index + 1}
            </div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          id={id}
          className={`numbered-textarea-input ${value.length > 0 ? 'has-content' : ''}`}
          rows={rows}
          placeholder={placeholder}
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onPaste={onPaste}
          onScroll={syncScroll}
          wrap={value.length > 0 ? 'off' : 'soft'}
        />
      </div>
      <div className="numbered-textarea-count" aria-live="polite">
        {nonEmptyCount} {nonEmptyCount === 1 ? 'línea con texto' : 'líneas con texto'}
      </div>
    </div>
  );
}
