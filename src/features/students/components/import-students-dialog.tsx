import { Download, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';

import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useStudentMutations } from '@/features/students/hooks';
import { parseStudentImportCsv, STUDENT_IMPORT_EXAMPLE_ROW, STUDENT_IMPORT_HEADERS, type StudentImportRow } from '@/features/students/lib/student-import';
import { downloadCsv } from '@/lib/csv';

interface ImportStudentsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImportStudentsDialog({ open, onOpenChange }: ImportStudentsDialogProps) {
  const [rows, setRows] = useState<StudentImportRow[]>([]);
  const [fileName, setFileName] = useState<string>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { classes, sections } = useAcademicsLookup();
  const { importMany } = useStudentMutations();

  const validRows = rows.filter((r) => !r.errors.length && r.data);
  const invalidCount = rows.length - validRows.length;

  const reset = () => {
    setRows([]);
    setFileName(undefined);
  };

  const handleFile = async (file: File) => {
    const text = await file.text();
    setRows(parseStudentImportCsv(text, classes, sections));
    setFileName(file.name);
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = '';
  };

  const downloadTemplate = () => {
    downloadCsv('student-import-template', STUDENT_IMPORT_HEADERS, [STUDENT_IMPORT_EXAMPLE_ROW]);
  };

  const submit = async () => {
    if (!validRows.length) return;
    await importMany.mutateAsync(validRows.map((r) => r.data!));
    onOpenChange(false);
    reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Import students from CSV</DialogTitle>
          <DialogDescription>
            Upload a CSV with one row per student. Class and section must match existing names exactly. Download the template below for the
            expected columns.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" onClick={downloadTemplate}>
            <Download /> Download template
          </Button>
          <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload /> Choose CSV file
          </Button>
          <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={onFileChange} data-testid="import-students-file" />
          {fileName ? <span className="text-sm text-muted-foreground">{fileName}</span> : null}
        </div>

        {rows.length ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {validRows.length} of {rows.length} row{rows.length === 1 ? '' : 's'} ready to import
              {invalidCount ? `, ${invalidCount} skipped due to errors` : ''}.
            </p>
            <div className="max-h-80 overflow-y-auto rounded-lg border border-line">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">#</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Guardian</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.line}>
                      <TableCell className="text-xs text-muted-foreground">{r.line}</TableCell>
                      <TableCell>{r.raw.name || '—'}</TableCell>
                      <TableCell>
                        {r.raw.class || '—'}
                        {r.raw.section ? `-${r.raw.section}` : ''}
                      </TableCell>
                      <TableCell>{r.raw.guardianName || '—'}</TableCell>
                      <TableCell>
                        {r.errors.length ? (
                          <span className="text-xs text-destructive" title={r.errors.join('; ')}>
                            {r.errors[0]}
                            {r.errors.length > 1 ? ` +${r.errors.length - 1} more` : ''}
                          </span>
                        ) : (
                          <StatusBadge status="OK" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} loading={importMany.isPending} disabled={!validRows.length} data-testid="import-students-submit">
            Import {validRows.length || ''} student{validRows.length === 1 ? '' : 's'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
