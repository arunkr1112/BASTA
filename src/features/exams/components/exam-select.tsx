import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Exam } from '@/features/exams/types';
import { cn } from '@/lib/utils';

interface ExamSelectProps {
  exams: Exam[];
  value?: string;
  onChange: (examId: string) => void;
  className?: string;
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  testId?: string;
}

/** Exam picker showing the lifecycle status next to each name. */
export function ExamSelect({ exams, value, onChange, className, ariaLabel = 'Exam', placeholder = 'Select exam', disabled, testId }: ExamSelectProps) {
  return (
    <Select value={value ?? ''} onValueChange={onChange} disabled={disabled || exams.length === 0}>
      <SelectTrigger className={cn('w-[220px]', className)} aria-label={ariaLabel} data-testid={testId}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {exams.map((e) => (
          <SelectItem key={e.id} value={e.id}>
            {e.name} · <span className="text-muted-foreground">{e.status}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
