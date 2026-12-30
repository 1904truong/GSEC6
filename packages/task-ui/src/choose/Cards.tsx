// Ba card của khuôn Cả bài cho dạng Chọn (Spec 6.1): làm bài, First try, Try again.
import type { ItemResult, RepairStep } from '@gsec/content';
import { Card, MatrixTable, OptionGrid, ResultStrip, StatusLine, SubmitButton, type StatusKind } from '@gsec/ui';
import { useEffect, useState } from 'react';
import { FirstTryFrame, RepairCard } from '../batch/Frames';
import { tx, type Texts } from '../common/text';
import {
  REREAD_MS,
  firstTryCells,
  needsReread,
  optionColumns,
  repairCells,
  repairOptions,
  repairRow,
  stripColumns,
  workCells,
  workOptions,
  type ChooseView,
} from './model';

export function WorkCard({
  view,
  answers,
  current,
  missing,
  nudge,
  busy,
  status,
  texts,
  onCell,
  onPick,
  onSubmit,
}: {
  view: ChooseView;
  answers: (string | null)[];
  current: number;
  missing: number[];
  nudge: string | null;
  busy: boolean;
  status: string | null;
  texts: Texts;
  onCell: (i: number) => void;
  onPick: (row: number, value: string) => void;
  onSubmit: () => void;
}) {
  const answered = answers.filter((a) => a !== null).length;
  return (
    <Card title={tx(texts, 'common.yourAnswers')} aside={view.n === 1 ? tx(texts, 'common.oneItem') : `${answered}/${view.n}`} data-testid="work-card">
      {view.display === 'table' ? (
        <MatrixTable
          labels={view.choices}
          labelSub={view.labelSub}
          caption={tx(texts, 'common.yourAnswers')}
          rows={answers.map((a, i) => ({ n: i + 1, value: a, state: 'open', missing: missing.includes(i) }))}
          onPick={onPick}
        />
      ) : (
        <>
          <ResultStrip cells={workCells(answers, current, missing)} columns={stripColumns(view)} onPick={onCell} />
          <OptionGrid
            label={tx(texts, 'common.item', { n: current + 1 })}
            options={workOptions(view, answers, current)}
            columns={optionColumns(view)}
            onPick={(v) => onPick(current, v)}
          />
        </>
      )}
      <SubmitButton label={tx(texts, 'common.submit')} nudge={nudge} busy={busy} onClick={onSubmit}>
        <StatusLine kind={status ? 'no' : 'none'} text={status ?? undefined} />
      </SubmitButton>
    </Card>
  );
}

export function FirstTryCard({ view, results, texts }: { view: ChooseView; results: ItemResult[]; texts: Texts }) {
  return (
    <FirstTryFrame results={results} texts={texts} scoreKey="choose.score">
      <ResultStrip cells={firstTryCells(results)} columns={stripColumns(view)} stacked />
    </FirstTryFrame>
  );
}

/** Đúng trong REREAD_MS đầu của mỗi câu sửa. */
function useReread(on: boolean, item: number): boolean {
  const [ready, setReady] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => setReady(item), REREAD_MS);
    return () => clearTimeout(t);
  }, [on, item]);
  return on && ready !== item;
}

export function TryAgainCard({
  view,
  results,
  fixed,
  step,
  status,
  busy,
  hasAudio,
  texts,
  onPick,
}: {
  view: ChooseView;
  results: ItemResult[];
  fixed: Record<number, string>;
  step: RepairStep;
  status: { kind: StatusKind; text?: string };
  busy: boolean;
  hasAudio: boolean;
  texts: Texts;
  onPick: (value: string) => void;
}) {
  const where = tx(texts, 'common.item', { n: step.n });
  const reread = useReread(needsReread(view), step.item);
  return (
    <RepairCard step={step} where={where} cue={tx(texts, hasAudio ? 'choose.cueAudio' : 'choose.cue', { n: step.n })} status={status} busy={busy} reread={reread} texts={texts}>
      {view.display === 'table' ? (
        <MatrixTable labels={view.choices} labelSub={view.labelSub} caption={where} rows={[repairRow(step)]} onPick={(_, v) => onPick(v)} />
      ) : (
        <>
          <ResultStrip cells={repairCells(results, fixed, step)} columns={stripColumns(view)} small />
          <OptionGrid label={where} options={repairOptions(view, step)} columns={optionColumns(view)} onPick={onPick} />
        </>
      )}
    </RepairCard>
  );
}
