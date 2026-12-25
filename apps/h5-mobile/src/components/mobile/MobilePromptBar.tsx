import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { MobileButton, MobileInput } from './ui';

interface MobilePromptBarProps {
  placeholder?: string;
  submitLabel?: string;
  onSubmit: (text: string) => void;
  disabled?: boolean;
}

export function MobilePromptBar({
  placeholder = '输入追问或备注内容',
  submitLabel = '发送',
  onSubmit,
  disabled = false
}: MobilePromptBarProps) {
  const [value, setValue] = useState('');
  const [isComposing, setIsComposing] = useState(false);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled || isComposing) {
      return;
    }
    onSubmit(trimmed);
    setValue('');
  };

  return (
    <div className="flex items-center gap-2">
      <MobileInput
        type="text"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={setValue}
        onCompositionStart={() => setIsComposing(true)}
        onCompositionEnd={() => setIsComposing(false)}
        onEnter={() => {
          if (!isComposing) {
            handleSend();
          }
        }}
        className="min-w-0 flex-1 space-y-0"
      />
      <MobileButton
        tone="primary"
        size="small"
        disabled={disabled || !value.trim()}
        onClick={handleSend}
        className="shrink-0"
      >
        <Send className="h-3.5 w-3.5" />
        {submitLabel}
      </MobileButton>
    </div>
  );
}
