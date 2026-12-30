import { useMemo, useState } from 'react';

export function Ec6e411RegressionFixture({
  isRouteUnauthorized,
  isOverlayFormMode,
  viewMode,
  extraEnums,
  enumFilters,
  dateFrom,
  dateTo,
}: {
  isRouteUnauthorized: boolean;
  isOverlayFormMode: boolean;
  viewMode: 'list' | 'create' | 'detail';
  extraEnums: Array<{ key: string }>;
  enumFilters: Record<string, string>;
  dateFrom: string;
  dateTo: string;
}) {
  const [keyword] = useState('');

  if (isRouteUnauthorized) {
    return <div>无权限访问</div>;
  }

  if (viewMode === 'create' && !isOverlayFormMode) {
    return <div>整页新增表单</div>;
  }

  if (viewMode === 'detail') {
    return <div>记录详情页</div>;
  }

  const extraActiveFilterCount = useMemo(() => {
    let count = 0;
    for (const extra of extraEnums) {
      const val = enumFilters[extra.key];
      if (val && val !== '__all__') {
        count += 1;
      }
    }
    if (dateFrom || dateTo) {
      count += 1;
    }
    return count;
  }, [extraEnums, enumFilters, dateFrom, dateTo]);

  return (
    <div>
      {keyword}
      {extraActiveFilterCount}
    </div>
  );
}
