'use client';

import { useState } from 'react';
import { Check, Save } from 'lucide-react';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { Button, Card, PageHeader } from '@/components/ui/primitives';

const INITIAL_CONTENT =
  '<h3>季度运营公告</h3><p>各位门店负责人，本月重点工作如下。</p><ol><li>核对区域门店排班与人员到岗情况</li><li>完成设备巡检记录归档</li><li>于周五前确认下周促销物料清单</li></ol><blockquote>如遇异常请及时联系总部运营中心协调处理。</blockquote>';

export default function ComponentsRichTextPage() {
  const [content, setContent] = useState(INITIAL_CONTENT);
  const [savedNotice, setSavedNotice] = useState('');

  const handleSave = () => {
    setSavedNotice('内容已保存');
    window.setTimeout(() => {
      setSavedNotice('');
    }, 2200);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="富文本编辑器"
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={() => setContent(INITIAL_CONTENT)}>恢复示例</Button>
            <Button variant="primary" onClick={handleSave}>
              <Save className="h-3.5 w-3.5" />
              保存内容
            </Button>
          </div>
        }
      />

      {savedNotice && (
        <div
          role="status"
          className="inline-flex items-center gap-1.5 rounded-[var(--control-radius)] border border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--brand-primary)]"
        >
          <Check className="h-3.5 w-3.5" />
          {savedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] xl:grid-cols-12">
        <div className="xl:col-span-7">
          <Card title="正文编辑">
            <RichTextEditor
              value={content}
              onChange={setContent}
              placeholder="请输入公告或说明正文"
              minHeight={280}
            />
          </Card>
        </div>

        <div className="xl:col-span-5">
          <Card title="实时排版预览">
            <div
              className="min-h-[280px] rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-subtle)] px-4 py-3 text-[14px] leading-7 text-[var(--text-primary)] [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--brand-primary)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--text-secondary)] [&_h3]:my-2 [&_h3]:text-[16px] [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
              dangerouslySetInnerHTML={{
                __html: content || '<p class="text-[var(--text-secondary)]">暂无预览内容</p>'
              }}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
